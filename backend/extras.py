"""Escáner de ingredientes, pre-diagnóstico de piel, citas avanzadas, trayecto y avisos."""
import asyncio
import base64
import json
import logging
import math
import os
import re
import time
import uuid
import xml.etree.ElementTree as ET
from datetime import date as date_cls, datetime, timedelta, timezone
from typing import List, Optional

import httpx
from urllib.parse import quote
from fastapi import Depends, File, Form, HTTPException, Query, Response, UploadFile
from pydantic import BaseModel, Field

import server as S

api, db = S.api, S.db
logger = logging.getLogger("extras")
TZ = timezone(timedelta(hours=1))
UA = "MontseJimenezEsteticaApp/1.0 (montsejimenezestetica@gmail.com)"
CENTER = {"lat": 41.44396863423, "lon": 2.1795908221992, "address": "Carrer de Joaquim Valls, 85, local 2, 08016 Barcelona"}
SKIN_TYPES = ["seca", "grasa", "mixta", "normal", "sensible"]
CONCERN_IDS = ["manchas", "arrugas", "deshidratacion", "acne", "ojeras", "rojeces", "firmeza", "tono"]
http = httpx.AsyncClient(timeout=15, follow_redirects=True)


def tomtom_key() -> Optional[str]:
    return os.environ.get("TOMTOM_API_KEY") or None


# ---------------------------------------------------------------- Avisos (en la app + push)
PUSH_KEY = os.environ.get("EMERGENT_PUSH_KEY", "placeholder")
_push = httpx.AsyncClient(base_url="https://integrations.emergentagent.com", headers={"X-Push-Key": PUSH_KEY}, timeout=10.0)


class RegisterPushBody(BaseModel):
    user_id: str
    platform: str
    device_token: str


@api.post("/register-push", status_code=201)
async def register_push(body: RegisterPushBody, user: dict = Depends(S.current_user)):
    if body.user_id != user["id"]:
        raise HTTPException(403, "No permitido")
    resp = await _push.post("/api/v1/push/users/register", json=body.model_dump())
    if resp.status_code == 401:
        raise HTTPException(500, "EMERGENT_PUSH_KEY missing or invalid")
    if resp.status_code >= 500:
        raise HTTPException(502, "Push provider unavailable")
    resp.raise_for_status()
    return {"status": "registered"}


async def send_push(recipients: List[str], data: dict, idempotency_key: Optional[str] = None, _attempt: int = 0) -> None:
    if not recipients:
        return
    if "title" not in data or "message" not in data:
        raise ValueError("data must include title and message")
    payload: dict = {"recipients": recipients[:100], "data": data}
    if idempotency_key:
        payload["$idempotency_key"] = idempotency_key
    resp = await _push.post("/api/v1/push/trigger", json=payload)
    if resp.status_code == 401:
        raise HTTPException(500, "EMERGENT_PUSH_KEY missing or invalid")
    code = resp.json().get("code", "") if resp.headers.get("content-type", "").startswith("application/json") else ""
    if code == "idempotency_key_in_progress" and idempotency_key and _attempt < 3:
        await asyncio.sleep(3)
        return await send_push(recipients, data, idempotency_key=idempotency_key, _attempt=_attempt + 1)
    if code in ("insufficient_credits", "integration_disabled", "daily_limit_reached"):
        logger.warning("Push paused: %s (%s)", code, resp.status_code)
        return
    if resp.status_code >= 500:
        raise HTTPException(502, "Push provider unavailable")
    resp.raise_for_status()


async def notify(user_id: str, kind: str, title: str, message: str, action_url: Optional[str] = None, key: Optional[str] = None) -> bool:
    """Guarda el aviso en la app (una sola vez por clave) y lo envía también al móvil."""
    key = key or S.new_id()
    if await db.notifications.find_one({"key": key}):
        return False
    await db.notifications.insert_one({"id": S.new_id(), "key": key, "user_id": user_id, "kind": kind, "title": title, "message": message, "action_url": action_url, "read": False, "created_at": S.now_utc().isoformat()})
    try:
        data = {"title": title, "message": message}
        if action_url:
            data["action_url"] = action_url
        await send_push([user_id], data, idempotency_key=key)
    except Exception as exc:  # el push nunca bloquea la operación principal
        logger.warning("Push failed (non-blocking): %s", exc)
    return True


@api.get("/notifications")
async def list_notifications(user: dict = Depends(S.current_user)):
    return await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(30)


@api.post("/notifications/read")
async def read_notifications(user: dict = Depends(S.current_user)):
    await db.notifications.update_many({"user_id": user["id"]}, {"$set": {"read": True}})
    return {"ok": True}


# ---------------------------------------------------------------- Ona: respuestas en JSON
async def llm_json(system: str, text: str, image_b64: Optional[str] = None) -> dict:
    raw = await S.llm_complete(system + "\nResponde SOLO con un objeto JSON válido, sin texto adicional ni bloques de código.", text, image_b64)
    m = re.search(r"\{.*\}", raw, re.S)
    if not m:
        raise ValueError("Respuesta sin JSON")
    return json.loads(m.group(0))


def profile_text(user: dict) -> str:
    return (f"tipo de piel: {user.get('skin_type') or 'desconocido'}; preocupaciones: {', '.join(user.get('concerns') or []) or 'sin indicar'}; "
            f"sensibilidad: {user.get('sensitivity') or 'sin indicar'}")


# ---------------------------------------------------------------- Escáner de productos
SCAN_SYSTEM = (
    "Eres una experta en formulación cosmética (INCI) de un centro de estética. Analizas la lista de ingredientes de un producto para una clienta concreta. "
    "Sé rigurosa: no inventes ingredientes que no aparezcan. Idioma: español. Devuelve este JSON:\n"
    '{"readable": true|false, "product_name": "", "brand": "", "summary": "2 frases sobre para qué sirve el producto y si encaja con la piel de la clienta", '
    '"verdict": "apto|precaucion|no_recomendado", "score": 0, "pros": ["2-4 puntos fuertes para esta clienta"], "cons": ["0-4 puntos débiles para esta clienta"], "key_actives": ["hasta 5 activos principales, nombre común"], '
    '"alternative_id": "id del producto de la línea Montse Jiménez que cumple una función parecida, o cadena vacía si ninguno encaja", "alternative_reason": "1 frase; vacío si no hay", '
    '"ingredients": [{"name": "NOMBRE INCI", "common": "nombre común en español", "function": "categoría breve (hidratante, conservante, perfume...)", '
    '"purpose": "para qué sirve exactamente en este producto, 1 frase", "verdict": "ok|precaucion|evitar", "reason": "si no es ok, por qué para la piel de esta clienta; vacío si es ok", '
    '"not_recommended_when": "en qué casos NO es recomendable este ingrediente en general (tipo de piel, embarazo, alergias, combinaciones...); vacío si no hay casos relevantes"}]}\n'
    "'score' es un entero de 0 a 100: adecuación del producto a la piel de ESTA clienta (100 = ideal). Máximo 40 ingredientes, en el orden de la etiqueta. 'readable' es false si no puedes leer una lista de ingredientes."
)


