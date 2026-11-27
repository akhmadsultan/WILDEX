import time
import logging
from typing import List
from fastapi import APIRouter, HTTPException

from app.config import settings
from app.schemas import (
    QuestAnimalItem,
    QuestAdventureStartRequest,
    QuestAdventureStartResponse,
    QuestValidateTargetRequest,
    QuestValidateTargetResponse,
    QuestAdventureCompleteRequest,
    QuestAdventureCompleteResponse,
    QuestChangeTargetRequest,
    QuestChangeTargetResponse,
)
from app.repositories.content_repository import content_repository
from app.database import (
    get_or_create_player,
    create_quest_session,
    get_quest_session,
    update_quest_progress,
    complete_quest_session,
    record_discovery,
    set_quest_target,
    _pick_next_target,
)

logger = logging.getLogger("ai_wildlife.quest_adventure")
router = APIRouter(prefix="/quest-adventure", tags=["Quest Adventure (8 Animals)"])

# Quest time limit: 15 minutes
QUEST_TIME_LIMIT_SECONDS = 900

# Minimum confidence (0-1) yang diterima untuk memvalidasi quest target.
# Farell < nilai ini dicurigai false positive (mis. handuk/bantal mirip iguana),
# jadi deteksi lemah ditolak fail-closed.
QUEST_MIN_MATCH_CONFIDENCE = max(0.0, min(0.95, float(settings.quest_confidence_threshold)))


def format_duration(seconds: float) -> str:
    secs = int(round(seconds))
    mins = secs // 60
    rem_secs = secs % 60
    if mins > 0:
        return f"{mins:02d} menit {rem_secs:02d} detik"
    return f"{rem_secs:02d} detik"


def _get_target_or_fallback(session: dict):
    """Return (animal_dict, session) ensuring session has a valid active target."""
    animals = content_repository.get_quest_animals()
    completed = session.get("completed_animals", [])
    completed_set = {str(a).lower().strip() for a in completed}
    current_id = session.get("current_target_animal_id")

    if current_id and str(current_id).lower().strip() not in completed_set:
        target = content_repository.get_quest_animal(current_id)
        if target:
            return target, session

    new_id = _pick_next_target(completed, exclude_id=current_id)
    if not new_id:
        new_id = _pick_next_target(completed, exclude_id=None)
    if new_id:
        set_quest_target(session["session_id"], new_id)
        session["current_target_animal_id"] = new_id
        target = content_repository.get_quest_animal(new_id)
        if target:
            return target, session

    for a in animals:
        if str(a.get("animal_id", "")).lower().strip() not in completed_set:
            return a, session
    return (animals[0] if animals else None), session


@router.get("/targets", response_model=List[QuestAnimalItem], summary="Get all 8 predefined Quest animals in fixed order")
def get_quest_targets():
    animals = content_repository.get_quest_animals()
    return [QuestAnimalItem(**a) for a in animals]


@router.post("/start", response_model=QuestAdventureStartResponse, summary="Start a new 8-animal Wildlife Quest session")
def start_quest_adventure(payload: QuestAdventureStartRequest):
    username = (payload.username or "").strip() or "Petualang Rimba"
    player = get_or_create_player(username, payload.avatar or "explorer_owl")
    session = create_quest_session(player["player_id"])

    total_animals = len(content_repository.get_quest_animals())
    target_id = session.get("current_target_animal_id")
    target = content_repository.get_quest_animal(target_id) if target_id else content_repository.get_quest_animal_by_order(1)
    if not target:
        raise HTTPException(status_code=500, detail="Quest animals data not initialized.")

    completed_count = len(session.get("completed_animals", []))

    return QuestAdventureStartResponse(
        success=True,
        session_id=session["session_id"],
        player_id=player["player_id"],
        started_at=session["started_at"],
        current_animal_index=completed_count,
        total_animals=total_animals,
        target_animal=QuestAnimalItem(**target),
        completed_count=completed_count,
    )


