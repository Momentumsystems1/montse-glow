"""Vercel entry point for Montse Glow's existing FastAPI backend.

Only load the original application when its required persistent database and
administration settings have been provided via Vercel environment variables.
Never start in a state that accepts customer data without persistence.
"""
import os

from fastapi import FastAPI
from fastapi.responses import JSONResponse

_REQUIRED = ("MONGO_URL", "DB_NAME", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD")
_missing = [name for name in _REQUIRED if not os.environ.get(name)]

if not _missing:
    from server import app
else:
    app = FastAPI(title="Montse Glow API – setup pending")

    @app.get("/health")
    async def health():
        return JSONResponse(
            status_code=503,
            content={"status": "configuration_required", "database_connected": False},
        )

    @app.api_route(
        "/api/{path:path}",
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )
    async def unavailable(path: str):
        return JSONResponse(
            status_code=503,
            content={"detail": "Servicio en configuración; no se han guardado datos."},
        )
