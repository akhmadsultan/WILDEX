import uuid


def test_get_quests(client):
    response = client.get("/api/quests")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 8
    quest_ids = [q["id"] for q in data]
    assert "quest_desk_companion" in quest_ids
    assert "quest_feline_friend" in quest_ids


def test_quest_check_single_target_success(client):
    payload = {
        "quest_id": "quest_desk_companion",  # target: ["cup"]
        "detected_classes": ["cup", "person"],
        "confidences": {"cup": 0.75}
    }
    response = client.post("/api/quests/check", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["quest_id"] == "quest_desk_companion"
    assert data["matched"] is True
    assert data["completed"] is True
    assert "cup" in data["matched_targets"]
    assert data["reward_points"] > 0


def test_quest_check_mismatch_failure(client):
    payload = {
        "quest_id": "quest_desk_companion",  # target: ["cup"]
        "detected_classes": ["backpack", "umbrella"],
        "confidences": {}
    }
    response = client.post("/api/quests/check", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["matched"] is False
    assert data["completed"] is False
    assert len(data["matched_targets"]) == 0
    assert "cup" in data["remaining_targets"]
    assert data["reward_points"] == 0


def test_quest_check_multi_target(client):
    # quest_dual_gadgets target: ["laptop", "cell phone"]
    partial_payload = {
        "quest_id": "quest_dual_gadgets",
        "detected_classes": ["laptop"],
        "confidences": {"laptop": 0.8}
    }
    resp1 = client.post("/api/quests/check", json=partial_payload)
    assert resp1.status_code == 200
    data1 = resp1.json()
    assert data1["matched"] is True
    assert data1["completed"] is False
    assert "laptop" in data1["matched_targets"]
    assert "cell phone" in data1["remaining_targets"]

    full_payload = {
        "quest_id": "quest_dual_gadgets",
        "detected_classes": ["laptop", "cell phone", "chair"],
        "confidences": {"laptop": 0.85, "cell phone": 0.90}
    }
    resp2 = client.post("/api/quests/check", json=full_payload)
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["matched"] is True
    assert data2["completed"] is True
    assert len(data2["remaining_targets"]) == 0


def test_quest_completion_idempotency(client):
    quest_id = "quest_mobile_tech"
    token = f"test_token_{uuid.uuid4().hex}"

    payload = {
        "quest_id": quest_id,
        "completion_token": token
    }

    # First claim
    res1 = client.post(f"/api/quests/{quest_id}/complete", json=payload)
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["success"] is True
    assert data1["already_completed"] is False
    assert data1["points_awarded"] > 0

    # Second claim with identical token
    res2 = client.post(f"/api/quests/{quest_id}/complete", json=payload)
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["success"] is True
    assert data2["already_completed"] is True
    assert data2["points_awarded"] == 0  # No duplicate reward granted!


def test_quest_not_found(client):
    res = client.post(
        "/api/quests/check",
        json={"quest_id": "non_existent_quest_id", "detected_classes": []}
    )
    assert res.status_code == 404
    data = res.json()
    assert data["success"] is False