async def analyze_ingredients(user: dict, source_text: str, image_b64: Optional[str]) -> dict:
    try:
        own = await db.products.find({"active": True}, {"_id": 0}).to_list(50)
        plist = "\n".join(f"- id={p['id']} | {p['name']}: {p['description']}" for p in own)
        res = await llm_json(SCAN_SYSTEM, f"Perfil de la clienta: {profile_text(user)}.\nLínea Montse Jiménez (para alternative_id):\n{plist}\n\n{source_text}", image_b64)
        if not any(p["id"] == res.get("alternative_id") for p in own):
            res["alternative_id"], res["alternative_reason"] = None, ""
        res["score"] = max(0, min(100, int(res.get("score") or 0)))
    except Exception:
        logger.exception("scan analysis failed")
        raise HTTPException(502, "No pudimos analizar el producto ahora. Inténtalo de nuevo.")
    if not res.get("readable") or not res.get("ingredients"):
        raise HTTPException(422, "No pudimos leer los ingredientes. Acerca la cámara a la lista (INCI) con buena luz.")
    return res


async def save_scan(user: dict, source: str, res: dict, **extra) -> dict:
    scan = {"id": S.new_id(), "user_id": user["id"], "source": source, "product_name": (res.get("product_name") or extra.pop("name", "") or "Producto escaneado")[:120],
            "brand": (res.get("brand") or extra.pop("brand", "") or "")[:80], "summary": res.get("summary", ""), "verdict": res.get("verdict", "precaucion"),
            "ingredients": res["ingredients"][:40], "score": res["score"], "pros": (res.get("pros") or [])[:4], "cons": (res.get("cons") or [])[:4], "key_actives": (res.get("key_actives") or [])[:5],
            "alternative_id": res.get("alternative_id"), "alternative_reason": res.get("alternative_reason") or "", "profile": {k: user.get(k) for k in ["skin_type", "concerns", "sensitivity"]}, "created_at": S.now_utc().isoformat(), **extra}
    await db.scans.insert_one(dict(scan))
    return scan


@api.post("/scan/label")
async def scan_label(photo: UploadFile = File(...), user: dict = Depends(S.current_user)):
    path, data = await S.save_photo(photo, user)
    res = await analyze_ingredients(user, "Lee la lista de ingredientes de la foto de la etiqueta y analízala.", base64.b64encode(data).decode())
    return await save_scan(user, "foto", res, photo_path=path)


class BarcodeIn(BaseModel):
    code: str = Field(pattern=r"^\d{8,14}$")


@api.post("/scan/barcode")
async def scan_barcode(body: BarcodeIn, user: dict = Depends(S.current_user)):
    cached = await db.barcodes.find_one({"code": body.code}, {"_id": 0})
    if not cached:
        try:
            r = await http.get(f"https://world.openbeautyfacts.org/api/v2/product/{body.code}", headers={"User-Agent": UA},
                               params={"product_type": "beauty", "fields": "code,product_name,brands,ingredients_text,ingredients_text_es,image_front_small_url"})
            p = r.json().get("product") or {} if r.status_code == 200 else {}
        except Exception:
            raise HTTPException(502, "No pudimos consultar el código ahora. Prueba con una foto de los ingredientes.")
        cached = {"code": body.code, "name": p.get("product_name") or "", "brand": p.get("brands") or "", "ingredients_text": p.get("ingredients_text_es") or p.get("ingredients_text") or "", "image": p.get("image_front_small_url")}
        if cached["ingredients_text"]:
            await db.barcodes.insert_one(dict(cached))
    if not cached["ingredients_text"]:
        raise HTTPException(404, "Este código no está en la base de datos abierta de cosmética. Haz una foto de la lista de ingredientes.")
    res = await analyze_ingredients(user, f"Producto: {cached['name']} ({cached['brand']}).\nLista de ingredientes: {cached['ingredients_text'][:3000]}", None)
    return await save_scan(user, "codigo", res, name=cached["name"], brand=cached["brand"], code=body.code, image=cached.get("image"))


@api.get("/scans")
async def list_scans(user: dict = Depends(S.current_user)):
    return await db.scans.find({"user_id": user["id"]}, {"_id": 0, "ingredients": 0}).sort("created_at", -1).to_list(30)


