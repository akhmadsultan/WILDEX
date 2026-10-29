from fastapi import APIRouter
from typing import List

from app.schemas import AnalyticsSummaryResponse, AchievementItem
from app.services.analytics_service import analytics_service
from app.repositories.content_repository import content_repository

router = APIRouter(tags=["Analytics & Gamification"])


@router.get("/analytics/summary", response_model=AnalyticsSummaryResponse, summary="Get aggregated exploration analytics")
def get_analytics_summary():
    return analytics_service.get_summary()


@router.get("/achievements", response_model=List[AchievementItem], summary="Get list of all unlockable achievements")
def get_achievements():
    achievements = content_repository.get_achievements()
    return [AchievementItem(**a) for a in achievements]
