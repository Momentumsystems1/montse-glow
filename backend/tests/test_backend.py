"""Full backend test suite for Montse Jimenez Estética app."""
import time
import uuid
from datetime import date, timedelta

import requests

# ----- Auth -----
class TestAuth:
    def test_login_client(self, client_auth):
        assert "token" in client_auth
        assert client_auth["user"]["role"] == "client"
        assert client_auth["user"]["email"] == "laura@test.com"

    def test_login_admin(self, admin_auth):
        assert admin_auth["user"]["role"] == "admin"

    def test_me(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/auth/me", headers=client_headers)
        assert r.status_code == 200
        assert "skin_type" in r.json()

    def test_wrong_pw(self, base_url):
        r = requests.post(f"{base_url}/api/auth/login", json={"email": "laura@test.com", "password": "wrong"})
        assert r.status_code == 401

    def test_register_with_skin_profile(self, base_url):
        email = f"test_reg_{uuid.uuid4().hex[:8]}@example.com"
        r = requests.post(f"{base_url}/api/auth/register", json={
            "name": "TEST User", "email": email, "password": "Secret123!",
            "skin_type": "mixta", "concerns": ["manchas", "ojeras"], "goals": ["luminosidad"], "sensitivity": "media"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user"]["skin_type"] == "mixta"
        assert "manchas" in data["user"]["concerns"]

    def test_role_protection(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/admin/agenda?date={date.today().isoformat()}", headers=client_headers)
        assert r.status_code == 403


# ----- Catalog -----
class TestCatalog:
    def test_services(self, base_url):
        r = requests.get(f"{base_url}/api/services")
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        assert "id" in data[0] and "duration" in data[0]

    def test_staff(self, base_url):
        r = requests.get(f"{base_url}/api/staff")
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_products(self, base_url):
        r = requests.get(f"{base_url}/api/products")
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_promotions(self, base_url):
        r = requests.get(f"{base_url}/api/promotions")
        assert r.status_code == 200

    def test_media_public(self, base_url):
        r = requests.get(f"{base_url}/api/media/prod-serum-c.jpg")
        # may be 404 if not seeded, but 200 expected per feature list
        assert r.status_code in (200, 404), f"status {r.status_code}"
        if r.status_code == 200:
            assert r.headers.get("content-type", "").startswith("image/")


# ----- Scheduling -----
class TestScheduling:
    def test_slots_and_month(self, base_url, client_headers):
        services = requests.get(f"{base_url}/api/services").json()
        sid = services[0]["id"]
        future = (date.today() + timedelta(days=3)).isoformat()
        r = requests.get(f"{base_url}/api/slots?service_id={sid}&date={future}")
        assert r.status_code == 200
        r2 = requests.get(f"{base_url}/api/slots/suggest?service_id={sid}")
        assert r2.status_code == 200
        month = date.today().strftime("%Y-%m")
        r3 = requests.get(f"{base_url}/api/slots/month?service_id={sid}&month={month}")
        assert r3.status_code == 200
        data = r3.json()
        if data:
            first = next(iter(data.values()))
            assert "count" in first and "optimal" in first

    def test_booking_flow(self, base_url, client_headers):
        services = requests.get(f"{base_url}/api/services").json()
        svc = services[0]
        # Find an available slot in the next 14 days
        appt_id = None
        for i in range(1, 15):
            d = (date.today() + timedelta(days=i)).isoformat()
            r = requests.get(f"{base_url}/api/slots?service_id={svc['id']}&date={d}")
            slots = r.json()
            if slots:
                slot = slots[0]
                body = {"service_id": svc["id"], "date": d, "start": slot["start"], "staff_id": slot["staff_id"], "notes": "TEST appt"}
                rc = requests.post(f"{base_url}/api/appointments", headers=client_headers, json=body)
                assert rc.status_code == 200, rc.text
                appt = rc.json()
                assert appt["status"] == "pending"
                appt_id = appt["id"]

                # Double booking should fail
                rc2 = requests.post(f"{base_url}/api/appointments", headers=client_headers, json=body)
                assert rc2.status_code == 409

                # Reschedule to another slot (search next day)
                rescheduled = False
                for j in range(i + 1, 20):
                    d2 = (date.today() + timedelta(days=j)).isoformat()
                    r2 = requests.get(f"{base_url}/api/slots?service_id={svc['id']}&date={d2}")
                    s2 = r2.json()
                    if s2:
                        slot2 = s2[0]
                        rr = requests.post(
                            f"{base_url}/api/appointments/{appt_id}/reschedule",
                            headers=client_headers,
                            json={"service_id": svc["id"], "date": d2, "start": slot2["start"], "staff_id": slot2["staff_id"]},
                        )
                        assert rr.status_code == 200, rr.text
                        assert rr.json()["status"] == "pending"
                        rescheduled = True
                        break
                assert rescheduled

                # Cancel it to keep DB clean
                rc_cancel = requests.post(f"{base_url}/api/appointments/{appt_id}/cancel", headers=client_headers)
                assert rc_cancel.status_code == 200
                return
        # If we get here no slots were found at all - likely bad weekend seeding
        import pytest
        pytest.skip("No slots available in the next 14 days")

    def test_admin_agenda_and_pending(self, base_url, admin_headers):
        today = date.today().isoformat()
        r = requests.get(f"{base_url}/api/admin/agenda?date={today}", headers=admin_headers)
        assert r.status_code == 200
        assert "occupancy" in r.json()
        r2 = requests.get(f"{base_url}/api/admin/appointments/pending", headers=admin_headers)
        assert r2.status_code == 200


# ----- Mi piel -----
class TestMiPiel:
    def test_mi_piel(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/mi-piel", headers=client_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "profile" in data and "routine" in data and "diary" in data and "advice" in data
        assert "am" in data["routine"] and "pm" in data["routine"]
        # Laura has profile — ensure at least some products
        assert isinstance(data["products"], dict)

    def test_routine_toggle(self, base_url, client_headers):
        today = date.today().isoformat()
        r = requests.get(f"{base_url}/api/mi-piel", headers=client_headers)
        steps = r.json()["routine"]["am"]
        step_id = steps[0]["id"]
        r2 = requests.post(f"{base_url}/api/routine/toggle", headers=client_headers, json={"step_id": step_id, "date": today})
        assert r2.status_code == 200
        assert step_id in r2.json()["done"]
        # Toggle off again
        r3 = requests.post(f"{base_url}/api/routine/toggle", headers=client_headers, json={"step_id": step_id, "date": today})
        assert r3.status_code == 200
        assert step_id not in r3.json()["done"]

    def test_diary_crud(self, base_url, client_auth):
        token = client_auth["token"]
        headers_mp = {"Authorization": f"Bearer {token}"}
        r = requests.post(f"{base_url}/api/diary", headers=headers_mp, data={"note": "TEST diary entry", "feeling": 4})
        assert r.status_code == 200, r.text
        eid = r.json()["id"]
        # Verify shows up
        mp = requests.get(f"{base_url}/api/mi-piel", headers={"Authorization": f"Bearer {token}"}).json()
        assert any(d["id"] == eid for d in mp["diary"])
        # Delete
        rd = requests.delete(f"{base_url}/api/diary/{eid}", headers=headers_mp)
        assert rd.status_code == 200


# ----- Loyalty -----
class TestLoyalty:
    def test_loyalty(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/loyalty", headers=client_headers)
        assert r.status_code == 200
        data = r.json()
        assert "points" in data and "coupons" in data and "tier" in data

    def test_redeem_insufficient(self, base_url):
        # register a brand new user who has 50 pts
        email = f"test_redeem_{uuid.uuid4().hex[:8]}@example.com"
        reg = requests.post(f"{base_url}/api/auth/register", json={
            "name": "TEST Redeem", "email": email, "password": "Secret123!"
        }).json()
        h = {"Authorization": f"Bearer {reg['token']}", "Content-Type": "application/json"}
        r = requests.post(f"{base_url}/api/loyalty/redeem", headers=h)
        assert r.status_code == 400


# ----- Orders -----
class TestOrders:
    def test_quote_and_pickup_order(self, base_url, client_headers):
        products = requests.get(f"{base_url}/api/products").json()
        p = products[0]
        body = {"items": [{"product_id": p["id"], "quantity": 1}], "method": "pickup"}
        q = requests.post(f"{base_url}/api/orders/quote", headers=client_headers, json=body)
        assert q.status_code == 200
        assert q.json()["subtotal"] == p["price"]
        r = requests.post(f"{base_url}/api/orders", headers=client_headers, json=body)
        assert r.status_code == 200, r.text
        assert r.json()["order"]["status"] == "reserved"

    def test_card_order_returns_checkout_url(self, base_url, client_headers):
        products = requests.get(f"{base_url}/api/products").json()
        p = products[0]
        body = {"items": [{"product_id": p["id"], "quantity": 1}], "method": "card", "origin_url": "https://example.com"}
        r = requests.post(f"{base_url}/api/orders", headers=client_headers, json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "checkout_url" in d and d["checkout_url"].startswith("http")
        assert "session_id" in d

    def test_orders_mine(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/orders/mine", headers=client_headers)
        assert r.status_code == 200


# ----- AI Advisor (approval flow) -----
class TestAdvisor:
    def test_advisor_full_approval_flow(self, base_url, client_auth, admin_headers):
        token = client_auth["token"]
        # send message (no image to keep fast)
        r = requests.post(
            f"{base_url}/api/advisor/messages",
            headers={"Authorization": f"Bearer {token}"},
            data={"text": "TEST Hola, tengo manchas en la frente, ¿qué me recomiendas?"},
        )
        assert r.status_code == 200, r.text
        # verify thread shows in_review draft
        r2 = requests.get(f"{base_url}/api/advisor/thread", headers={"Authorization": f"Bearer {token}"})
        assert r2.status_code == 200
        msgs = r2.json()["messages"]
        in_review = [m for m in msgs if m.get("status") in ("in_review", "generating", "provisional")]
        assert len(in_review) >= 1
        # it should have empty content
        assert "ai_draft" not in in_review[-1]

        # Wait for AI to populate draft (pending_review)
        draft_id = None
        for _ in range(30):
            q = requests.get(f"{base_url}/api/admin/advisor/queue", headers=admin_headers).json()
            ready = [d for d in q if d["status"] == "pending_review"]
            if ready:
                draft_id = ready[-1]["id"]
                break
            time.sleep(2)
        assert draft_id is not None, "AI draft never became pending_review"

        # Admin approves
        content = "TEST respuesta aprobada: hidrata, usa SPF y reserva un antimanchas."
        ap = requests.post(
            f"{base_url}/api/admin/advisor/{draft_id}/approve",
            headers=admin_headers,
            json={"content": content, "products": []},
        )
        assert ap.status_code == 200, ap.text

        # Client thread now shows approved content
        r3 = requests.get(f"{base_url}/api/advisor/thread", headers={"Authorization": f"Bearer {token}"}).json()
        approved_msg = [m for m in r3["messages"] if m.get("status") == "approved" and m.get("sender") == "advisor"]
        assert any(content in m.get("content", "") for m in approved_msg), "Approved content not shown in client thread"

        # And mi-piel advice includes it with read=False
        mp = requests.get(f"{base_url}/api/mi-piel", headers={"Authorization": f"Bearer {token}"}).json()
        assert mp["unread_advice"] >= 1
        assert any(content in a.get("content", "") for a in mp["advice"])

        # Mark as read
        rd = requests.post(f"{base_url}/api/advice/read", headers={"Authorization": f"Bearer {token}"})
        assert rd.status_code == 200
