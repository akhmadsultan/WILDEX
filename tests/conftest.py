import os
import pytest
from fastapi.testclient import TestClient

# Keep automated tests isolated on local SQLite even when .env defines DATABASE_URL
os.environ["DATABASE_URL"] = ""

from main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client