@api.get("/scans/{sid}")
async def get_scan(sid: str, user: dict = Depends(S.current_user)):
    s = await db.scans.find_one({"id": sid, "user_id": user["id"]}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Análisis no encontrado")
    s["alternative"] = await db.products.find_one({"id": s.get("alternative_id")}, {"_id": 0}) if s.get("alternative_id") else None
    shelf = await db.shelf.find_one({"user_id": user["id"], "scan_id": sid}, {"_id": 0})
    s["shelf_status"] = shelf["status"] if shelf else None
    return s


# ---------------------------------------------------------------- Mi neceser + conflictos entre productos
SHELF_STATUS = ["tengo", "quiero", "no_me_fue"]


class ShelfIn(BaseModel):
    scan_id: Optional[str] = None
    product_id: Optional[str] = None
    status: str = "tengo"


@api.get("/shelf")
async def get_shelf(user: dict = Depends(S.current_user)):
    return await db.shelf.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api.post("/shelf")
async def add_shelf(body: ShelfIn, user: dict = Depends(S.current_user)):
    if body.status not in SHELF_STATUS:
        raise HTTPException(400, "Estado no válido")
    if body.scan_id:
        sc = await db.scans.find_one({"id": body.scan_id, "user_id": user["id"]}, {"_id": 0})
        if not sc:
            raise HTTPException(404, "Análisis no encontrado")
        key = {"user_id": user["id"], "scan_id": body.scan_id}
        item = {"name": sc["product_name"], "brand": sc.get("brand") or "", "score": sc.get("score"), "verdict": sc.get("verdict"), "actives": sc.get("key_actives") or [], "image": sc.get("image"), "own": False}
    elif body.product_id:
        p = await db.products.find_one({"id": body.product_id}, {"_id": 0})
        if not p:
            raise HTTPException(404, "Producto no encontrado")
        key = {"user_id": user["id"], "product_id": body.product_id}
        item = {"name": p["name"], "brand": "Montse Jiménez", "score": None, "verdict": None, "actives": [p["description"]], "image": p["image"], "own": True}
    else:
        raise HTTPException(400, "Indica el producto")
    await db.shelf.update_one(key, {"$set": {**item, "status": body.status}, "$setOnInsert": {"id": S.new_id(), "created_at": S.now_utc().isoformat()}}, upsert=True)
    return await db.shelf.find_one(key, {"_id": 0})


@api.delete("/shelf/{iid}")
async def del_shelf(iid: str, user: dict = Depends(S.current_user)):
    await db.shelf.delete_one({"id": iid, "user_id": user["id"]})
    return {"ok": True}


CONFLICT_SYSTEM = (
    "Eres Ona, asistente de una esteticista. Revisas los productos que una clienta usa en su rutina y detectas combinaciones de activos que NO conviene usar juntas "
    "(p. ej. retinoides con ácidos exfoliantes, vitamina C pura con AHA/BHA, peróxido de benzoilo con retinol...) y redundancias. Sé rigurosa: si no hay conflictos reales, lista vacía. Idioma: español. JSON:\n"
    '{"conflicts": [{"a": "nombre exacto del producto", "b": "nombre exacto del otro producto", "severity": "leve|importante", "reason": "por qué, 1 frase", "advice": "cómo usarlos (mañana/noche, días alternos...), 1 frase"}], "summary": "1 frase general"}'
)


@api.get("/shelf/conflicts")
async def shelf_conflicts(user: dict = Depends(S.current_user)):
    items = await db.shelf.find({"user_id": user["id"], "status": "tengo"}, {"_id": 0}).sort("id", 1).to_list(30)
    if len(items) < 2:
        return {"conflicts": [], "summary": "", "count": len(items), "provisional": True}
    sig = "|".join(i["id"] for i in items) + f"|{user.get('skin_type')}"
    hit = await db.shelf_conflicts.find_one({"user_id": user["id"], "sig": sig}, {"_id": 0})
    if not hit:
        lines = "\n".join(f"- {i['name']} ({i['brand']}): {', '.join(i.get('actives') or []) or 'activos desconocidos'}" for i in items)
        try:
            res = await llm_json(CONFLICT_SYSTEM, f"Perfil: {profile_text(user)}.\nProductos que usa:\n{lines}")
        except Exception:
            logger.exception("conflicts failed")
            raise HTTPException(502, "Ona no pudo revisar tu neceser ahora. Inténtalo de nuevo.")
        hit = {"user_id": user["id"], "sig": sig, "conflicts": (res.get("conflicts") or [])[:8], "summary": res.get("summary") or ""}
        await db.shelf_conflicts.update_one({"user_id": user["id"]}, {"$set": hit}, upsert=True)
    return {"conflicts": hit["conflicts"], "summary": hit["summary"], "count": len(items), "provisional": True}


# ---------------------------------------------------------------- Ficha de tratamiento
TREATMENT_SYSTEM = (
    "Eres Ona, asistente de un centro de estética. Redactas la ficha informativa de un tratamiento de cabina para clientas, con rigor y sin promesas exageradas ni términos médicos. Idioma: español. JSON:\n"
    '{"intro": "2 frases", "for_whom": ["3-4 perfiles o necesidades"], "benefits": ["3-5 beneficios realistas"], "steps": ["4-6 pasos habituales de la sesión"], "aftercare": ["3-4 cuidados posteriores"], '
    '"not_recommended": ["2-4 casos en los que conviene consultar antes o no hacerlo"], "frequency": "frecuencia orientativa, 1 frase"}'
)


@api.get("/services/{sid}/detail")
async def service_detail(sid: str):
    svc = await db.services.find_one({"id": sid, "active": True}, {"_id": 0})
    if not svc:
        raise HTTPException(404, "Tratamiento no encontrado")
    if not svc.get("detail"):
        try:
            d = await llm_json(TREATMENT_SYSTEM, f"Tratamiento: {svc['name']} ({svc['category']}, {svc['duration']} min). Descripción del centro: {svc['description']}")
        except Exception:
            logger.exception("treatment detail failed")
            raise HTTPException(502, "No pudimos cargar la ficha ahora. Inténtalo de nuevo.")
        svc["detail"] = {k: d.get(k) or ([] if k != "intro" and k != "frequency" else "") for k in ["intro", "for_whom", "benefits", "steps", "aftercare", "not_recommended", "frequency"]}
        svc["detail"]["reviewed"] = False
        await db.services.update_one({"id": sid}, {"$set": {"detail": svc["detail"]}})
    return svc


ING_SYSTEM = (
    "Eres una experta en ingredientes cosméticos (INCI). Explicas un ingrediente a una clienta sin conocimientos técnicos, con rigor y sin alarmismo. Idioma: español. JSON:\n"
    '{"known": true|false, "name": "NOMBRE INCI", "common": "nombre común", "also_known": [""], "category": "", "what_is": "qué es, 2-3 frases", "what_for": "para qué sirve exactamente en cosmética, 2-3 frases", '
    '"how_it_works": "cómo actúa en la piel, 2 frases", "benefits": ["3-5 beneficios"], "good_for": ["tipos de piel o necesidades a los que beneficia"], '
    '"caution_skin_types": ["subconjunto de: seca, grasa, mixta, normal, sensible"], "cautions": "precauciones de uso; vacío si no hay", "contraindications": "contraindicaciones (embarazo, alergias, tratamientos...); vacío si no hay", '
    '"combine_with": ["ingredientes con los que combina bien"], "avoid_with": ["ingredientes con los que conviene no mezclarlo"], "origin": "origen (vegetal, sintético...)", "irritancy": "baja|media|alta", "comedogenic": 0}\n'
    "'comedogenic' de 0 a 5. Si no es un ingrediente cosmético reconocible, known=false."
)


@api.get("/ingredients/{name:path}")
async def ingredient_detail(name: str, user: dict = Depends(S.current_user)):
    slug = re.sub(r"\s+", " ", name.strip().lower())[:80]
    if len(slug) < 2:
        raise HTTPException(400, "Ingrediente no válido")
    ing = await db.ingredients.find_one({"slug": slug}, {"_id": 0})
    if not ing:
        try:
            ing = await llm_json(ING_SYSTEM, f"Ingrediente: {slug}")
        except Exception:
            logger.exception("ingredient failed")
            raise HTTPException(502, "No pudimos cargar la ficha ahora. Inténtalo de nuevo.")
        if not ing.get("known"):
            raise HTTPException(404, "No tenemos información fiable sobre este ingrediente. Pregunta a tu asesora.")
        ing["slug"] = slug
        await db.ingredients.update_one({"slug": slug}, {"$set": ing}, upsert=True)
    reasons = []
    if user.get("skin_type") in (ing.get("caution_skin_types") or []):
        reasons.append(f"puede no ser la mejor opción para piel {user['skin_type']}")
    if user.get("sensitivity") == "alta" and ing.get("irritancy") in ("media", "alta"):
        reasons.append("tu piel reacciona con facilidad y este ingrediente puede irritar")
    if (user.get("skin_type") in ("grasa", "mixta") or "acne" in (user.get("concerns") or [])) and int(ing.get("comedogenic") or 0) >= 3:
        reasons.append("puede obstruir los poros")
    ing["for_you"] = {"level": "precaucion" if reasons else "ok", "reasons": reasons, "has_profile": bool(user.get("skin_type"))}
    return ing


# ---------------------------------------------------------------- Pre-diagnóstico de piel (lo valida Montse)
SKIN_SYSTEM = (
    "Eres una esteticista experta que hace una PRE-EVALUACIÓN orientativa de la piel a partir de una foto del rostro y un cuestionario. No es un diagnóstico médico. Idioma: español, tono cálido. JSON:\n"
    '{"photo_quality": {"ok": true|false, "issues": ["problemas de la foto: poca luz, maquillaje, desenfoque, no se ve el rostro..."]}, "skin_type": "seca|grasa|mixta|normal|sensible", "confidence": "baja|media|alta", '
    '"hydration": "baja|media|alta", "oiliness": "baja|media|alta", "sensitivity": "baja|media|alta", "concerns": ["subconjunto de: manchas, arrugas, deshidratacion, acne, ojeras, rojeces, firmeza, tono"], '
    '"observations": ["3-5 observaciones concretas, citando si vienen de la foto o del cuestionario"], "care_focus": ["2-3 prioridades de cuidado"], "see_professional": "si algo conviene que lo valore un dermatólogo, dilo con tacto; si no, cadena vacía"}\n'
    "Si la foto no permite valorar la piel, photo_quality.ok=false y basa la pre-evaluación solo en el cuestionario con confidence=baja."
)


async def run_skin_analysis(aid: str, user: dict, answers: dict, image_b64: Optional[str]):
    try:
        pre = await llm_json(SKIN_SYSTEM, f"Cuestionario de la clienta {user.get('name')}:\n{json.dumps(answers, ensure_ascii=False)}", image_b64)
        if pre.get("skin_type") not in SKIN_TYPES:
            raise ValueError("tipo de piel no válido")
        pre["concerns"] = [c for c in pre.get("concerns") or [] if c in CONCERN_IDS]
        await db.skin_analyses.update_one({"id": aid}, {"$set": {"pre": pre, "status": "pending_review"}})
    except Exception as exc:
        logger.exception("skin analysis failed")
        await db.skin_analyses.update_one({"id": aid}, {"$set": {"status": "pending_review", "pre": None, "error": str(exc)[:200]}})


@api.post("/skin-analysis")
async def create_skin_analysis(answers: str = Form("{}"), photo: Optional[UploadFile] = File(None), user: dict = Depends(S.current_user)):
    try:
        ans = json.loads(answers)
        assert isinstance(ans, dict) and ans
    except Exception:
        raise HTTPException(400, "Completa el cuestionario")
    path, b64 = None, None
    if photo:
        path, data = await S.save_photo(photo, user)
        b64 = base64.b64encode(data).decode()
        await db.diary.insert_one({"id": S.new_id(), "user_id": user["id"], "date": S.now_utc().date().isoformat(), "photo_path": path, "note": "Foto del pre-diagnóstico de piel", "feeling": None, "source": "diagnostico", "created_at": S.now_utc().isoformat()})
    rec = {"id": S.new_id(), "user_id": user["id"], "client_name": user["name"], "answers": ans, "photo_path": path, "status": "generating", "pre": None, "final": None, "created_at": S.now_utc().isoformat()}
    await db.skin_analyses.insert_one(dict(rec))
    asyncio.create_task(run_skin_analysis(rec["id"], user, ans, b64))
    return rec


@api.get("/skin-analysis/latest")
async def latest_skin_analysis(user: dict = Depends(S.current_user)):
    rec = await db.skin_analyses.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1)
    return rec[0] if rec else None


