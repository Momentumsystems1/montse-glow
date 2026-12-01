"""Tests for GET /api/products/{id}/ingredients (component list + skin verdicts)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://ona-piel-studio--3u3sp8p6.preview.emergentagent.com").rstrip("/")


@pytest.fixture(scope="module")
def client_headers():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "laura@test.com", "password": "Laura2026!"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture(scope="module")
def products():
    r = requests.get(f"{BASE_URL}/api/products")
    assert r.status_code == 200
    data = r.json()
    return data if isinstance(data, list) else data.get("items") or data.get("products") or []


class TestProductIngredients:
    def test_requires_auth(self, products):
        assert products, "No hay productos sembrados"
        pid = products[0]["id"]
        r = requests.get(f"{BASE_URL}/api/products/{pid}/ingredients")
        assert r.status_code in (401, 403)

    def test_unknown_id_returns_404(self, client_headers):
        r = requests.get(f"{BASE_URL}/api/products/this-id-does-not-exist/ingredients", headers=client_headers)
        assert r.status_code == 404

    def test_response_shape_for_known_product(self, client_headers, products):
        p = next((x for x in products if x["name"] == "Crema Hidratante Hialurónica"), products[0])
        r = requests.get(f"{BASE_URL}/api/products/{p['id']}/ingredients", headers=client_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("skin_type", "skin_validated", "suitable", "ingredients"):
            assert k in data, f"missing field {k}"
        assert isinstance(data["ingredients"], list) and len(data["ingredients"]) >= 1
        for ing in data["ingredients"]:
            assert set(ing.keys()) >= {"name", "purpose", "verdict", "reason"}
            assert ing["verdict"] in ("good", "neutral", "caution")

    def test_crema_hialuronica_not_advised_for_mixed_skin(self, client_headers, products):
        """Laura tiene piel mixta: la manteca de karité debe aparecer como 'caution' y suitable=False."""
        p = next((x for x in products if x["name"] == "Crema Hidratante Hialurónica"), None)
        if not p:
            pytest.skip("Producto 'Crema Hidratante Hialurónica' no sembrado")
        r = requests.get(f"{BASE_URL}/api/products/{p['id']}/ingredients", headers=client_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["skin_type"] == "mixta", f"Laura debería tener piel mixta, no {data['skin_type']}"
        karite = next((i for i in data["ingredients"] if "karité" in i["name"].lower() or "karite" in i["name"].lower()), None)
        assert karite is not None, "Falta la manteca de karité"
        assert karite["verdict"] == "caution", f"Karité debería ser 'caution' para mixta, es {karite['verdict']}"
        assert data["suitable"] is False, "suitable debería ser False cuando hay 'caution'"
