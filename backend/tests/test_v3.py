"""V3 backend tests: scanner, skin pre-diagnosis, multi-visit, waitlist, plan, travel, notifications."""
import time
import uuid
from datetime import date, timedelta

import requests


# ----- Scanner -----
class TestScanner:
    def test_barcode_unknown(self, base_url, client_headers):
        r = requests.post(f"{base_url}/api/scan/barcode", headers=client_headers, json={"code": "00000000"})
        assert r.status_code == 404, r.text

    def test_barcode_validation(self, base_url, client_headers):
        r = requests.post(f"{base_url}/api/scan/barcode", headers=client_headers, json={"code": "abc"})
        assert r.status_code == 422

    def test_barcode_real_scan_and_list(self, base_url, client_headers):
        # Known product that OpenBeautyFacts has
        r = requests.post(f"{base_url}/api/scan/barcode", headers=client_headers,
                          json={"code": "3337875597197"}, timeout=90)
        assert r.status_code == 200, r.text
        s = r.json()
        assert "verdict" in s and s["verdict"] in ("apto", "precaucion", "no_recomendado")
        assert isinstance(s["ingredients"], list) and len(s["ingredients"]) > 0
        assert "id" in s
        sid = s["id"]
        # listing
        lst = requests.get(f"{base_url}/api/scans", headers=client_headers)
        assert lst.status_code == 200
        assert any(it["id"] == sid for it in lst.json())
        # detail
        det = requests.get(f"{base_url}/api/scans/{sid}", headers=client_headers)
        assert det.status_code == 200
        assert det.json()["id"] == sid

    def test_scan_cross_user_forbidden(self, base_url, client_headers, admin_headers):
        # Admin tries to read client's scan
        lst = requests.get(f"{base_url}/api/scans", headers=client_headers).json()
        if not lst:
            import pytest
            pytest.skip("No prior scans for client")
        sid = lst[0]["id"]
        # admin is a different user_id, should 404
        r = requests.get(f"{base_url}/api/scans/{sid}", headers=admin_headers)
        assert r.status_code == 404

    def test_ingredient_known(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/ingredients/niacinamide", headers=client_headers, timeout=90)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "for_you" in d and "level" in d["for_you"]
        assert d.get("known") is True
        assert "what_is" in d

    def test_ingredient_unknown(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/ingredients/xyzqwerty1234nope", headers=client_headers, timeout=90)
        assert r.status_code == 404


# ----- Skin Pre-diagnosis -----
class TestSkinAnalysis:
    def test_full_flow(self, base_url, client_auth, admin_headers):
        token = client_auth["token"]
        h = {"Authorization": f"Bearer {token}"}
        # Submit (no photo to be faster)
        import json as _json
        answers = {"tras_limpieza": "tirante", "poros": "visibles_zona_t", "reactividad": "a_veces",
                   "preocupaciones": ["manchas"], "edad": "30_40", "sol": "poco", "situacion": "estable"}
        r = requests.post(f"{base_url}/api/skin-analysis", headers=h,
                          data={"answers": _json.dumps(answers)})
        assert r.status_code == 200, r.text
        rec = r.json()
        assert rec["status"] in ("generating", "pending_review")
        aid = rec["id"]
        # Wait up to 60s for pending_review
        latest = None
        for _ in range(30):
            latest = requests.get(f"{base_url}/api/skin-analysis/latest", headers=h).json()
            if latest and latest["id"] == aid and latest["status"] == "pending_review":
                break
            time.sleep(2)
        assert latest and latest["status"] == "pending_review", f"Analysis did not reach pending_review: {latest}"

        # client cannot see admin endpoint
        forb = requests.get(f"{base_url}/api/admin/skin-analyses", headers=h)
        assert forb.status_code == 403

        # admin sees it and validates
        qa = requests.get(f"{base_url}/api/admin/skin-analyses", headers=admin_headers)
        assert qa.status_code == 200
        assert any(a["id"] == aid for a in qa.json())

        validate = requests.post(
            f"{base_url}/api/admin/skin-analyses/{aid}/validate",
            headers=admin_headers,
            json={"skin_type": "mixta", "concerns": ["manchas", "ojeras"], "sensitivity": "media", "note": "TEST validated"},
        )
        assert validate.status_code == 200, validate.text

        # Client user updated
        me = requests.get(f"{base_url}/api/auth/me", headers=h).json()
        assert me["skin_type"] == "mixta"
        assert me.get("skin_validated") is True
        # Notification created
        notifs = requests.get(f"{base_url}/api/notifications", headers=h).json()
        assert any("diagnóstico" in (n.get("title", "") + n.get("message", "")).lower() or n.get("kind") == "diagnostico" for n in notifs)

    def test_profile_update_resets_validation(self, base_url, client_auth):
        h = {"Authorization": f"Bearer {client_auth['token']}", "Content-Type": "application/json"}
        me = requests.get(f"{base_url}/api/auth/me", headers=h).json()
        cur = me.get("skin_type") or "mixta"
        other = "seca" if cur != "seca" else "grasa"
        r = requests.put(f"{base_url}/api/auth/me", headers=h, json={"skin_type": other})
        assert r.status_code == 200, r.text
        me2 = requests.get(f"{base_url}/api/auth/me", headers=h).json()
        assert me2["skin_type"] == other
        assert me2.get("skin_validated") is False
        # restore
        requests.put(f"{base_url}/api/auth/me", headers=h, json={"skin_type": cur})


# ----- Multi-service visit -----
class TestVisit:
    def test_visit_slots_and_month(self, base_url):
        services = requests.get(f"{base_url}/api/services").json()
        ids = f"{services[0]['id']},{services[1]['id']}"
        d = (date.today() + timedelta(days=2)).isoformat()
        r = requests.get(f"{base_url}/api/visit/slots?service_ids={ids}&date={d}")
        assert r.status_code == 200
        r2 = requests.get(f"{base_url}/api/visit/suggest?service_ids={ids}")
        assert r2.status_code == 200
        month = date.today().strftime("%Y-%m")
        r3 = requests.get(f"{base_url}/api/visit/month?service_ids={ids}&month={month}")
        assert r3.status_code == 200

    def test_multi_visit_create_and_consecutive(self, base_url, client_headers):
        services = requests.get(f"{base_url}/api/services").json()
        s1, s2 = services[0], services[1]
        ids = f"{s1['id']},{s2['id']}"
        created_ids = []
        for i in range(1, 20):
            d = (date.today() + timedelta(days=i)).isoformat()
            slots = requests.get(f"{base_url}/api/visit/slots?service_ids={ids}&date={d}").json()
            if not slots:
                continue
            slot = slots[0]
            r = requests.post(f"{base_url}/api/visit", headers=client_headers,
                              json={"service_ids": [s1["id"], s2["id"]], "date": d, "start": slot["start"], "notes": "TEST multi"})
            assert r.status_code == 200, r.text
            data = r.json()
            assert data["visit_id"]
            appts = data["appointments"]
            assert len(appts) == 2
            # Consecutive and same visit_id
            assert appts[0]["end"] == appts[1]["start"]
            assert appts[0]["visit_id"] == appts[1]["visit_id"]
            created_ids = [a["id"] for a in appts]

            # Double-booking fails
            dup = requests.post(f"{base_url}/api/visit", headers=client_headers,
                                json={"service_ids": [s1["id"], s2["id"]], "date": d, "start": slot["start"]})
            assert dup.status_code == 409

            # Cleanup
            for aid in created_ids:
                requests.post(f"{base_url}/api/appointments/{aid}/cancel", headers=client_headers)
            return
        import pytest
        pytest.skip("No multi-service slots available")


# ----- Waitlist -----
class TestWaitlist:
    def test_waitlist_crud_and_offer(self, base_url, client_headers):
        services = requests.get(f"{base_url}/api/services").json()
        sid = services[0]["id"]
        # Book an appt we'll cancel to trigger offer
        booked_id = None
        booked_date = None
        for i in range(1, 15):
            d = (date.today() + timedelta(days=i)).isoformat()
            slots = requests.get(f"{base_url}/api/slots?service_id={sid}&date={d}").json()
            if slots:
                sl = slots[0]
                r = requests.post(f"{base_url}/api/appointments", headers=client_headers,
                                  json={"service_id": sid, "date": d, "start": sl["start"], "staff_id": sl["staff_id"], "notes": "TEST wl trigger"})
                if r.status_code == 200:
                    booked_id = r.json()["id"]
                    booked_date = d
                    break
        if not booked_id:
            import pytest
            pytest.skip("No slot to trigger waitlist offer")

        # Join waitlist spanning that day
        wl = requests.post(f"{base_url}/api/waitlist", headers=client_headers,
                           json={"service_ids": [sid], "date_from": booked_date, "date_to": booked_date, "period": "any"})
        assert wl.status_code == 200, wl.text
        wid = wl.json()["id"]

        # List
        mine = requests.get(f"{base_url}/api/waitlist", headers=client_headers).json()
        assert any(w["id"] == wid for w in mine)

        # Cancel the appointment -> triggers check_waitlist (async)
        requests.post(f"{base_url}/api/appointments/{booked_id}/cancel", headers=client_headers)
        # Wait a few seconds for async notification
        got_offer = False
        for _ in range(8):
            time.sleep(1)
            mine2 = requests.get(f"{base_url}/api/waitlist", headers=client_headers).json()
            entry = next((w for w in mine2 if w["id"] == wid), None)
            if entry and entry.get("offer"):
                got_offer = True
                break
        # notification for waitlist
        notifs = requests.get(f"{base_url}/api/notifications", headers=client_headers).json()
        has_notif = any(n.get("kind") == "lista_espera" for n in notifs)
        # Delete
        d = requests.delete(f"{base_url}/api/waitlist/{wid}", headers=client_headers)
        assert d.status_code == 200
        assert got_offer or has_notif, "Waitlist offer or notification not generated"


# ----- Plan + ICS -----
class TestPlan:
    def test_plan_empty_or_list(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/plan", headers=client_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_ics_requires_token(self, base_url, client_headers, client_auth):
        # Get any appointment for this user via plan or create one quickly
        # Easiest: find upcoming appt through mi-piel-style query -> use /appointments is not defined; use /api/appointments/mine?
        # The test credentials laura@test.com has pending appointment per spec. Get it from admin agenda? Simpler: book a new one & use it
        services = requests.get(f"{base_url}/api/services").json()
        sid = services[0]["id"]
        aid = None
        for i in range(1, 15):
            d = (date.today() + timedelta(days=i)).isoformat()
            sl = requests.get(f"{base_url}/api/slots?service_id={sid}&date={d}").json()
            if sl:
                r = requests.post(f"{base_url}/api/appointments", headers=client_headers,
                                  json={"service_id": sid, "date": d, "start": sl[0]["start"], "staff_id": sl[0]["staff_id"], "notes": "TEST ics"})
                if r.status_code == 200:
                    aid = r.json()["id"]
                    break
        if not aid:
            import pytest
            pytest.skip("No slot for ICS test")

        # Bad token
        bad = requests.get(f"{base_url}/api/appointments/{aid}/ics?token=invalid")
        assert bad.status_code in (401, 403, 400)

        good = requests.get(f"{base_url}/api/appointments/{aid}/ics?token={client_auth['token']}")
        assert good.status_code == 200
        assert good.headers.get("content-type", "").startswith("text/calendar")
        assert "BEGIN:VCALENDAR" in good.text

        # Cleanup
        requests.post(f"{base_url}/api/appointments/{aid}/cancel", headers=client_headers)


# ----- Travel -----
class TestTravel:
    def test_travel_prefs_invalid_mode(self, base_url, client_headers):
        r = requests.put(f"{base_url}/api/travel/prefs", headers=client_headers,
                         json={"mode": "spaceship", "label": "Casa", "lat": 41.44, "lon": 2.17})
        assert r.status_code == 400

    def test_travel_prefs_latlon_and_get(self, base_url, client_headers):
        r = requests.put(f"{base_url}/api/travel/prefs", headers=client_headers,
                         json={"mode": "car", "label": "TEST Casa", "lat": 41.3851, "lon": 2.1734})
        assert r.status_code == 200, r.text
        prefs = r.json()["prefs"]
        assert prefs["mode"] == "car"
        g = requests.get(f"{base_url}/api/travel/prefs", headers=client_headers)
        assert g.status_code == 200
        assert "modes" in g.json() and "center" in g.json()

    def test_travel_appointment_modes(self, base_url, client_headers):
        # Ensure prefs set
        requests.put(f"{base_url}/api/travel/prefs", headers=client_headers,
                     json={"mode": "car", "label": "TEST Casa", "lat": 41.3851, "lon": 2.1734})
        # Create an appointment
        services = requests.get(f"{base_url}/api/services").json()
        sid = services[0]["id"]
        aid = None
        for i in range(1, 15):
            d = (date.today() + timedelta(days=i)).isoformat()
            sl = requests.get(f"{base_url}/api/slots?service_id={sid}&date={d}").json()
            if sl:
                r = requests.post(f"{base_url}/api/appointments", headers=client_headers,
                                  json={"service_id": sid, "date": d, "start": sl[0]["start"], "staff_id": sl[0]["staff_id"], "notes": "TEST travel"})
                if r.status_code == 200:
                    aid = r.json()["id"]
                    break
        if not aid:
            import pytest
            pytest.skip("No slot for travel test")

        got_any = False
        for mode in ("car", "bike", "foot"):
            requests.put(f"{base_url}/api/travel/prefs", headers=client_headers,
                         json={"mode": mode, "label": "TEST Casa", "lat": 41.3851, "lon": 2.1734})
            tr = requests.get(f"{base_url}/api/appointments/{aid}/travel", headers=client_headers, timeout=60)
            if tr.status_code != 200:
                continue
            p = tr.json()
            if not p.get("configured"):
                continue
            assert "leave_at" in p and "duration_min" in p
            assert "source" in p
            if mode == "car":
                assert isinstance(p.get("incidents"), list)
            got_any = True
        assert got_any, "Could not get travel plan for any mode"

        # Other user's appointment -> 404 (admin trying)
        # skip cross-user as admin has different headers; just ensure 404 on garbage id
        bad = requests.get(f"{base_url}/api/appointments/nonexistent-xyz/travel", headers=client_headers)
        assert bad.status_code == 404

        # Cleanup
        requests.post(f"{base_url}/api/appointments/{aid}/cancel", headers=client_headers)


# ----- Notifications -----
class TestNotifications:
    def test_list_and_read(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/notifications", headers=client_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        rd = requests.post(f"{base_url}/api/notifications/read", headers=client_headers)
        assert rd.status_code == 200

    def test_admin_approve_creates_notification(self, base_url, client_headers, admin_headers):
        # Create an appointment
        services = requests.get(f"{base_url}/api/services").json()
        sid = services[0]["id"]
        aid = None
        for i in range(1, 15):
            d = (date.today() + timedelta(days=i)).isoformat()
            sl = requests.get(f"{base_url}/api/slots?service_id={sid}&date={d}").json()
            if sl:
                r = requests.post(f"{base_url}/api/appointments", headers=client_headers,
                                  json={"service_id": sid, "date": d, "start": sl[0]["start"], "staff_id": sl[0]["staff_id"], "notes": "TEST notif"})
                if r.status_code == 200:
                    aid = r.json()["id"]
                    break
        if not aid:
            import pytest
            pytest.skip("No slot for notification test")

        # Mark read first
        requests.post(f"{base_url}/api/notifications/read", headers=client_headers)
        before = requests.get(f"{base_url}/api/notifications", headers=client_headers).json()
        before_count = len([n for n in before if not n.get("read")])

        # Admin approves
        ap = requests.post(f"{base_url}/api/admin/appointments/{aid}/approve", headers=admin_headers,
                           json={"message": "TEST approved"})
        # Endpoint may use different signature
        if ap.status_code == 404:
            # Try without body
            ap = requests.post(f"{base_url}/api/admin/appointments/{aid}/approve", headers=admin_headers)
        assert ap.status_code == 200, ap.text

        # Give a moment for notify to flush
        time.sleep(1)
        after = requests.get(f"{base_url}/api/notifications", headers=client_headers).json()
        after_unread = len([n for n in after if not n.get("read")])
        assert after_unread > before_count, "Admin approval did not create a notification"

        # Cleanup
        requests.post(f"{base_url}/api/appointments/{aid}/cancel", headers=client_headers)
