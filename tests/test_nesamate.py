from unittest.mock import MagicMock, patch


def test_nesamate_verify_success(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "nesamate_base_url", "https://nesamate.vercel.app")
    monkeypatch.setattr(settings, "nesamate_pos_key", "nesa-pos-3-secret-key")

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.content = b'{"valid": true}'
    mock_resp.json.return_value = {
        "valid": True,
        "visitor_id": 12,
        "post_id": 3,
        "display_name": "Dio",
        "email": "dio@gmail.com",
    }

    with patch("app.services.nesamate_service.httpx.Client") as mock_client_cls:
        mock_client = mock_client_cls.return_value.__enter__.return_value
        mock_client.post.return_value = mock_resp

        resp = client.post("/api/nesamate/verify", json={"token": "abc-123"})

    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is True
    assert data["visitor_id"] == 12
    assert data["post_id"] == 3
    assert data["display_name"] == "Dio"
    mock_client.post.assert_called_once_with(
        "https://nesamate.vercel.app/api/pos/verify",
        headers={"Content-Type": "application/json", "x-pos-key": "nesa-pos-3-secret-key"},
        json={"token": "abc-123"},
    )


def test_nesamate_event_success(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "nesamate_base_url", "https://nesamate.vercel.app")
    monkeypatch.setattr(settings, "nesamate_pos_key", "nesa-pos-3-secret-key")

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.text = '{"ok": true}'

    with patch("app.services.nesamate_service.httpx.Client") as mock_client_cls:
        mock_client = mock_client_cls.return_value.__enter__.return_value
        mock_client.post.return_value = mock_resp

        resp = client.post(
            "/api/nesamate/event",
            json={
                "visitor_id": 12,
                "event_type": "completed",
                "event_id": "wildex-12-completed",
                "score": 100,
                "duration_s": 120,
                "payload": {"satwa_ditemukan": 1},
            },
        )

    assert resp.status_code == 200
    data = resp.json()
    assert data["sent"] is True
    assert data["event_id"] == "wildex-12-completed"
    assert data["status_code"] == 200
    mock_client.post.assert_called_once_with(
        "https://nesamate.vercel.app/api/pos/event",
        headers={"Content-Type": "application/json", "x-pos-key": "nesa-pos-3-secret-key"},
        json={
            "visitor_id": 12,
            "event_id": "wildex-12-completed",
            "event_type": "completed",
            "score": 100,
            "duration_s": 120,
            "payload": {"satwa_ditemukan": 1},
        },
    )


def test_nesamate_unconfigured_fails_gracefully(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "nesamate_base_url", "")
    monkeypatch.setattr(settings, "nesamate_pos_key", "")

    verify_resp = client.post("/api/nesamate/verify", json={"token": "abc-123"})
    assert verify_resp.status_code == 200
    assert verify_resp.json()["valid"] is False

    event_resp = client.post(
        "/api/nesamate/event",
        json={"visitor_id": 12, "event_type": "started"},
    )
    assert event_resp.status_code == 200
    assert event_resp.json()["sent"] is False
