"""Panel del centro: clientas, profesional asignada, tratamientos, fichas de Ona, productos y horario."""
import re
from typing import Dict, List, Optional

import uuid
from datetime import date as date_cls, timedelta

from fastapi import Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

import server as S

api, db = S.api, S.db
CATEGORIES = ["Faciales", "Corporales", "Rituales", "Depilación"]
DETAIL_LISTS = ["for_whom", "benefits", "steps", "aftercare", "not_recommended"]


# ---------------------------------------------------------------- Clientas
async def professional_of(user: dict, staff: Dict[str, dict], appts: List[dict]) -> dict:
    pid = user.get("professional_id")
    assigned = bool(pid and pid in staff)
    if not assigned:
        count: dict = {}
        for a in appts:
            if a["status"] != "cancelled":
                count[a["staff_id"]] = count.get(a["staff_id"], 0) + 1
        pid = max(count, key=count.get) if count else "montse"
    st = staff.get(pid) or staff.get("montse") or {}
    return {"id": st.get("id"), "name": st.get("name"), "assigned": assigned}


@api.get("/admin/clients")
async def admin_clients(_: dict = Depends(S.admin_user)):
    staff = {s["id"]: s for s in await db.staff.find({}, {"_id": 0}).to_list(50)}
    appts_by: dict = {}
    for a in await db.appointments.find({}, {"_id": 0, "user_id": 1, "staff_id": 1, "status": 1, "date": 1}).to_list(5000):
        appts_by.setdefault(a["user_id"], []).append(a)
    out = []
    for u in await db.users.find({"role": "client"}, {"_id": 0, "password_hash": 0}).sort("name", 1).to_list(1000):
        appts = appts_by.get(u["id"], [])
        done = sorted(a["date"] for a in appts if a["status"] == "completed")
        tier = await S.tier_info(u["id"])
        out.append({"id": u["id"], "name": u["name"], "email": u["email"], "phone": u.get("phone"), "points": u.get("points", 0), "tier": tier["tier"],
                    "skin_type": u.get("skin_type"), "skin_validated": bool(u.get("skin_validated")), "treatments": len(done), "last_visit": done[-1] if done else None,
                    "professional": await professional_of(u, staff, appts)})
    return out


