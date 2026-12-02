def test_get_quest_targets(client):
    response = client.get("/api/quest-adventure/targets")
    assert response.status_code == 200
    targets = response.json()
    assert len(targets) == 8
    assert targets[0]["animal_id"] == "deer"
    assert targets[0]["order"] == 1
    assert targets[4]["animal_id"] == "goose"
    assert targets[4]["order"] == 5
    assert targets[5]["animal_id"] == "duck"
    assert targets[5]["order"] == 6
    assert targets[6]["animal_id"] == "pigeon"
    assert targets[6]["order"] == 7
    assert targets[7]["animal_id"] == "chicken"
    assert targets[7]["order"] == 8


import uuid

def test_quest_adventure_flow(client):
    uname = f"Explorer_{uuid.uuid4().hex[:6]}"
    # 1. Start Quest
    start_resp = client.post("/api/quest-adventure/start", json={
        "username": uname,
        "avatar": "explorer_owl"
    })
    assert start_resp.status_code == 200
    data = start_resp.json()
    assert data["success"] is True
    session_id = data["session_id"]
    player_id = data["player_id"]
    assert data["current_animal_index"] == 0
    assert data["target_animal"]["animal_id"] == "deer"

    # 2. Try validating with wrong animal
    val_wrong = client.post("/api/quest-adventure/validate", json={
        "session_id": session_id,
        "player_id": player_id,
        "animal_id": "deer",
        "detected_classes": ["cup", "bottle"]
    })
    assert val_wrong.status_code == 200
    wrong_data = val_wrong.json()
    assert wrong_data["validated"] is False
    assert "Belum tepat" in wrong_data["feedback_message"]

    # 3. Validate with correct animal (deer) + confidence fail-closed contract
    # 3a. Conf rendah (0.30 < 0.45) harus ditolak — simulasi towel/bantal.
    val_low = client.post("/api/quest-adventure/validate", json={
        "session_id": session_id,
        "player_id": player_id,
        "animal_id": "deer",
        "detected_classes": ["deer"],
        "confidences": {"deer": 0.30}
    })
    assert val_low.status_code == 200
    low_data = val_low.json()
    assert low_data["validated"] is False

    # 3b. Tanpa confidences sama sekali juga ditolak (fail-closed).
    val_no_conf = client.post("/api/quest-adventure/validate", json={
        "session_id": session_id,
        "player_id": player_id,
        "animal_id": "deer",
        "detected_classes": ["deer"]
    })
    assert val_no_conf.status_code == 200
    no_conf_data = val_no_conf.json()
    assert no_conf_data["validated"] is False

    # 3c. Conf cukup (0.62) harus lolos.
    val_correct = client.post("/api/quest-adventure/validate", json={
        "session_id": session_id,
        "player_id": player_id,
        "animal_id": "deer",
        "detected_classes": ["deer"],
        "confidences": {"deer": 0.62}
    })
    assert val_correct.status_code == 200
    correct_data = val_correct.json()
    assert correct_data["validated"] is True
    assert correct_data["xp_awarded"] == 100
    assert correct_data["next_animal_index"] == 1
    assert correct_data["discovery_card"]["common_name"] == "Rusa"

    # 4. Check player profile updated with XP
    profile_resp = client.get(f"/api/players/{player_id}")
    assert profile_resp.status_code == 200
    assert profile_resp.json()["total_xp"] == 100


def test_leaderboard_endpoints(client):
    fastest_resp = client.get("/api/leaderboard/fastest")
    assert fastest_resp.status_code == 200
    assert isinstance(fastest_resp.json(), list)

    xp_resp = client.get("/api/leaderboard/xp")
    assert xp_resp.status_code == 200
    assert isinstance(xp_resp.json(), list)


def test_all_eight_quest_animals_matching(client):
    from app.repositories.content_repository import content_repository
    targets = content_repository.get_quest_animals()
    assert len(targets) == 8

    # Verify each animal matches its expected detection classes
    expected_matches = {
        "deer": ["deer", "rusa"],
        "spotted_deer": ["spotted deer", "chital", "axis deer"],
        "peacock": ["peacock", "green peacock", "white peacock", "merak"],
        "iguana": ["iguana", "green iguana"],
        "goose": ["goose", "swan", "angsa", "angsa putih"],
        "duck": ["duck", "mallard", "bebek"],
        "pigeon": ["pigeon", "dove", "merpati", "burung dara"],
        "chicken": ["chicken", "rooster", "hen", "ayam", "ayam jago", "ayam betina"],
    }

    for animal_id, test_classes in expected_matches.items():
        for test_cls in test_classes:
            assert content_repository.matches_quest_target(test_cls, animal_id) is True, f"Failed for {animal_id} with {test_cls}"