@api.get("/admin/skin-analyses")
async def admin_skin_analyses(_: dict = Depends(S.admin_user)):
    return await db.skin_analyses.find({"status": {"$in": ["generating", "pending_review"]}}, {"_id": 0}).sort("created_at", 1).to_list(100)


class ValidateIn(BaseModel):
    skin_type: str
    concerns: List[str] = []
    sensitivity: Optional[str] = None
    note: str = ""


@api.post("/admin/skin-analyses/{aid}/validate")
async def validate_skin_analysis(aid: str, body: ValidateIn, admin: dict = Depends(S.admin_user)):
    rec = await db.skin_analyses.find_one({"id": aid}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Análisis no encontrado")
    if body.skin_type not in SKIN_TYPES:
        raise HTTPException(400, "Tipo de piel no válido")
    final = {"skin_type": body.skin_type, "concerns": [c for c in body.concerns if c in CONCERN_IDS], "sensitivity": body.sensitivity if body.sensitivity in ("baja", "media", "alta") else None,
             "note": body.note.strip(), "validated_by": admin["name"], "validated_at": S.now_utc().isoformat()}
    await db.skin_analyses.update_one({"id": aid}, {"$set": {"final": final, "status": "validated"}})
    upd = {"skin_type": final["skin_type"], "concerns": final["concerns"], "skin_validated": True}
    if final["sensitivity"]:
        upd["sensitivity"] = final["sensitivity"]
    await db.users.update_one({"id": rec["user_id"]}, {"$set": upd})
    await notify(rec["user_id"], "diagnostico", "Tu diagnóstico de piel está listo", f"{admin['name']} ha revisado tu pre-evaluación. Ya puedes ver tu diagnóstico.", "/prediagnostico", key=f"skin-{aid}")
    return {"ok": True}


# ---------------------------------------------------------------- Citas: varios tratamientos en una visita
async def load_services(ids: List[str]) -> List[dict]:
    out = []
    for i in ids[:4]:
        s = await db.services.find_one({"id": i, "active": True}, {"_id": 0})
        if not s:
            raise HTTPException(404, "Servicio no encontrado")
        out.append(s)
    if not out:
        raise HTTPException(400, "Elige al menos un tratamiento")
    return out


def parse_ids(service_ids: str) -> List[str]:
    return [x for x in service_ids.split(",") if x]


async def visit_slots(services: List[dict], day: str, staff_pref: Optional[str] = None) -> List[dict]:
    """Huecos en los que todos los tratamientos caben seguidos (cada uno con la profesional adecuada)."""
    per = []
    for i, svc in enumerate(services):
        sl = await S.compute_slots(svc, day, staff_pref)
        if not sl and staff_pref and i > 0:
            sl = await S.compute_slots(svc, day, None)
        per.append(sl)
    out = []
    for first in per[0]:
        parts = [{"service_id": services[0]["id"], "service_name": services[0]["name"], **{k: first[k] for k in ["start", "end", "staff_id", "staff_name"]}}]
        ok = True
        for i in range(1, len(services)):
            end = S.to_min(parts[-1]["end"])
            want = math.ceil(end / S.STEP) * S.STEP
            nxt = next((s for s in per[i] if want <= S.to_min(s["start"]) <= want + S.STEP), None)
            if not nxt:
                ok = False
                break
            parts.append({"service_id": services[i]["id"], "service_name": services[i]["name"], **{k: nxt[k] for k in ["start", "end", "staff_id", "staff_name"]}})
        if ok:
            names = list(dict.fromkeys(p["staff_name"] for p in parts))
            out.append({"start": first["start"], "end": parts[-1]["end"], "staff_id": first["staff_id"], "staff_name": " y ".join(names), "score": first["score"],
                        "optimal": first.get("optimal", False), "bonus_points": first.get("bonus_points", 0), "parts": parts})
    return out


@api.get("/visit/slots")
async def get_visit_slots(service_ids: str, date: str, staff_id: Optional[str] = None):
    return await visit_slots(await load_services(parse_ids(service_ids)), date, staff_id)


@api.get("/visit/suggest")
async def suggest_visit(service_ids: str, staff_id: Optional[str] = None, start_date: Optional[str] = None):
    services = await load_services(parse_ids(service_ids))
    today = datetime.now(TZ).date()
    try:
        d0 = max(today, date_cls.fromisoformat(start_date)) if start_date else today
    except ValueError:
        d0 = today
    out = []
    for i in range(14):
        d = d0 + timedelta(days=i)
        for s in await visit_slots(services, d.isoformat(), staff_id):
            if s["optimal"]:
                out.append({**s, "date": d.isoformat()})
        if len(out) >= 6:
            break
    out.sort(key=lambda x: (x["date"], -x["score"]))
    return out[:6]


@api.get("/visit/month")
async def visit_month(service_ids: str, month: str, staff_id: Optional[str] = None):
    services = await load_services(parse_ids(service_ids))
    try:
        y, m = [int(x) for x in month.split("-")]
        d = date_cls(y, m, 1)
    except ValueError:
        raise HTTPException(400, "Mes no válido")
    today = datetime.now(TZ).date()
    out = {}
    while d.month == m:
        if today <= d <= today + timedelta(days=75):
            sl = await visit_slots(services, d.isoformat(), staff_id)
            if sl:
                out[d.isoformat()] = {"count": len(sl), "optimal": any(s["optimal"] for s in sl)}
        d += timedelta(days=1)
    return out


class VisitIn(BaseModel):
    service_ids: List[str]
    date: str
    start: str
    staff_id: Optional[str] = None
    notes: Optional[str] = None


@api.post("/visit")
async def create_visit(body: VisitIn, user: dict = Depends(S.current_user)):
    services = await load_services(body.service_ids)
    slots = await visit_slots(services, body.date, body.staff_id)
    match = next((s for s in slots if s["start"] == body.start), None)
    if not match:
        raise HTTPException(409, "Ese hueco ya no está disponible. Elige otro.")
    visit_id = S.new_id() if len(services) > 1 else None
    created = []
    for i, (svc, part) in enumerate(zip(services, match["parts"])):
        appt = {
            "id": S.new_id(), "visit_id": visit_id, "user_id": user["id"], "client_name": user["name"], "client_phone": user.get("phone"),
            "service_id": svc["id"], "service_name": svc["name"], "category": svc["category"], "price": svc["price"], "duration": svc["duration"],
            "date": body.date, "start": part["start"], "end": part["end"], "staff_id": part["staff_id"], "staff_name": part["staff_name"], "notes": body.notes,
            "optimal": match["optimal"] and i == 0, "bonus_points": match["bonus_points"] if i == 0 else 0, "status": "pending", "admin_message": None, "created_at": S.now_utc().isoformat(),
        }
        await db.appointments.insert_one(dict(appt))
        created.append(appt)
    await db.waitlist.update_many({"user_id": user["id"], "active": True, "service_ids": body.service_ids, "date_from": {"$lte": body.date}, "date_to": {"$gte": body.date}}, {"$set": {"active": False}})
    return {"visit_id": visit_id, "date": body.date, "start": match["start"], "end": match["end"], "staff_name": match["staff_name"], "optimal": match["optimal"], "bonus_points": match["bonus_points"],
            "service_name": " + ".join(s["name"] for s in services), "appointments": created}


# ---------------------------------------------------------------- Lista de espera
class WaitIn(BaseModel):
    service_ids: List[str]
    date_from: str
    date_to: str
    period: str = "any"  # any | am | pm


def in_period(slot: dict, period: str) -> bool:
    return period == "any" or (period == "am") == (slot["start"] < "14:00")


@api.post("/waitlist")
async def join_waitlist(body: WaitIn, user: dict = Depends(S.current_user)):
    services = await load_services(body.service_ids)
    try:
        d1, d2 = date_cls.fromisoformat(body.date_from), date_cls.fromisoformat(body.date_to)
    except ValueError:
        raise HTTPException(400, "Fechas no válidas")
    if d2 < d1 or (d2 - d1).days > 31 or body.period not in ("any", "am", "pm"):
        raise HTTPException(400, "Rango de fechas no válido")
    w = {"id": S.new_id(), "user_id": user["id"], "client_name": user["name"], "service_ids": body.service_ids, "service_name": " + ".join(s["name"] for s in services),
         "date_from": body.date_from, "date_to": body.date_to, "period": body.period, "active": True, "offer": None, "created_at": S.now_utc().isoformat()}
    await db.waitlist.insert_one(dict(w))
    return w


@api.get("/waitlist")
async def my_waitlist(user: dict = Depends(S.current_user)):
    today = datetime.now(TZ).date().isoformat()
    return await db.waitlist.find({"user_id": user["id"], "active": True, "date_to": {"$gte": today}}, {"_id": 0}).sort("created_at", -1).to_list(20)


@api.delete("/waitlist/{wid}")
async def leave_waitlist(wid: str, user: dict = Depends(S.current_user)):
    await db.waitlist.update_one({"id": wid, "user_id": user["id"]}, {"$set": {"active": False}})
    return {"ok": True}


async def check_waitlist(day: str):
    """Tras liberarse un hueco, avisa a quien esperaba ese día."""
    try:
        for w in await db.waitlist.find({"active": True, "date_from": {"$lte": day}, "date_to": {"$gte": day}}, {"_id": 0}).to_list(100):
            services = await load_services(w["service_ids"])
            free = [s for s in await visit_slots(services, day) if in_period(s, w["period"])]
            if not free:
                continue
            offer = {"date": day, "start": free[0]["start"], "staff_name": free[0]["staff_name"]}
            await db.waitlist.update_one({"id": w["id"]}, {"$set": {"offer": offer}})
            d = date_cls.fromisoformat(day)
            await notify(w["user_id"], "lista_espera", "Se ha liberado un hueco", f"{w['service_name']}: {S.WEEKDAYS[d.weekday()]} {d.day}/{d.month} a las {offer['start']}. Resérvalo antes de que se ocupe.",
                         "/(tabs)/citas", key=f"wl-{w['id']}-{day}-{offer['start']}")
    except Exception:
        logger.exception("waitlist check failed")


# ---------------------------------------------------------------- Plan de tratamiento recurrente
REPEAT_DEFAULT = {"Faciales": 30, "Corporales": 14, "Rituales": 45, "Depilación": 30}


@api.get("/plan")
async def treatment_plan(user: dict = Depends(S.current_user)):
    today = datetime.now(TZ).date()
    appts = await db.appointments.find({"user_id": user["id"], "status": {"$in": ["completed", "confirmed", "pending"]}}, {"_id": 0}).sort("date", 1).to_list(500)
    by: dict = {}
    for a in appts:
        by.setdefault(a["service_id"], []).append(a)
    out = []
    for sid, lst in by.items():
        if any(a["status"] in S.ACTIVE_STATUSES and a["date"] >= today.isoformat() for a in lst):
            continue  # ya tiene la siguiente sesión reservada
        done = [a for a in lst if a["status"] == "completed"]
        svc = await db.services.find_one({"id": sid, "active": True}, {"_id": 0})
        if not done or not svc:
            continue
        repeat = svc.get("repeat_days") or REPEAT_DEFAULT.get(svc["category"], 30)
        nxt = date_cls.fromisoformat(done[-1]["date"]) + timedelta(days=repeat)
        out.append({"service_id": sid, "service_name": svc["name"], "last_date": done[-1]["date"], "next_date": max(nxt, today).isoformat(), "ideal_date": nxt.isoformat(),
                    "days_left": (nxt - today).days, "repeat_days": repeat, "sessions": len(done)})
    return sorted(out, key=lambda x: x["days_left"])


# ---------------------------------------------------------------- Calendario del móvil (.ics)
@api.get("/appointments/{aid}/ics")
async def appointment_ics(aid: str, token: str):
    user = await S.user_from_token(token)
    a = await db.appointments.find_one({"id": aid, "user_id": user["id"]}, {"_id": 0})
    if not a:
        raise HTTPException(404, "Cita no encontrada")
    fmt = lambda hhmm: a["date"].replace("-", "") + "T" + hhmm.replace(":", "") + "00"  # noqa: E731
    ics = "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Montse Jimenez Estetica//ES", "BEGIN:VEVENT", f"UID:{a['id']}@montsejimenez", f"DTSTAMP:{S.now_utc().strftime('%Y%m%dT%H%M%SZ')}",
                       f"DTSTART;TZID=Europe/Madrid:{fmt(a['start'])}", f"DTEND;TZID=Europe/Madrid:{fmt(a['end'])}", f"SUMMARY:{a['service_name']} · Montse Jiménez Estética",
                       f"LOCATION:{CENTER['address']}", f"DESCRIPTION:Con {a['staff_name']}", "END:VEVENT", "END:VCALENDAR"])
    return Response(content=ics, media_type="text/calendar", headers={"Content-Disposition": 'attachment; filename="cita-montse-jimenez.ics"'})


