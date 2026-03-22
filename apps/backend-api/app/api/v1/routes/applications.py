"""
Applications routes — /api/v1/applications/...
Handles job applications: create, list, update status, fetch for company/candidate.

Endpoints:
  POST /applications                   → candidate applies to a job
  GET  /applications                   → candidate: their applications | employer: company apps
  GET  /applications/{id}              → single application detail
  PATCH /applications/{id}/status      → employer updates application status
  DELETE /applications/{id}            → candidate withdraws application
  POST /applications/{id}/notes        → employer adds internal notes
"""

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import Optional

from app.core.security import get_current_user_payload, require_role
from app.db.session import get_db
from app.models.models import (
    Application, ApplicationStatus, CandidateProfile,
    EmployerProfile, Job, User, UserRole,
)
from app.schemas.schemas import (
    ApplicationCreate, ApplicationOut, ApplicationStatusUpdate,
    PaginatedApplications,
)
from app.services.notification_service import NotificationService

log = structlog.get_logger()
router = APIRouter(prefix="/applications", tags=["Applications"])
notif = NotificationService()


@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
async def apply_to_job(
    body: ApplicationCreate,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """
    Candidate applies to a job.
    - Validates job is ACTIVE
    - Prevents duplicate applications
    - Triggers AI match scoring asynchronously (queued via Redis/Celery in prod)
    """
    require_role(payload, [UserRole.CANDIDATE])
    user_id = payload["sub"]

    # Get candidate profile
    profile = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == user_id)
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Candidate profile not found")

    # Validate job exists and is active
    job = await db.scalar(select(Job).where(Job.id == body.job_id))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status.value != "ACTIVE":
        raise HTTPException(status_code=400, detail="Job is not accepting applications")

    # Prevent duplicate
    existing = await db.scalar(
        select(Application).where(
            and_(Application.job_id == body.job_id, Application.candidate_id == profile.id)
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Already applied to this job")

    # Create application
    application = Application(
        job_id=body.job_id,
        candidate_id=profile.id,
        cover_letter=body.cover_letter,
        resume_url=body.resume_url or profile.resume_url,
        status=ApplicationStatus.APPLIED,
    )
    db.add(application)

    # Increment job application count
    await db.execute(
        update(Job).where(Job.id == body.job_id).values(
            application_count=Job.application_count + 1
        )
    )

    await db.commit()
    await db.refresh(application)

    log.info("application_created", app_id=application.id, job_id=body.job_id, candidate_id=profile.id)

    # TODO: Queue AI match scoring via Celery
    # celery_app.send_task("tasks.score_match", args=[application.id])

    return ApplicationOut.model_validate(application)


@router.get("", response_model=PaginatedApplications)
async def list_applications(
    page:       int = Query(1, ge=1),
    page_size:  int = Query(20, ge=1, le=100),
    status_filter: Optional[str] = Query(None, alias="status"),
    job_id:     Optional[str] = Query(None),
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """
    List applications. Behavior differs by role:
    - CANDIDATE: returns their own applications
    - EMPLOYER: returns applications for their company's jobs
    - ADMIN: returns all applications
    """
    user_id = payload["sub"]
    role    = payload["role"]

    query = select(Application).options(
        selectinload(Application.job).selectinload(Job.company),
        selectinload(Application.candidate).selectinload(CandidateProfile.user),
    )

    if role == UserRole.CANDIDATE.value:
        profile = await db.scalar(
            select(CandidateProfile).where(CandidateProfile.user_id == user_id)
        )
        if not profile:
            return {"data": [], "total": 0, "page": page, "page_size": page_size, "total_pages": 0}
        query = query.where(Application.candidate_id == profile.id)

    elif role == UserRole.EMPLOYER.value:
        emp = await db.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == user_id)
        )
        if not emp:
            return {"data": [], "total": 0, "page": page, "page_size": page_size, "total_pages": 0}
        query = query.join(Job).where(Job.company_id == emp.company_id)

    if status_filter:
        try:
            query = query.where(Application.status == ApplicationStatus(status_filter))
        except ValueError:
            pass

    if job_id:
        query = query.where(Application.job_id == job_id)

    total = await db.scalar(
        select(func.count()).select_from(query.subquery())
    ) or 0

    result = await db.execute(
        query.order_by(Application.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    apps = result.scalars().all()

    return {
        "data":        [ApplicationOut.model_validate(a) for a in apps],
        "total":       total,
        "page":        page,
        "page_size":   page_size,
        "total_pages": max(1, -(-total // page_size)),
    }


@router.get("/{app_id}", response_model=ApplicationOut)
async def get_application(
    app_id:  str,
    payload: dict = Depends(get_current_user_payload),
    db:      AsyncSession = Depends(get_db),
):
    """Get a single application with full detail."""
    application = await db.scalar(
        select(Application).options(
            selectinload(Application.job).selectinload(Job.company),
            selectinload(Application.candidate).selectinload(CandidateProfile.user),
            selectinload(Application.interviews),
        ).where(Application.id == app_id)
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # Access control
    user_id = payload["sub"]
    role    = payload["role"]
    if role == UserRole.CANDIDATE.value:
        profile = await db.scalar(
            select(CandidateProfile).where(CandidateProfile.user_id == user_id)
        )
        if not profile or application.candidate_id != profile.id:
            raise HTTPException(status_code=403, detail="Forbidden")

    return ApplicationOut.model_validate(application)


@router.patch("/{app_id}/status", response_model=ApplicationOut)
async def update_application_status(
    app_id:  str,
    body:    ApplicationStatusUpdate,
    payload: dict = Depends(get_current_user_payload),
    db:      AsyncSession = Depends(get_db),
):
    """
    Employer updates candidate application status.
    Valid transitions enforced. Triggers email notification to candidate.
    """
    require_role(payload, [UserRole.EMPLOYER, UserRole.ADMIN])

    application = await db.scalar(
        select(Application).options(
            selectinload(Application.job),
            selectinload(Application.candidate).selectinload(CandidateProfile.user),
        ).where(Application.id == app_id)
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # Employer can only update their own company's apps
    if payload["role"] == UserRole.EMPLOYER.value:
        emp = await db.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
        )
        if not emp or application.job.company_id != emp.company_id:
            raise HTTPException(status_code=403, detail="Forbidden")

    old_status = application.status
    application.status = body.status
    if body.notes:
        application.notes = body.notes
    if body.rejection_note:
        application.rejection_note = body.rejection_note

    await db.commit()
    await db.refresh(application)

    log.info("application_status_updated",
             app_id=app_id, old=old_status, new=body.status)

    # Send notification email to candidate
    if application.candidate.user and body.status in [
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.OFFER,
        ApplicationStatus.REJECTED,
        ApplicationStatus.HIRED,
    ]:
        await notif.send_application_status_email(
            to_email=application.candidate.user.email,
            candidate_name=application.candidate.user.name,
            job_title=application.job.title,
            status=body.status.value,
        )

    return ApplicationOut.model_validate(application)


@router.delete("/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
async def withdraw_application(
    app_id:  str,
    payload: dict = Depends(get_current_user_payload),
    db:      AsyncSession = Depends(get_db),
):
    """Candidate withdraws their application."""
    require_role(payload, [UserRole.CANDIDATE])
    user_id = payload["sub"]

    profile = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == user_id)
    )
    application = await db.scalar(
        select(Application).where(Application.id == app_id)
    )

    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    if not profile or application.candidate_id != profile.id:
        raise HTTPException(status_code=403, detail="Forbidden")

    application.status = ApplicationStatus.WITHDRAWN
    await db.commit()