@router.post("/change-target", response_model=QuestChangeTargetResponse, summary="Temporarily skip current quest target and switch to another unfound animal")
def change_quest_target(payload: QuestChangeTargetRequest):
    session = get_quest_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quest session not found.")

    if session.get("player_id") != payload.player_id:
        raise HTTPException(status_code=403, detail="Player does not own this session.")

    if session["status"] == "completed":
        raise HTTPException(status_code=400, detail="Quest telah selesai.")

    elapsed = time.time() - session["started_at"]
    if elapsed > QUEST_TIME_LIMIT_SECONDS:
        raise HTTPException(status_code=400, detail=f"Waktu Quest telah habis (lebih dari {QUEST_TIME_LIMIT_SECONDS // 60} menit).")

    completed = session.get("completed_animals", [])
    total_animals = len(content_repository.get_quest_animals())
    if len(completed) >= total_animals:
        raise HTTPException(status_code=400, detail="Semua hewan sudah ditemukan.")

    current_id = session.get("current_target_animal_id")
    new_id = _pick_next_target(completed, exclude_id=current_id)
    if not new_id:
        current_target = content_repository.get_quest_animal(current_id) if current_id else None
        if not current_target:
            current_target, session = _get_target_or_fallback(session)
        return QuestChangeTargetResponse(
            success=True,
            session_id=session["session_id"],
            target_animal=QuestAnimalItem(**current_target),
            message="Tidak ada hewan lain yang bisa diganti saat ini.",
        )

    set_quest_target(session["session_id"], new_id)
    new_target = content_repository.get_quest_animal(new_id)
    if not new_target:
        raise HTTPException(status_code=500, detail="Target quest baru tidak valid.")

    return QuestChangeTargetResponse(
        success=True,
        session_id=session["session_id"],
        target_animal=QuestAnimalItem(**new_target),
        message=f"Target diganti ke {new_target.get('common_name', 'hewan lain')}. Kamu bisa mencari hewan sebelumnya nanti.",
    )


@router.post("/validate", response_model=QuestValidateTargetResponse, summary="Validate detected animal against active Quest target")
def validate_quest_target(payload: QuestValidateTargetRequest):
    session = get_quest_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quest session not found.")

    total_animals = len(content_repository.get_quest_animals())
    completed_animals = session.get("completed_animals", [])

    if session["status"] == "completed":
        return QuestValidateTargetResponse(
            validated=True,
            current_animal_index=total_animals,
            next_animal_index=total_animals,
            is_quest_complete=True,
            xp_awarded=0,
            feedback_message="Quest telah selesai sepenuhnya!",
            completed_count=total_animals,
        )

    elapsed = time.time() - session["started_at"]
    if elapsed > QUEST_TIME_LIMIT_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"Waktu Quest telah habis (lebih dari {QUEST_TIME_LIMIT_SECONDS // 60} menit)."
        )

    target_animal = content_repository.get_quest_animal(payload.animal_id)
    if not target_animal:
        raise HTTPException(status_code=400, detail=f"Target animal '{payload.animal_id}' is invalid.")

    expected_id = session.get("current_target_animal_id")
    if not expected_id:
        expected_target, session = _get_target_or_fallback(session)
        expected_id = expected_target["animal_id"] if expected_target else None
    if not expected_id or str(expected_id).lower().strip() != str(payload.animal_id).lower().strip():
        raise HTTPException(
            status_code=400,
            detail=(
                f"Hewan tidak sesuai target aktif. Yang diharapkan: "
                f"'{expected_id if expected_id else 'tidak ada'}', diterima: '{payload.animal_id}'."
            )
        )

    if payload.animal_id in completed_animals:
        next_index = len(completed_animals)
        is_complete = next_index >= total_animals
        next_target = None
        if not is_complete:
            nt, _ = _get_target_or_fallback(session)
            next_target = QuestAnimalItem(**nt) if nt else None
        return QuestValidateTargetResponse(
            validated=True,
            matched_target=payload.animal_id,
            current_animal_index=next_index,
            next_animal_index=next_index,
            is_quest_complete=is_complete,
            xp_awarded=0,
            feedback_message=f"{target_animal['common_name']} sudah ditemukan sebelumnya.",
            discovery_card=None,
            next_target_animal=next_target,
            completed_count=len(completed_animals),
        )

    matched = False
    matched_class = None
    matched_conf = 0.0
    for d_cls in payload.detected_classes:
        if content_repository.matches_quest_target(d_cls, payload.animal_id):
            matched = True
            matched_class = d_cls
            # Fail-closed: jika confidence tidak disertakan atau di bawah
            # batas minimum, deteksi dianggap false positive dan ditolak.
            if payload.confidences:
                try:
                    matched_conf = float(payload.confidences.get(d_cls, 0.0))
                except (TypeError, ValueError):
                    matched_conf = 0.0
            break

    target_min_conf = settings.quest_class_min_confidence.get(
        payload.animal_id, QUEST_MIN_MATCH_CONFIDENCE
    )
    if matched and matched_conf < target_min_conf:
        return QuestValidateTargetResponse(
            validated=False,
            current_animal_index=len(completed_animals),
            next_animal_index=len(completed_animals),
            is_quest_complete=False,
            xp_awarded=0,
            feedback_message=(
                "Deteksi terlalu samar (confidence rendah). Dekatkan kamera "
                "atau pilih sudut lebih jelas agar tidak salah target."
            ),
            discovery_card=None,
            completed_count=len(completed_animals),
        )

    if not matched:
        if len(payload.detected_classes) > 0:
            msg = "Belum tepat! Coba cari hewan yang sesuai dengan petunjuk siluet."
        else:
            msg = "Arahkan kamera ke hewan untuk memindai."

        return QuestValidateTargetResponse(
            validated=False,
            current_animal_index=len(completed_animals),
            next_animal_index=len(completed_animals),
            is_quest_complete=False,
            xp_awarded=0,
            feedback_message=msg,
            discovery_card=None,
            completed_count=len(completed_animals),
        )

    xp_awarded = 100
    record_discovery(payload.player_id, payload.animal_id, mode="quest", session_id=payload.session_id)

    updated_session = update_quest_progress(
        session_id=payload.session_id,
        animal_id=payload.animal_id,
        animal_index=session.get("current_animal_index", 0),
        xp_gained=xp_awarded
    )

    completed_count = len(updated_session.get("completed_animals", []))
    next_index = updated_session.get("current_animal_index", completed_count)
    is_complete = completed_count >= total_animals

    next_target_item = None
    if not is_complete:
        next_id = updated_session.get("current_target_animal_id")
        if next_id:
            nt = content_repository.get_quest_animal(next_id)
            if nt:
                next_target_item = QuestAnimalItem(**nt)

    discovery_card = {
        "order": target_animal.get("order", 0),
        "animal_id": target_animal["animal_id"],
        "common_name": target_animal["common_name"],
        "scientific_name": target_animal["scientific_name"],
        "illustration_id": target_animal["illustration_id"],
        "habitat": target_animal["habitat"],
        "diet": target_animal["diet"],
        "characteristics": target_animal["characteristics"],
        "interesting_fact": target_animal["interesting_fact"],
        "xp_awarded": xp_awarded
    }

    return QuestValidateTargetResponse(
        validated=True,
        matched_target=matched_class or payload.animal_id,
        current_animal_index=completed_count - 1 if completed_count > 0 else 0,
        next_animal_index=next_index,
        is_quest_complete=is_complete,
        xp_awarded=xp_awarded,
        feedback_message=f"Hebat! Kamu berhasil menemukan {target_animal['common_name']}!",
        discovery_card=discovery_card,
        next_target_animal=next_target_item,
        completed_count=completed_count,
    )


