import pytest
from app.schemas import (
    BoundingBox,
    DetectionItem,
    DetectionResponse,
    QuestCheckRequest,
    QuestCompleteRequest,
    SessionCreateRequest,
    SessionSummaryRequest
)


def test_bounding_box_schema():
    bbox = BoundingBox(x1=10.5, y1=20.0, x2=150.2, y2=200.8)
    assert bbox.x1 == 10.5
    assert bbox.y2 == 200.8


def test_detection_item_schema():
    item = DetectionItem(
        class_id=14,
        class_name="bird",
        display_name="Burung",
        category="animal",
        confidence=0.88,
        bbox=BoundingBox(x1=10, y1=20, x2=100, y2=150)
    )
    assert item.class_name == "bird"
    assert item.category == "animal"
    assert item.confidence == 0.88


def test_detection_response_schema():
    resp = DetectionResponse(
        success=True,
        detections=[],
        count=0,
        animal_count=0,
        object_count=0,
        image_width=640,
        image_height=480,
        inference_time_ms=12.5,
        timestamp=1700000000.0
    )
    assert resp.success is True
    assert resp.count == 0
    assert resp.inference_time_ms == 12.5


def test_quest_schemas():
    check_req = QuestCheckRequest(
        quest_id="quest_desk_companion",
        detected_classes=["cup", "bottle"],
        confidences={"cup": 0.82}
    )
    assert check_req.quest_id == "quest_desk_companion"
    assert "cup" in check_req.detected_classes

    complete_req = QuestCompleteRequest(
        quest_id="quest_desk_companion",
        completion_token="token_abc_123"
    )
    assert complete_req.completion_token == "token_abc_123"
