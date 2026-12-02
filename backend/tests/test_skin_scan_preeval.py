# Skin pre-evaluation (face scan HUD data, interim cream, /auth/me pre-eval, admin validation)
import json, os, subprocess, time, uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
CREAM = "Crema Hidratante Hialurónica"


def login(email, pw):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture(scope="module")
def laura():
    return login("laura@test.com", "Laura2026!")


@pytest.fixture(scope="module")
def admin():
    return login("admin@montsejimenez.com", "Montse2026!")


@pytest.fixture(scope="module")
def laura_latest(laura):
    r = requests.get(f"{API}/skin-analysis/latest", headers=laura)
    assert r.status_code == 200
    return r.json()


# --- Face scan data for laura (seeded pending_review record) ---
class TestLatestScanData:
    def test_status_pending(self, laura_latest):
        assert laura_latest["status"] == "pending_review"

    def test_face_geometry(self, laura_latest):
        p = laura_latest["preliminary"]
        fb = p["face_box"]
        assert all(0 <= fb[k] <= 1 for k in "xywh")
        assert set(p["landmarks"]) == {"left_eye", "right_eye", "nose_tip", "mouth", "chin"}
        assert set(p["zones"]) == {"forehead", "left_cheek", "right_cheek", "chin", "left_undereye", "right_undereye", "neck"}
        assert p["image_size"]["w"] > 0 and p["image_size"]["h"] > 0

    def test_markers(self, laura_latest):
        m = laura_latest["preliminary"]["markers"]
        assert isinstance(m, list) and len(m) >= 1
        for x in m:
            assert 0 <= x["x"] <= 1 and 0 <= x["y"] <= 1 and x["category"] and x["label"]

    def test_pre_evaluation_and_focus(self, laura_latest):
        p = laura_latest["preliminary"]
        assert len(p["pre_evaluation"]) > 50
        assert isinstance(p["focus"], list) and 1 <= len(p["focus"]) <= 4

    def test_interim_cream(self, laura_latest):
        it = laura_latest["preliminary"]["interim"]
        assert it["product"]["name"] == CREAM and it["product"]["id"]
        assert "Montse" in it["advice"]

    def test_interim_product_exists(self, laura_latest):
        pid = laura_latest["preliminary"]["interim"]["product"]["id"]
        r = requests.get(f"{API}/products/{pid}")
        assert r.status_code == 200 and r.json()["name"] == CREAM


# --- /auth/me pre-evaluation ---
class TestAuthMePreEval:
    def test_me_pre_eval(self, laura, laura_latest):
        me = requests.get(f"{API}/auth/me", headers=laura).json()
        pe = me["skin_pre_evaluation"]
        assert pe["analysis_id"] == laura_latest["id"]
        assert pe["status"] == "pendiente_montse"
        assert pe["text"] and isinstance(pe["focus"], list)


# --- Admin validation guards ---
class TestAdminValidateGuards:
    def test_queue_contains_laura(self, admin, laura_latest):
        r = requests.get(f"{API}/admin/skin-analyses", headers=admin)
        assert r.status_code == 200
        assert laura_latest["id"] in [x["id"] for x in r.json()]

    def test_client_cannot_validate(self, laura, laura_latest):
        r = requests.post(f"{API}/admin/skin-analyses/{laura_latest['id']}/validate", headers=laura,
                          json={"skin_type": "mixta", "note": "TEST_ nota de prueba", "reviewed": True})
        assert r.status_code in (401, 403)

    def test_not_reviewed_422(self, admin, laura_latest):
        r = requests.post(f"{API}/admin/skin-analyses/{laura_latest['id']}/validate", headers=admin,
                          json={"skin_type": "mixta", "note": "TEST_ nota de prueba", "reviewed": False})
        assert r.status_code == 422

    def test_unknown_id_404(self, admin):
        r = requests.post(f"{API}/admin/skin-analyses/{uuid.uuid4()}/validate", headers=admin,
                          json={"skin_type": "mixta", "note": "TEST_ nota de prueba", "reviewed": True})
        assert r.status_code == 404


# --- Full validation flow on a TEST_ user (1 real LLM generation) ---
@pytest.fixture(scope="module")
def test_user():
    email = f"test_skin_{uuid.uuid4().hex[:8]}@example.com"
    r = requests.post(f"{API}/auth/register", json={"name": "TEST_Skin", "email": email, "password": "TestPass2026!",
                      "accepted_terms": True, "accepted_privacy": True, "adult_confirmed": True})
    assert r.status_code in (200, 201), r.text
    h = {"Authorization": f"Bearer {r.json()['token']}"}
    pol = requests.get(f"{API}/skin/privacy", headers=h).json()
    c = requests.post(f"{API}/skin/consents", headers=h, json={"version": pol["version"], "explicit_consent": True, "adult_and_own_photo": True})
    assert c.status_code in (200, 201), c.text
    out = subprocess.run(["python", "/app/backend/tests/skin_seed_for_user.py", email, "/tmp/face3.jpg"], capture_output=True, text=True, timeout=240, cwd="/app/backend")
    info = json.loads(out.stdout.strip().splitlines()[-1])
    yield {"h": h, "email": email, **info}


class TestValidationFlow:
    def test_generated_pending(self, test_user):
        assert test_user["status"] == "pending_review"
        me = requests.get(f"{API}/auth/me", headers=test_user["h"]).json()
        assert me["skin_pre_evaluation"]["status"] == "pendiente_montse"

    def test_validate_sets_revisada(self, test_user, admin):
        r = requests.post(f"{API}/admin/skin-analyses/{test_user['analysis_id']}/validate", headers=admin,
                          json={"skin_type": "mixta", "concerns": [], "sensitivity": "media", "note": "TEST_ nota de Montse validada", "reviewed": True})
        assert r.status_code == 200, r.text
        me = requests.get(f"{API}/auth/me", headers=test_user["h"]).json()
        assert me["skin_pre_evaluation"]["status"] == "revisada_montse"
        assert me.get("skin_validated") is True
        lat = requests.get(f"{API}/skin-analysis/latest", headers=test_user["h"]).json()
        assert lat["status"] == "validated" and lat["final"]["skin_type"] == "mixta"
        assert lat["preliminary"]["interim"] is None
