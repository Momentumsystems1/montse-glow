"""Consent, rights and retention for the optional facial documentation service."""
import asyncio
from collections import defaultdict
from datetime import timedelta
from typing import Literal
from fastapi import Depends, HTTPException, Response
from pydantic import BaseModel, Field
import server as S
from skin_models import ConsentIn, NOTICE_VERSION, PrivacySettings, RETENTION_DAYS
from skin_files import erase_capture, erase_report, purge_expired

locks = defaultdict(asyncio.Lock)
api, db = S.api, S.db

async def settings() -> PrivacySettings:
    row = await db.settings.find_one({"id": "skin_privacy"}, {"_id": 0, "id": 0, "updated_at": 0, "updated_by": 0})
    return PrivacySettings(**(row or {}))

async def policy() -> dict:
    config = await settings()
    return {**config.model_dump(), "ready": config.ready(), "version": NOTICE_VERSION, "retention_days": RETENTION_DAYS,
            "purpose": "Preparar un expediente estético a partir de tu foto y respuestas para revisión personal por Montse. No diagnostica enfermedades.",
            "basis": "Consentimiento explícito y revocable (arts. 6.1.a y 9.2.a RGPD). Servicio opcional para mayores de 18 años; puedes reservar sin usarlo.",
            "processors": "Momentum Systems, como encargado del tratamiento, desarrolla y mantiene la app y su alojamiento con proveedores de infraestructura en la nube; OpenAI procesa la foto y respuestas para el análisis preliminar. No se envían tu nombre, email ni identificadores de cuenta al modelo.",
            "retention": "Fotos rechazadas: no se guardan en la app. Capturas aceptadas sin enviar: 24 horas. Expediente y foto enviados: 30 días. Prueba de consentimiento: 12 meses; registro mínimo de accesos: 90 días. Los plazos técnicos de proveedores se detallan abajo.",
            "erasure": "Al retirar el consentimiento se revoca el acceso y se eliminan los datos del expediente activo y la clave de su foto cifrada. Se solicita sobrescritura del objeto. La eliminación en copias de seguridad y proveedores depende de los contratos y plazos informados; no se promete borrado físico inmediato de todas las copias.",
            "limits": "No se utiliza reconocimiento de identidad, ni publicidad basada en estas fotos. El centro no las usa para entrenar modelos. Se solicita no guardar la respuesta del modelo; esto no equivale a retención cero por parte del proveedor.",
            "rights": "Acceso, rectificación, supresión, limitación, oposición y portabilidad cuando correspondan; retirada del consentimiento sin afectar a tratamientos previos lícitos. Puedes solicitarlos aquí o al contacto indicado. Respuesta en un mes, salvo ampliación legal motivada. Puedes reclamar ante la AEPD (aepd.es).",
            "automation": "El porcentaje es una estimación de calidad visual, media de cuatro criterios de 0 a 4; no está validado clínicamente ni mide certeza diagnóstica. No se adoptan decisiones con efectos jurídicos basadas solo en automatización. Montse revisa el borrador antes de compartir su valoración."}