# ---------------------------------------------------------------- Trayecto: hora de salida e incidencias
MODES = {"car": "En coche", "moto": "En moto", "transit": "Transporte público", "bike": "En bici", "foot": "A pie"}
OSRM = {"car": "routed-car", "moto": "routed-car", "bike": "routed-bike", "foot": "routed-foot", "transit": "routed-foot"}
TT_MODE = {"car": "car", "moto": "motorcycle", "bike": "bicycle", "foot": "pedestrian"}
MARGIN = {"car": 13, "moto": 8, "transit": 8, "bike": 8, "foot": 5}  # llegar 5 min antes + aparcar
_lock, _last, _cache = asyncio.Lock(), [0.0], {}


async def polite_get(url: str, **kw):
    async with _lock:  # máx. 1 petición/segundo a los servicios abiertos
        wait = 1.05 - (time.monotonic() - _last[0])
        if wait > 0:
            await asyncio.sleep(wait)
        r = await http.get(url, headers={"User-Agent": UA}, **kw)
        _last[0] = time.monotonic()
    r.raise_for_status()
    return r


def km_to_center(lat: float, lon: float) -> float:
    kx = 111.32 * math.cos(math.radians(CENTER["lat"]))
    return math.hypot((lon - CENTER["lon"]) * kx, (lat - CENTER["lat"]) * 110.54)


