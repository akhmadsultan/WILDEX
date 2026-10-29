from fastapi import APIRouter
from typing import List, Dict, Any

from app.schemas import AnimalDetail, ObjectDetail
from app.services.education_service import education_service

router = APIRouter(tags=["Education"])


@router.get("/animals", response_model=List[AnimalDetail], summary="Get all wildlife encyclopedia entries")
def get_animals():
    return education_service.get_all_animals()


@router.get("/objects", response_model=List[ObjectDetail], summary="Get general object encyclopedia entries")
def get_objects():
    return education_service.get_all_objects()


@router.get("/education/{class_name}", summary="Get educational card for a specific class")
def get_education_for_class(class_name: str) -> Dict[str, Any]:
    return education_service.get_education_card(class_name)
