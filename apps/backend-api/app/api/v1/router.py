"""
Central API v1 router.
All route modules are registered here and included in main.py.
This mirrors the NestJS AppModule imports.
"""

from fastapi import APIRouter

from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.jobs import router as jobs_router
from app.api.v1.routes.candidates import (
    candidates_router,
    applications_router,
    match_router,
    resume_router,
    test_router,
)
from app.api.v1.routes.companies import router as companies_router
from app.api.v1.routes.admin import router as admin_router
from app.api.v1.routes.interviews import router as interviews_router

api_router = APIRouter()

# Auth
api_router.include_router(auth_router)

# Core resources
api_router.include_router(jobs_router)
api_router.include_router(candidates_router)
api_router.include_router(applications_router)
api_router.include_router(companies_router)
api_router.include_router(interviews_router)

# AI features
api_router.include_router(match_router)
api_router.include_router(resume_router)
api_router.include_router(test_router)

# Admin
api_router.include_router(admin_router)
