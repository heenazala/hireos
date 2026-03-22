"""
Companies routes — /api/v1/companies/...
"""
from typing import Optional

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_payload, require_role
from app.db.session import get_db
from app.models.models import Company, CompanyStatus, EmployerProfile
from app.schemas.schemas import CompanyCreate, CompanyOut

log = structlog.get_logger()
router = APIRouter(prefix="/companies", tags=["Companies"])


@router.get("", response_model=list[CompanyOut])
async def list_companies(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List companies. Public endpoint."""
    stmt = select(Company).offset((page - 1) * page_size).limit(page_size)
    if status:
        stmt = stmt.where(Company.status == status)
    else:
        stmt = stmt.where(Company.status == CompanyStatus.APPROVED)

    result = await db.execute(stmt)
    return [CompanyOut.model_validate(c) for c in result.scalars().all()]


@router.get("/me", response_model=CompanyOut)
async def get_my_company(
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Get current employer's company."""
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )
    if not employer:
        raise HTTPException(status_code=404, detail="Employer profile not found")

    company = await db.scalar(select(Company).where(Company.id == employer.company_id))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    return CompanyOut.model_validate(company)


@router.get("/{company_id}", response_model=CompanyOut)
async def get_company(company_id: str, db: AsyncSession = Depends(get_db)):
    """Get a specific company by ID."""
    company = await db.scalar(select(Company).where(Company.id == company_id))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return CompanyOut.model_validate(company)


@router.patch("/me", response_model=CompanyOut)
async def update_my_company(
    body: CompanyCreate,
    payload: dict = Depends(require_role("EMPLOYER")),
    db: AsyncSession = Depends(get_db),
):
    """Update the current employer's company details."""
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )
    if not employer:
        raise HTTPException(status_code=404, detail="Employer profile not found")

    company = await db.scalar(select(Company).where(Company.id == employer.company_id))
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(company, field, value)

    await db.commit()
    await db.refresh(company)
    return CompanyOut.model_validate(company)
