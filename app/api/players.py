import logging
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException

from app.schemas import (
    PlayerProfileRequest,
    PlayerProfileResponse,
    ExploreDiscoveryRequest,
    ExploreDiscoveryResponse,
)
from app.database import (
    get_or_create_player,
    add_player_xp,
    record_discovery,
    get_player_discoveries,
    get_db_connection,
)
from app.repositories.content_repository import content_repository

logger = logging.getLogger("ai_wildlife.players")
router = APIRouter(prefix="/players", tags=["Players & Journal"])


@router.post("/profile", response_model=PlayerProfileResponse, summary="Get or create player profile")
def get_or_create_profile(payload: PlayerProfileRequest):
    p = get_or_create_player(payload.username, payload.avatar or "explorer_owl")
    return PlayerProfileResponse(**p)


@router.get("/{player_id}", response_model=PlayerProfileResponse, summary="Get player profile details")
def get_player(player_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM players WHERE player_id = ?", (player_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Player not found.")
    return PlayerProfileResponse(**dict(row))


@router.get("/{player_id}/journal", summary="Get wildlife discoveries collection for player")
def get_player_journal(player_id: str):
    discoveries = get_player_discoveries(player_id)
    quest_animals = content_repository.get_quest_animals()
    discovered_ids = {d["animal_id"]: d for d in discoveries}

    collection = []
    for qa in quest_animals:
        a_id = qa["animal_id"]
        is_disc = a_id in discovered_ids
        disc_info = discovered_ids.get(a_id, {})

        collection.append({
            "order": qa.get("order", 0),
            "animal_id": a_id,
            "common_name": qa["common_name"],
            "scientific_name": qa.get("scientific_name", ""),
            "discovered": is_disc,
            "first_discovered": disc_info.get("first_discovered"),
            "discovery_count": disc_info.get("count", 0),
            "illustration_id": qa.get("illustration_id", ""),
            "habitat": qa.get("habitat", ""),
            "diet": qa.get("diet", ""),
            "characteristics": qa.get("characteristics", ""),
            "interesting_fact": qa.get("interesting_fact", "")
        })

    return {
        "player_id": player_id,
        "total_targets": len(quest_animals),
        "total_discovered": len([c for c in collection if c["discovered"]]),
        "collection": collection
    }


@router.post("/explore-discovery", response_model=ExploreDiscoveryResponse, summary="Record valid animal discovery in Explore mode")
def record_explore_discovery(payload: ExploreDiscoveryRequest):
    # Lookup animal
    qa = content_repository.get_quest_animal(payload.animal_id)
    if not qa:
        # Check general animal
        qa_gen = content_repository.get_animal(payload.animal_id)
        if qa_gen:
            qa = {
                "animal_id": payload.animal_id,
                "common_name": qa_gen.get("display_name", payload.animal_id.title()),
                "scientific_name": qa_gen.get("scientific_name", ""),
                "illustration_id": f"art-{payload.animal_id}",
                "habitat": qa_gen.get("habitat", "Habitat alami"),
                "diet": qa_gen.get("diet", "Bervariasi"),
                "characteristics": qa_gen.get("behavior", qa_gen.get("short_description", "")),
                "interesting_fact": qa_gen.get("educational_facts", ["Satwa unik dan menakjubkan."])[0]
            }
        else:
            qa = {
                "animal_id": payload.animal_id,
                "common_name": payload.animal_id.title(),
                "scientific_name": "Fauna",
                "illustration_id": "art-generic",
                "habitat": "Alam liar",
                "diet": "Bervariasi",
                "characteristics": "Satwa liar teramati melalui kamera AI.",
                "interesting_fact": "Penemuan satwa menambah pengetahuan dan poin ekspedisimu."
            }

    # Check if first discovery
    existing = get_player_discoveries(payload.player_id)
    is_first = not any(d["animal_id"] == payload.animal_id for d in existing)

    xp_gained = 25
    record_discovery(payload.player_id, payload.animal_id, mode="explore")
    new_total_xp = add_player_xp(payload.player_id, xp_gained)

    card = {
        "animal_id": qa["animal_id"],
        "common_name": qa["common_name"],
        "scientific_name": qa["scientific_name"],
        "illustration_id": qa.get("illustration_id", "art-generic"),
        "habitat": qa["habitat"],
        "diet": qa["diet"],
        "characteristics": qa["characteristics"],
        "interesting_fact": qa["interesting_fact"],
        "xp_awarded": xp_gained
    }

    return ExploreDiscoveryResponse(
        success=True,
        animal_id=payload.animal_id,
        xp_gained=xp_gained,
        total_xp=new_total_xp,
        is_first_discovery=is_first,
        discovery_card=card
    )