@api.get("/admin/clients/{uid}")
async def admin_client(uid: str, _: dict = Depends(S.admin_user)):
    u = await db.users.find_one({"id": uid, "role": "client"}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(404, "Clienta no encontrada")
    staff = {s["id"]: s for s in await db.staff.find({}, {"_id": 0}).to_list(50)}
    appts = await db.appointments.find({"user_id": uid}, {"_id": 0}).sort("date", -1).to_list(300)
    orders = await db.orders.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(50)
    skin = await db.skin_analyses.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(1)
    spent = sum(a["price"] for a in appts if a["status"] == "completed") + sum(o["total"] for o in orders if o["status"] == "picked_up")
    return {
        **S.public_user(u), **(await S.tier_info(uid)), "professional": await professional_of(u, staff, appts),
        "staff": [{"id": s["id"], "name": s["name"], "role": s["role"]} for s in staff.values()],
        "spent": round(spent, 2), "treatments": len([a for a in appts if a["status"] == "completed"]),
        "appointments": [{k: a.get(k) for k in ["id", "service_name", "date", "start", "staff_name", "status", "price"]} for a in appts[:30]],
        "orders": [{"id": o["id"], "created_at": o["created_at"], "total": o["total"], "status": o["status"], "items": [f"{i['quantity']}× {i['name']}" for i in o["items"]]} for o in orders[:15]],
        "skin_analysis": skin[0] if skin else None,
        "scans": await db.scans.find({"user_id": uid}, {"_id": 0, "ingredients": 0}).sort("created_at", -1).to_list(15),
        "points_log": await db.points_log.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(15),
        "protocols": await db.protocols.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(50),
        "private_promos": await db.promotions.find({"client_ids": uid, "status": {"$ne": "deleted"}}, {"_id": 0}).sort("created_at", -1).to_list(50),
    }


class ProfessionalIn(BaseModel):
    professional_id: Optional[str] = None  # None = automático (con quien más viene)


@api.put("/admin/clients/{uid}/professional")
async def admin_set_professional(uid: str, body: ProfessionalIn, _: dict = Depends(S.admin_user)):
    if body.professional_id and not await db.staff.find_one({"id": body.professional_id}):
        raise HTTPException(404, "Profesional no encontrada")
    res = await db.users.update_one({"id": uid, "role": "client"}, {"$set": {"professional_id": body.professional_id}})
    if not res.matched_count:
        raise HTTPException(404, "Clienta no encontrada")
    return {"ok": True}


class ScanReviewIn(BaseModel):
    note: str = ""


@api.post("/admin/scans/{sid}/review")
async def admin_review_scan(sid: str, body: ScanReviewIn, admin: dict = Depends(S.admin_user)):
    review = {"by": admin["name"], "at": S.now_utc().isoformat(), "note": body.note.strip()[:600]}
    res = await db.scans.update_one({"id": sid}, {"$set": {"review": review}})
    if not res.matched_count:
        raise HTTPException(404, "Análisis no encontrado")
    return review


# ---------------------------------------------------------------- Tratamientos y fichas
class ServiceIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    category: str
    duration: int = Field(ge=10, le=240)
    price: float = Field(ge=0, le=2000)
    description: str = Field("", max_length=400)
    repeat_days: Optional[int] = Field(None, ge=1, le=365)
    active: bool = True


def check_category(cat: str):
    if cat not in CATEGORIES:
        raise HTTPException(400, "Categoría no válida")


@api.get("/admin/services")
async def admin_services(_: dict = Depends(S.admin_user)):
    return await db.services.find({}, {"_id": 0}).sort([("category", 1), ("name", 1)]).to_list(300)


@api.post("/admin/services")
async def admin_create_service(body: ServiceIn, _: dict = Depends(S.admin_user)):
    check_category(body.category)
    svc = {"id": S.new_id(), **body.model_dump(), "image": S.IMG + "photo-04-small.webp"}
    await db.services.insert_one(dict(svc))
    return svc


@api.put("/admin/services/{sid}")
async def admin_update_service(sid: str, body: ServiceIn, _: dict = Depends(S.admin_user)):
    check_category(body.category)
    res = await db.services.update_one({"id": sid}, {"$set": body.model_dump()})
    if not res.matched_count:
        raise HTTPException(404, "Tratamiento no encontrado")
    return await db.services.find_one({"id": sid}, {"_id": 0})


class DetailIn(BaseModel):
    intro: str = ""
    for_whom: List[str] = []
    benefits: List[str] = []
    steps: List[str] = []
    aftercare: List[str] = []
    not_recommended: List[str] = []
    frequency: str = ""


@api.put("/admin/services/{sid}/detail")
async def admin_approve_detail(sid: str, body: DetailIn, admin: dict = Depends(S.admin_user)):
    """Montse corrige la ficha que preparó Ona y la aprueba: deja de mostrarse como orientativa."""
    d = body.model_dump()
    for k in DETAIL_LISTS:
        d[k] = [x.strip() for x in d[k] if x.strip()][:8]
    d.update({"reviewed": True, "reviewed_by": admin["name"], "reviewed_at": S.now_utc().isoformat()})
    res = await db.services.update_one({"id": sid}, {"$set": {"detail": d}})
    if not res.matched_count:
        raise HTTPException(404, "Tratamiento no encontrado")
    return d


# ---------------------------------------------------------------- Productos
class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    category: str = Field("Facial", max_length=30)
    price: float = Field(ge=0, le=2000)
    size: str = Field("", max_length=20)
    tagline: str = Field("", max_length=80)
    description: str = Field("", max_length=600)
    stock: int = Field(0, ge=0, le=9999)


@api.get("/admin/products")
async def admin_products(_: dict = Depends(S.admin_user)):
    return await db.products.find({}, {"_id": 0}).sort("name", 1).to_list(300)


@api.post("/admin/products")
async def admin_create_product(body: ProductIn, _: dict = Depends(S.admin_user)):
    p = {"id": S.new_id(), **body.model_dump(), "skin_types": S.extras.SKIN_TYPES, "image": "/api/media/prod-crema-hialuronica.jpg", "featured": False, "active": True}
    await db.products.insert_one(dict(p))
    return p


# ---------------------------------------------------------------- Horario del centro
HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def hours_view() -> dict:
    return {"days": [{"weekday": i, "name": S.WEEKDAYS[i], "open": S.DAY_HOURS[i][0] if i in S.DAY_HOURS else None, "close": S.DAY_HOURS[i][1] if i in S.DAY_HOURS else None} for i in range(7)]}


@api.get("/admin/hours")
async def admin_hours(_: dict = Depends(S.admin_user)):
    return hours_view()


class DayHours(BaseModel):
    weekday: int = Field(ge=0, le=6)
    open: Optional[str] = None
    close: Optional[str] = None


class HoursIn(BaseModel):
    days: List[DayHours]


@api.put("/admin/hours")
async def admin_set_hours(body: HoursIn, _: dict = Depends(S.admin_user)):
    new: dict = {}
    for d in body.days:
        if not d.open and not d.close:
            continue  # cerrado
        if not (d.open and d.close and HHMM.match(d.open) and HHMM.match(d.close) and d.open < d.close):
            raise HTTPException(400, f"Horario del {S.WEEKDAYS[d.weekday]} no válido. Usa el formato 10:00 – 20:00.")
        new[d.weekday] = (d.open, d.close)
    if not new:
        raise HTTPException(400, "El centro debe abrir al menos un día")
    await db.settings.update_one({"id": "hours"}, {"$set": {"days": {str(k): list(v) for k, v in new.items()}}}, upsert=True)
    S.DAY_HOURS.clear()
    S.DAY_HOURS.update(new)
    return hours_view()


@S.app.on_event("startup")
async def load_hours():
    saved = await db.settings.find_one({"id": "hours"})
    if saved:
        S.DAY_HOURS.clear()
        S.DAY_HOURS.update({int(k): tuple(v) for k, v in saved["days"].items()})


# ---------------------------------------------------------------- Agenda: otra opción (prioriza ingresos)
def day_label(iso: str) -> str:
    d = date_cls.fromisoformat(iso)
    return f"{S.WEEKDAYS[d.weekday()]} {d.day}/{d.month}"


def overlaps(slot: dict, start: str, end: str) -> bool:
    return S.to_min(slot["start"]) < S.to_min(end) + S.BUFFER and S.to_min(start) < S.to_min(slot["end"]) + S.BUFFER


def move_of(a: dict, day: str, slot: dict) -> dict:
    return {"appointment_id": a["id"], "client_name": a["client_name"], "service_name": a["service_name"], "price": a["price"],
            "from": {"date": a["date"], "start": a["start"], "staff_name": a["staff_name"]},
            "to": {"date": day, "start": slot["start"], "end": slot["end"], "staff_id": slot["staff_id"], "staff_name": slot["staff_name"]}}


async def service_of(a: dict) -> dict:
    return await db.services.find_one({"id": a["service_id"]}, {"_id": 0}) or {"duration": a["duration"], "category": a["category"]}


async def next_slot(a: dict, exclude: set, after: str, near: int, extra: Optional[dict] = None, days: int = 14):
    """Primer día posterior con hueco; dentro del día, el mejor puntuado más cercano a la hora original."""
    svc = await service_of(a)
    d = date_cls.fromisoformat(after)
    for _ in range(days):
        d += timedelta(days=1)
        slots = await S.compute_slots(svc, d.isoformat(), exclude_id=exclude, extra_busy=extra)
        if slots:
            return d.isoformat(), min(slots, key=lambda x: (not x.get("optimal"), abs(S.to_min(x["start"]) - near)))
    return None, None


@api.post("/admin/agenda/alternatives/{aid}")
async def admin_alternatives(aid: str, _: dict = Depends(S.admin_user)):
    a = await db.appointments.find_one({"id": aid}, {"_id": 0})
    if not a or a["status"] not in S.ACTIVE_STATUSES:
        raise HTTPException(404, "Cita no encontrada")
    svc = await service_of(a)
    day, t0 = a["date"], S.to_min(a["start"])
    out = []

    # 1) Hueco libre el mismo día (otra hora u otra profesional): no se pierde ningún ingreso
    same = [x for x in await S.compute_slots(svc, day, exclude_id={aid}) if x["staff_id"] != a["staff_id"] or not overlaps(x, a["start"], a["end"])]
    best_same = min(same, key=lambda x: (abs(S.to_min(x["start"]) - t0), -x["score"])) if same else None
    if best_same:
        who = f"con {best_same['staff_name']}" if best_same["staff_id"] != a["staff_id"] else "con la misma profesional"
        out.append({"kind": "same_day", "title": f"Mover a {a['client_name']} a las {best_same['start']} {who}",
                    "reason": "Hay hueco libre ese mismo día: no pierdes ningún ingreso.", "moves": [move_of(a, day, best_same)], "day_revenue": a["price"]})

    # 2) Aplazar una cita de menor valor y dar su hueco a esta
    cheaper = await db.appointments.find({"date": day, "status": {"$in": S.ACTIVE_STATUSES}, "id": {"$ne": aid}, "price": {"$lt": a["price"]}}, {"_id": 0}).sort("price", 1).to_list(50)
    for b in cheaper:
        ex = {aid, b["id"]}
        cand = [x for x in await S.compute_slots(svc, day, b["staff_id"], exclude_id=ex) if overlaps(x, b["start"], b["end"]) and not (b["staff_id"] == a["staff_id"] and overlaps(x, a["start"], a["end"]))]
        if not cand:
            continue
        slot_a = min(cand, key=lambda x: abs(S.to_min(x["start"]) - S.to_min(b["start"])))
        if best_same and abs(S.to_min(best_same["start"]) - t0) <= abs(S.to_min(slot_a["start"]) - t0):
            break  # el hueco libre ya queda igual de cerca: no hace falta mover a nadie
        extra = {slot_a["staff_id"]: [(S.to_min(slot_a["start"]), S.to_min(slot_a["end"]) + S.BUFFER)]}
        svc_b = await service_of(b)
        today_b = await S.compute_slots(svc_b, day, exclude_id=ex, extra_busy=extra)
        if today_b:
            day_b, slot_b = day, min(today_b, key=lambda x: abs(S.to_min(x["start"]) - S.to_min(b["start"])))
        else:
            day_b, slot_b = await next_slot(b, ex, day, S.to_min(b["start"]))
        if not slot_b:
            continue
        out.append({"kind": "swap", "title": f"Aplazar a {b['client_name']} ({b['price']:.0f} €) y dar su hueco a {a['client_name']} ({a['price']:.0f} €)",
                    "reason": f"Priorizas el tratamiento de mayor valor: {a['client_name']} pasa a las {slot_a['start']} con {slot_a['staff_name']} y {b['client_name']} al {day_label(day_b)} a las {slot_b['start']}.",
                    "moves": [move_of(a, day, slot_a), move_of(b, day_b, slot_b)], "day_revenue": a["price"] + (b["price"] if day_b == day else 0)})
        break

    # 3) Otro día
    day_n, slot_n = await next_slot(a, {aid}, day, t0)
    if slot_n:
        out.append({"kind": "other_day", "title": f"Pasar a {a['client_name']} al {day_label(day_n)} a las {slot_n['start']} con {slot_n['staff_name']}",
                    "reason": "Ese día el hueco queda libre para otra reserva." if out else "No queda hueco ese día sin mover a una clienta de mayor valor.",
                    "moves": [move_of(a, day_n, slot_n)], "day_revenue": 0})
    out.sort(key=lambda x: (-x["day_revenue"], len(x["moves"])))
    for i, o in enumerate(out):
        o["id"] = i
        o["recommended"] = i == 0
    return {"appointment": a, "options": out}


class MoveIn(BaseModel):
    appointment_id: str
    date: str
    start: str
    staff_id: str


class MovesIn(BaseModel):
    moves: List[MoveIn] = Field(min_length=1, max_length=4)


@api.post("/admin/agenda/apply")
async def admin_apply_moves(body: MovesIn, _: dict = Depends(S.admin_user)):
    pending_ids = {m.appointment_id for m in body.moves}
    plan = []
    for m in body.moves:  # se valida y aplica en orden; las citas aún sin mover no bloquean
        a = await db.appointments.find_one({"id": m.appointment_id}, {"_id": 0})
        if not a or a["status"] not in S.ACTIVE_STATUSES:
            raise HTTPException(404, "Cita no encontrada")
        slots = await S.compute_slots(await service_of(a), m.date, m.staff_id, exclude_id=set(pending_ids))
        slot = next((x for x in slots if x["start"] == m.start), None)
        if not slot:
            raise HTTPException(409, "Ese hueco ya no está libre. Pide otra opción.")
        plan.append((a, m, slot))
        pending_ids.discard(m.appointment_id)
        msg = f"Hemos movido tu cita al {day_label(m.date)} a las {slot['start']} con {slot['staff_name']}. Si no te va bien, cámbiala desde la app."
        await db.appointments.update_one({"id": a["id"]}, {"$set": {"date": m.date, "start": slot["start"], "end": slot["end"], "staff_id": slot["staff_id"], "staff_name": slot["staff_name"],
                                                                 "status": "confirmed", "optimal": False, "bonus_points": 0, "admin_message": msg}})
        await S.extras.notify(a["user_id"], "cita", "Tu cita ha cambiado de hora", f"{a['service_name']}: {msg}", "/(tabs)/citas", key=f"move-{a['id']}-{m.date}-{slot['start']}")
    return {"ok": True, "moved": len(plan)}


# ---------------------------------------------------------------- Promociones con foto
@api.post("/admin/promo-photo/{pid}")
async def admin_promo_photo(pid: str, photo: UploadFile = File(...), _: dict = Depends(S.admin_user)):
    if not await db.promotions.find_one({"id": pid}):
        raise HTTPException(404, "Promoción no encontrada")
    data = await photo.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "La foto es demasiado grande (máx. 8 MB)")
    ctype = photo.content_type or "image/jpeg"
    if not ctype.startswith("image/"):
        raise HTTPException(400, "El archivo debe ser una imagen")
    name = f"promo-{uuid.uuid4().hex}.{ {'image/png': 'png', 'image/webp': 'webp'}.get(ctype, 'jpg') }"
    path = f"{S.APP_NAME}/public/{name}"
    try:
        res = await run_in_threadpool(S.put_object, path, data, ctype)
    except Exception:
        raise HTTPException(502, "No pudimos guardar la foto. Inténtalo más tarde.")
    await db.files.insert_one({"id": S.new_id(), "storage_path": res.get("path", path), "owner_id": "public", "public": True, "content_type": ctype, "created_at": S.now_utc().isoformat()})
    image = f"/api/media/{name}"
    await db.promotions.update_one({"id": pid}, {"$set": {"image": image}})
    return {"image": image}


