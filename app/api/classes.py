from fastapi import APIRouter
from typing import Dict, Any, List
from collections import Counter

from app.model_manager import model_manager
from app.repositories.content_repository import content_repository

router = APIRouter(tags=["Classes"])


@router.get("/classes", summary="Get all supported detection classes and their category mappings")
def get_supported_classes() -> Dict[str, Any]:
    classes_list = []
    category_counts = Counter()

    for cls_id, cls_name in model_manager.class_names.items():
        category = content_repository.get_category_for_class(cls_name)
        display_name = content_repository.get_display_name_for_class(cls_name)
        category_counts[category] += 1

        classes_list.append({
            "class_id": cls_id,
            "class_name": cls_name,
            "display_name": display_name,
            "category": category
        })

    # Sort by class_id
    classes_list.sort(key=lambda x: x["class_id"])

    return {
        "success": True,
        "total_classes": len(classes_list),
        "category_counts": dict(category_counts),
        "classes": classes_list
    }
