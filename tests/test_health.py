def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "model_loaded" in data
    assert data["model_loaded"] is True
    assert "version" in data


def test_system_info_endpoint(client):
    response = client.get("/api/system/info")
    assert response.status_code == 200
    data = response.json()
    assert data["app_name"] == "AI Wildlife Explorer"
    assert "model_device" in data
    assert data["num_classes"] == 80
    assert data["confidence_threshold"] > 0
    assert data["max_upload_size_mb"] >= 1
