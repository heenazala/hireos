"""
Admin routes — /api/v1/admin/...
Platform administration: analytics, company approvals, user management, AI monitoring.
All routes require ADMIN role.

Replaces the NestJS AnalyticsModule + AdminModule.
"""

from datetime import datetime, timedelta
from typing import Optional

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import require_role
from app.db.session import get_db
from app.models.models import (
    AIModelLog, Application, CandidateProfile, Company, CompanyStatus,
    Job, TestSubmission, User, UserStatus,
)
from app.schemas.schemas import AdminStats, CompanyOut, UserOut

log = structlog.get_logger()
router = APIRouter(prefix="/admin", tags=["Admin"])

# All admin routes require ADMIN role
AdminOnly = Depends(require_role("ADMIN"))


# ── Platform analytics ──

@router.get("/stats", response_model=AdminStats)
async def platform_stats(
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """
    Platform-wide metrics for the admin dashboard.
    Matches the data shown in stitch/ai_agent_status_page.
    """
    since_24h = datetime.utcnow() - timedelta(hours=24)

    # Core counts
    total_users = await db.scalar(select(func.count(User.id))) or 0
    total_companies = await db.scalar(select(func.count(Company.id))) or 0
    total_jobs = await db.scalar(select(func.count(Job.id))) or 0
    total_applications = await db.scalar(select(func.count(Application.id))) or 0

    # AI usage in last 24h
    ai_calls_24h = await db.scalar(
        select(func.count(AIModelLog.id)).where(AIModelLog.created_at >= since_24h)
    ) or 0

    # Estimate cost: $0.003/1k input tokens + $0.015/1k output tokens (Claude Sonnet)
    ai_token_stats = await db.execute(
        select(
            func.sum(AIModelLog.input_tokens),
            func.sum(AIModelLog.output_tokens),
        ).where(AIModelLog.created_at >= since_24h)
    )
    row = ai_token_stats.first()
    input_tokens = (row[0] or 0)
    output_tokens = (row[1] or 0)
    ai_cost_24h = round((input_tokens / 1000 * 0.003) + (output_tokens / 1000 * 0.015), 2)

    return AdminStats(
        total_users=total_users,
        total_companies=total_companies,
        total_jobs=total_jobs,
        total_applications=total_applications,
        ai_calls_24h=ai_calls_24h,
        ai_cost_24h=ai_cost_24h,
    )


@router.get("/analytics/ai")
async def ai_model_analytics(
    hours: int = Query(24, ge=1, le=720),
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """
    Detailed AI model usage analytics.
    Shows per-operation breakdown: calls, latency, success rate, token usage.
    """
    since = datetime.utcnow() - timedelta(hours=hours)

    result = await db.execute(
        select(
            AIModelLog.operation,
            func.count(AIModelLog.id).label("calls"),
            func.avg(AIModelLog.latency_ms).label("avg_latency"),
            func.sum(AIModelLog.input_tokens).label("total_input_tokens"),
            func.sum(AIModelLog.output_tokens).label("total_output_tokens"),
            (
                func.sum(func.cast(AIModelLog.success, type_=func.count().type)) /
                func.count(AIModelLog.id) * 100
            ).label("success_rate"),
        )
        .where(AIModelLog.created_at >= since)
        .group_by(AIModelLog.operation)
        .order_by(func.count(AIModelLog.id).desc())
    )

    rows = result.all()
    operations = []
    for row in rows:
        input_tok = row.total_input_tokens or 0
        output_tok = row.total_output_tokens or 0
        cost = round((input_tok / 1000 * 0.003) + (output_tok / 1000 * 0.015), 4)
        operations.append({
            "operation":     row.operation,
            "calls":         row.calls,
            "avg_latency_ms": round(row.avg_latency or 0),
            "success_rate":  round(float(row.success_rate or 0), 1),
            "total_input_tokens":  input_tok,
            "total_output_tokens": output_tok,
            "estimated_cost_usd":  cost,
        })

    return {"period_hours": hours, "operations": operations}


@router.get("/analytics/pipeline")
async def pipeline_analytics(
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """Application pipeline breakdown across all companies."""
    result = await db.execute(
        select(Application.status, func.count(Application.id).label("count"))
        .group_by(Application.status)
    )
    pipeline = {row.status.value: row.count for row in result.all()}
    total = sum(pipeline.values())

    return {"total": total, "pipeline": pipeline}


# ── Company management ──

@router.get("/companies", response_model=list[CompanyOut])
async def list_all_companies(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """List all companies (all statuses, admin only)."""
    stmt = select(Company).order_by(Company.created_at.desc())
    if status:
        stmt = stmt.where(Company.status == status)

    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    return [CompanyOut.model_validate(c) for c in result.scalars().all()]


@router.patch("/companies/{company_id}/approve", response_model=CompanyOut)
async def approve_company(
    company_id: str,
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """Approve a pending company registration."""
    company = await db.scalar(select(Company).where(Company.id == company_id))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    company.status = CompanyStatus.APPROVED
    company.is_verified = True
    await db.commit()

    log.info("admin.company_approved", company_id=company_id, name=company.name)
    return CompanyOut.model_validate(company)


@router.patch("/companies/{company_id}/suspend", response_model=CompanyOut)
async def suspend_company(
    company_id: str,
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """Suspend a company account."""
    company = await db.scalar(select(Company).where(Company.id == company_id))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    company.status = CompanyStatus.SUSPENDED
    await db.commit()

    log.info("admin.company_suspended", company_id=company_id)
    return CompanyOut.model_validate(company)


# ── User management ──

@router.get("/users", response_model=list[UserOut])
async def list_all_users(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """List all users with optional filters."""
    stmt = select(User).order_by(User.created_at.desc())
    if role:
        stmt = stmt.where(User.role == role)
    if status:
        stmt = stmt.where(User.status == status)
    if search:
        stmt = stmt.where(User.email.ilike(f"%{search}%") | User.name.ilike(f"%{search}%"))

    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    return [UserOut.model_validate(u) for u in result.scalars().all()]


@router.patch("/users/{user_id}/suspend")
async def suspend_user(
    user_id: str,
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """Suspend a user account."""
    user = await db.scalar(select(User).where(User.id == user_id))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.status = UserStatus.SUSPENDED
    await db.commit()

    log.info("admin.user_suspended", user_id=user_id)
    return {"success": True, "user_id": user_id, "status": "SUSPENDED"}


@router.get("/dashboard")
async def admin_dashboard(
    payload: dict = AdminOnly,
    db: AsyncSession = Depends(get_db),
):
    """
    Aggregated admin dashboard data.
    Matches stitch/ai_agent_status_page + main_dashboard.
    """
    since_7d = datetime.utcnow() - timedelta(days=7)
    since_24h = datetime.utcnow() - timedelta(hours=24)

    # User growth
    new_users_7d = await db.scalar(
        select(func.count(User.id)).where(User.created_at >= since_7d)
    ) or 0

    # Active jobs
    active_jobs = await db.scalar(
        select(func.count(Job.id)).where(Job.status == "ACTIVE")
    ) or 0

    # Applications today
    apps_24h = await db.scalar(
        select(func.count(Application.id)).where(Application.created_at >= since_24h)
    ) or 0

    # Pending companies awaiting approval
    pending_companies = await db.scalar(
        select(func.count(Company.id)).where(Company.status == "PENDING")
    ) or 0

    # AI operations 24h
    ai_ops_24h = await db.scalar(
        select(func.count(AIModelLog.id)).where(AIModelLog.created_at >= since_24h)
    ) or 0

    return {
        "kpis": {
            "new_users_7d":        new_users_7d,
            "active_jobs":         active_jobs,
            "applications_24h":    apps_24h,
            "pending_companies":   pending_companies,
            "ai_operations_24h":   ai_ops_24h,
        }
    }
