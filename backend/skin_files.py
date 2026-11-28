"""Private encrypted facial captures. Storage never receives unencrypted facial images."""
import base64
import io
import os
import warnings
from datetime import timedelta
from PIL import Image, ImageOps
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool
import server as S

MAX_BYTES = 8 * 1024 * 1024

def normalize_photo(raw: bytes) -> bytes:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as source:
                if source.format not in ("JPEG", "PNG", "WEBP") or source.width * source.height > 20_000_000:
                    raise ValueError("format or size")
                source.seek(0)
                image = ImageOps.exif_transpose(source).convert("RGB")
                if min(image.size) < 320:
                    raise ValueError("resolution")
                image.thumbnail((1600, 1600))
                # New pixels strip EXIF, GPS, filenames and other source metadata.
                clean = Image.new("RGB", image.size)
                clean.paste(image)
                out = io.BytesIO()
                clean.save(out, format="JPEG", quality=88)
                return out.getvalue()
    except Exception:
        raise HTTPException(422, "Usa una foto JPEG, PNG o WEBP nítida de al menos 320 píxeles, sin superar 20 megapíxeles.")

async def store_photo(uid: str, cid: str, image: bytes) -> dict:
    key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(12)
    encrypted = nonce + AESGCM(key).encrypt(nonce, image, cid.encode())
    path = f"{S.APP_NAME}/skin-private/{uid}/{cid}.enc"
    result = await run_in_threadpool(S.put_object, path, encrypted, "application/octet-stream")
    return {"storage_path": result.get("path", path), "crypto_key": base64.b64encode(key).decode()}

async def read_photo(capture: dict) -> bytes:
    encrypted, _ = await run_in_threadpool(S.get_object, capture["storage_path"])
    key = base64.b64decode(capture["crypto_key"])
    return AESGCM(key).decrypt(encrypted[:12], encrypted[12:], capture["id"].encode())

async def erase_capture(capture: dict):
    # Revoke active keys and metadata FIRST; storage has no physical-delete API.
    await S.db.skin_captures.update_one({"id": capture["id"]}, {"$set": {"deleted": True, "deleted_at": S.now_utc().isoformat()}, "$unset": {"crypto_key": "", "storage_path": "", "user_id": "", "consent_id": "", "quality": "", "expires_at": ""}})
    if capture.get("storage_path"):
        await S.db.skin_purge_queue.update_one({"path": capture["storage_path"]}, {"$setOnInsert": {"created_at": S.now_utc().isoformat()}}, upsert=True)

async def drain_purge_queue():
    for item in await S.db.skin_purge_queue.find({"path": {"$exists": True}}, {"_id": 0}).limit(30).to_list(30):
        try:
            await run_in_threadpool(S.put_object, item["path"], b"erased", "application/octet-stream")
            await S.db.skin_purge_queue.update_one({"path": item["path"]}, {"$set": {"completed_at": S.now_utc().isoformat()}, "$unset": {"path": ""}})
        except Exception:
            # No facial data, keys or provider exception text in logs.
            S.logger.warning("Private photo overwrite deferred; active access already revoked")

async def purge_expired():
    now = S.now_utc().isoformat()
    for capture in await S.db.skin_captures.find({"expires_at": {"$lte": now}}, {"_id": 0}).to_list(200):
        await erase_capture(capture)
        await erase_report({"capture_id": capture["id"]})
        await S.db.users.update_many({"skin_analysis_source": capture["id"]}, {"$unset": {"skin_analysis_source": "", "skin_type": "", "concerns": "", "sensitivity": ""}, "$set": {"skin_validated": False}})
    await S.db.skin_audit.update_many({"created_at": {"$lt": (S.now_utc() - timedelta(days=90)).isoformat()}}, {"$unset": {"actor": "", "subject": ""}})
    await S.db.skin_consents.update_many({"created_at": {"$lt": (S.now_utc() - timedelta(days=365)).isoformat()}}, {"$unset": {"user_id": "", "notice": ""}, "$set": {"revoked": True}})
    await S.db.skin_attempts.update_many({"created_at": {"$lt": (S.now_utc() - timedelta(days=1)).isoformat()}}, {"$unset": {"user_id": ""}})
    await drain_purge_queue()

async def erase_report(query: dict):
    # Keep only a non-content tombstone; never drop a collection or delete unrelated records.
    fields = ["user_id", "client_name", "answers", "photo_path", "capture_id", "consent_id", "pre", "report", "final", "quality", "error"]
    await S.db.skin_analyses.update_many(query, {"$set": {"status": "deleted", "deleted_at": S.now_utc().isoformat()}, "$unset": {k: "" for k in fields}})