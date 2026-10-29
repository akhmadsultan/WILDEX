from fastapi import APIRouter
from typing import List

from app.schemas import (
    QuestItem,
    QuestCheckRequest,
    QuestCheckResponse,
    QuestCompleteRequest,
    QuestCompleteResponse
)
from app.services.quest_service import quest_service
from app.exceptions import QuestNotFoundException

router = APIRouter(tags=["Quests"])


@router.get("/quests", response_model=List[QuestItem], summary="Get all available exploration quests")
def get_all_quests():
    return quest_service.get_all_quests()


@router.get("/quests/{quest_id}", response_model=QuestItem, summary="Get details for a specific quest")
def get_quest(quest_id: str):
    quest = quest_service.get_quest(quest_id)
    if not quest:
        raise QuestNotFoundException(f"Quest '{quest_id}' not found.")
    return quest


@router.post("/quests/check", response_model=QuestCheckResponse, summary="Check if detected classes match active quest targets")
def check_quest(payload: QuestCheckRequest):
    return quest_service.check_quest(
        quest_id=payload.quest_id,
        detected_classes=payload.detected_classes,
        confidences=payload.confidences
    )


@router.post("/quests/{quest_id}/complete", response_model=QuestCompleteResponse, summary="Claim quest completion with idempotent token")
def complete_quest(quest_id: str, payload: QuestCompleteRequest):
    return quest_service.complete_quest(
        quest_id=quest_id,
        completion_token=payload.completion_token
    )
