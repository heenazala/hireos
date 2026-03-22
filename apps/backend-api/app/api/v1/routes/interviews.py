"""
Interviews routes — /api/v1/interviews/...
"""
from datetime import datetime
from typing import Optional

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import require_role
from app.db.session import get_db
from app.models.models import Application, EmployerProfile, Interview, InterviewStatus
from app.schemas.schemas import InterviewCreate, InterviewOut

log = structlog.get_logger()
router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.post("", response_model=InterviewOut, status_code=status.HTTP_201_CREATED)
async def schedule_interview(
    body: InterviewCreate,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Schedule an interview for an application."""
    application = await db.scalar(
        select(Application)
        .where(Application.id == body.application_id)
        .options(selectinload(Application.job))
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # Verify employer owns this job
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )
    if employer and application.job.company_id != employer.company_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    interview = Interview(
        application_id=body.application_id,
        type=body.type,
        scheduled_at=body.scheduled_at,
        duration=body.duration,
        location=body.location,
        meeting_url=body.meeting_url,
        interviewers=body.interviewers,
    )
    db.add(interview)

    # Move application to INTERVIEW stage
    application.status = "INTERVIEW"
    await db.commit()
    await db.refresh(interview)

    log.info("interview.scheduled", interview_id=interview.id, application_id=body.application_id)
    return InterviewOut.model_validate(interview)


@router.get("", response_model=list[InterviewOut])
async def list_interviews(
    application_id: Optional[str] = Query(None),
    payload: dict = Depends(require_role("EMPLOYER", "CANDIDATE", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """List interviews (filtered by application if specified)."""
    stmt = select(Interview).order_by(Interview.scheduled_at.asc())
    if application_id:
        stmt = stmt.where(Interview.application_id == application_id)

    result = await db.execute(stmt)
    return [InterviewOut.model_validate(i) for i in result.scalars().all()]


@router.patch("/{interview_id}/status", response_model=InterviewOut)
async def update_interview_status(
    interview_id: str,
    new_status: InterviewStatus,
    feedback: Optional[str] = None,
    rating: Optional[float] = None,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Update interview status and optionally add feedback."""
    interview = await db.scalar(select(Interview).where(Interview.id == interview_id))
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    interview.status = new_status
    if feedback:
        interview.feedback = feedback
    if rating is not None:
        interview.rating = rating

    await db.commit()
    await db.refresh(interview)
    return InterviewOut.model_validate(interview)
