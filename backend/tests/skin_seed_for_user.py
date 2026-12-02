"""Dev-only: seeds ONE real skin report (1 LLM call) for a given user email, skipping the quality gate.
Usage: python skin_seed_for_user.py <email> <photo>  -> prints analysis id + capture id as JSON."""
import asyncio, sys, json
sys.path.insert(0, "/app/backend")
from datetime import timedelta
import server as S
import skin_review as R
from skin_files import normalize_photo, store_photo


async def main(email, path):
    db = S.db
    u = await db.users.find_one({"email": email})
    consent = await db.skin_consents.find({"user_id": u["id"]}).sort("created_at", -1).to_list(1)
    image = normalize_photo(open(path, "rb").read())
    cid = S.new_id()
    stored = await store_photo(u["id"], cid, image)
    exp = (S.now_utc() + timedelta(days=30)).isoformat()
    cap = {"id": cid, "user_id": u["id"], "consent_id": consent[0]["id"], "quality": {"score": 80, "sufficient": True, "threshold": 75, "criteria": {}, "guidance": [], "explanation": ""}, "created_at": S.now_utc().isoformat(), "expires_at": exp, **stored}
    await db.skin_captures.insert_one(dict(cap))
    aid = S.new_id()
    ans = {"after_cleanse": "Confortable", "reactivity": "A veces", "priorities": ["Rojeces"], "routine": "Básica"}
    await db.skin_analyses.insert_one({"id": aid, "schema_version": 2, "user_id": u["id"], "client_name": u["name"], "capture_id": cid, "consent_id": cap["consent_id"], "answers": ans, "quality": cap["quality"], "report": None, "final": None, "status": "generating", "stage": "preparing", "created_at": S.now_utc().isoformat(), "expires_at": exp})
    await R.generate_report(aid, cap, ans)
    rec = await db.skin_analyses.find_one({"id": aid}, {"_id": 0})
    print(json.dumps({"analysis_id": aid, "capture_id": cid, "status": rec["status"]}))

asyncio.run(main(sys.argv[1], sys.argv[2]))
