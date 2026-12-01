"""Tests for new admin_extras endpoints: clients, professional, services/detail, products, hours, scan review."""
import os
import time
from datetime import datetime, timedelta

import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://ona-piel-studio--3u3sp8p6.preview.emergentagent.com").rstrip("/")

ADMIN_EMAIL = "admin@montsejimenez.com"
ADMIN_PASSWORD = "Montse2026!"
CLIENT_EMAIL = "laura@test.com"
CLIENT_PASSWORD = "Laura2026!"


@pytest.fixture(scope="module")
def admin_headers():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture(scope="module")
def client_headers():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": CLIENT_EMAIL, "password": CLIENT_PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


# ---------------- Clients ----------------
class TestAdminClients:
    def test_list_requires_admin(self, client_headers):
        r = requests.get(f"{BASE_URL}/api/admin/clients", headers=client_headers)
        assert r.status_code == 403

    def test_list_clients_ok(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        laura = next((c for c in data if c["email"] == CLIENT_EMAIL), None)
        assert laura is not None, "Laura not in client list"
        for key in ["id", "name", "email", "points", "tier", "treatments", "professional"]:
            assert key in laura
        assert "id" in laura["professional"] and "assigned" in laura["professional"]

    def test_client_detail(self, admin_headers):
        clients = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers).json()
        laura = next(c for c in clients if c["email"] == CLIENT_EMAIL)
        r = requests.get(f"{BASE_URL}/api/admin/clients/{laura['id']}", headers=admin_headers)
        assert r.status_code == 200, r.text
        d = r.json()
        for key in ["tier", "points", "appointments", "orders", "scans", "points_log", "professional", "staff", "spent", "treatments"]:
            assert key in d, f"missing {key}"
        assert isinstance(d["staff"], list) and len(d["staff"]) >= 1

    def test_client_detail_404(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/admin/clients/does-not-exist", headers=admin_headers)
        assert r.status_code == 404


# ---------------- Professional assignment ----------------
class TestProfessional:
    def test_set_and_clear_professional(self, admin_headers):
        clients = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers).json()
        laura = next(c for c in clients if c["email"] == CLIENT_EMAIL)
        # pick a pro id different from automatic
        detail = requests.get(f"{BASE_URL}/api/admin/clients/{laura['id']}", headers=admin_headers).json()
        pro_ids = [s["id"] for s in detail["staff"]]
        assert pro_ids
        pick = "raquel" if "raquel" in pro_ids else pro_ids[0]

        # Assign
        r = requests.put(f"{BASE_URL}/api/admin/clients/{laura['id']}/professional",
                         headers=admin_headers, json={"professional_id": pick})
        assert r.status_code == 200, r.text
        d = requests.get(f"{BASE_URL}/api/admin/clients/{laura['id']}", headers=admin_headers).json()
        assert d["professional"]["assigned"] is True
        assert d["professional"]["id"] == pick

        # Clear (back to auto)
        r = requests.put(f"{BASE_URL}/api/admin/clients/{laura['id']}/professional",
                         headers=admin_headers, json={"professional_id": None})
        assert r.status_code == 200
        d = requests.get(f"{BASE_URL}/api/admin/clients/{laura['id']}", headers=admin_headers).json()
        assert d["professional"]["assigned"] is False

    def test_invalid_pro_id(self, admin_headers):
        clients = requests.get(f"{BASE_URL}/api/admin/clients", headers=admin_headers).json()
        laura = next(c for c in clients if c["email"] == CLIENT_EMAIL)
        r = requests.put(f"{BASE_URL}/api/admin/clients/{laura['id']}/professional",
                         headers=admin_headers, json={"professional_id": "ghost"})
        assert r.status_code == 404

    def test_requires_admin(self, client_headers):
        r = requests.put(f"{BASE_URL}/api/admin/clients/x/professional", headers=client_headers,
                         json={"professional_id": None})
        assert r.status_code == 403


