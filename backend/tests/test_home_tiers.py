"""Tests for the new /home and /loyalty tier/professional logic."""
from datetime import date
import requests

TIERS_EXPECTED = ["Marfil", "Plata", "Oro", "Platino"]


# ---- /api/home shape ----
class TestHomeEndpoint:
    def test_home_ok(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/home?date={date.today().isoformat()}", headers=client_headers)
        assert r.status_code == 200, r.text
        d = r.json()
        # required core
        for k in ["name", "points", "tier", "tier_index", "tiers", "next_tier",
                  "points_to_next", "tier_progress", "professional", "stats",
                  "routine", "activity", "history"]:
            assert k in d, f"missing key: {k}"

    def test_home_tier_names(self, base_url, client_headers):
        d = requests.get(f"{base_url}/api/home", headers=client_headers).json()
        assert d["tiers"] == TIERS_EXPECTED
        assert d["tier"] in TIERS_EXPECTED

    def test_home_professional_shape(self, base_url, client_headers):
        d = requests.get(f"{base_url}/api/home", headers=client_headers).json()
        pro = d["professional"]
        for k in ["id", "name", "role"]:
            assert pro.get(k), f"professional.{k} missing"

    def test_home_routine_counts(self, base_url, client_headers):
        d = requests.get(f"{base_url}/api/home", headers=client_headers).json()
        for part in ("am", "pm"):
            assert "total" in d["routine"][part] and "done" in d["routine"][part]
            assert d["routine"][part]["total"] >= 1

    def test_home_stats(self, base_url, client_headers):
        d = requests.get(f"{base_url}/api/home", headers=client_headers).json()
        for k in ("treatments", "coupons"):
            assert k in d["stats"]

    def test_home_requires_auth(self, base_url):
        r = requests.get(f"{base_url}/api/home")
        assert r.status_code == 401


# ---- /api/loyalty new tier names ----
class TestLoyaltyTiers:
    def test_loyalty_tier_names(self, base_url, client_headers):
        r = requests.get(f"{base_url}/api/loyalty", headers=client_headers)
        assert r.status_code == 200
        d = r.json()
        assert d["tiers"] == TIERS_EXPECTED
        assert d["tier"] in TIERS_EXPECTED
        assert "points_to_next" in d
        assert "tier_progress" in d

    def test_tier_does_not_drop_on_redeem(self, base_url, client_headers):
        """After redeem the lifetime-based tier should not drop (may fail with 400 if no pts)."""
        before = requests.get(f"{base_url}/api/loyalty", headers=client_headers).json()
        r = requests.post(f"{base_url}/api/loyalty/redeem", headers=client_headers)
        if r.status_code == 400:
            # not enough points - skip tier comparison
            return
        assert r.status_code == 200
        after = requests.get(f"{base_url}/api/loyalty", headers=client_headers).json()
        # tier index must not decrease
        assert after["tier_index"] >= before["tier_index"], f"Tier dropped: {before['tier']} -> {after['tier']}"
