"""
Auth routes — /api/v1/auth/...
Replaces NestJS AuthController + AuthService.

Endpoints:
  POST /auth/register    → create account + profile
  POST /auth/login       → get access + refresh tokens
  POST /auth/refresh     → get new access token
  GET  /auth/me          → current user info
  POST /auth/logout      → invalidate session
"""

from datetime import datetime, timedelta, timezone

import structlog
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user_payload,
    verify_password,
    hash_password,
)
from app.core.config import settings
from app.db.session import get_db
from app.models.models import (
    CandidateProfile, Company, EmployerProfile,
    Session, User, UserRole, UserStatus,
)
from app.schemas.schemas import (
    LoginRequest, RefreshRequest, RegisterRequest,
    TokenResponse, UserOut,
)

log = structlog.get_logger()
router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, request: Request, db: AsyncSession = Depends(get_db)):
    """
    Register a new user account.

    - CANDIDATE: creates CandidateProfile automatically
    - EMPLOYER: creates Company + EmployerProfile

    Returns JWT access and refresh tokens on success.
    """
    # Check email uniqueness
    existing = await db.scalar(select(User).where(User.email == body.email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    # Create user
    user = User(
        email=body.email,
        password_hash=hash_password(body.password),
        name=body.name,
        role=body.role,
        status=UserStatus.ACTIVE,  # Auto-verify for now; send email in prod
    )
    db.add(user)
    await db.flush()  # Get user.id before creating profiles

    # Role-specific profile creation
    if body.role == UserRole.CANDIDATE:
        profile = CandidateProfile(user_id=user.id)
        db.add(profile)

    elif body.role == UserRole.EMPLOYER:
        company_name = body.company_name or f"{body.name}'s Company"
        slug = _slugify(company_name)

        # Ensure slug uniqueness
        existing_company = await db.scalar(select(Company).where(Company.slug == slug))
        if existing_company:
            slug = f"{slug}-{user.id[:8]}"

        company = Company(name=company_name, slug=slug)
        db.add(company)
        await db.flush()  # Get company.id

        employer = EmployerProfile(user_id=user.id, company_id=company.id, is_admin=True)
        db.add(employer)

    await db.commit()

    tokens = await _create_session(user, request, db)
    log.info("auth.register", user_id=user.id, role=user.role)
    return tokens


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    """
    Authenticate user and return JWT tokens.
    Checks: email exists, password correct, account active.
    """
    user = await db.scalar(select(User).where(User.email == body.email))

    if not user or not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if user.status != UserStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account {user.status.value.lower()}",
        )

    # Update last login
    user.last_login_at = datetime.utcnow()
    await db.commit()

    tokens = await _create_session(user, request, db)
    log.info("auth.login", user_id=user.id, role=user.role)
    return tokens


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(body: RefreshRequest, request: Request, db: AsyncSession = Depends(get_db)):
    """
    Exchange a valid refresh token for new access + refresh tokens.
    Old refresh token is invalidated (rotation).
    """
    session = await db.scalar(
        select(Session)
        .where(Session.refresh_token == body.refresh_token)
        .options(selectinload(Session.user))
    )

    if not session or session.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user = session.user
    # Delete old session (token rotation)
    await db.delete(session)
    await db.commit()

    tokens = await _create_session(user, request, db)
    log.info("auth.refresh", user_id=user.id)
    return tokens


@router.get("/me", response_model=UserOut)
async def me(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Return the currently authenticated user's profile."""
    user = await db.scalar(
        select(User)
        .where(User.id == payload["sub"])
        .options(
            selectinload(User.candidate_profile),
            selectinload(User.employer_profile).selectinload(EmployerProfile.company),
        )
    )
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """Invalidate all sessions for the current user."""
    sessions = await db.scalars(
        select(Session).where(Session.user_id == payload["sub"])
    )
    for session in sessions:
        await db.delete(session)
    await db.commit()
    log.info("auth.logout", user_id=payload["sub"])


# ── Helpers ──

async def _create_session(user: User, request: Request, db: AsyncSession) -> TokenResponse:
    """Create JWT tokens and persist session to DB."""
    extra = {"role": user.role.value, "email": user.email}
    access_token  = create_access_token(user.id, extra=extra)
    refresh_token = create_refresh_token(user.id)

    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)

    session = Session(
        user_id=user.id,
        token=access_token,
        refresh_token=refresh_token,
        expires_at=expires_at,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    db.add(session)
    await db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_at=int(expires_at.timestamp() * 1000),
    )


def _slugify(text: str) -> str:
    """Convert text to URL-safe slug."""
    import re
    slug = text.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)
    slug = re.sub(r"[\s_-]+", "-", slug)
    return slug[:100]