def test_generic_classes_no_longer_match_any_quest_animal(client):
    """Kelas generik legacy YOLO-World tidak boleh secara diam-diam memicu quest apa pun
    (kelas lama: towel/bantal memicu iguana melalui lizard/cat/bird, cow/horse/sheep memicu rusa, dll.)."""
    from app.repositories.content_repository import content_repository

    generic_classes = [
        "cat", "bird", "lizard", "green lizard", "common iguana", "iguana lizard", "reptile",
        "sheep", "horse", "cow", "person", "robot",
    ]
    animals = content_repository.get_quest_animals()
    for animal in animals:
        animal_id = animal["animal_id"]
        for g_cls in generic_classes:
            assert content_repository.matches_quest_target(g_cls, animal_id) is False, (
                f"Genuine match generic class horse: {g_cls} -> {animal_id}"
            )


def test_validate_low_confidence_rejected_fail_closed(client):
    uname = f"Explorer_{uuid.uuid4().hex[:6]}"
    start_resp = client.post("/api/quest-adventure/start", json={"username": uname})
    data = start_resp.json()
    session_id = data["session_id"]
    player_id = data["player_id"]
    target_id = data["target_animal"]["animal_id"]

    # Deteksi benar tetapi confidence sangat rendah (couldn't be non-iguana pattern).
    for low_conf in (0.0, 0.10, 0.25, 0.44):
        resp = client.post("/api/quest-adventure/validate", json={
            "session_id": session_id,
            "player_id": player_id,
            "animal_id": target_id,
            "detected_classes": [target_id],
            "confidences": {target_id: low_conf},
        })
        assert resp.status_code == 200
        body = resp.json()
        assert body["validated"] is False, f"low conf {low_conf} must not validate"
        assert body["xp_awarded"] == 0

    # Boundary: tepat 0.55 lolos (rule: conf >= threshold), di bawahnya ditolak.
    accept = client.post("/api/quest-adventure/validate", json={
        "session_id": session_id,
        "player_id": player_id,
        "animal_id": target_id,
        "detected_classes": [target_id],
        "confidences": {target_id: 0.55},
    })
    assert accept.json()["validated"] is True


def test_check_quest_missing_confidences_fail_closed(client):
    """Legacy /quests/check: tanpa confidences, quest tidak boleh dianggap selesai."""
    from app.schemas import QuestItem
    resp = client.post("/api/quests/check", json={
        "quest_id": "quest_desk_companion",
        "detected_classes": ["cup"],
        "confidences": {},
    })
    assert resp.status_code == 200
    body = resp.json()
    assert body["matched"] is False
    assert body["completed"] is False
    assert body["reward_points"] == 0

    resp2 = client.post("/api/quests/check", json={
        "quest_id": "quest_desk_companion",
        "detected_classes": ["cup"],
    })
    assert resp2.status_code == 200
    body2 = resp2.json()
    assert body2["matched"] is False
    assert body2["completed"] is False

    # Dengan confidence memadai tetap lulus.
    resp3 = client.post("/api/quests/check", json={
        "quest_id": "quest_desk_companion",
        "detected_classes": ["cup"],
        "confidences": {"cup": 0.60},
    })
    assert resp3.json()["completed"] is True


def test_change_target_no_spoiler_and_partial_leaderboard(client):
    uname = f"Partial_{uuid.uuid4().hex[:6]}"
    start_resp = client.post("/api/quest-adventure/start", json={"username": uname})
    assert start_resp.status_code == 200
    data = start_resp.json()
    session_id = data["session_id"]
    player_id = data["player_id"]

    # Skip target must NOT spoil the new animal's common_name in message
    skip_resp = client.post(
        "/api/quest-adventure/change-target",
        json={"session_id": session_id, "player_id": player_id},
    )
    assert skip_resp.status_code == 200
    skip_data = skip_resp.json()
    new_target = skip_data["target_animal"]
    assert new_target["common_name"].lower() not in skip_data["message"].lower()

    # Validate 1 animal only (incomplete 1/8 session)
    val_resp = client.post(
        "/api/quest-adventure/validate",
        json={
            "session_id": session_id,
            "player_id": player_id,
            "animal_id": new_target["animal_id"],
            "detected_classes": [new_target["animal_id"]],
            "confidences": {new_target["animal_id"]: 0.85},
        },
    )
    assert val_resp.status_code == 200
    assert val_resp.json()["validated"] is True

    # Incomplete session must appear in leaderboard with completed_count=1
    match = None
    for page_offset in range(0, 500, 100):
        lb_resp = client.get(f"/api/leaderboard/fastest?limit=100&offset={page_offset}")
        assert lb_resp.status_code == 200
        rows = lb_resp.json()
        match = next((r for r in rows if r["player_id"] == player_id), None)
        if match is not None or len(rows) < 100:
            break
    assert match is not None
    assert match["completed_count"] == 1
    assert match["total_animals"] == 8
    assert match["completion_time_seconds"] >= 1.0


