def test_get_quest_animal_narration(client):
    response = client.get("/api/narration/iguana")
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/mpeg"
    assert len(response.content) > 10000


def test_get_nonexistent_animal_narration(client):
    response = client.get("/api/narration/alien_creature_xyz")
    assert response.status_code == 404
