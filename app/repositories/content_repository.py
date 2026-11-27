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
        self.quest_animals: List[Dict[str, Any]] = []
        self.quest_animals_by_id: Dict[str, Dict[str, Any]] = {}
        self.achievements: List[Dict[str, Any]] = []
        self.load_data()

    @classmethod
    def get_instance(cls) -> "ContentRepository":
        if cls._instance is None:
            cls._instance = ContentRepository()
        return cls._instance

    def load_data(self):
        data_dir = settings.data_dir
        
        # Load quest_animals.json (The 10 Quest Target Animals in fixed order)
        quest_animals_file = data_dir / "quest_animals.json"
        if quest_animals_file.exists():
            with open(quest_animals_file, "r", encoding="utf-8") as f:
                self.quest_animals = json.load(f)
                self.quest_animals.sort(key=lambda x: x.get("order", 0))
                self.quest_animals_by_id = {a["animal_id"]: a for a in self.quest_animals}
            logger.info("Loaded %d predefined quest animals in sequence.", len(self.quest_animals))
        else:
            logger.warning("quest_animals.json not found at %s", quest_animals_file)

        # Load animals.json (General wildlife encyclopedia)
        animals_file = data_dir / "animals.json"
        if animals_file.exists():
            with open(animals_file, "r", encoding="utf-8") as f:
                self.animals = json.load(f)
            logger.info("Loaded %d animal encyclopedia entries.", len(self.animals))
        else:
            logger.warning("animals.json not found at %s", animals_file)

        # Merge quest animals into self.animals for uniform lookup
        for qa in self.quest_animals:
            key = qa["animal_id"].lower()
            if key not in self.animals:
                self.animals[key] = {
                    "class_name": qa["animal_id"],
                    "class_id": qa.get("order", 0),
                    "display_name": qa["common_name"],
                    "scientific_name": qa.get("scientific_name", ""),
                    "category": "animal",
                    "short_description": qa.get("clue", ""),
                    "habitat": qa.get("habitat", ""),
                    "diet": qa.get("diet", ""),
                    "iucn_status": "Dilindungi / Terdaftar",
                    "educational_facts": [qa.get("interesting_fact", ""), qa.get("characteristics", "")],
                    "behavior": qa.get("characteristics", ""),
                    "references": "IUCN Red List & Ragam Satwa Indonesia",
                    "icon_emoji": "🐾"
                }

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

    def get_quest_animals(self) -> List[Dict[str, Any]]:
        return self.quest_animals

    def get_quest_animal_by_order(self, order: int) -> Optional[Dict[str, Any]]:
        for a in self.quest_animals:
            if a.get("order") == order:
                return a
        return None

    def get_quest_animal(self, animal_id: str) -> Optional[Dict[str, Any]]:
        return self.quest_animals_by_id.get(animal_id.lower().strip())

    def get_quest_detection_classes(self, animal_id: str) -> List[str]:
        """Return detection_classes prompt list for a quest animal (for set_classes narrowing)."""
        target = self.get_quest_animal(animal_id)
        if not target:
            return []
        classes = [c.lower().strip() for c in target.get("detection_classes", [])]
        # Ensure canonical ids are always included as prompts
        for extra in (target["animal_id"].lower(), target.get("english_name", "").lower()):
            if extra and extra not in classes:
                classes.append(extra)
        # Deduplicate, preserve order
        seen: set = set()
        return [c for c in classes if not (c in seen or seen.add(c))]

    def map_detection_to_quest_animal(self, detected_class: str) -> Optional[str]:
        """
        Map a raw detected class name to the nearest quest animal_id.
        Returns None if it does not correspond to any of the 7 quest animals.
        Used to relabel non-list names (e.g. 'horse' -> 'deer') in Quest mode.
        """
        d_cls = detected_class.lower().strip()
        for animal in self.quest_animals:
            if d_cls == animal["animal_id"].lower() or d_cls == animal.get("english_name", "").lower():
                return animal["animal_id"]
            classes = [c.lower().strip() for c in animal.get("detection_classes", [])]
            if d_cls in classes:
                return animal["animal_id"]
        return None

    def matches_quest_target(self, detected_class: str, target_animal_id: str) -> bool:
        """Check if detected class matches the active quest target animal."""
        target = self.get_quest_animal(target_animal_id)
        if not target:
            return False

        d_cls = detected_class.lower().strip()
        # Direct match with animal_id or english_name
        if d_cls == target["animal_id"].lower() or d_cls == target.get("english_name", "").lower():
            return True

        # Match with detection_classes mapping
        classes = [c.lower() for c in target.get("detection_classes", [])]
        return d_cls in classes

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
