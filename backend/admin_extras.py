"""Panel del centro: clientas, profesional asignada, tratamientos, fichas de Ona, productos y horario."""
import re
from typing import Dict, List, Optional

from fastapi import Depends, HTTPException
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
