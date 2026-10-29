import logging
from typing import List, Optional, Dict, Any

from app.exceptions import ResourceNotFoundException
from app.repositories.content_repository import content_repository
from app.schemas import AnimalDetail, ObjectDetail

logger = logging.getLogger("ai_wildlife.education_service")


class EducationService:
    def get_all_animals(self) -> List[AnimalDetail]:
        data = content_repository.get_all_animals()
        return [AnimalDetail(**item) for item in data]

    def get_animal(self, class_name: str) -> Optional[AnimalDetail]:
        item = content_repository.get_animal(class_name)
        if item:
            return AnimalDetail(**item)
        return None

    def get_all_objects(self) -> List[ObjectDetail]:
        data = content_repository.get_all_objects()
        return [ObjectDetail(**item) for item in data]

    def get_object(self, class_name: str) -> Optional[ObjectDetail]:
        item = content_repository.get_object(class_name)
        if item:
            return ObjectDetail(**item)
        return None

    def get_education_card(self, class_name: str) -> Dict[str, Any]:
        """Fetch either animal or object education card, or a safe generic card."""
        clean_name = class_name.lower().strip()

        animal = self.get_animal(clean_name)
        if animal:
            return {
                "type": "animal",
                "data": animal.model_dump(),
                "has_dedicated_content": True
            }

        obj = self.get_object(clean_name)
        if obj:
            return {
                "type": "object",
                "data": obj.model_dump(),
                "has_dedicated_content": True
            }

        # Safe fallback
        return {
            "type": "general",
            "data": {
                "class_name": clean_name,
                "display_name": clean_name.title(),
                "category": "other",
                "description": f"Objek terdeteksi dalam taksonomi COCO model YOLO11n ({clean_name}).",
            },
            "has_dedicated_content": False
        }


education_service = EducationService()
