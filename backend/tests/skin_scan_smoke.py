import json, sys, time, requests
B = "http://localhost:8001/api"
t = requests.post(B + "/auth/login", json={"email": "laura@test.com", "password": "Laura2026!"}).json()["token"]
H = {"Authorization": f"Bearer {t}"}
pol = requests.get(B + "/skin/privacy", headers=H).json()
cid = requests.post(B + "/skin/consents", headers=H, json={"version": pol["version"], "explicit_consent": True, "adult_and_own_photo": True}).json()["id"]
r = requests.post(B + "/skin/captures", headers=H, data={"consent_id": cid}, files={"photo": ("f.png", open(sys.argv[1], "rb"), "image/png")}).json()
print("quality", r["quality"]["score"], r["quality"]["sufficient"])
cap = r["capture_id"]
if not cap: sys.exit()
ans = {"after_cleanse": "Confortable", "reactivity": "A veces", "priorities": ["Rojeces"], "routine": "Básica"}
a = requests.post(B + "/skin-analysis", headers=H, json={"capture_id": cap, "consent_id": cid, "answers": ans}).json()
for _ in range(40):
    time.sleep(5)
    l = requests.get(B + "/skin-analysis/latest", headers=H).json()
    if l["status"] != "generating": break
print(l["status"])
p = l.get("preliminary") or {}
print(json.dumps({k: p.get(k) for k in ["face_box", "landmarks", "markers", "image_size", "pre_evaluation", "focus", "interim"]}, ensure_ascii=False, indent=1))
print("user pre", requests.get(B + "/auth/me", headers=H).json().get("skin_pre_evaluation"))
