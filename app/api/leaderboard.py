import logging
from typing import List
from fastapi import APIRouter, Query

from app.schemas import LeaderboardFastestItem, LeaderboardXPItem
from app.database import get_fastest_quest_leaderboard, get_total_xp_leaderboard
from app.repositories.content_repository import content_repository

logger = logging.getLogger("ai_wildlife.leaderboard")
router = APIRouter(prefix="/leaderboard", tags=["Leaderboard System"])


def format_duration(seconds: float) -> str:
    secs = int(round(seconds))
    mins = secs // 60
    rem_secs = secs % 60
    if mins > 0:
        return f"{mins:02d} menit {rem_secs:02d} detik"
    return f"{rem_secs:02d} detik"


@router.get("/fastest", response_model=List[LeaderboardFastestItem], summary="Get paginated ranking by fastest Quest completion time")
def get_fastest_leaderboard(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    raw_results = get_fastest_quest_leaderboard(limit=limit, offset=offset)
    total_animals = len(content_repository.get_quest_animals()) or 8
    output = []
    for rank_idx, r in enumerate(raw_results, start=1):
        dur = r["completion_time_seconds"]
        output.append(
            LeaderboardFastestItem(
                rank=offset + rank_idx,
                result_id=r["result_id"],
                player_id=r["player_id"],
                username=r["username"],
                avatar=r.get("avatar", "explorer_owl"),
                completed_count=int(r.get("completed_count") or 0),
                total_animals=total_animals,
                completion_time_seconds=dur,
                formatted_time=format_duration(dur),
                total_xp=r["total_xp"],
                completed_at=r["completed_at"]
            )
        )
    return output


@router.get("/xp", response_model=List[LeaderboardXPItem], summary="Get paginated ranking by total accumulated XP")
def get_xp_leaderboard(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    raw_results = get_total_xp_leaderboard(limit=limit, offset=offset)
    output = []
    for rank_idx, r in enumerate(raw_results, start=1):
        output.append(
            LeaderboardXPItem(
                rank=offset + rank_idx,
                player_id=r["player_id"],
                username=r["username"],
                avatar=r.get("avatar", "explorer_owl"),
                total_xp=r["total_xp"],
                total_discoveries=r.get("total_discoveries", 0),
                created_at=r["created_at"]
            )
        )
    return output
