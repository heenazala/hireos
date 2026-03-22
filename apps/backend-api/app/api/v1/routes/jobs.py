"""
Jobs routes — /api/v1/jobs/...
Replaces NestJS JobsController + JobsService.

Public endpoints (no auth needed):
  GET  /jobs              → list active jobs with filters
  GET  /jobs/{id}         → job detail (increments view_count)

Employer-only:
  POST /jobs              → create job (optional AI JD generation)
  PATCH /jobs/{id}        → update job
  DELETE /jobs/{id}       → close job
  GET  /jobs/company/stats → company job metrics

Admin:
  GET  /jobs/admin/all    → all jobs regardless of status
"""

import re
import time
from typing import List, Optional

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.v1.routes.auth import _slugify
from app.core.security import get_current_user_payload, require_role
from app.db.session import get_db
from app.models.models import (
    AIModelLog, Company, EmployerProfile, Job, JobStatus,
)
from app.schemas.schemas import (
    JobCreate, JobFilters, JobOut, JobUpdate, PaginatedJobs,
)
from app.ai.job_description_parser import JobDescriptionParser

log = structlog.get_logger()
router = APIRouter(prefix="/jobs", tags=["Jobs"])
jd_parser = JobDescriptionParser()


# ── Public ──

@router.get("", response_model=PaginatedJobs)
async def list_jobs(
    search:           Optional[str] = Query(None),
    type:             Optional[str] = Query(None),
    mode:             Optional[str] = Query(None),
    experience_level: Optional[str] = Query(None),
    salary_min:       Optional[int] = Query(None),
    salary_max:       Optional[int] = Query(None),
    location:         Optional[str] = Query(None),
    company_id:       Optional[str] = Query(None),
    page:             int           = Query(1, ge=1),
    page_size:        int           = Query(20, ge=1, le=100),
    sort_by:          str           = Query("created_at"),
    sort_order:       str           = Query("desc"),
    db: AsyncSession = Depends(get_db),
):
    """
    List active jobs with optional filters and pagination.
    Available to all users (no auth required).
    """
    stmt = select(Job).where(Job.status == JobStatus.ACTIVE)

    if search:
        stmt = stmt.where(
            Job.title.ilike(f"%{search}%") | Job.description.ilike(f"%{search}%")
        )
    if type:
        stmt = stmt.where(Job.type == type)
    if mode:
        stmt = stmt.where(Job.mode == mode)
    if experience_level:
        stmt = stmt.where(Job.experience_level == experience_level)
    if location:
        stmt = stmt.where(Job.location.ilike(f"%{location}%"))
    if company_id:
        stmt = stmt.where(Job.company_id == company_id)
    if salary_min:
        stmt = stmt.where(Job.salary_max >= salary_min)
    if salary_max:
        stmt = stmt.where(Job.salary_min <= salary_max)

    # Count
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = await db.scalar(count_stmt) or 0

    # Sort
    order_col = getattr(Job, sort_by, Job.created_at)
    if sort_order == "desc":
        stmt = stmt.order_by(order_col.desc())
    else:
        stmt = stmt.order_by(order_col.asc())

    # Paginate
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    stmt = stmt.options(selectinload(Job.company))

    result = await db.execute(stmt)
    jobs = result.scalars().all()

    return PaginatedJobs(
        data=[JobOut.model_validate(j) for j in jobs],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/company/stats")
async def company_stats(
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Return job statistics for the current employer's company."""
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )
    if not employer:
        raise HTTPException(status_code=404, detail="Employer profile not found")

    company_id = employer.company_id

    from app.models.models import Application
    total, active, draft, closed = (
        await db.scalar(select(func.count(Job.id)).where(Job.company_id == company_id)),
        await db.scalar(select(func.count(Job.id)).where(Job.company_id == company_id, Job.status == "ACTIVE")),
        await db.scalar(select(func.count(Job.id)).where(Job.company_id == company_id, Job.status == "DRAFT")),
        await db.scalar(select(func.count(Job.id)).where(Job.company_id == company_id, Job.status == "CLOSED")),
    )

    return {
        "total": total or 0,
        "active": active or 0,
        "draft": draft or 0,
        "closed": closed or 0,
    }


@router.get("/{job_id}", response_model=JobOut)
async def get_job(job_id: str, db: AsyncSession = Depends(get_db)):
    """Get full job detail. Increments view_count."""
    job = await db.scalar(
        select(Job)
        .where(Job.id == job_id)
        .options(selectinload(Job.company))
    )
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    # Increment views (fire-and-forget)
    await db.execute(
        update(Job).where(Job.id == job_id).values(view_count=Job.view_count + 1)
    )
    await db.commit()

    return JobOut.model_validate(job)


# ── Employer ──

@router.post("", response_model=JobOut, status_code=status.HTTP_201_CREATED)
async def create_job(
    body: JobCreate,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new job posting.

    If body.generate_with_ai=True, calls AI to generate the full JD
    from title + skills. Otherwise uses provided description.

    Returns the created job with AI-enhanced description if requested.
    """
    # Get employer's company
    employer = await db.scalar(
        select(EmployerProfile)
        .where(EmployerProfile.user_id == payload["sub"])
        .options(selectinload(EmployerProfile.company))
    )
    if not employer:
        raise HTTPException(status_code=403, detail="Employer profile not found")

    company = employer.company
    ai_data = None

    # AI JD generation
    if body.generate_with_ai:
        log.info("jobs.ai_generate", title=body.title, company=company.name)
        try:
            ai_data = await jd_parser.generate(
                title=body.title,
                company=company.name,
                industry=company.industry or "Technology",
                skills=body.skills,
                experience_level=body.experience_level.value,
                job_type=body.type.value,
                job_mode=body.mode.value,
                notes=body.ai_notes or "",
            )
        except Exception as e:
            log.error("jobs.ai_generate_failed", error=str(e))
            # Fall through to use provided description

    slug = _make_unique_slug(body.title, company.name)

    job = Job(
        company_id=company.id,
        title=body.title,
        slug=slug,
        description=ai_data["description"] if ai_data else body.description,
        requirements=ai_data.get("requirements") if ai_data else body.requirements,
        responsibilities=ai_data.get("responsibilities") if ai_data else body.responsibilities,
        skills=list(dict.fromkeys(body.skills + (ai_data.get("suggested_skills", []) if ai_data else []))),
        type=body.type,
        mode=body.mode,
        status=JobStatus.DRAFT,
        experience_level=body.experience_level,
        salary_min=body.salary_min,
        salary_max=body.salary_max,
        currency=body.currency,
        location=body.location,
        deadline=body.deadline,
        ai_job_description=ai_data,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    # Eager load company for response
    await db.refresh(job, ["company"])
    log.info("jobs.created", job_id=job.id, title=job.title, ai=bool(ai_data))
    return JobOut.model_validate(job)


@router.patch("/{job_id}", response_model=JobOut)
async def update_job(
    job_id: str,
    body: JobUpdate,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Update job fields. Employer must own the job."""
    job = await _get_employer_job(job_id, payload["sub"], db)

    # Apply updates (only set fields)
    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(job, field, value)

    await db.commit()
    await db.refresh(job, ["company"])
    return JobOut.model_validate(job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def close_job(
    job_id: str,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete: mark job as CLOSED."""
    job = await _get_employer_job(job_id, payload["sub"], db)
    job.status = JobStatus.CLOSED
    await db.commit()
    log.info("jobs.closed", job_id=job_id)


# ── Helpers ──

async def _get_employer_job(job_id: str, user_id: str, db: AsyncSession) -> Job:
    """Get job and verify ownership. Raises 404/403 on failure."""
    job = await db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == user_id)
    )
    if not employer or employer.company_id != job.company_id:
        raise HTTPException(status_code=403, detail="You don't have permission to modify this job")

    return job


def _make_unique_slug(title: str, company: str) -> str:
    """Generate a URL slug from title + company + timestamp."""
    base = _slugify(f"{title}-{company}")
    ts = str(int(time.time()))[-6:]  # last 6 digits of timestamp
    return f"{base}-{ts}"