# ---------------------------------------------------------------- Espacio privado de cada clienta
class ProtocolIn(BaseModel):
    title: str = Field(min_length=2, max_length=80)
    body: str = Field("", max_length=2000)
    service_ids: List[str] = []


@api.post("/admin/clients/{uid}/protocols")
async def admin_send_protocol(uid: str, body: ProtocolIn, admin: dict = Depends(S.admin_user)):
    if not await db.users.find_one({"id": uid, "role": "client"}):
        raise HTTPException(404, "Clienta no encontrada")
    ids = [s["id"] for s in await db.services.find({"id": {"$in": body.service_ids}}, {"_id": 0, "id": 1}).to_list(20)]
    pr = {"id": S.new_id(), "user_id": uid, "title": body.title.strip(), "body": body.body.strip(), "service_ids": ids, "by": admin["name"], "created_at": S.now_utc().isoformat()}
    await db.protocols.insert_one(dict(pr))
    await S.extras.notify(uid, "espacio", f"{admin['name'].split(' ')[0]} te ha enviado algo", pr["title"], "/(tabs)/mi-piel?tab=espacio", key=f"protocol-{pr['id']}")
    return pr


@api.delete("/admin/protocols/{pid}")
async def admin_delete_protocol(pid: str, _: dict = Depends(S.admin_user)):
    await db.protocols.delete_one({"id": pid})
    return {"ok": True}


