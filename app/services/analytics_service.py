import logging
from typing import Set

from app.services.session_service import session_service
from app.services.quest_service import quest_service
from app.schemas import AnalyticsSummaryResponse

logger = logging.getLogger("ai_wildlife.analytics_service")


class AnalyticsService:
    def get_summary(self) -> AnalyticsSummaryResponse:
        sessions = session_service.get_completed_sessions()

        total_sessions = len(sessions)
        total_detections = sum(s.get("total_detections", 0) for s in sessions)

        unique_classes: Set[str] = set()
        animal_classes: Set[str] = set()

        for s in sessions:
            for cls in s.get("unique_classes", []):
                unique_classes.add(cls)
            for a_cls in s.get("animal_classes", []):
                animal_classes.add(a_cls)

        completed_quests_count = len(quest_service.completed_tokens)
        # Approximate base points from completed quests
        total_points = completed_quests_count * 50

        return AnalyticsSummaryResponse(
            total_sessions=total_sessions,
            total_detections=total_detections,
            unique_classes_count=len(unique_classes),
            animal_classes_count=len(animal_classes),
            total_points=total_points,
            completed_quests_count=completed_quests_count,
        )


analytics_service = AnalyticsService()