@api.get("/skin/privacy")
async def get_policy(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return await policy()

@api.get("/admin/skin/privacy")
async def get_settings(_: dict = Depends(S.admin_user)):
    return await policy()

@api.put("/admin/skin/privacy")
async def save_settings(body: PrivacySettings, admin: dict = Depends(S.admin_user)):
    await db.settings.update_one({"id": "skin_privacy"}, {"$set": {**body.model_dump(), "updated_at": S.now_utc().isoformat(), "updated_by": admin["id"]}}, upsert=True)
    return await policy()

class ConsentOut(BaseModel):
    id: str
    version: str
    created_at: str

@api.post("/skin/consents", response_model=ConsentOut)
async def consent(body: ConsentIn, user: dict = Depends(S.current_user)):
    notice = await policy()
    if not notice["ready"]:
        raise HTTPException(409, "El centro debe completar y aprobar la información de privacidad antes de activar las fotos.")
    if not body.explicit_consent or not body.adult_and_own_photo or body.version != NOTICE_VERSION:
        raise HTTPException(422, "Necesitamos tu consentimiento explícito actualizado y confirmar que eres mayor de 18 años y la foto es tuya.")
    rec = {"id": S.new_id(), "version": NOTICE_VERSION, "user_id": user["id"], "notice": notice,
           "explicit_consent": True, "adult_and_own_photo": True, "revoked": False, "created_at": S.now_utc().isoformat()}
    await db.skin_consents.insert_one(dict(rec))
    return ConsentOut(**{k: rec[k] for k in ["id", "version", "created_at"]})

async def require_consent(uid: str, cid: str):
    row = await db.skin_consents.find_one({"id": cid, "user_id": uid, "revoked": False, "version": NOTICE_VERSION,
                                            "created_at": {"$gt": (S.now_utc() - timedelta(days=30)).isoformat()}}, {"_id": 0})
    config = await settings()
    if not row or not config.ready():
        raise HTTPException(403, "El consentimiento ha caducado, se ha retirado o el servicio está desactivado.")
    if any(row.get("notice", {}).get(key) != value for key, value in config.model_dump().items()):
        raise HTTPException(403, "La información de privacidad ha cambiado. Lee y acepta la versión actual antes de continuar.")
    return row

async def audit(actor: str, subject: str, action: str):
    await db.skin_audit.insert_one({"id": S.new_id(), "actor": actor, "subject": subject, "action": action, "created_at": S.now_utc().isoformat()})

@api.delete("/skin/privacy/data")
async def withdraw(user: dict = Depends(S.current_user)):
    uid = user["id"]
    async with locks[uid]:
        await db.skin_consents.update_many({"user_id": uid, "revoked": False}, {"$set": {"revoked": True, "revoked_at": S.now_utc().isoformat()}})
        for cap in await db.skin_captures.find({"user_id": uid, "deleted": {"$ne": True}}, {"_id": 0}).to_list(1000):
            await erase_capture(cap)
        # The new service never copies photographs to the diary.
        await erase_report({"user_id": uid, "schema_version": 2})
        await db.users.update_one({"id": uid, "skin_analysis_source": {"$exists": True}}, {"$unset": {"skin_analysis_source": "", "skin_type": "", "concerns": "", "sensitivity": ""}, "$set": {"skin_validated": False}})
        await db.notifications.update_many({"user_id": uid, "kind": "skin_review"}, {"$set": {"read": True, "title": "Expediente retirado", "message": "Has retirado tu consentimiento.", "action_url": "/privacidad"}})
    await audit(uid, uid, "withdraw_and_erase")
    return {"ok": True, "message": "Acceso revocado y expediente activo eliminado. La foto cifrada ha perdido su clave; la sobrescritura se procesa en segundo plano. Las copias de proveedores siguen los plazos informados."}

@api.get("/skin/privacy/export")
async def export(response: Response, user: dict = Depends(S.current_user)):
    await purge_expired()
    response.headers["Cache-Control"] = "no-store"
    reports = await db.skin_analyses.find({"user_id": user["id"]}, {"_id": 0, "photo_path": 0}).to_list(100)
    consents = await db.skin_consents.find({"user_id": user["id"]}, {"_id": 0, "user_id": 0}).to_list(100)
    photos = await db.skin_captures.find({"user_id": user["id"], "deleted": {"$ne": True}}, {"_id": 0, "id": 1, "created_at": 1, "expires_at": 1, "quality": 1}).to_list(100)
    await audit(user["id"], user["id"], "export")
    return {"scope": "Expediente de valoración estética; los borradores no son diagnósticos ni recomendaciones aprobadas.", "exported_at": S.now_utc().isoformat(), "reports": reports, "consents": consents, "photos": photos}

class RightsIn(BaseModel):
    kind: Literal["acceso", "rectificacion", "supresion", "limitacion", "oposicion", "portabilidad"]
    message: str = Field(default="", max_length=1500)

@api.post("/privacy/requests")
async def request_right(body: RightsIn, user: dict = Depends(S.current_user)):
    rec = {"id": S.new_id(), "user_id": user["id"], "client_name": user["name"], **body.model_dump(), "status": "pending", "created_at": S.now_utc().isoformat(), "due_at": (S.now_utc() + timedelta(days=30)).isoformat()}
    await db.privacy_requests.insert_one(dict(rec))
    return {"id": rec["id"], "status": rec["status"], "due_at": rec["due_at"]}

@api.get("/privacy/requests")
async def my_rights(user: dict = Depends(S.current_user)):
    return await db.privacy_requests.find({"user_id": user["id"]}, {"_id": 0, "user_id": 0}).sort("created_at", -1).to_list(100)

@api.get("/admin/privacy/requests")
async def rights_admin(_: dict = Depends(S.admin_user)):
    return await db.privacy_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

class RightsReply(BaseModel):
    reply: str = Field(min_length=5, max_length=2000)

@api.post("/admin/privacy/requests/{rid}/reply")
async def reply_right(rid: str, body: RightsReply, admin: dict = Depends(S.admin_user)):
    result = await db.privacy_requests.update_one({"id": rid}, {"$set": {"reply": body.reply, "replied_at": S.now_utc().isoformat(), "status": "responded", "replied_by": admin["name"]}})
    if not result.matched_count:
        raise HTTPException(404, "Solicitud no encontrada")
    return {"ok": True}

async def retention_loop():
    while True:
        try:
            await purge_expired()
        except Exception:
            S.logger.warning("Skin retention cleanup deferred")
        await asyncio.sleep(300)

@S.app.on_event("startup")
async def start_skin_retention():
    S.app.state.skin_retention = asyncio.create_task(retention_loop())

@S.app.on_event("shutdown")
async def stop_skin_retention():
    S.app.state.skin_retention.cancel()

@S.app.middleware("http")
async def private_response_headers(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith(("/api/skin", "/api/privacy", "/api/admin/skin", "/api/admin/privacy")):
        response.headers["Cache-Control"] = "no-store, private"
        response.headers["Pragma"] = "no-cache"
        response.headers["X-Content-Type-Options"] = "nosniff"
    return response