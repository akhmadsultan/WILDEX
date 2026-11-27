import logging
from typing import List, Dict, Any, Optional, Set

from app.exceptions import QuestNotFoundException
from app.repositories.content_repository import content_repository
from app.schemas import QuestItem, QuestCheckResponse, QuestCompleteResponse

logger = logging.getLogger("ai_wildlife.quest_service")


class QuestService:
    def __init__(self):
        # Set of completed tokens to enforce idempotent completion
        self.completed_tokens: Set[str] = set()

    def get_all_quests(self) -> List[QuestItem]:
        quests = content_repository.get_quests()
        return [QuestItem(**q) for q in quests]

    def get_quest(self, quest_id: str) -> Optional[QuestItem]:
        q = content_repository.get_quest(quest_id)
        if q:
            return QuestItem(**q)
        return None

    def check_quest(
        self,
        quest_id: str,
        detected_classes: List[str],
        confidences: Optional[Dict[str, float]] = None
    ) -> QuestCheckResponse:
        quest = self.get_quest(quest_id)
        if not quest:
            raise QuestNotFoundException(f"Quest with id '{quest_id}' not found.")

        # Normalize detected classes
        detected_set = {c.lower().strip() for c in detected_classes}

        matched_targets: List[str] = []
        remaining_targets: List[str] = []

        for target in quest.target_classes:
            canonical_target = target.lower().strip()
            if canonical_target in detected_set:
                if not confidences or canonical_target not in confidences:
                    # Fail-closed: tanpa data confidence, deteksi ditolak agar
                    # quest tidak bisa berhasil tanpa bukti kualitas deteksi.
                    remaining_targets.append(canonical_target)
                elif confidences[canonical_target] >= quest.min_confidence:
                    matched_targets.append(canonical_target)
                else:
                    remaining_targets.append(canonical_target)
            else:
                remaining_targets.append(canonical_target)

        is_completed = len(remaining_targets) == 0 and len(matched_targets) > 0

        if is_completed:
            msg = f"Selamat! Seluruh target quest '{quest.title}' berhasil ditemukan!"
        elif len(matched_targets) > 0:
            msg = f"Progres: Menemukan {len(matched_targets)} dari {len(quest.target_classes)} target ({', '.join(matched_targets)})."
        else:
            msg = f"Target belum terdeteksi. Petunjuk: {quest.clue}"

        return QuestCheckResponse(
            quest_id=quest_id,
            matched=len(matched_targets) > 0,
            completed=is_completed,
            matched_targets=matched_targets,
            remaining_targets=remaining_targets,
            reward_points=quest.reward_points if is_completed else 0,
            message=msg
        )

    def complete_quest(self, quest_id: str, completion_token: str) -> QuestCompleteResponse:
        quest = self.get_quest(quest_id)
        if not quest:
            raise QuestNotFoundException(f"Quest with id '{quest_id}' not found.")

        token_key = f"{quest_id}:{completion_token}"
        if token_key in self.completed_tokens:
            return QuestCompleteResponse(
                success=True,
                quest_id=quest_id,
                points_awarded=0,
                already_completed=True,
                message=f"Quest '{quest.title}' sudah pernah diselesaikan. Poin telah diberikan sebelumnya."
            )

        self.completed_tokens.add(token_key)
        return QuestCompleteResponse(
            success=True,
            quest_id=quest_id,
            points_awarded=quest.reward_points,
            already_completed=False,
            message=f"Quest '{quest.title}' berhasil diselesaikan! +{quest.reward_points} Poin Eksplorasi!"
        )


quest_service = QuestService()
