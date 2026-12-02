import asyncio
import base64
import json
import logging
import os
import re
import uuid
from contextlib import suppress
from datetime import datetime, timedelta, timezone, date as date_cls
from pathlib import Path
from typing import List, Optional

import bcrypt
import jwt
import requests
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import HTMLResponse, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.concurrency import run_in_threadpool
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY")
APP_NAME = os.environ.get("APP_NAME", "montse-jimenez-estetica")
LLM_PROVIDER, LLM_MODEL = "openai", "gpt-5.4"

try:  # Stripe's bundled CA list can miss the proxy's issuer; use certifi's
    import certifi
    import stripe as _stripe_lib

    _stripe_lib.ca_bundle_path = certifi.where()
except Exception:
    pass

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("email", ASCENDING)], name="email", unique=True), IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "appointments": [IndexModel([("date", ASCENDING), ("staff_id", ASCENDING)], name="date_staff"), IndexModel([("user_id", ASCENDING)], name="user")],
    "advisor_messages": [IndexModel([("user_id", ASCENDING), ("created_at", ASCENDING)], name="user_created"), IndexModel([("status", ASCENDING)], name="status")],
    "orders": [IndexModel([("user_id", ASCENDING)], name="user"), IndexModel([("created_at", DESCENDING)], name="created")],
    "payment_transactions": [IndexModel([("session_id", ASCENDING)], name="session", unique=True)],
    "coupons": [IndexModel([("user_id", ASCENDING)], name="user"), IndexModel([("code", ASCENDING)], name="code")],
    "promotions": [IndexModel([("status", ASCENDING)], name="status")],
    "diary": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "routine_log": [IndexModel([("user_id", ASCENDING), ("date", ASCENDING)], name="user_date", unique=True)],
    "notifications": [IndexModel([("key", ASCENDING)], name="key", unique=True), IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "shelf": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "scans": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "ingredients": [IndexModel([("slug", ASCENDING)], name="slug", unique=True)],
    "files": [IndexModel([("storage_path", ASCENDING)], name="path", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI()


@app.get("/health", include_in_schema=False)
@app.head("/health", include_in_schema=False)
async def health():
    return {"status": "ok"}


api = APIRouter(prefix="/api")


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


# ---------------------------------------------------------------- Auth
bearer = HTTPBearer(auto_error=False)


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_pw(pw: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), h.encode())
    except ValueError:
        return False


def make_token(user: dict) -> str:
    payload = {"sub": user["id"], "role": user["role"], "iat": now_utc(), "exp": now_utc() + timedelta(days=30)}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


async def user_from_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Sesión no válida o caducada")
    user = await db.users.find_one({"id": payload.get("sub")}, {"_id": 0})
    if not user:
        raise HTTPException(401, "Sesión no válida o caducada")
    return user


async def current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(401, "No autenticado")
    return await user_from_token(creds.credentials)


async def admin_user(user: dict = Depends(current_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(403, "Solo para el centro")
    return user


def public_user(u: dict) -> dict:
    return {k: u.get(k) for k in ["id", "email", "name", "phone", "birthday", "skin_type", "concerns", "goals", "sensitivity", "skin_validated", "skin_pre_evaluation", "travel", "role", "points", "created_at"]}


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    phone: Optional[str] = None
    birthday: Optional[str] = None  # YYYY-MM-DD
    skin_type: Optional[str] = None
    concerns: Optional[List[str]] = None
    goals: Optional[List[str]] = None
    sensitivity: Optional[str] = None
    accepted_terms: bool = False
    accepted_privacy: bool = False
    adult_confirmed: bool = False
    marketing_opt_in: bool = False
    legal_version: str = "demo-2026-12"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    birthday: Optional[str] = None
    skin_type: Optional[str] = None
    concerns: Optional[List[str]] = None
    goals: Optional[List[str]] = None
    sensitivity: Optional[str] = None


@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "Este email ya está registrado")
    if not (body.accepted_terms and body.accepted_privacy and body.adult_confirmed):
        raise HTTPException(400, "Acepta las condiciones, la privacidad y confirma tu mayoría de edad")
    user = {
        "id": new_id(), "email": email, "name": body.name.strip(), "phone": body.phone, "birthday": body.birthday,
        "skin_type": body.skin_type, "concerns": body.concerns or [], "goals": body.goals or [], "sensitivity": body.sensitivity,
        "role": "client", "points": 50, "password_hash": hash_pw(body.password),
        "created_at": now_utc().isoformat(),
        "legal_consents": {"terms": True, "privacy": True, "adult": True, "marketing": body.marketing_opt_in,
                           "version": body.legal_version, "accepted_at": now_utc().isoformat()},
    }
    await db.users.insert_one(user)
    await db.points_log.insert_one({"id": new_id(), "user_id": user["id"], "points": 50, "reason": "Regalo de bienvenida", "created_at": now_utc().isoformat()})
    return {"token": make_token(user), "user": public_user(user)}


@api.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not user or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(401, "Email o contraseña incorrectos")
    return {"token": make_token(user), "user": public_user(user)}


@api.get("/auth/me")
async def me(user: dict = Depends(current_user)):
    await ensure_birthday_gift(user)
    return public_user(user)


@api.put("/auth/me")
async def update_me(body: ProfileIn, user: dict = Depends(current_user)):
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    if upd:
        if upd.get("skin_type") and upd["skin_type"] != user.get("skin_type"):
            upd["skin_validated"] = False  # una auto-evaluación nueva vuelve a estar pendiente de Montse
        await db.users.update_one({"id": user["id"]}, {"$set": upd})
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return public_user(u)


async def add_points(user_id: str, pts: int, reason: str):
    if pts <= 0:
        return
    await db.users.update_one({"id": user_id}, {"$inc": {"points": pts}})
    await db.points_log.insert_one({"id": new_id(), "user_id": user_id, "points": pts, "reason": reason, "created_at": now_utc().isoformat()})


async def ensure_birthday_gift(user: dict):
    bday = user.get("birthday")
    if user.get("role") != "client" or not bday or len(bday) < 7:
        return
    today = now_utc().date()
    try:
        month = int(bday[5:7])
    except ValueError:
        return
    if month != today.month:
        return
    exists = await db.coupons.find_one({"user_id": user["id"], "kind": "birthday", "year": today.year})
    if exists:
        return
    await db.coupons.insert_one({
        "id": new_id(), "user_id": user["id"], "kind": "birthday", "year": today.year,
        "code": f"CUMPLE{today.year}-{user['id'][:4].upper()}", "title": "Regalo de cumpleaños",
        "description": "20% en tu próximo tratamiento o compra. ¡Feliz cumpleaños!", "discount_percent": 20,
        "used": False, "expires_at": (today.replace(day=28) + timedelta(days=10)).isoformat(), "created_at": now_utc().isoformat(),
    })


# ---------------------------------------------------------------- Object storage
STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
storage_key = None


def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


@api.get("/media/{name}")
async def public_media(name: str):
    path = f"{APP_NAME}/public/{name}"
    rec = await db.files.find_one({"storage_path": path, "public": True}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "No encontrado")
    data, ctype = await run_in_threadpool(get_object, path)
    return Response(content=data, media_type=rec.get("content_type") or ctype, headers={"Cache-Control": "public, max-age=604800"})


async def save_photo(photo: UploadFile, user: dict):
    data = await photo.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "La foto es demasiado grande (máx. 8 MB)")
    ctype = photo.content_type or "image/jpeg"
    ext = {"image/png": "png", "image/webp": "webp"}.get(ctype, "jpg")
    path = f"{APP_NAME}/uploads/{user['id']}/{uuid.uuid4()}.{ext}"
    try:
        res = await run_in_threadpool(put_object, path, data, ctype)
        path = res.get("path", path)
    except requests.HTTPError as exc:
        code = exc.response.status_code if exc.response is not None else 500
        raise HTTPException(402 if code == 402 else 502, "No pudimos guardar la foto. Inténtalo más tarde.")
    await db.files.insert_one({"id": new_id(), "storage_path": path, "owner_id": user["id"], "content_type": ctype, "original_filename": photo.filename, "created_at": now_utc().isoformat()})
    return path, data


@api.get("/files/{path:path}")
async def download_file(path: str, token: Optional[str] = None, creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)):
    tok = creds.credentials if creds else token
    if not tok:
        raise HTTPException(401, "No autenticado")
    user = await user_from_token(tok)
    rec = await db.files.find_one({"storage_path": path}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "No encontrado")
    if user["role"] != "admin" and rec["owner_id"] != user["id"]:
        raise HTTPException(403, "Sin acceso")
    data, ctype = await run_in_threadpool(get_object, path)
    return Response(content=data, media_type=rec.get("content_type") or ctype, headers={"Cache-Control": "private, max-age=86400"})


# ---------------------------------------------------------------- Catalog seed
DAY_HOURS = {0: ("16:00", "20:00"), 1: ("10:00", "20:00"), 2: ("10:00", "20:00"), 3: ("10:00", "20:00"), 4: ("10:00", "20:00"), 5: ("09:00", "14:00")}
WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
IMG = "https://esteticamontsejimenez.com/assets/"

SEED_STAFF = [
    {"id": "montse", "name": "Montse", "role": "Directora · 35 años de experiencia", "categories": ["Faciales", "Corporales", "Rituales", "Depilación"], "image": IMG + "photo-17.webp"},
    {"id": "raquel", "name": "Raquel", "role": "Especialista facial", "categories": ["Faciales", "Rituales", "Corporales"], "image": IMG + "photo-01.webp"},
    {"id": "tamara", "name": "Tamara", "role": "Corporal y láser", "categories": ["Corporales", "Depilación", "Rituales"], "image": IMG + "photo-25.webp"},
]

SEED_SERVICES = [
    {"name": "Higiene facial profunda", "category": "Faciales", "duration": 60, "price": 45, "description": "Limpieza, extracción y mascarilla adaptada a tu tipo de piel.", "image": IMG + "photo-07-small.webp"},
    {"name": "Tratamiento antimanchas", "category": "Faciales", "duration": 75, "price": 65, "description": "Protocolo despigmentante con cosmética Montse Jiménez.", "image": IMG + "photo-06-small.webp"},
    {"name": "Facial hidratación intensa", "category": "Faciales", "duration": 45, "price": 40, "description": "Ácido hialurónico y masaje para pieles deshidratadas.", "image": IMG + "photo-12-small.webp"},
    {"name": "Maderoterapia corporal", "category": "Corporales", "duration": 50, "price": 45, "description": "Técnica manual con madera para modelar y drenar.", "image": IMG + "photo-29-small.webp"},
    {"name": "Presoterapia", "category": "Corporales", "duration": 30, "price": 25, "description": "Drenaje linfático para piernas ligeras.", "image": IMG + "photo-14-small.webp"},
    {"name": "Ritual relax aromático", "category": "Rituales", "duration": 90, "price": 70, "description": "Aceites esenciales, masaje y calma. Vuelve a ti.", "image": IMG + "rituales-ambiente.webp"},
    {"name": "Láser zona pequeña", "category": "Depilación", "duration": 20, "price": 25, "description": "Axilas, labio o ingles con Láser Chip.", "image": IMG + "photo-30-small.webp"},
    {"name": "Láser piernas completas", "category": "Depilación", "duration": 45, "price": 60, "description": "Comodidad duradera con tecnología de última generación.", "image": IMG + "photo-15-small.webp"},
]

SEED_PRODUCTS = [
    {"name": "Sérum Luminosidad Vitamina C", "category": "Facial", "price": 39.0, "size": "30 ml", "tagline": "Ilumina y unifica el tono", "description": "Vitamina C estabilizada al 15% con ácido ferúlico. Aporta luz y protege frente a la oxidación diaria.", "skin_types": ["normal", "mixta", "seca"], "image": "/api/media/prod-serum-c.jpg", "featured": True},
    {"name": "Crema Hidratante Hialurónica", "category": "Facial", "price": 34.0, "size": "50 ml", "tagline": "Hidratación profunda 24 h", "description": "Triple ácido hialurónico y ceramidas. Textura sedosa que repara la barrera cutánea.", "skin_types": ["seca", "normal", "sensible"], "image": "/api/media/prod-crema-hialuronica.jpg", "featured": True},
    {"name": "Crema Despigmentante Anti-manchas", "category": "Facial", "price": 42.0, "size": "50 ml", "tagline": "Atenúa manchas visibles", "description": "Niacinamida, ácido tranexámico y regaliz. Uso nocturno, combinar con SPF.", "skin_types": ["normal", "mixta", "grasa"], "image": "/api/media/prod-despigmentante.jpg", "featured": False},
    {"name": "Gel Limpiador Suave", "category": "Facial", "price": 22.0, "size": "150 ml", "tagline": "Limpia sin tirantez", "description": "Tensioactivos suaves y aloe vera. Respeta el pH de la piel.", "skin_types": ["grasa", "mixta", "sensible", "normal", "seca"], "image": "/api/media/prod-gel-limpiador.jpg", "featured": False},
    {"name": "Contorno de Ojos Péptidos", "category": "Facial", "price": 29.0, "size": "15 ml", "tagline": "Mirada descansada", "description": "Péptidos y cafeína para bolsas y ojeras.", "skin_types": ["normal", "seca", "mixta", "sensible", "grasa"], "image": "/api/media/prod-contorno.jpg", "featured": False},
    {"name": "Aceite Corporal Reafirmante", "category": "Corporal", "price": 31.0, "size": "100 ml", "tagline": "Firmeza y aroma ritual", "description": "Aceites de almendra, rosa mosqueta y centella. Ideal tras la maderoterapia.", "skin_types": ["normal", "seca", "mixta", "sensible", "grasa"], "image": "/api/media/prod-aceite.jpg", "featured": True},
]

SEED_TIPS = [
    {"title": "La regla de los 60 segundos", "body": "Masajea el limpiador durante un minuto completo: así los activos trabajan y la piel queda realmente limpia.", "skin_types": ["all"], "category": "Rutina"},
    {"title": "Vitamina C por la mañana", "body": "Aplícala sobre la piel limpia antes de la hidratante y el SPF. Potencia la protección frente a la contaminación.", "skin_types": ["normal", "mixta", "seca"], "category": "Activos"},
    {"title": "Piel seca en invierno", "body": "Aplica la crema sobre la piel aún húmeda para sellar el agua. Evita duchas muy calientes.", "skin_types": ["seca", "sensible"], "category": "Temporada"},
    {"title": "Grasa no es sinónimo de no hidratar", "body": "Una piel grasa deshidratada produce más sebo. Elige texturas en gel y no te saltes la hidratante.", "skin_types": ["grasa", "mixta"], "category": "Mitos"},
    {"title": "SPF todo el año", "body": "Las manchas empeoran con el sol incluso en días nublados. Reaplica cada 2-3 horas si estás al aire libre.", "skin_types": ["all"], "category": "Protección"},
    {"title": "Tras la maderoterapia", "body": "Bebe agua y aplica el aceite reafirmante con movimientos ascendentes para prolongar el efecto drenante.", "skin_types": ["all"], "category": "Corporal"},
]


async def seed():
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    if not await db.users.find_one({"email": admin_email}):
        await db.users.insert_one({
            "id": new_id(), "email": admin_email, "name": "Montse Jiménez", "phone": None, "birthday": None, "skin_type": None,
            "role": "admin", "points": 0, "password_hash": hash_pw(os.environ["ADMIN_PASSWORD"]), "created_at": now_utc().isoformat(),
        })
    if await db.staff.count_documents({}) == 0:
        await db.staff.insert_many([dict(s) for s in SEED_STAFF])
    if await db.services.count_documents({}) == 0:
        await db.services.insert_many([{**s, "id": new_id(), "active": True} for s in SEED_SERVICES])
    if await db.products.count_documents({}) == 0:
        await db.products.insert_many([{**p, "id": new_id(), "stock": 20, "active": True} for p in SEED_PRODUCTS])
    for sv in SEED_SERVICES:  # cada tratamiento con su foto real del centro
        await db.services.update_one({"name": sv["name"]}, {"$set": {"image": sv["image"]}})
    for p in SEED_PRODUCTS:  # sustituye las fotos antiguas por las de producto
        await db.products.update_one({"name": p["name"], "image": {"$regex": "^https://esteticamontsejimenez"}}, {"$set": {"image": p["image"]}})
    if await db.tips.count_documents({}) == 0:
        await db.tips.insert_many([{**t, "id": new_id(), "created_at": now_utc().isoformat()} for t in SEED_TIPS])
    if await db.promotions.count_documents({}) == 0:
        await db.promotions.insert_one({
            "id": new_id(), "title": "Martes de luz", "description": "15% en cualquier tratamiento facial reservado en martes por la tarde.",
            "code": "LUZ15", "discount_percent": 15, "applies_to": "all", "status": "published", "source": "manual",
            "image": IMG + "photo-04-small.webp", "created_at": now_utc().isoformat(),
        })


@api.get("/services")
async def list_services():
    return await db.services.find({"active": True}, {"_id": 0}).to_list(200)


@api.get("/staff")
async def list_staff():
    return await db.staff.find({}, {"_id": 0}).to_list(50)


@api.get("/products")
async def list_products(category: Optional[str] = None):
    q = {"active": True}
    if category:
        q["category"] = category
    return await db.products.find(q, {"_id": 0}).to_list(200)


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Producto no encontrado")
    return p


@api.get("/tips")
async def list_tips(user: dict = Depends(current_user)):
    st = user.get("skin_type")
    tips = await db.tips.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    if st:
        tips.sort(key=lambda t: 0 if st in t.get("skin_types", []) else 1)
    return tips


def promo_visible(p: dict, user_id: Optional[str]) -> bool:
    ids = p.get("client_ids") or []
    return not ids or (user_id in ids)


@api.get("/promotions")
async def list_promotions(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)):
    uid = (await user_from_token(creds.credentials))["id"] if creds else None
    promos = await db.promotions.find({"status": "published"}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [{**p, "private": bool(p.get("client_ids")), "client_ids": None} for p in promos if promo_visible(p, uid)][:50]


# ---------------------------------------------------------------- Smart scheduling engine
STEP = 15
BUFFER = 10  # preparación de cabina entre clientas
ACTIVE_STATUSES = ["pending", "confirmed"]
OPTIMAL_BONUS = 20


def to_min(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def to_hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


async def busy_by_staff(day: str, exclude_id=None) -> dict:
    exclude = exclude_id if isinstance(exclude_id, (set, list, tuple)) else {exclude_id}
    q = {"date": day, "status": {"$in": ACTIVE_STATUSES}}
    appts = await db.appointments.find(q, {"_id": 0}).to_list(500)
    blocks = await db.blocks.find({"date": day}, {"_id": 0}).to_list(100)
    res: dict = {}
    for a in appts:
        if a["id"] in exclude:
            continue
        res.setdefault(a["staff_id"], []).append((to_min(a["start"]), to_min(a["end"]) + BUFFER))
    for b in blocks:
        res.setdefault(b["staff_id"], []).append((to_min(b["start"]), to_min(b["end"])))
    for k in res:
        res[k].sort()
    return res


def score_slot(start: int, end: int, busy: list, open_m: int, close_m: int, min_service: int):
    """Puntúa un hueco: premia encajar pegado a otras citas y penaliza tiempos muertos inaprovechables."""
    prev_end = max([e for s, e in busy if e <= start] + [open_m])
    next_start = min([s for s, e in busy if s >= end] + [close_m])
    gap_before = start - prev_end
    gap_after = next_start - (end + BUFFER) if next_start != close_m else close_m - end
    score = 100
    for gap in (gap_before, gap_after):
        if gap == 0:
            score += 15
        elif 0 < gap < min_service:
            score -= 45  # hueco muerto: no cabe ningún servicio
        else:
            score -= min(gap, 120) / 12
    return round(score, 1), gap_before, gap_after


async def compute_slots(service: dict, day: str, staff_pref: Optional[str] = None, exclude_id=None, extra_busy: Optional[dict] = None):
    d = date_cls.fromisoformat(day)
    hours = DAY_HOURS.get(d.weekday())
    if not hours:
        return []
    open_m, close_m = to_min(hours[0]), to_min(hours[1])
    dur = service["duration"]
    services = await db.services.find({"active": True}, {"_id": 0, "duration": 1}).to_list(200)
    min_service = min([s["duration"] for s in services] + [30])
    staff = await db.staff.find({"categories": service["category"]}, {"_id": 0}).to_list(20)
    if staff_pref:
        staff = [s for s in staff if s["id"] == staff_pref]
    busy = await busy_by_staff(day, exclude_id)
    for k, v in (extra_busy or {}).items():
        busy[k] = sorted(busy.get(k, []) + v)
    now_local = datetime.now(timezone(timedelta(hours=1)))
    min_start = -1
    if d == now_local.date():
        min_start = now_local.hour * 60 + now_local.minute + 60
    elif d < now_local.date():
        return []
    best: dict = {}
    for st in staff:
        b = busy.get(st["id"], [])
        t = open_m
        while t + dur <= close_m:
            end = t + dur
            if t >= min_start and all(end + BUFFER <= s or t >= e for s, e in b):
                sc, gb, ga = score_slot(t, end, b, open_m, close_m, min_service)
                cur = best.get(t)
                if not cur or sc > cur["score"]:
                    best[t] = {"start": to_hhmm(t), "end": to_hhmm(end), "staff_id": st["id"], "staff_name": st["name"], "score": sc}
            t += STEP
    slots = sorted(best.values(), key=lambda x: x["start"])
    if slots:
        top = sorted(slots, key=lambda x: -x["score"])[: max(2, len(slots) // 6)]
        top_scores = {(s["start"], s["staff_id"]) for s in top if s["score"] >= 100}
        for s in slots:
            s["optimal"] = (s["start"], s["staff_id"]) in top_scores
            s["bonus_points"] = OPTIMAL_BONUS if s["optimal"] else 0
    return slots


@api.get("/slots")
async def get_slots(service_id: str, date: str, staff_id: Optional[str] = None):
    service = await db.services.find_one({"id": service_id}, {"_id": 0})
    if not service:
        raise HTTPException(404, "Servicio no encontrado")
    return await compute_slots(service, date, staff_id)


@api.get("/slots/suggest")
async def suggest_slots(service_id: str, staff_id: Optional[str] = None, days: int = Query(14, ge=1, le=30)):
    """Las mejores opciones de los próximos días: el motor elige los huecos que mejor encajan en la agenda."""
    service = await db.services.find_one({"id": service_id}, {"_id": 0})
    if not service:
        raise HTTPException(404, "Servicio no encontrado")
    today = datetime.now(timezone(timedelta(hours=1))).date()
    out = []
    for i in range(days):
        d = today + timedelta(days=i)
        slots = await compute_slots(service, d.isoformat(), staff_id)
        for s in slots:
            if s["optimal"]:
                out.append({**s, "date": d.isoformat(), "weekday": WEEKDAYS[d.weekday()]})
        if len(out) >= 6:
            break
    out.sort(key=lambda x: (x["date"], -x["score"]))
    return out[:6]


@api.get("/slots/month")
async def month_availability(service_id: str, month: str, staff_id: Optional[str] = None):
    """Disponibilidad por día para pintar el calendario mensual."""
    service = await db.services.find_one({"id": service_id}, {"_id": 0})
    if not service:
        raise HTTPException(404, "Servicio no encontrado")
    try:
        y, m = [int(x) for x in month.split("-")]
        d = date_cls(y, m, 1)
    except ValueError:
        raise HTTPException(400, "Mes no válido")
    today = datetime.now(timezone(timedelta(hours=1))).date()
    out = {}
    while d.month == m:
        if today <= d <= today + timedelta(days=75):
            slots = await compute_slots(service, d.isoformat(), staff_id)
            if slots:
                out[d.isoformat()] = {"count": len(slots), "optimal": any(s["optimal"] for s in slots)}
        d += timedelta(days=1)
    return out


class AppointmentIn(BaseModel):
    service_id: str
    date: str
    start: str
    staff_id: str
    notes: Optional[str] = None


async def appt_view(a: dict) -> dict:
    return a


@api.post("/appointments")
async def create_appointment(body: AppointmentIn, user: dict = Depends(current_user)):
    service = await db.services.find_one({"id": body.service_id}, {"_id": 0})
    if not service:
        raise HTTPException(404, "Servicio no encontrado")
    slots = await compute_slots(service, body.date, body.staff_id)
    match = next((s for s in slots if s["start"] == body.start and s["staff_id"] == body.staff_id), None)
    if not match:
        raise HTTPException(409, "Ese hueco ya no está disponible. Elige otro.")
    staff = await db.staff.find_one({"id": body.staff_id}, {"_id": 0})
    appt = {
        "id": new_id(), "user_id": user["id"], "client_name": user["name"], "client_phone": user.get("phone"),
        "service_id": service["id"], "service_name": service["name"], "category": service["category"], "price": service["price"],
        "duration": service["duration"], "date": body.date, "start": match["start"], "end": match["end"],
        "staff_id": body.staff_id, "staff_name": staff["name"] if staff else body.staff_id, "notes": body.notes,
        "optimal": match["optimal"], "bonus_points": match["bonus_points"], "status": "pending", "admin_message": None,
        "created_at": now_utc().isoformat(),
    }
    await db.appointments.insert_one(dict(appt))
    appt.pop("_id", None)
    return appt


@api.get("/appointments/mine")
async def my_appointments(user: dict = Depends(current_user)):
    return await db.appointments.find({"user_id": user["id"]}, {"_id": 0}).sort([("date", -1), ("start", -1)]).to_list(200)


@api.post("/appointments/{aid}/reschedule")
async def reschedule_appointment(aid: str, body: AppointmentIn, user: dict = Depends(current_user)):
    a = await db.appointments.find_one({"id": aid, "user_id": user["id"]}, {"_id": 0})
    if not a:
        raise HTTPException(404, "Cita no encontrada")
    if a["status"] not in ACTIVE_STATUSES:
        raise HTTPException(400, "Esta cita ya no se puede cambiar")
    service = await db.services.find_one({"id": a["service_id"]}, {"_id": 0})
    slots = await compute_slots(service, body.date, body.staff_id, exclude_id=aid)
    match = next((s for s in slots if s["start"] == body.start and s["staff_id"] == body.staff_id), None)
    if not match:
        raise HTTPException(409, "Ese hueco ya no está disponible. Elige otro.")
    staff = await db.staff.find_one({"id": body.staff_id}, {"_id": 0})
    upd = {"date": body.date, "start": match["start"], "end": match["end"], "staff_id": body.staff_id, "staff_name": staff["name"] if staff else body.staff_id,
           "optimal": match["optimal"], "bonus_points": match["bonus_points"], "status": "pending", "admin_message": None}
    await db.appointments.update_one({"id": aid}, {"$set": upd})
    asyncio.create_task(extras.check_waitlist(a["date"]))
    return {**a, **upd}


@api.post("/appointments/{aid}/cancel")
async def cancel_appointment(aid: str, user: dict = Depends(current_user)):
    a = await db.appointments.find_one({"id": aid, "user_id": user["id"]}, {"_id": 0})
    if not a:
        raise HTTPException(404, "Cita no encontrada")
    if a["status"] not in ACTIVE_STATUSES:
        raise HTTPException(400, "Esta cita ya no se puede cancelar")
    await db.appointments.update_one({"id": aid}, {"$set": {"status": "cancelled"}})
    asyncio.create_task(extras.check_waitlist(a["date"]))
    return {"ok": True}


# ---------------------------------------------------------------- Admin agenda
@api.get("/admin/agenda")
async def admin_agenda(date: str, _: dict = Depends(admin_user)):
    d = date_cls.fromisoformat(date)
    appts = await db.appointments.find({"date": date, "status": {"$in": ["pending", "confirmed", "completed"]}}, {"_id": 0}).sort("start", 1).to_list(500)
    staff = await db.staff.find({}, {"_id": 0}).to_list(20)
    hours = DAY_HOURS.get(d.weekday())
    if not hours:
        return {"date": date, "open": False, "appointments": appts, "staff": staff, "occupancy": 0, "gaps": []}
    open_m, close_m = to_min(hours[0]), to_min(hours[1])
    total = (close_m - open_m) * len(staff)
    used = 0
    gaps = []
    for st in staff:
        mine = sorted([(to_min(a["start"]), to_min(a["end"])) for a in appts if a["staff_id"] == st["id"] and a["status"] != "completed" or (a["staff_id"] == st["id"] and a["status"] == "completed")])
        used += sum(e - s for s, e in mine)
        cursor = open_m
        for s, e in mine:
            if s - cursor >= 30:
                gaps.append({"staff_id": st["id"], "staff_name": st["name"], "start": to_hhmm(cursor), "end": to_hhmm(s), "minutes": s - cursor})
            cursor = max(cursor, e + BUFFER)
        if close_m - cursor >= 30:
            gaps.append({"staff_id": st["id"], "staff_name": st["name"], "start": to_hhmm(cursor), "end": to_hhmm(close_m), "minutes": close_m - cursor})
    return {
        "date": date, "open": True, "hours": hours, "appointments": appts, "staff": staff,
        "occupancy": round(100 * used / total) if total else 0, "gaps": gaps,
        "pending": len([a for a in appts if a["status"] == "pending"]),
    }


@api.get("/admin/appointments/pending")
async def admin_pending(_: dict = Depends(admin_user)):
    return await db.appointments.find({"status": "pending"}, {"_id": 0}).sort([("date", 1), ("start", 1)]).to_list(200)


class AdminApptAction(BaseModel):
    message: Optional[str] = None


@api.post("/admin/appointments/approve-all")
async def admin_approve_all(_: dict = Depends(admin_user)):
    r = await db.appointments.update_many({"status": "pending"}, {"$set": {"status": "confirmed"}})
    return {"approved": r.modified_count}


@api.post("/admin/appointments/{aid}/{action}")
async def admin_appt_action(aid: str, action: str, body: AdminApptAction, _: dict = Depends(admin_user)):
    a = await db.appointments.find_one({"id": aid}, {"_id": 0})
    if not a:
        raise HTTPException(404, "Cita no encontrada")
    mapping = {"approve": "confirmed", "reject": "rejected", "complete": "completed", "noshow": "no_show"}
    if action not in mapping:
        raise HTTPException(400, "Acción no válida")
    await db.appointments.update_one({"id": aid}, {"$set": {"status": mapping[action], "admin_message": body.message}})
    if action == "reject":
        asyncio.create_task(extras.check_waitlist(a["date"]))
    if action in ("approve", "reject") and a["status"] == "pending":
        txt = "Tu cita está confirmada" if action == "approve" else "No hemos podido confirmar tu cita"
        await extras.notify(a["user_id"], "cita", txt, f"{a['service_name']} · {a['date'][8:]}/{a['date'][5:7]} a las {a['start']}." + (f" {body.message}" if body.message else ""), "/(tabs)/citas", key=f"appt-{aid}-{action}-{a['date']}-{a['start']}")
    if action == "complete" and a["status"] != "completed":
        await add_points(a["user_id"], int(a["price"]), f"Tratamiento: {a['service_name']}")
        if a.get("bonus_points"):
            await add_points(a["user_id"], a["bonus_points"], "Bonus hueco inteligente")
    return {"ok": True, "status": mapping[action]}


# ---------------------------------------------------------------- AI helpers
async def llm_complete(system: str, text: str, image_b64: Optional[str] = None, session: Optional[str] = None) -> str:
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent, TextDelta, StreamDone

    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session or new_id(), system_message=system).with_model(LLM_PROVIDER, LLM_MODEL)
    files = [ImageContent(image_base64=image_b64)] if image_b64 else None
    msg = UserMessage(text=text, file_contents=files) if files else UserMessage(text=text)
    out = []
    async for ev in chat.stream_message(msg):
        if isinstance(ev, TextDelta):
            out.append(ev.content)
        elif isinstance(ev, StreamDone):
            break
    return "".join(out).strip()


# ---------------------------------------------------------------- AI skin advisor (admin-reviewed)
async def advisor_system_prompt() -> str:
    products = await db.products.find({"active": True}, {"_id": 0}).to_list(100)
    services = await db.services.find({"active": True}, {"_id": 0}).to_list(100)
    plist = "\n".join(f"- id={p['id']} | {p['name']} ({p['size']}, {p['price']}€): {p['description']}" for p in products)
    slist = "\n".join(f"- {s['name']} ({s['duration']} min, {s['price']}€)" for s in services)
    return (
        "Eres Ona, la asistente virtual de Montse Jiménez Estética (Barcelona, 35 años de experiencia): una gotita de sérum dorada, cercana y alegre. Hablas en español, en primera persona, con calidez y profesionalidad, "
        "como una esteticista experta que escucha. Nunca digas que eres una inteligencia artificial ni uses la palabra IA: eres Ona. Tus respuestas son provisionales hasta que Montse las revisa, no hace falta que lo repitas (la app ya lo indica). No haces diagnósticos médicos; si ves algo que requiera dermatólogo, lo recomiendas con delicadeza.\n"
        "Si hay foto, analiza con tacto: tipo de piel aparente, hidratación, luminosidad, poros, manchas, sensibilidad.\n"
        "Estructura: 1) Lo que observo, 2) Tu rutina recomendada (mañana / noche) usando SOLO productos de la línea Montse Jiménez cuando encajen, "
        "3) Tratamiento en cabina recomendado, 4) Un consejo de cuidado. Breve (máx. 220 palabras), sin markdown pesado, usa guiones.\n"
        "Al final añade SIEMPRE una línea exacta: PRODUCTOS: id1,id2 (ids de los productos recomendados, máximo 3) y otra: TIPO_PIEL: seca|grasa|mixta|sensible|normal\n\n"
        f"Productos de la marca:\n{plist}\n\nTratamientos del centro:\n{slist}"
    )


def parse_ai(text: str):
    pids, skin = [], None
    m = re.search(r"PRODUCTOS:\s*([^\n]*)", text)
    if m:
        pids = [x.strip() for x in m.group(1).split(",") if x.strip()]
    m2 = re.search(r"TIPO_PIEL:\s*(\w+)", text)
    if m2:
        skin = m2.group(1).lower()
    clean = re.sub(r"\n?PRODUCTOS:[^\n]*", "", text)
    clean = re.sub(r"\n?TIPO_PIEL:[^\n]*", "", clean).strip()
    return clean, pids, skin


async def generate_advice(draft_id: str, user_id: str, text: str, image_b64: Optional[str]):
    try:
        history = await db.advisor_messages.find({"user_id": user_id, "status": "approved"}, {"_id": 0}).sort("created_at", -1).to_list(6)
        ctx = "\n".join(f"{'Clienta' if h['sender'] == 'client' else 'Asesora'}: {h['content'][:400]}" for h in reversed(history))
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        prompt = f"Clienta: {user.get('name')} (tipo de piel registrado: {user.get('skin_type') or 'desconocido'}).\n"
        if ctx:
            prompt += f"Conversación previa:\n{ctx}\n\n"
        prompt += f"Nuevo mensaje de la clienta: {text or '(Sin texto, solo foto)'}"
        raw = await llm_complete(await advisor_system_prompt(), prompt, image_b64)
        clean, pids, skin = parse_ai(raw)
        valid = [p["id"] for p in await db.products.find({"id": {"$in": pids}}, {"_id": 0, "id": 1}).to_list(10)]
        await db.advisor_messages.update_one({"id": draft_id}, {"$set": {"ai_draft": clean, "content": clean, "products": valid, "skin_type_guess": skin, "status": "pending_review"}})
    except Exception as exc:
        logger.exception("advisor generation failed")
        await db.advisor_messages.update_one({"id": draft_id}, {"$set": {"status": "pending_review", "ai_draft": "", "content": "", "error": str(exc)[:200]}})


@api.post("/advisor/messages")
async def advisor_send(text: str = Form(""), photo: Optional[UploadFile] = File(None), user: dict = Depends(current_user)):
    if not text.strip() and not photo:
        raise HTTPException(400, "Escribe un mensaje o añade una foto")
    photo_path, image_b64 = None, None
    if photo:
        photo_path, data = await save_photo(photo, user)
        image_b64 = base64.b64encode(data).decode()
        await db.diary.insert_one({"id": new_id(), "user_id": user["id"], "date": now_utc().date().isoformat(), "photo_path": photo_path, "note": text.strip()[:300], "feeling": None, "source": "consulta", "created_at": now_utc().isoformat()})
    client_msg = {"id": new_id(), "user_id": user["id"], "client_name": user["name"], "sender": "client", "content": text.strip(), "photo_path": photo_path, "status": "approved", "created_at": now_utc().isoformat()}
    await db.advisor_messages.insert_one(dict(client_msg))
    draft = {"id": new_id(), "user_id": user["id"], "client_name": user["name"], "sender": "advisor", "reply_to": client_msg["id"], "content": "", "ai_draft": "", "products": [], "status": "generating", "created_at": (now_utc() + timedelta(milliseconds=5)).isoformat()}
    await db.advisor_messages.insert_one(dict(draft))
    asyncio.create_task(generate_advice(draft["id"], user["id"], text.strip(), image_b64))
    client_msg.pop("_id", None)
    return {"message": client_msg, "draft_id": draft["id"]}


@api.get("/advisor/thread")
async def advisor_thread(user: dict = Depends(current_user)):
    msgs = await db.advisor_messages.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", 1).to_list(500)
    out = []
    pids = set()
    for m in msgs:
        if m["sender"] == "advisor" and m["status"] != "approved":
            # Respuesta de Ona: visible al momento pero marcada como provisional hasta que Montse la apruebe
            ready = m["status"] == "pending_review" and m.get("ai_draft")
            out.append({"id": m["id"], "sender": "advisor", "status": "provisional" if ready else "generating" if m["status"] == "generating" else "in_review",
                        "content": m["ai_draft"] if ready else "", "products": (m.get("products") or []) if ready else [], "created_at": m["created_at"]})
            pids.update(out[-1]["products"])
        else:
            m.pop("ai_draft", None)
            out.append(m)
            pids.update(m.get("products") or [])
    products = await db.products.find({"id": {"$in": list(pids)}}, {"_id": 0}).to_list(50)
    return {"messages": out, "products": {p["id"]: p for p in products}}


@api.get("/admin/advisor/queue")
async def advisor_queue(_: dict = Depends(admin_user)):
    drafts = await db.advisor_messages.find({"sender": "advisor", "status": {"$in": ["pending_review", "generating"]}}, {"_id": 0}).sort("created_at", 1).to_list(100)
    out = []
    for d in drafts:
        q = await db.advisor_messages.find_one({"id": d.get("reply_to")}, {"_id": 0})
        out.append({**d, "question": q})
    return out


class ApproveIn(BaseModel):
    content: str = Field(min_length=2)
    products: Optional[List[str]] = None


@api.post("/admin/advisor/{mid}/approve")
async def advisor_approve(mid: str, body: ApproveIn, admin: dict = Depends(admin_user)):
    d = await db.advisor_messages.find_one({"id": mid, "sender": "advisor"}, {"_id": 0})
    if not d:
        raise HTTPException(404, "Mensaje no encontrado")
    upd = {"content": body.content.strip(), "status": "approved", "edited": body.content.strip() != (d.get("ai_draft") or "").strip(), "approved_by": admin["name"], "approved_at": now_utc().isoformat()}
    if body.products is not None:
        upd["products"] = body.products
    await db.advisor_messages.update_one({"id": mid}, {"$set": upd})
    await extras.notify(d["user_id"], "consejo", "Montse ha revisado la respuesta de Ona", "Tu consejo ya es definitivo. Lo tienes guardado en Mi piel.", "/asesora", key=f"advice-{mid}")
    if d.get("skin_type_guess") in ["seca", "grasa", "mixta", "sensible", "normal"]:
        await db.users.update_one({"id": d["user_id"], "skin_type": None}, {"$set": {"skin_type": d["skin_type_guess"]}})
    return {"ok": True}


@api.post("/admin/advisor/{mid}/regenerate")
async def advisor_regenerate(mid: str, _: dict = Depends(admin_user)):
    d = await db.advisor_messages.find_one({"id": mid, "sender": "advisor"}, {"_id": 0})
    if not d:
        raise HTTPException(404, "Mensaje no encontrado")
    q = await db.advisor_messages.find_one({"id": d.get("reply_to")}, {"_id": 0}) or {}
    image_b64 = None
    if q.get("photo_path"):
        data, _ct = await run_in_threadpool(get_object, q["photo_path"])
        image_b64 = base64.b64encode(data).decode()
    await db.advisor_messages.update_one({"id": mid}, {"$set": {"status": "generating"}})
    asyncio.create_task(generate_advice(mid, d["user_id"], q.get("content", ""), image_b64))
    return {"ok": True}


# ---------------------------------------------------------------- Mi piel (espacio personal)
def _prod(products: list, kw: str):
    return next((p["id"] for p in products if kw in p["name"].lower()), None)


async def build_routine(user: dict) -> dict:
    products = await db.products.find({"active": True}, {"_id": 0}).to_list(100)
    concerns = user.get("concerns") or []
    am = [
        {"id": "am-limpieza", "title": "Limpieza suave", "how": "Masajea 60 segundos y aclara con agua tibia.", "product_id": _prod(products, "limpiador")},
        {"id": "am-serum", "title": "Sérum antioxidante", "how": "3-4 gotas sobre la piel seca, a toques.", "product_id": _prod(products, "vitamina c")},
    ]
    if "ojeras" in concerns or "arrugas" in concerns:
        am.append({"id": "am-contorno", "title": "Contorno de ojos", "how": "Con el dedo anular, del lagrimal hacia la sien.", "product_id": _prod(products, "contorno")})
    am += [
        {"id": "am-hidratante", "title": "Hidratación", "how": "Aplica con movimientos ascendentes en rostro y cuello.", "product_id": _prod(products, "hidratante")},
        {"id": "am-spf", "title": "Protección solar SPF 50", "how": "El último paso, todos los días del año.", "product_id": None},
    ]
    pm = [{"id": "pm-limpieza", "title": "Doble limpieza", "how": "Retira maquillaje y SPF, después limpia en profundidad.", "product_id": _prod(products, "limpiador")}]
    if "manchas" in concerns:
        pm.append({"id": "pm-tratamiento", "title": "Tratamiento antimanchas", "how": "Capa fina sobre las zonas con manchas. Solo de noche.", "product_id": _prod(products, "despigmentante")})
    pm += [
        {"id": "pm-contorno", "title": "Contorno de ojos", "how": "Pequeños toques, sin arrastrar la piel.", "product_id": _prod(products, "contorno")},
        {"id": "pm-hidratante", "title": "Crema de noche", "how": "Capa generosa: la piel se repara mientras duermes.", "product_id": _prod(products, "hidratante")},
    ]
    if "firmeza" in concerns:
        pm.append({"id": "pm-cuerpo", "title": "Aceite corporal reafirmante", "how": "Tras la ducha, con masaje ascendente.", "product_id": _prod(products, "aceite")})
    return {"am": am, "pm": pm}


@api.get("/mi-piel")
async def mi_piel(date: Optional[str] = None, user: dict = Depends(current_user)):
    try:
        today = date_cls.fromisoformat(date) if date else now_utc().date()
    except ValueError:
        today = now_utc().date()
    routine = await build_routine(user)
    total = len(routine["am"]) + len(routine["pm"])
    logs = {l["date"]: l.get("steps", []) for l in await db.routine_log.find({"user_id": user["id"], "date": {"$gte": (today - timedelta(days=60)).isoformat()}}, {"_id": 0}).to_list(100)}
    streak, d = 0, today
    if not logs.get(d.isoformat()):
        d -= timedelta(days=1)
    while logs.get(d.isoformat()):
        streak += 1
        d -= timedelta(days=1)
    week = [{"date": (today - timedelta(days=i)).isoformat(), "done": len(logs.get((today - timedelta(days=i)).isoformat(), [])), "total": total} for i in range(6, -1, -1)]
    diary = await db.diary.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    msgs = await db.advisor_messages.find({"user_id": user["id"], "sender": "advisor", "status": "approved"}, {"_id": 0, "ai_draft": 0}).sort("approved_at", -1).to_list(50)
    advice, pids = [], {s["product_id"] for s in routine["am"] + routine["pm"] if s["product_id"]}
    for m in msgs:
        q = await db.advisor_messages.find_one({"id": m.get("reply_to")}, {"_id": 0}) or {}
        advice.append({"id": m["id"], "content": m["content"], "products": m.get("products") or [], "approved_by": m.get("approved_by"), "approved_at": m.get("approved_at") or m["created_at"],
                       "question": q.get("content"), "question_photo": q.get("photo_path"), "read": bool(m.get("read"))})
        pids.update(m.get("products") or [])
    products = await db.products.find({"id": {"$in": list(pids)}}, {"_id": 0}).to_list(50)
    return {
        "profile": {"skin_type": user.get("skin_type"), "concerns": user.get("concerns") or [], "goals": user.get("goals") or [], "sensitivity": user.get("sensitivity")},
        "routine": {**routine, "done": logs.get(today.isoformat(), []), "date": today.isoformat(), "streak": streak, "week": week},
        "diary": diary, "advice": advice, "unread_advice": len([a for a in advice if not a["read"]]),
        "products": {p["id"]: p for p in products},
    }


class RoutineToggle(BaseModel):
    step_id: str
    date: str


@api.post("/routine/toggle")
async def routine_toggle(body: RoutineToggle, user: dict = Depends(current_user)):
    try:
        date_cls.fromisoformat(body.date)
    except ValueError:
        raise HTTPException(400, "Fecha no válida")
    routine = await build_routine(user)
    if body.step_id not in [s["id"] for s in routine["am"] + routine["pm"]]:
        raise HTTPException(404, "Paso no encontrado")
    key = {"user_id": user["id"], "date": body.date}
    log = await db.routine_log.find_one(key, {"_id": 0}) or {}
    steps = log.get("steps", [])
    steps = [s for s in steps if s != body.step_id] if body.step_id in steps else steps + [body.step_id]
    await db.routine_log.update_one(key, {"$set": {"steps": steps}}, upsert=True)
    return {"done": steps}


@api.post("/diary")
async def diary_add(note: str = Form(""), feeling: Optional[int] = Form(None), photo: Optional[UploadFile] = File(None), user: dict = Depends(current_user)):
    if not note.strip() and not photo:
        raise HTTPException(400, "Añade una foto o una nota")
    photo_path = None
    if photo:
        photo_path, _data = await save_photo(photo, user)
    entry = {"id": new_id(), "user_id": user["id"], "date": now_utc().date().isoformat(), "photo_path": photo_path, "note": note.strip()[:500],
             "feeling": feeling if feeling in (1, 2, 3, 4, 5) else None, "source": "diario", "created_at": now_utc().isoformat()}
    await db.diary.insert_one(dict(entry))
    return entry


@api.delete("/diary/{eid}")
async def diary_delete(eid: str, user: dict = Depends(current_user)):
    await db.diary.delete_one({"id": eid, "user_id": user["id"]})
    return {"ok": True}


@api.post("/advice/read")
async def advice_read(user: dict = Depends(current_user)):
    await db.advisor_messages.update_many({"user_id": user["id"], "sender": "advisor", "status": "approved"}, {"$set": {"read": True}})
    return {"ok": True}


# ---------------------------------------------------------------- Loyalty
REDEEM_POINTS, REDEEM_EUR = 200, 10


TIERS = [(0, "Marfil"), (300, "Plata"), (800, "Oro"), (1500, "Platino")]


async def tier_info(user_id: str) -> dict:
    """Nivel según los puntos ganados en total (canjear puntos no baja de nivel)."""
    agg = await db.points_log.aggregate([{"$match": {"user_id": user_id, "points": {"$gt": 0}}}, {"$group": {"_id": None, "t": {"$sum": "$points"}}}]).to_list(1)
    life = agg[0]["t"] if agg else 0
    i = max(k for k, t in enumerate(TIERS) if life >= t[0])
    nxt = TIERS[i + 1] if i + 1 < len(TIERS) else None
    return {"tier": TIERS[i][1], "tier_index": i, "tiers": [t[1] for t in TIERS], "lifetime_points": life, "next_tier": nxt[1] if nxt else None,
            "points_to_next": (nxt[0] - life) if nxt else 0, "tier_progress": round((life - TIERS[i][0]) / (nxt[0] - TIERS[i][0]), 3) if nxt else 1}


@api.get("/loyalty")
async def loyalty(user: dict = Depends(current_user)):
    await ensure_birthday_gift(user)
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    coupons = await db.coupons.find({"user_id": user["id"], "used": False}, {"_id": 0}).sort("created_at", -1).to_list(50)
    log = await db.points_log.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(30)
    pts = u.get("points", 0)
    return {"points": pts, **(await tier_info(user["id"])),
            "coupons": coupons, "history": log, "redeem_points": REDEEM_POINTS, "redeem_value": REDEEM_EUR}


@api.post("/loyalty/redeem")
async def redeem(user: dict = Depends(current_user)):
    r = await db.users.update_one({"id": user["id"], "points": {"$gte": REDEEM_POINTS}}, {"$inc": {"points": -REDEEM_POINTS}})
    if r.modified_count == 0:
        raise HTTPException(400, f"Necesitas {REDEEM_POINTS} puntos para canjear")
    await db.points_log.insert_one({"id": new_id(), "user_id": user["id"], "points": -REDEEM_POINTS, "reason": "Canje por cupón", "created_at": now_utc().isoformat()})
    coupon = {"id": new_id(), "user_id": user["id"], "kind": "points", "code": f"MJ{uuid.uuid4().hex[:6].upper()}", "title": f"Cupón {REDEEM_EUR}€",
              "description": f"{REDEEM_EUR}€ de descuento en tienda o tratamiento.", "discount_amount": REDEEM_EUR, "used": False, "created_at": now_utc().isoformat()}
    await db.coupons.insert_one(dict(coupon))
    coupon.pop("_id", None)
    return coupon


# ---------------------------------------------------------------- Orders & payments
class CartItem(BaseModel):
    product_id: str
    quantity: int = Field(ge=1, le=10)


class OrderIn(BaseModel):
    items: List[CartItem]
    method: str  # pickup | card
    code: Optional[str] = None
    origin_url: Optional[str] = None


async def resolve_discount(code: Optional[str], user: dict, subtotal: float):
    if not code:
        return 0.0, None
    code = code.strip().upper()
    c = await db.coupons.find_one({"code": code, "user_id": user["id"], "used": False}, {"_id": 0})
    if c:
        amt = c.get("discount_amount") or subtotal * (c.get("discount_percent", 0) / 100)
        return round(min(amt, subtotal), 2), {"type": "coupon", "id": c["id"], "code": code}
    p = await db.promotions.find_one({"code": code, "status": "published"}, {"_id": 0})
    if p and promo_visible(p, user["id"]) and p.get("applies_to", "all") in ["all", "products"]:
        return round(subtotal * p.get("discount_percent", 0) / 100, 2), {"type": "promotion", "id": p["id"], "code": code}
    raise HTTPException(400, "Código no válido")


@api.post("/orders/quote")
async def quote(body: OrderIn, user: dict = Depends(current_user)):
    return await build_order(body, user)


async def build_order(body: OrderIn, user: dict) -> dict:
    if not body.items:
        raise HTTPException(400, "El carrito está vacío")
    items, subtotal = [], 0.0
    for it in body.items:
        p = await db.products.find_one({"id": it.product_id, "active": True}, {"_id": 0})
        if not p:
            raise HTTPException(400, "Producto no disponible")
        line = round(p["price"] * it.quantity, 2)
        subtotal += line
        items.append({"product_id": p["id"], "name": p["name"], "price": p["price"], "quantity": it.quantity, "image": p.get("image"), "line_total": line})
    discount, applied = await resolve_discount(body.code, user, subtotal)
    total = round(max(subtotal - discount, 0), 2)
    return {"items": items, "subtotal": round(subtotal, 2), "discount": discount, "applied": applied, "total": total, "points_to_earn": int(total)}


async def mark_discount_used(applied: Optional[dict]):
    if applied and applied["type"] == "coupon":
        await db.coupons.update_one({"id": applied["id"]}, {"$set": {"used": True, "used_at": now_utc().isoformat()}})


@api.post("/orders")
async def create_order(body: OrderIn, request: Request, user: dict = Depends(current_user)):
    if body.method not in ["pickup", "card"]:
        raise HTTPException(400, "Método no válido")
    q = await build_order(body, user)
    order = {"id": new_id(), "user_id": user["id"], "client_name": user["name"], **q, "method": body.method,
             "status": "reserved" if body.method == "pickup" else "awaiting_payment", "payment_status": "pay_at_pickup" if body.method == "pickup" else "unpaid",
             "points_awarded": False, "created_at": now_utc().isoformat()}
    if body.method == "pickup" or order["total"] <= 0:
        if order["total"] <= 0:
            order["payment_status"] = "paid"
            order["status"] = "paid"
        await db.orders.insert_one(dict(order))
        await mark_discount_used(q["applied"])
        order.pop("_id", None)
        return {"order": order}
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

    origin = (body.origin_url or str(request.base_url)).rstrip("/")
    host = str(request.base_url).rstrip("/")
    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{host}/api/webhook/stripe")
    req = CheckoutSessionRequest(amount=float(order["total"]), currency="eur",
                                 success_url=f"{origin}/api/payments/return?session_id={{CHECKOUT_SESSION_ID}}",
                                 cancel_url=f"{origin}/api/payments/return?cancelled=1",
                                 metadata={"order_id": order["id"], "user_id": user["id"]})
    session = await stripe.create_checkout_session(req)
    order["session_id"] = session.session_id
    await db.orders.insert_one(dict(order))
    await db.payment_transactions.insert_one({"id": new_id(), "session_id": session.session_id, "order_id": order["id"], "user_id": user["id"],
                                              "amount": order["total"], "currency": "eur", "metadata": {"order_id": order["id"]},
                                              "payment_status": "initiated", "applied": q["applied"], "created_at": now_utc().isoformat()})
    order.pop("_id", None)
    return {"order": order, "checkout_url": session.url, "session_id": session.session_id}


async def finalize_paid(session_id: str):
    tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not tx:
        return
    r = await db.payment_transactions.update_one({"session_id": session_id, "payment_status": {"$ne": "paid"}}, {"$set": {"payment_status": "paid", "paid_at": now_utc().isoformat()}})
    if r.modified_count == 1:
        await db.orders.update_one({"id": tx["order_id"]}, {"$set": {"status": "paid", "payment_status": "paid", "points_awarded": True}})
        order = await db.orders.find_one({"id": tx["order_id"]}, {"_id": 0})
        await mark_discount_used(tx.get("applied"))
        await add_points(tx["user_id"], int(order["total"]), "Compra en tienda Montse Jiménez")


@api.get("/payments/status/{session_id}")
async def payment_status(session_id: str, request: Request, user: dict = Depends(current_user)):
    tx = await db.payment_transactions.find_one({"session_id": session_id, "user_id": user["id"]}, {"_id": 0})
    if not tx:
        raise HTTPException(404, "Pago no encontrado")
    from emergentintegrations.payments.stripe.checkout import StripeCheckout

    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{str(request.base_url).rstrip('/')}/api/webhook/stripe")
    st = await stripe.get_checkout_status(session_id)
    if st.payment_status == "paid":
        await finalize_paid(session_id)
    elif st.status == "expired":
        await db.payment_transactions.update_one({"session_id": session_id}, {"$set": {"payment_status": "expired"}})
        await db.orders.update_one({"id": tx["order_id"]}, {"$set": {"status": "cancelled", "payment_status": "expired"}})
    return {"status": st.status, "payment_status": st.payment_status, "order_id": tx["order_id"]}


@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    from emergentintegrations.payments.stripe.checkout import StripeCheckout

    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{str(request.base_url).rstrip('/')}/api/webhook/stripe")
    try:
        ev = await stripe.handle_webhook(await request.body(), request.headers.get("Stripe-Signature"))
    except Exception:
        raise HTTPException(400, "Webhook no válido")
    if ev.payment_status == "paid" and ev.session_id:
        await finalize_paid(ev.session_id)
    return {"received": True}


@api.get("/payments/return", response_class=HTMLResponse)
async def payment_return(cancelled: Optional[str] = None):
    msg = "Pago cancelado. Puedes volver a la app." if cancelled else "¡Gracias! Pago recibido. Vuelve a la app para ver tu pedido."
    return f"""<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>
<body style='font-family:Georgia,serif;background:#FAF9F6;color:#2C2A28;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px'>
<div><h1 style='font-weight:400'>Montse Jiménez</h1><p style='font-family:sans-serif'>{msg}</p></div></body></html>"""


@api.get("/orders/mine")
async def my_orders(user: dict = Depends(current_user)):
    return await db.orders.find({"user_id": user["id"], "status": {"$ne": "awaiting_payment"}}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api.get("/admin/orders")
async def admin_orders(_: dict = Depends(admin_user)):
    return await db.orders.find({"status": {"$ne": "awaiting_payment"}}, {"_id": 0}).sort("created_at", -1).to_list(200)


class OrderStatusIn(BaseModel):
    status: str


@api.post("/admin/orders/{oid}/status")
async def admin_order_status(oid: str, body: OrderStatusIn, _: dict = Depends(admin_user)):
    if body.status not in ["ready", "picked_up", "cancelled"]:
        raise HTTPException(400, "Estado no válido")
    o = await db.orders.find_one({"id": oid}, {"_id": 0})
    if not o:
        raise HTTPException(404, "Pedido no encontrado")
    upd = {"status": body.status}
    if body.status == "picked_up":
        if o["payment_status"] == "pay_at_pickup":
            upd["payment_status"] = "paid_in_store"
        if not o.get("points_awarded"):
            upd["points_awarded"] = True
            await add_points(o["user_id"], int(o["total"]), "Compra en tienda Montse Jiménez")
    await db.orders.update_one({"id": oid}, {"$set": upd})
    return {"ok": True}


# ---------------------------------------------------------------- Admin promotions, tips, catalog
class PromotionIn(BaseModel):
    title: str
    description: str
    code: Optional[str] = None
    discount_percent: int = Field(0, ge=0, le=90)
    applies_to: str = "all"
    image: Optional[str] = None
    client_ids: List[str] = []  # vacío = para todas; con ids = promoción privada


@api.get("/admin/promotions")
async def admin_promotions(_: dict = Depends(admin_user)):
    return await db.promotions.find({"status": {"$ne": "deleted"}}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api.post("/admin/promotions")
async def admin_create_promo(body: PromotionIn, _: dict = Depends(admin_user)):
    p = {"id": new_id(), **body.model_dump(), "code": (body.code or "").upper() or None, "status": "draft", "source": "manual", "created_at": now_utc().isoformat()}
    await db.promotions.insert_one(dict(p))
    p.pop("_id", None)
    return p


@api.put("/admin/promotions/{pid}")
async def admin_update_promo(pid: str, body: PromotionIn, _: dict = Depends(admin_user)):
    upd = body.model_dump()
    upd["code"] = (body.code or "").upper() or None
    await db.promotions.update_one({"id": pid}, {"$set": upd})
    return await db.promotions.find_one({"id": pid}, {"_id": 0})


@api.post("/admin/promotions/{pid}/{action}")
async def admin_promo_action(pid: str, action: str, _: dict = Depends(admin_user)):
    mapping = {"publish": "published", "unpublish": "draft", "delete": "deleted"}
    if action not in mapping:
        raise HTTPException(400, "Acción no válida")
    await db.promotions.update_one({"id": pid}, {"$set": {"status": mapping[action]}})
    if action == "publish":
        p = await db.promotions.find_one({"id": pid}, {"_id": 0})
        for uid in (p or {}).get("client_ids") or []:
            await extras.notify(uid, "promo", "Tienes una promoción solo para ti", f"{p['title']} · -{p['discount_percent']}%", "/(tabs)/mi-piel?tab=espacio", key=f"promo-{pid}-{uid}")
    return {"ok": True}


@api.post("/admin/promotions-suggest")
async def admin_suggest_promos(_: dict = Depends(admin_user)):
    today = datetime.now(timezone(timedelta(hours=1))).date()
    occ = []
    for i in range(1, 15):
        d = today + timedelta(days=i)
        if d.weekday() not in DAY_HOURS:
            continue
        ag = await admin_agenda(d.isoformat(), {"role": "admin"})
        occ.append(f"{WEEKDAYS[d.weekday()]} {d.isoformat()}: {ag['occupancy']}% ocupación")
    products = await db.products.find({"active": True}, {"_id": 0}).to_list(50)
    pstats = []
    for p in products:
        agg = await db.orders.aggregate([{"$match": {"status": {"$in": ["paid", "reserved", "ready", "picked_up"]}}}, {"$unwind": "$items"},
                                         {"$match": {"items.product_id": p["id"]}}, {"$group": {"_id": None, "q": {"$sum": "$items.quantity"}}}]).to_list(1)
        pstats.append(f"{p['name']} ({p['price']}€): {agg[0]['q'] if agg else 0} vendidos")
    month = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][today.month - 1]
    system = ("Eres consultora de marketing de fidelización para un centro de estética de barrio con 35 años de historia y línea cosmética propia. "
              "Objetivo nº1: fidelizar clientas (no captar masivamente). Objetivo nº2: dar a conocer la línea de productos Montse Jiménez. "
              "Responde SOLO con JSON válido: una lista de 3 objetos con claves title (máx 5 palabras), description (máx 30 palabras, tono cálido), "
              "code (MAYÚSCULAS sin espacios, máx 10 caracteres), discount_percent (entero 5-30), applies_to ('all'|'products'|'services'), rationale (máx 20 palabras, por qué ahora).")
    prompt = f"Mes actual: {month}.\nOcupación próxima agenda:\n" + "\n".join(occ) + "\n\nVentas por producto:\n" + "\n".join(pstats) + \
             "\nPropón promociones que llenen los días con baja ocupación y impulsen los productos con menos ventas."
    raw = await llm_complete(system, prompt)
    m = re.search(r"\[.*\]", raw, re.S)
    try:
        ideas = json.loads(m.group(0) if m else raw)
    except Exception:
        raise HTTPException(502, "Ona no pudo preparar propuestas válidas, inténtalo de nuevo")
    created = []
    for idea in ideas[:3]:
        p = {"id": new_id(), "title": str(idea.get("title", "Promoción"))[:60], "description": str(idea.get("description", ""))[:300],
             "code": re.sub(r"[^A-Z0-9]", "", str(idea.get("code", "")).upper())[:12] or None, "discount_percent": max(0, min(int(idea.get("discount_percent", 10)), 50)),
             "applies_to": idea.get("applies_to") if idea.get("applies_to") in ["all", "products", "services"] else "all",
             "rationale": str(idea.get("rationale", ""))[:200], "image": None, "status": "draft", "source": "ai", "created_at": now_utc().isoformat()}
        await db.promotions.insert_one(dict(p))
        p.pop("_id", None)
        created.append(p)
    return created


class TipIn(BaseModel):
    title: str
    body: str
    category: str = "Consejo"
    skin_types: List[str] = ["all"]


@api.post("/admin/tips")
async def admin_create_tip(body: TipIn, _: dict = Depends(admin_user)):
    t = {"id": new_id(), **body.model_dump(), "created_at": now_utc().isoformat()}
    await db.tips.insert_one(dict(t))
    t.pop("_id", None)
    return t


class ProductUpd(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=80)
    tagline: Optional[str] = Field(None, max_length=80)
    description: Optional[str] = Field(None, max_length=600)
    size: Optional[str] = Field(None, max_length=20)
    price: Optional[float] = Field(None, ge=0, le=2000)
    stock: Optional[int] = None
    active: Optional[bool] = None
    featured: Optional[bool] = None


@api.put("/admin/products/{pid}")
async def admin_update_product(pid: str, body: ProductUpd, _: dict = Depends(admin_user)):
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    await db.products.update_one({"id": pid}, {"$set": upd})
    return await db.products.find_one({"id": pid}, {"_id": 0})


@api.get("/admin/summary")
async def admin_summary(_: dict = Depends(admin_user)):
    today = datetime.now(timezone(timedelta(hours=1))).date().isoformat()
    return {
        "pending_appointments": await db.appointments.count_documents({"status": "pending"}),
        "pending_advice": await db.advisor_messages.count_documents({"sender": "advisor", "status": {"$in": ["pending_review", "generating"]}}),
        "open_orders": await db.orders.count_documents({"status": {"$in": ["reserved", "paid", "ready"]}}),
        "today_appointments": await db.appointments.count_documents({"date": today, "status": {"$in": ["confirmed", "pending"]}}),
        "clients": await db.users.count_documents({"role": "client"}),
        "pending_skin": await db.skin_analyses.count_documents({"status": {"$in": ["generating", "pending_review"]}}),
    }


import extras  # noqa: E402  (registra sus rutas en `api`)
import admin_extras  # noqa: E402,F401
import skin_privacy  # noqa: E402,F401
import skin_review  # noqa: E402,F401

app.include_router(api)

app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed()
    try:
        await run_in_threadpool(init_storage)
    except Exception as exc:
        logger.error("Storage init failed: %s", exc)


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