BCN_BOX = "1.90,41.62,2.35,41.25"  # área metropolitana de Barcelona


async def _geocode_once(q: str, local: bool) -> Optional[dict]:
    if tomtom_key():
        extra = {"lat": CENTER["lat"], "lon": CENTER["lon"], "radius": 25000} if local else {}
        r = await http.get(f"https://api.tomtom.com/search/2/geocode/{quote(q, safe='')}.json", params={"key": tomtom_key(), "countrySet": "ES", "language": "es-ES", "limit": 1, **extra})
        res = (r.json().get("results") or [None])[0]
        return {"lat": res["position"]["lat"], "lon": res["position"]["lon"], "label": res["address"]["freeformAddress"]} if res else None
    extra = {"viewbox": BCN_BOX, "bounded": 1} if local else {}
    r = await polite_get("https://nominatim.openstreetmap.org/search", params={"q": q, "format": "jsonv2", "limit": 1, "countrycodes": "es", **extra})
    res = (r.json() or [None])[0]
    return {"lat": float(res["lat"]), "lon": float(res["lon"]), "label": res["display_name"]} if res else None


async def geocode(q: str) -> Optional[dict]:
    key = "v4:" + re.sub(r"\s+", " ", q.strip().lower())
    hit = await db.geocache.find_one({"q": key}, {"_id": 0})
    if hit:
        return hit
    try:
        # Sin ciudad indicada, una calle puede existir en otra provincia: buscamos primero en Barcelona
        found = None if "," in q else await _geocode_once(q, True)
        if not found:
            found = await _geocode_once(q, False)
    except Exception:
        logger.exception("geocode failed")
        raise HTTPException(502, "No pudimos localizar la dirección ahora. Inténtalo de nuevo.")
    if found:
        await db.geocache.insert_one({"q": key, **found})
        found.pop("_id", None)
    return found


