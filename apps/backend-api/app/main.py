"""
HireOS FastAPI Backend
======================
Main application entry point. Mounts all routers, configures CORS,
middleware, exception handlers, and startup/shutdown events.

Architecture:
  Next.js frontend  ──►  FastAPI (port 8000)  ──►  PostgreSQL + Redis
                                               ──►  Anthropic Claude (AI)
                                               ──►  S3 (file storage)
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import logging
import time

from app.core.config import settings
from app.core.database import engine, Base
from app.middleware.logging import LoggingMiddleware
from app.middleware.rate_limit import RateLimitMiddleware

# ── Routers ──
from app.api.auth.router       import router as auth_router
from app.api.jobs.router       import router as jobs_router
from app.api.candidates.router import router as candidates_router
from app.api.companies.router  import router as companies_router
from app.api.applications.router import router as applications_router
from app.api.ai_matching.router import router as ai_router
from app.api.tests.router      import router as tests_router
from app.api.interviews.router import router as interviews_router
from app.api.analytics.router  import router as analytics_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle."""
    # Startup
    logger.info("🚀 HireOS API starting up...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info(f"✓ Database connected: {settings.DATABASE_URL[:30]}...")
    logger.info(f"✓ Environment: {settings.ENVIRONMENT}")
    yield
    # Shutdown
    logger.info("👋 HireOS API shutting down...")
    await engine.dispose()


app = FastAPI(
    title="HireOS Intelligence Platform API",
    description="AI-powered recruitment platform — Resume parsing, JD matching, candidate scoring",
    version="2.0.0",
    docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/api/redoc" if settings.ENVIRONMENT != "production" else None,
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# ════════════════════════════════
# MIDDLEWARE  (order matters — last added = first executed)
# ════════════════════════════════

# GZip compression for responses >500 bytes
app.add_middleware(GZipMiddleware, minimum_size=500)

# CORS — allow Next.js dev servers + production domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-Process-Time"],
)

# Custom structured logging
app.add_middleware(LoggingMiddleware)

# Rate limiting (Redis-backed in prod, in-memory in dev)
app.add_middleware(RateLimitMiddleware)


# ════════════════════════════════
# EXCEPTION HANDLERS
# ════════════════════════════════

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return clean validation errors to the frontend."""
    errors = {}
    for error in exc.errors():
        field = ".".join(str(loc) for loc in error["loc"][1:])
        errors[field] = error["msg"]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"success": False, "message": "Validation error", "errors": errors},
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"success": False, "message": "Internal server error"},
    )


# ════════════════════════════════
# ROUTES
# ════════════════════════════════

API_PREFIX = "/api/v1"

app.include_router(auth_router,         prefix=f"{API_PREFIX}/auth",         tags=["Auth"])
app.include_router(jobs_router,         prefix=f"{API_PREFIX}/jobs",         tags=["Jobs"])
app.include_router(candidates_router,   prefix=f"{API_PREFIX}/candidates",   tags=["Candidates"])
app.include_router(companies_router,    prefix=f"{API_PREFIX}/companies",    tags=["Companies"])
app.include_router(applications_router, prefix=f"{API_PREFIX}/applications", tags=["Applications"])
app.include_router(ai_router,           prefix=f"{API_PREFIX}/ai",           tags=["AI"])
app.include_router(tests_router,        prefix=f"{API_PREFIX}/tests",        tags=["Tests"])
app.include_router(interviews_router,   prefix=f"{API_PREFIX}/interviews",   tags=["Interviews"])
app.include_router(analytics_router,    prefix=f"{API_PREFIX}/analytics",    tags=["Analytics"])


# ════════════════════════════════
# HEALTH & META ENDPOINTS
# ════════════════════════════════

@app.get("/health", tags=["System"])
async def health_check():
    """Used by load balancers, Docker HEALTHCHECK, CI smoke tests."""
    return {
        "status":      "ok",
        "version":     "2.0.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/", tags=["System"])
async def root():
    return {
        "name":    "HireOS Intelligence Platform API",
        "version": "2.0.0",
        "docs":    "/api/docs",
    }
