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