@api.get("/my-space")
async def my_space(user: dict = Depends(S.current_user)):
    protocols = await db.protocols.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    services = {s["id"]: s for s in await db.services.find({"active": True}, {"_id": 0, "detail": 0}).to_list(300)}
    for p in protocols:
        p["services"] = [services[i] for i in p.get("service_ids", []) if i in services]
    promos = await db.promotions.find({"client_ids": user["id"], "status": "published"}, {"_id": 0, "client_ids": 0}).sort("created_at", -1).to_list(50)
    return {"protocols": protocols, "promotions": promos}


# ---------------------------------------------------------------- Componentes de los productos Montse Jiménez
ALL_SKIN = ["seca", "grasa", "mixta", "sensible", "normal"]
# nombre, para qué sirve, pieles a las que va bien, pieles con precaución, motivo de la precaución
PRODUCT_INGREDIENTS = {
    "Sérum Luminosidad Vitamina C": [
        ("Vitamina C", "Antioxidante que ilumina y unifica el tono", ["seca", "grasa", "mixta", "normal"], ["sensible"], "puede picar en pieles reactivas; empieza en días alternos"),
        ("Ácido ferúlico", "Estabiliza la vitamina C y refuerza la protección antioxidante", ALL_SKIN, [], ""),
        ("Vitamina E", "Nutre y protege la barrera de la piel", ["seca", "sensible", "normal", "mixta"], ["grasa"], "en exceso puede aportar grasa; usa poca cantidad"),
    ],
    "Crema Hidratante Hialurónica": [
        ("Ácido hialurónico", "Retiene agua y rellena la piel", ALL_SKIN, [], ""),
        ("Ceramidas", "Reparan la barrera y reducen la tirantez", ALL_SKIN, [], ""),
        ("Manteca de karité", "Nutre en profundidad", ["seca", "sensible", "normal"], ["grasa", "mixta"], "es rica y puede resultar pesada en zonas con brillos"),
    ],
    "Crema Despigmentante Anti-manchas": [
        ("Niacinamida", "Unifica el tono y regula el sebo", ALL_SKIN, [], ""),
        ("Ácido tranexámico", "Atenúa manchas y marcas", ALL_SKIN, [], ""),
        ("Ácido glicólico", "Renueva la superficie de la piel", ["grasa", "mixta", "normal"], ["sensible", "seca"], "es exfoliante y puede irritar o resecar; úsalo solo de noche y con protector solar"),
    ],
    "Gel Limpiador Suave": [
        ("Glicerina", "Limpia sin resecar", ALL_SKIN, [], ""),
        ("Pantenol", "Calma y repara", ALL_SKIN, [], ""),
        ("Ácido salicílico", "Limpia el poro y reduce brillos", ["grasa", "mixta"], ["seca", "sensible"], "puede resecar; úsalo solo una vez al día"),
    ],
    "Contorno de Ojos Péptidos": [
        ("Péptidos", "Mejoran la firmeza y las líneas finas", ALL_SKIN, [], ""),
        ("Cafeína", "Descongestiona bolsas y ojeras", ALL_SKIN, [], ""),
        ("Ácido hialurónico", "Hidrata la zona más fina del rostro", ALL_SKIN, [], ""),
    ],
    "Aceite Corporal Reafirmante": [
        ("Aceite de almendras dulces", "Nutre y da elasticidad", ["seca", "normal", "sensible", "mixta"], ["grasa"], "en zonas con tendencia a granitos (espalda, escote) puede obstruir"),
        ("Centella asiática", "Favorece la firmeza y la reparación", ALL_SKIN, [], ""),
        ("Cafeína", "Activa la microcirculación", ALL_SKIN, [], ""),
    ],
}


@api.get("/products/{pid}/ingredients")
async def product_ingredients(pid: str, user: dict = Depends(S.current_user)):
    p = await db.products.find_one({"id": pid}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Producto no encontrado")
    skin = user.get("skin_type")
    out = []
    for name, purpose, good, caution, why in PRODUCT_INGREDIENTS.get(p["name"], []):
        if not skin:
            verdict, reason = "neutral", "Haz tu análisis de piel y te diré si es adecuado para ti."
        elif skin in caution:
            verdict, reason = "caution", f"Con piel {skin}, {why}. Consúltalo antes con Montse."
        elif skin in good:
            verdict, reason = "good", f"Va bien con tu piel {skin}."
        else:
            verdict, reason = "neutral", "Sin contraindicaciones conocidas para tu piel."
        out.append({"name": name, "purpose": purpose, "verdict": verdict, "reason": reason})
    suitable = not skin or skin in (p.get("skin_types") or ALL_SKIN)
    return {"skin_type": skin, "skin_validated": bool(user.get("skin_validated")), "suitable": suitable and not any(i["verdict"] == "caution" for i in out), "ingredients": out}