# ---------------- Services ----------------
class TestAdminServices:
    created_id = None

    def test_requires_admin(self, client_headers):
        assert requests.get(f"{BASE_URL}/api/admin/services", headers=client_headers).status_code == 403
        assert requests.post(f"{BASE_URL}/api/admin/services", headers=client_headers, json={}).status_code == 403

    def test_list(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/admin/services", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_create_update_and_hide(self, admin_headers):
        body = {"name": "TEST_Servicio Prueba", "category": "Faciales", "duration": 45, "price": 50.0,
                "description": "TEST", "repeat_days": None, "active": True}
        r = requests.post(f"{BASE_URL}/api/admin/services", headers=admin_headers, json=body)
        assert r.status_code == 200, r.text
        svc = r.json()
        TestAdminServices.created_id = svc["id"]
        assert svc["name"] == body["name"]

        # Update — hide it (active=False) so leftover won't be visible
        body["active"] = False
        body["name"] = "TEST_Servicio Prueba (oculto)"
        r = requests.put(f"{BASE_URL}/api/admin/services/{svc['id']}", headers=admin_headers, json=body)
        assert r.status_code == 200
        assert r.json()["active"] is False

        # Verify persisted
        all_svc = requests.get(f"{BASE_URL}/api/admin/services", headers=admin_headers).json()
        found = next((s for s in all_svc if s["id"] == svc["id"]), None)
        assert found is not None and found["active"] is False

    def test_invalid_category(self, admin_headers):
        r = requests.post(f"{BASE_URL}/api/admin/services", headers=admin_headers,
                          json={"name": "TEST_x", "category": "Invalid", "duration": 30, "price": 10})
        assert r.status_code == 400

    def test_approve_detail(self, admin_headers):
        # Use an existing real service to test the approval endpoint (idempotent)
        svcs = requests.get(f"{BASE_URL}/api/admin/services", headers=admin_headers).json()
        real = next((s for s in svcs if not s["name"].startswith("TEST_") and s.get("active")), None)
        assert real is not None
        body = {"intro": "intro de prueba", "for_whom": ["linea 1", "linea 2", ""],
                "benefits": ["b1"], "steps": ["s1"], "aftercare": ["a1"],
                "not_recommended": ["n1"], "frequency": "cada 4 semanas"}
        r = requests.put(f"{BASE_URL}/api/admin/services/{real['id']}/detail",
                         headers=admin_headers, json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["reviewed"] is True
        assert "linea 1" in d["for_whom"]
        # empty strings filtered
        assert "" not in d["for_whom"]

        # Verify client-facing endpoint reflects approval (no treatment-ona-note)
        pub = requests.get(f"{BASE_URL}/api/services/{real['id']}/detail").json()
        assert pub.get("detail", {}).get("reviewed") is True


# ---------------- Products ----------------
class TestAdminProducts:
    created_id = None

    def test_requires_admin(self, client_headers):
        assert requests.get(f"{BASE_URL}/api/admin/products", headers=client_headers).status_code == 403

    def test_list(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/admin/products", headers=admin_headers)
        assert r.status_code == 200

    def test_create_and_toggle(self, admin_headers):
        body = {"name": "TEST_Producto Prueba", "category": "Facial", "price": 29.9, "size": "50ml",
                "tagline": "TEST", "description": "TEST", "stock": 5}
        r = requests.post(f"{BASE_URL}/api/admin/products", headers=admin_headers, json=body)
        assert r.status_code == 200, r.text
        p = r.json()
        TestAdminProducts.created_id = p["id"]
        assert p["active"] is True

        # toggle active off (partial update via PUT)
        r = requests.put(f"{BASE_URL}/api/admin/products/{p['id']}",
                         headers=admin_headers, json={"active": False})
        assert r.status_code == 200, r.text

        # verify persisted
        all_p = requests.get(f"{BASE_URL}/api/admin/products", headers=admin_headers).json()
        found = next((x for x in all_p if x["id"] == p["id"]), None)
        assert found is not None and found["active"] is False


# ---------------- Scan review ----------------
class TestScanReview:
    def test_requires_admin(self, client_headers):
        r = requests.post(f"{BASE_URL}/api/admin/scans/nonexistent/review",
                          headers=client_headers, json={"note": "x"})
        assert r.status_code == 403

    def test_404(self, admin_headers):
        r = requests.post(f"{BASE_URL}/api/admin/scans/nonexistent/review",
                          headers=admin_headers, json={"note": "x"})
        assert r.status_code == 404


# ---------------- Hours ----------------
ORIGINAL_HOURS = {
    0: ("16:00", "20:00"),   # lunes
    1: ("10:00", "20:00"),   # martes
    2: ("10:00", "20:00"),
    3: ("10:00", "20:00"),
    4: ("10:00", "20:00"),
    5: ("09:00", "14:00"),   # sábado
    # 6 (domingo) cerrado
}


class TestAdminHours:
    def test_requires_admin(self, client_headers):
        assert requests.get(f"{BASE_URL}/api/admin/hours", headers=client_headers).status_code == 403

    def test_get_hours(self, admin_headers):
        r = requests.get(f"{BASE_URL}/api/admin/hours", headers=admin_headers)
        assert r.status_code == 200
        days = r.json()["days"]
        assert len(days) == 7

    def test_invalid_hours(self, admin_headers):
        # 25:00 invalid
        bad = {"days": [{"weekday": 0, "open": "25:00", "close": "20:00"}] +
               [{"weekday": i, "open": "10:00", "close": "20:00"} for i in range(1, 7)]}
        r = requests.put(f"{BASE_URL}/api/admin/hours", headers=admin_headers, json=bad)
        assert r.status_code == 400

    def test_close_day_affects_slots(self, admin_headers):
        # Pick a weekday in near future to close; use Tuesday
        # Compute next Tuesday date
        today = datetime.utcnow().date()
        # find next Tuesday (weekday=1) within next 7 days
        for i in range(1, 8):
            d = today + timedelta(days=i)
            if d.weekday() == 1:
                target = d
                break

        # Close Tuesday, keep others open per original
        payload_days = []
        for i in range(7):
            if i == 1:
                payload_days.append({"weekday": i, "open": None, "close": None})
            elif i in ORIGINAL_HOURS:
                payload_days.append({"weekday": i, "open": ORIGINAL_HOURS[i][0], "close": ORIGINAL_HOURS[i][1]})
            else:
                payload_days.append({"weekday": i, "open": None, "close": None})
        r = requests.put(f"{BASE_URL}/api/admin/hours", headers=admin_headers, json={"days": payload_days})
        assert r.status_code == 200, r.text

        # Get a service id to query slots
        svcs = requests.get(f"{BASE_URL}/api/services").json()
        if isinstance(svcs, dict):
            svc_list = svcs.get("items") or svcs.get("services") or []
        else:
            svc_list = svcs
        assert svc_list
        sid = svc_list[0]["id"]
        slots_r = requests.get(f"{BASE_URL}/api/slots", params={"service_id": sid, "date": target.isoformat()})
        assert slots_r.status_code == 200, slots_r.text
        slots_data = slots_r.json()
        slots = slots_data if isinstance(slots_data, list) else slots_data.get("slots", [])
        assert slots == [] or all(not s.get("available") for s in slots) or len(slots) == 0, \
            f"Expected no available slots on closed day: {slots_data}"

    def test_restore_original_hours(self, admin_headers):
        payload_days = []
        for i in range(7):
            if i in ORIGINAL_HOURS:
                payload_days.append({"weekday": i, "open": ORIGINAL_HOURS[i][0], "close": ORIGINAL_HOURS[i][1]})
            else:
                payload_days.append({"weekday": i, "open": None, "close": None})
        r = requests.put(f"{BASE_URL}/api/admin/hours", headers=admin_headers, json={"days": payload_days})
        assert r.status_code == 200
        got = r.json()["days"]
        # Spot check
        assert next(d for d in got if d["weekday"] == 0)["open"] == "16:00"
        assert next(d for d in got if d["weekday"] == 6)["open"] is None
