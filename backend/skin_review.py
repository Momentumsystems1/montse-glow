"""Photo quality gate and Montse's private observation reports."""
import asyncio
import base64
import io
import json
import logging
import re
from datetime import timedelta
from fastapi import Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
import server as S
from skin_files import MAX_BYTES, normalize_photo, store_photo, read_photo, erase_capture
from skin_models import CATEGORY_COUNT, QualityVision, quality_result, QUALITY_PROMPT, REPORT_PROMPT, VisualReport, SubmitReview, RETENTION_DAYS
from skin_privacy import require_consent, audit, locks

api, db = S.api, S.db
tasks: set[asyncio.Task] = set()

async def vision_json(prompt: str, text: str, image: bytes) -> dict:
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent, TextDelta
    chat = LlmChat(api_key=S.EMERGENT_LLM_KEY, session_id=S.new_id(), system_message=prompt + " Responde solo JSON válido.").with_model(S.LLM_PROVIDER, S.LLM_MODEL).with_params(store=False)
    content = []
    async with asyncio.timeout(120):
        async for event in chat.stream_message(UserMessage(text=text, file_contents=[ImageContent(image_base64=base64.b64encode(image).decode())])):
            if isinstance(event, TextDelta):
                content.append(event.content)
    match = re.search(r"\{.*\}", "".join(content), re.S)
    if not match:
        raise ValueError("Invalid structured response")
    return json.loads(match.group(0))

async def active_capture(cid: str, uid: str | None = None) -> dict:
    query = {"id": cid, "deleted": {"$ne": True}, "expires_at": {"$gt": S.now_utc().isoformat()}}
    if uid:
        query["user_id"] = uid
    capture = await db.skin_captures.find_one(query, {"_id": 0})
    if not capture:
        raise HTTPException(404, "La foto no está disponible o ha caducado. Repite la captura.")
    await require_consent(capture["user_id"], capture["consent_id"])
    return capture

@api.post("/skin/captures")
async def check_capture(consent_id: str = Form(...), photo: UploadFile = File(...), user: dict = Depends(S.current_user)):
    uid = user["id"]
    await require_consent(uid, consent_id)
    since = (S.now_utc() - timedelta(hours=1)).isoformat()
    async with locks[uid]:
        if await db.skin_attempts.count_documents({"user_id": uid, "created_at": {"$gt": since}}) >= 12:
            raise HTTPException(429, "Has realizado varios intentos. Descansa y vuelve a probar dentro de una hora, o pide ayuda al centro.")
        await db.skin_attempts.insert_one({"user_id": uid, "created_at": S.now_utc().isoformat()})
    raw = await photo.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise HTTPException(413, "La foto supera 8 MB. Usa una versión más pequeña.")
    image = await run_in_threadpool(normalize_photo, raw)
    try:
        quality = quality_result(QualityVision.model_validate(await vision_json(QUALITY_PROMPT, "Comprueba esta captura; no evalúes la salud ni el tipo de piel.", image)))
    except Exception:
        raise HTTPException(502, "No hemos podido comprobar la foto. No hemos generado un resultado. Vuelve a intentarlo.")
    if not quality.sufficient:
        return {"capture_id": None, "quality": quality.model_dump()}
    async with locks[uid]:
        await require_consent(uid, consent_id)
        cid = S.new_id()
        try:
            stored = await store_photo(uid, cid, image)
        except Exception:
            raise HTTPException(502, "No pudimos guardar tu captura privada. Inténtalo más tarde.")
        capture = {"id": cid, "user_id": uid, "consent_id": consent_id, "quality": quality.model_dump(), "created_at": S.now_utc().isoformat(), "expires_at": (S.now_utc() + timedelta(hours=24)).isoformat(), **stored}
        await db.skin_captures.insert_one(dict(capture))
    return {"capture_id": cid, "quality": quality.model_dump()}

