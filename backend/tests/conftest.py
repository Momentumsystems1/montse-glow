import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://ona-piel-studio--3u3sp8p6.preview.emergentagent.com").rstrip("/")

ADMIN_EMAIL = "admin@montsejimenez.com"
ADMIN_PASSWORD = "Montse2026!"
CLIENT_EMAIL = "laura@test.com"
CLIENT_PASSWORD = "Laura2026!"


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(api, email, pw):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()


@pytest.fixture(scope="session")
def client_auth(api):
    return _login(api, CLIENT_EMAIL, CLIENT_PASSWORD)


@pytest.fixture(scope="session")
def admin_auth(api):
    return _login(api, ADMIN_EMAIL, ADMIN_PASSWORD)


@pytest.fixture(scope="session")
def client_headers(client_auth):
    return {"Authorization": f"Bearer {client_auth['token']}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def admin_headers(admin_auth):
    return {"Authorization": f"Bearer {admin_auth['token']}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL
