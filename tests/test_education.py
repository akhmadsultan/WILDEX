def test_get_animals_encyclopedia(client):
    response = client.get("/api/animals")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 10
    names = [a["class_name"] for a in data]
    assert "bird" in names
    assert "cat" in names
    assert "dog" in names
    assert "elephant" in names


def test_get_objects_list(client):
    response = client.get("/api/objects")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 70
    names = [o["class_name"] for o in data]
    assert "laptop" in names
    assert "bottle" in names
    assert "chair" in names


def test_get_animal_education_card(client):
    response = client.get("/api/education/cat")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "animal"
    assert data["has_dedicated_content"] is True
    details = data["data"]
    assert details["display_name"] == "Kucing"
    assert details["scientific_name"] == "Felis catus"
    assert "habitat" in details
    assert "diet" in details
    assert len(details["educational_facts"]) >= 3


def test_get_object_education_card(client):
    response = client.get("/api/education/laptop")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "object"
    assert data["has_dedicated_content"] is True
    details = data["data"]
    assert details["display_name"] == "Laptop"
    assert details["category"] == "electronic"


def test_get_fallback_education_card(client):
    response = client.get("/api/education/unmapped_alien_object")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "general"
    assert data["has_dedicated_content"] is False


def test_get_all_classes(client):
    response = client.get("/api/classes")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["total_classes"] >= 80
    assert "animal" in data["category_counts"]
    assert data["category_counts"]["animal"] >= 10