@api.get("/skin/captures/{cid}/photo")
async def private_photo(cid: str, user: dict = Depends(S.current_user)):
    capture = await active_capture(cid, None if user["role"] == "admin" else user["id"])
    data = await read_photo(capture)
    # Re-check after external I/O so withdrawal revokes reads in progress too.
    await active_capture(cid, None if user["role"] == "admin" else user["id"])
    await audit(user["id"], capture["user_id"], "photo_read")
    return Response(data, media_type="image/jpeg", headers={"Cache-Control": "no-store, private", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff"})

@api.delete("/skin/captures/{cid}")
async def discard_photo(cid: str, user: dict = Depends(S.current_user)):
    async with locks[user["id"]]:
        capture = await active_capture(cid, user["id"])
        if await db.skin_analyses.find_one({"capture_id": cid, "status": {"$ne": "deleted"}}):
            raise HTTPException(409, "Este expediente ya está enviado. Puedes retirarlo desde Privacidad.")
        await erase_capture(capture)
    return {"ok": True}

def image_size(image: bytes) -> dict:
    from PIL import Image
    with Image.open(io.BytesIO(image)) as im:
        return {"w": im.width, "h": im.height}

# Crema neutra de Montse mientras ella revisa: la elige el centro, nunca el modelo.
NEUTRAL_CREAM = "Crema Hidratante Hialurónica"
INTERIM_ADVICE = "Mientras Montse revisa tu piel, usa solo una limpieza suave y esta crema neutra. No empieces ni sigas otros productos activos (exfoliantes, ácidos, retinoides, despigmentantes) hasta tener su evaluación."

async def interim_cream() -> dict | None:
    return await db.products.find_one({"name": NEUTRAL_CREAM}, {"_id": 0, "id": 1, "name": 1, "image": 1, "price": 1})

def client_report(rec: dict | None, cream: dict | None = None):
    if not rec:
        return None
    rep = rec.get("report") or None
    preliminary = None
    if rep:
        preliminary = {"summary": rep.get("client_summary") or rep.get("summary"), "zones_reviewed": rep.get("zones_reviewed") or [],
                       "limitations": rep.get("limitations") or [],
                       "observations": [{k: o.get(k) for k in ["category", "visibility", "level", "area", "evidence"]} for o in rep.get("observations") or []],
                       "face_box": rep.get("face_box"), "landmarks": rep.get("landmarks"), "zones": rep.get("zones"), "markers": rep.get("markers") or [], "image_size": rep.get("image_size"),
                       "pre_evaluation": rep.get("pre_evaluation") or "", "focus": rep.get("focus") or [],
                       "interim": {"product": cream, "advice": INTERIM_ADVICE} if rec.get("status") != "validated" else None}
    return {k: rec.get(k) for k in ["id", "status", "created_at", "expires_at", "quality", "stage", "schema_version", "capture_id", "answers"]} | {
        "final": rec.get("final") if rec.get("status") == "validated" else None, "preliminary": preliminary}

async def generate_report(aid: str, capture: dict, answers: dict):
    try:
        await active_capture(capture["id"], capture["user_id"])
        image = await read_photo(capture)
        await db.skin_analyses.update_one({"id": aid, "status": "generating"}, {"$set": {"stage": "observing"}})
        report = VisualReport.model_validate(await vision_json(REPORT_PROMPT, "Respuestas autodeclaradas, no evidencia visual: " + json.dumps(answers, ensure_ascii=False), image))
        if len({o.category for o in report.observations}) != CATEGORY_COUNT:
            raise ValueError("Incomplete categories")
        size = await run_in_threadpool(image_size, image)
        async with locks[capture["user_id"]]:
            await active_capture(capture["id"], capture["user_id"])
            await db.skin_analyses.update_one({"id": aid, "status": "generating"}, {"$set": {"report": {**report.model_dump(), "image_size": size}, "status": "pending_review", "stage": "ready"}})
            pre = {"analysis_id": aid, "text": report.pre_evaluation or report.client_summary, "focus": report.focus, "created_at": S.now_utc().isoformat(), "status": "pendiente_montse"}
            await db.users.update_one({"id": capture["user_id"]}, {"$set": {"skin_pre_evaluation": pre}})
    except Exception as exc:
        # Never expose provider errors or fabricate observations on failure.
        logging.getLogger("skin").warning("skin report generation failed: %s: %s", type(exc).__name__, str(exc)[:300])
        await db.skin_analyses.update_one({"id": aid, "status": "generating"}, {"$set": {"status": "generation_failed", "stage": "failed"}})

@api.post("/skin-analysis")
async def submit_report(body: SubmitReview, user: dict = Depends(S.current_user)):
    async with locks[user["id"]]:
        capture = await active_capture(body.capture_id, user["id"])
        if capture["consent_id"] != body.consent_id or not capture["quality"]["sufficient"]:
            raise HTTPException(422, "Repite la foto hasta obtener calidad suficiente.")
        existing = await db.skin_analyses.find_one({"capture_id": body.capture_id, "status": {"$ne": "deleted"}}, {"_id": 0})
        if existing:
            return client_report(existing)
        expires = (S.now_utc() + timedelta(days=RETENTION_DAYS)).isoformat()
        await db.skin_captures.update_one({"id": body.capture_id}, {"$set": {"expires_at": expires}})
        record = {"id": S.new_id(), "schema_version": 2, "user_id": user["id"], "client_name": user["name"], "capture_id": body.capture_id, "consent_id": body.consent_id,
                  "answers": body.answers.model_dump(), "quality": capture["quality"], "report": None, "final": None, "status": "generating", "stage": "preparing", "created_at": S.now_utc().isoformat(), "expires_at": expires}
        await db.skin_analyses.insert_one(dict(record))
        task = asyncio.create_task(generate_report(record["id"], capture, body.answers.model_dump()))
        tasks.add(task)
        task.add_done_callback(tasks.discard)
    return client_report(record)

@api.post("/skin-analysis/{aid}/retry")
async def retry_report(aid: str, user: dict = Depends(S.current_user)):
    async with locks[user["id"]]:
        rec = await db.skin_analyses.find_one({"id": aid, "user_id": user["id"], "status": "generation_failed", "schema_version": 2}, {"_id": 0})
        if not rec:
            raise HTTPException(409, "El informe no está disponible para reintentar.")
        cap = await active_capture(rec["capture_id"], user["id"])
        await db.skin_analyses.update_one({"id": aid}, {"$set": {"status": "generating", "stage": "preparing"}})
        task = asyncio.create_task(generate_report(aid, cap, rec["answers"]))
        tasks.add(task)
        task.add_done_callback(tasks.discard)
    return {"ok": True}

@api.get("/skin-analysis/latest")
async def latest(response: Response, user: dict = Depends(S.current_user)):
    response.headers["Cache-Control"] = "no-store"
    records = await db.skin_analyses.find({"user_id": user["id"], "status": {"$ne": "deleted"}, "$or": [{"expires_at": {"$gt": S.now_utc().isoformat()}}, {"schema_version": {"$ne": 2}}]}, {"_id": 0}).sort("created_at", -1).to_list(1)
    return client_report(records[0] if records else None, await interim_cream())

@api.get("/admin/skin-analyses")
async def admin_reports(response: Response, admin: dict = Depends(S.admin_user)):
    response.headers["Cache-Control"] = "no-store"
    records = await db.skin_analyses.find({"status": {"$in": ["generating", "pending_review", "generation_failed"]}, "$or": [{"expires_at": {"$gt": S.now_utc().isoformat()}}, {"schema_version": {"$ne": 2}}]}, {"_id": 0}).sort("created_at", 1).to_list(100)
    await audit(admin["id"], "review_queue", "report_read")
    return records

class Validation(BaseModel):
    skin_type: str
    concerns: list[str] = Field(default_factory=list)
    sensitivity: str | None = None
    note: str = Field(min_length=10, max_length=3000)
    reviewed: bool

@api.post("/admin/skin-analyses/{aid}/validate")
async def validate(aid: str, body: Validation, admin: dict = Depends(S.admin_user)):
    from extras import notify, SKIN_TYPES, CONCERN_IDS
    if body.skin_type not in set(SKIN_TYPES) | {"no_determinado"} or not body.reviewed:
        raise HTTPException(422, "Revisa la foto y el informe e indica personalmente el perfil y tus recomendaciones.")
    rec = await db.skin_analyses.find_one({"id": aid, "status": {"$in": ["pending_review", "generation_failed"]}}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Expediente no disponible")
    async with locks[rec["user_id"]]:
        if rec.get("schema_version") == 2:
            await active_capture(rec["capture_id"], rec["user_id"])
        final = {"skin_type": body.skin_type, "concerns": [x for x in body.concerns if x in CONCERN_IDS], "sensitivity": body.sensitivity if body.sensitivity in ["baja", "media", "alta"] else None,
                 "note": body.note.strip(), "validated_by": admin["name"], "validated_at": S.now_utc().isoformat()}
        await db.skin_analyses.update_one({"id": aid, "status": {"$ne": "deleted"}}, {"$set": {"status": "validated", "final": final}})
        await db.users.update_one({"id": rec["user_id"], "skin_pre_evaluation.analysis_id": aid}, {"$set": {"skin_pre_evaluation.status": "revisada_montse"}})
        if body.skin_type != "no_determinado":
            profile = {k: final[k] for k in ["skin_type", "concerns", "sensitivity"]}
            await db.users.update_one({"id": rec["user_id"]}, {"$set": {**profile, "skin_validated": True, "skin_analysis_source": rec.get("capture_id", aid)}})
    await audit(admin["id"], rec["user_id"], "review_approved")
    await notify(rec["user_id"], "skin_review", "Tu valoración está lista", "Montse ha revisado tu expediente. Ya puedes consultar sus recomendaciones.", "/prediagnostico", key=f"skin-review-{aid}")
    return {"ok": True}

@S.app.on_event("startup")
async def recover_reports():
    # Only our unfinished jobs; legacy records and unrelated data remain untouched.
    await db.skin_analyses.update_many({"schema_version": 2, "status": "generating"}, {"$set": {"status": "generation_failed", "stage": "failed"}})
    await db.skin_captures.create_index("id", unique=True)
    await db.skin_analyses.create_index("capture_id", unique=True, partialFilterExpression={"schema_version": 2, "capture_id": {"$type": "string"}})