async def route(lat: float, lon: float, mode: str) -> dict:
    ck = (round(lat, 4), round(lon, 4), mode)
    hit = _cache.get(ck)
    if hit and time.time() - hit[0] < 300:
        return hit[1]
    if tomtom_key() and mode in TT_MODE:
        r = await http.get(f"https://api.tomtom.com/routing/1/calculateRoute/{lat},{lon}:{CENTER['lat']},{CENTER['lon']}/json",
                           params={"key": tomtom_key(), "travelMode": TT_MODE[mode], "traffic": "true", "routeType": "fastest", "routeRepresentation": "polyline", "language": "es-ES"})
        r.raise_for_status()
        rt = r.json()["routes"][0]
        sm = rt["summary"]
        res = {"duration_min": math.ceil(sm["travelTimeInSeconds"] / 60), "distance_km": round(sm["lengthInMeters"] / 1000, 1), "delay_min": round(sm.get("trafficDelayInSeconds", 0) / 60),
               "live": True, "source": "TomTom (tráfico en directo)", "geometry": [[p["longitude"], p["latitude"]] for leg in rt["legs"] for p in leg["points"]]}
    else:
        r = await polite_get(f"https://routing.openstreetmap.de/{OSRM[mode]}/route/v1/driving/{lon},{lat};{CENTER['lon']},{CENTER['lat']}", params={"overview": "simplified", "geometries": "geojson", "steps": "false"})
        data = r.json()
        if data.get("code") != "Ok" or not data.get("routes"):
            raise HTTPException(502, "No pudimos calcular la ruta")
        x = data["routes"][0]
        km = x["distance"] / 1000
        if mode == "transit":  # sin horarios en directo: estimación por distancia
            res = {"duration_min": math.ceil(12 + km / 17 * 60) if km > 1 else math.ceil(x["duration"] / 60), "distance_km": round(km, 1), "delay_min": 0, "live": False, "source": "Estimación por distancia (sin horarios en directo)", "geometry": []}
        else:
            res = {"duration_min": math.ceil(x["duration"] / 60), "distance_km": round(km, 1), "delay_min": 0, "live": False, "source": "OpenStreetMap / OSRM (sin tráfico en directo)", "geometry": x["geometry"]["coordinates"]}
    _cache[ck] = (time.time(), res)
    return res


async def sct_incidents() -> List[dict]:
    hit = _cache.get("sct")
    if hit and time.time() - hit[0] < 180:
        return hit[1]
    out = []
    try:
        r = await http.get("http://www.gencat.cat/transit/opendata/incidenciesGML.xml", headers={"User-Agent": UA})
        r.raise_for_status()
        for el in ET.fromstring(r.content).iter():
            if not el.tag.endswith("mct2_v_afectacions_data"):
                continue
            f = {c.tag.split("}")[-1]: (c.text or "") for c in el}
            coords = next((c.text for c in el.iter() if c.tag.endswith("coordinates")), None)
            if not coords:
                continue
            lon, lat = [float(v) for v in coords.strip().split(",")[:2]]
            out.append({"id": f.get("identificador"), "lat": lat, "lon": lon, "road": f.get("carretera"), "cause": f.get("causa"), "description": f.get("descripcio"), "type": f.get("descripcio_tipus"),
                        "towards": f.get("cap_a"), "level": int(f.get("nivell") or 0), "at": f.get("data")})
    except Exception:
        logger.exception("SCT feed failed")
        return hit[1] if hit else []
    _cache["sct"] = (time.time(), out)
    return out


def near_route(inc: dict, geometry: list, meters: float = 350) -> bool:
    kx = 111320 * math.cos(math.radians(inc["lat"]))
    px, py = inc["lon"] * kx, inc["lat"] * 110540
    for (lon1, lat1), (lon2, lat2) in zip(geometry, geometry[1:]):
        ax, ay, bx, by = lon1 * kx, lat1 * 110540, lon2 * kx, lat2 * 110540
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) if dx or dy else 0
        if math.hypot(px - (ax + t * dx), py - (ay + t * dy)) <= meters:
            return True
    return False


class TravelPrefs(BaseModel):
    mode: str
    label: str = "Casa"
    address: Optional[str] = None
    lat: Optional[float] = Field(None, ge=-90, le=90)
    lon: Optional[float] = Field(None, ge=-180, le=180)


@api.get("/travel/prefs")
async def get_travel_prefs(user: dict = Depends(S.current_user)):
    return {"prefs": user.get("travel"), "modes": MODES, "center": CENTER}


@api.put("/travel/prefs")
async def set_travel_prefs(body: TravelPrefs, user: dict = Depends(S.current_user)):
    if body.mode not in MODES:
        raise HTTPException(400, "Medio de transporte no válido")
    if body.lat is not None and body.lon is not None:
        t = {"mode": body.mode, "label": body.label[:30] or "Mi ubicación", "address": body.address or "Ubicación del móvil", "lat": body.lat, "lon": body.lon}
    elif body.address and len(body.address.strip()) >= 4:
        g = await geocode(body.address.strip()[:200])
        if not g:
            raise HTTPException(404, "No encontramos esa dirección. Añade calle, número y ciudad.")
        t = {"mode": body.mode, "label": body.label[:30] or "Casa", "address": g["label"], "lat": g["lat"], "lon": g["lon"]}
    elif user.get("travel"):
        t = {**user["travel"], "mode": body.mode}
    else:
        raise HTTPException(400, "Indica desde dónde sales")
    await db.users.update_one({"id": user["id"]}, {"$set": {"travel": t}})
    return {"prefs": t}


async def travel_plan(a: dict, travel: dict, lat: Optional[float] = None, lon: Optional[float] = None) -> dict:
    mode = travel["mode"]
    o_lat, o_lon = (lat, lon) if lat is not None and lon is not None else (travel["lat"], travel["lon"])
    rt = await route(o_lat, o_lon, mode)
    incidents = []
    if mode in ("car", "moto") and rt["geometry"]:
        incidents = [{k: i[k] for k in ["id", "road", "cause", "description", "type", "towards", "level"]} for i in await sct_incidents() if near_route(i, rt["geometry"])]
    worst = max([i["level"] for i in incidents] + [0])
    extra = 0 if rt["live"] else (20 if worst >= 4 else 10 if worst >= 2 else 5 if worst == 1 else 0)  # con TomTom el retraso ya va en la duración
    start = datetime.fromisoformat(f"{a['date']}T{a['start']}:00").replace(tzinfo=TZ)
    leave = start - timedelta(minutes=rt["duration_min"] + MARGIN[mode] + extra)
    tm = {"car": "driving", "moto": "driving", "transit": "transit", "bike": "bicycling", "foot": "walking"}[mode]
    return {
        "configured": True, "mode": mode, "mode_label": MODES[mode], "origin_label": "Tu ubicación actual" if lat is not None else travel["label"], "origin_address": travel.get("address"),
        "duration_min": rt["duration_min"], "distance_km": rt["distance_km"], "margin_min": MARGIN[mode], "incident_margin_min": extra, "traffic_delay_min": rt["delay_min"],
        "leave_at": leave.strftime("%H:%M"), "leave_iso": leave.isoformat(), "appointment_start": a["start"], "minutes_to_leave": round((leave - datetime.now(TZ)).total_seconds() / 60),
        "incidents": incidents, "live_traffic": rt["live"], "source": rt["source"], "incident_source": "Servei Català de Trànsit (tiempo real)" if mode in ("car", "moto") else None,
        "approximate": mode == "transit" and not rt["live"],
        "maps_url": f"https://www.google.com/maps/dir/?api=1&origin={o_lat},{o_lon}&destination={CENTER['lat']},{CENTER['lon']}&travelmode={tm}", "updated_at": S.now_utc().isoformat(),
    }