@router.post("/complete", response_model=QuestAdventureCompleteResponse, summary="Claim Quest completion bonus and submit to leaderboard")
def complete_quest_adventure(payload: QuestAdventureCompleteRequest):
    session = get_quest_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quest session not found.")

    total_animals = len(content_repository.get_quest_animals())
    completed_animals = session.get("completed_animals", [])
    if len(completed_animals) < total_animals and session["status"] != "completed":
        raise HTTPException(
            status_code=400,
            detail=f"Quest incomplete: only {len(completed_animals)} of {total_animals} animals discovered."
        )

    elapsed = time.time() - session["started_at"]
    if elapsed > QUEST_TIME_LIMIT_SECONDS and session["status"] != "completed":
        raise HTTPException(
            status_code=400,
            detail=(
                f"Waktu Quest melebihi batas {QUEST_TIME_LIMIT_SECONDS // 60} menit. "
                "Hasil tidak dapat disimpan ke leaderboard."
            )
        )

    result = complete_quest_session(payload.session_id, bonus_xp=300)
    dur_secs = result["completion_time_seconds"]

    return QuestAdventureCompleteResponse(
        success=True,
        session_id=payload.session_id,
        player_id=result["player_id"],
        completion_time_seconds=dur_secs,
        formatted_time=format_duration(dur_secs),
        total_xp=result["total_xp"],
        bonus_xp=300,
        status="completed",
        message=f"Selamat! Kamu berhasil menyelesaikan Wildlife Quest {total_animals} dari {total_animals} hewan!"
    )
