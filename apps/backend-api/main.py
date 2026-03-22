"""
HireOS Backend API — Python FastAPI
Replaces the NestJS backend while keeping all Next.js frontends unchanged.

Architecture:
  apps/backend-api   ← this service  (port 8000)
  apps/customer-portal  ← Next.js (port 3000)
  apps/company-portal   ← Next.js (port 3001)
  apps/admin-portal     ← Next.js (port 3002)
  apps/company-website  ← Next.js (port 3003)
"""

from contextlib import asynccontextmanager

import structlog
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.logging import configure_logging
from app.db.session import engine, Base
from app.api.v1.router import api_router
from app.middleware.timing import RequestTimingMiddleware, RateLimitMiddleware

# ── Configure structured logging ──
configure_logging()
log = structlog.get_logger()


# ── Lifespan: startup / shutdown ──
@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("hireos.startup", env=settings.ENVIRONMENT, version="2.0.0")

    # Create DB tables (dev only — use alembic in prod)
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        log.info("hireos.db.tables_created")

    yield

    log.info("hireos.shutdown")


# ── App factory ──
app = FastAPI(
    title="HireOS Intelligence Platform API",
    description="AI-powered recruitment platform. Replaces NestJS backend.",
    version="2.0.0",
    docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/api/redoc" if settings.ENVIRONMENT != "production" else None,
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# ── CORS — allow all three Next.js portals ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Trusted hosts (prod) ──
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.ALLOWED_HOSTS,
    )

# ── All API routes under /api/v1 ──
app.include_router(api_router, prefix="/api/v1")


# ── Health check (used by nginx + CI smoke tests) ──
@app.get("/health", tags=["Health"])
async def health():
    return {
        "status": "ok",
        "version": "2.0.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/", tags=["Health"])
async def root():
    return {"name": "HireOS API", "docs": "/api/docs"}


# ── Global exception handler ──
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    log.error("hireos.unhandled_exception", error=str(exc), path=str(request.url))
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.ENVIRONMENT == "development",
        workers=1 if settings.ENVIRONMENT == "development" else 4,
        log_level="info",
    )