@api.get("/appointments/{aid}/travel")
async def appointment_travel(aid: str, lat: Optional[float] = Query(None, ge=-90, le=90), lon: Optional[float] = Query(None, ge=-180, le=180), user: dict = Depends(S.current_user)):
    a = await db.appointments.find_one({"id": aid, "user_id": user["id"]}, {"_id": 0})
    if not a:
        raise HTTPException(404, "Cita no encontrada")
    if not user.get("travel"):
        return {"configured": False, "center": CENTER}
    try:
        return await travel_plan(a, user["travel"], lat, lon)
    except HTTPException:
        raise
    except Exception:
        logger.exception("travel plan failed")
        raise HTTPException(502, "No pudimos calcular el trayecto ahora. Inténtalo en unos minutos.")


async def leave_alerts_loop():
    """Cada 5 min: avisa de la hora de salida (y de incidencias) a quien tiene cita hoy."""
    while True:
        try:
            now = datetime.now(TZ)
            today = now.date().isoformat()
            seen = set()
            for a in await db.appointments.find({"date": today, "status": "confirmed", "start": {"$gt": now.strftime("%H:%M")}}, {"_id": 0}).sort("start", 1).to_list(200):
                if a["user_id"] in seen:
                    continue  # solo la primera cita de la visita
                seen.add(a["user_id"])
                u = await db.users.find_one({"id": a["user_id"]}, {"_id": 0})
                if not u or not u.get("travel"):
                    continue
                p = await travel_plan(a, u["travel"])
                if p["incidents"] and p["minutes_to_leave"] <= 90:
                    i = p["incidents"][0]
                    await notify(u["id"], "incidencia", "Incidencia en tu ruta al centro", f"{i['cause'] or i['type']} en {i['road']}. Te recomendamos salir a las {p['leave_at']} para llegar a tu cita de las {a['start']}.",
                                 "/(tabs)/citas", key=f"inc-{a['id']}-{i['id']}")
                if p["minutes_to_leave"] <= 15:
                    await notify(u["id"], "salida", "Es hora de salir hacia tu cita", f"Sal a las {p['leave_at']} ({p['mode_label'].lower()}, {p['duration_min']} min) para llegar a tu {a['service_name']} de las {a['start']}.",
                                 "/(tabs)/citas", key=f"leave-{a['id']}-{today}")
        except Exception:
            logger.exception("leave alerts failed")
        await asyncio.sleep(300)


@S.app.on_event("startup")
async def start_extras():
    S.app.state.leave_task = asyncio.create_task(leave_alerts_loop())


# ---------------------------------------------------------------- Inicio: panel personal de la clienta
@api.get("/home")
async def home_summary(date: Optional[str] = None, user: dict = Depends(S.current_user)):
    uid = user["id"]
    try:
        today = date_cls.fromisoformat(date) if date else datetime.now(TZ).date()
    except ValueError:
        today = datetime.now(TZ).date()
    appts = await db.appointments.find({"user_id": uid}, {"_id": 0}).sort("date", -1).to_list(300)
    done = [a for a in appts if a["status"] == "completed"]
    # Profesional de referencia: la asignada por el centro o, si no, con quien más ha venido
    pid = user.get("professional_id")
    if not pid:
        count: dict = {}
        for a in appts:
            if a["status"] != "cancelled":
                count[a["staff_id"]] = count.get(a["staff_id"], 0) + 1
        pid = max(count, key=count.get) if count else "montse"
    pro = await db.staff.find_one({"id": pid}, {"_id": 0}) or await db.staff.find_one({"id": "montse"}, {"_id": 0})
    routine = await S.build_routine(user)
    log = await db.routine_log.find_one({"user_id": uid, "date": today.isoformat()}, {"_id": 0}) or {}
    steps = log.get("steps", [])
    part = lambda key: {"total": len(routine[key]), "done": len([s for s in routine[key] if s["id"] in steps])}  # noqa: E731
    act = []
    for p in await db.points_log.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(6):
        act.append({"icon": "award", "title": p["reason"], "detail": f"{'+' if p['points'] > 0 else ''}{p['points']} puntos", "at": p["created_at"]})
    for a in appts[:6]:
        label = {"pending": "Cita solicitada", "confirmed": "Cita confirmada", "completed": "Tratamiento realizado", "cancelled": "Cita cancelada", "rejected": "Cita no confirmada"}.get(a["status"], "Cita")
        act.append({"icon": "calendar", "title": f"{label}: {a['service_name']}", "detail": f"{a['date'][8:]}/{a['date'][5:7]} a las {a['start']} con {a['staff_name']}", "at": a["created_at"]})
    for sc in await db.scans.find({"user_id": uid}, {"_id": 0, "ingredients": 0}).sort("created_at", -1).to_list(4):
        act.append({"icon": "maximize", "title": f"Producto analizado: {sc['product_name']}", "detail": f"Puntuación {sc.get('score', '—')} de 100", "at": sc["created_at"]})
    for d in await db.diary.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(4):
        act.append({"icon": "camera", "title": "Nueva entrada en tu diario de piel", "detail": d.get("note") or "", "at": d["created_at"]})
    for m in await db.advisor_messages.find({"user_id": uid, "sender": "advisor", "status": "approved"}, {"_id": 0}).sort("approved_at", -1).to_list(3):
        act.append({"icon": "check-circle", "title": f"{m.get('approved_by', 'Montse')} aprobó un consejo de Ona", "detail": m["content"][:70], "at": m.get("approved_at") or m["created_at"]})
    act.sort(key=lambda x: x["at"], reverse=True)
    return {
        "name": user["name"], "points": (await db.users.find_one({"id": uid}, {"_id": 0})).get("points", 0), **(await S.tier_info(uid)),
        "professional": {k: pro.get(k) for k in ["id", "name", "role", "image"]}, "whatsapp": "34696750212",
        "stats": {"treatments": len(done), "last_visit": done[0]["date"] if done else None, "member_since": user.get("created_at", "")[:10],
                  "coupons": await db.coupons.count_documents({"user_id": uid, "used": False})},
        "routine": {"am": part("am"), "pm": part("pm")},
        "activity": act[:6],
        "history": [{k: a[k] for k in ["id", "service_id", "service_name", "date", "staff_name"]} for a in done[:4]],
    }
