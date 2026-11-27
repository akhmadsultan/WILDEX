import io
import cv2
import numpy as np


def test_detect_valid_image(client):
    # Create a synthetic image
    img = np.zeros((480, 640, 3), dtype=np.uint8)
    # Add some color shapes
    cv2.rectangle(img, (50, 50), (250, 250), (255, 255, 255), -1)
    _, encoded = cv2.imencode(".jpg", img)
    img_bytes = encoded.tobytes()

    response = client.post(
        "/api/detect",
        files={"file": ("test.jpg", io.BytesIO(img_bytes), "image/jpeg")},
        params={"conf": 0.25}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "detections" in data
    assert "image_width" in data
    assert data["image_width"] == 640
    assert data["image_height"] == 480
    assert "inference_time_ms" in data
    assert data["inference_time_ms"] >= 0


def test_detect_empty_file(client):
    response = client.post(
        "/api/detect",
        files={"file": ("empty.jpg", io.BytesIO(b""), "image/jpeg")}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False
    assert "error" in data


def test_detect_invalid_image_data(client):
    corrupted_data = b"This is not a real image binary string at all."
    response = client.post(
        "/api/detect",
        files={"file": ("corrupt.jpg", io.BytesIO(corrupted_data), "image/jpeg")}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False
    assert "InvalidImageException" in data["error"]


def test_hierarchical_duplicate_suppression():
    from app.services.detection_service import suppress_hierarchical_duplicates, compute_iou
    from app.schemas import DetectionItem, BoundingBox

    # Box overlapping heavily
    box_generic = BoundingBox(x1=100, y1=100, x2=200, y2=200)
    box_specific = BoundingBox(x1=105, y1=102, x2=198, y2=199)

    assert compute_iou(box_generic, box_specific) > 0.85

    item_bird = DetectionItem(
        class_id=14,
        class_name="bird",
        display_name="Burung",
        category="animal",
        confidence=0.65,
        bbox=box_generic
    )
    item_pigeon = DetectionItem(
        class_id=85,
        class_name="pigeon",
        display_name="Merpati",
        category="animal",
        confidence=0.72,
        bbox=box_specific
    )

    # When both are present on the same overlapping area, generic 'bird' must be suppressed in favor of 'pigeon'
    filtered = suppress_hierarchical_duplicates([item_bird, item_pigeon])
    assert len(filtered) == 1
    assert filtered[0].class_name == "pigeon"

    # Test reverse order input
    filtered_rev = suppress_hierarchical_duplicates([item_pigeon, item_bird])
    assert len(filtered_rev) == 1
    assert filtered_rev[0].class_name == "pigeon"

