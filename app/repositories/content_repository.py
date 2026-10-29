import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional

from app.config import settings

logger = logging.getLogger("ai_wildlife.content_repository")


class ContentRepository:
    _instance: Optional["ContentRepository"] = None

    def __init__(self):
        self.animals: Dict[str, Any] = {}
        self.objects: Dict[str, Any] = {}
        self.quests: List[Dict[str, Any]] = []
        self.achievements: List[Dict[str, Any]] = []
        self.load_data()

    @classmethod
    def get_instance(cls) -> "ContentRepository":
        if cls._instance is None:
            cls._instance = ContentRepository()
        return cls._instance

    def load_data(self):
        data_dir = settings.data_dir
        
        # Load animals.json
        animals_file = data_dir / "animals.json"
        if animals_file.exists():
            with open(animals_file, "r", encoding="utf-8") as f:
                self.animals = json.load(f)
            logger.info("Loaded %d animal encyclopedia entries.", len(self.animals))
        else:
            logger.warning("animals.json not found at %s", animals_file)

        # Load objects.json
        objects_file = data_dir / "objects.json"
        if objects_file.exists():
            with open(objects_file, "r", encoding="utf-8") as f:
                self.objects = json.load(f)
            logger.info("Loaded %d general object entries.", len(self.objects))
        else:
            logger.warning("objects.json not found at %s", objects_file)

        # Load quests.json
        quests_file = data_dir / "quests.json"
        if quests_file.exists():
            with open(quests_file, "r", encoding="utf-8") as f:
                self.quests = json.load(f)
            logger.info("Loaded %d quests.", len(self.quests))
        else:
            logger.warning("quests.json not found at %s", quests_file)

        # Load achievements.json
        achievements_file = data_dir / "achievements.json"
        if achievements_file.exists():
            with open(achievements_file, "r", encoding="utf-8") as f:
                self.achievements = json.load(f)
            logger.info("Loaded %d achievements.", len(self.achievements))
        else:
            logger.warning("achievements.json not found at %s", achievements_file)

    def get_animal(self, class_name: str) -> Optional[Dict[str, Any]]:
        return self.animals.get(class_name.lower().strip())

    def get_all_animals(self) -> List[Dict[str, Any]]:
        return list(self.animals.values())

    def get_object(self, class_name: str) -> Optional[Dict[str, Any]]:
        return self.objects.get(class_name.lower().strip())

    def get_all_objects(self) -> List[Dict[str, Any]]:
        return list(self.objects.values())

    def get_category_for_class(self, class_name: str) -> str:
        key = class_name.lower().strip()
        if key in self.animals:
            return "animal"
        if key in self.objects:
            return self.objects[key].get("category", "other")
        return "other"

    def get_display_name_for_class(self, class_name: str) -> str:
        key = class_name.lower().strip()
        if key in self.animals:
            return self.animals[key].get("display_name", class_name.title())
        if key in self.objects:
            return self.objects[key].get("display_name", class_name.title())
        return class_name.title()

    def get_quests(self) -> List[Dict[str, Any]]:
        return self.quests

    def get_quest(self, quest_id: str) -> Optional[Dict[str, Any]]:
        for q in self.quests:
            if q["id"] == quest_id:
                return q
        return None

    def get_achievements(self) -> List[Dict[str, Any]]:
        return self.achievements


content_repository = ContentRepository.get_instance()
