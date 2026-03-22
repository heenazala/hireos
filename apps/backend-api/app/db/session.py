"""
Async SQLAlchemy database session.
Uses asyncpg driver for full async PostgreSQL support.

All models inherit from Base. Sessions are provided via get_db() dependency.
"""

from typing import AsyncGenerator

import structlog
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

log = structlog.get_logger()

# ── Async engine ──
engine = create_async_engine(
    settings.DATABASE_URL,
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    echo=settings.DB_ECHO,
    pool_pre_ping=True,           # health-check connections before use
    pool_recycle=3600,             # recycle connections after 1 hour
)

# ── Session factory ──
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,       # avoid lazy-load issues in async context
    autocommit=False,
    autoflush=False,
)


# ── Declarative base ──
class Base(DeclarativeBase):
    """All SQLAlchemy models inherit from this."""
    pass


# ── FastAPI dependency ──
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Provide a database session per request.

    Usage in routes:
        @router.get("/")
        async def handler(db: AsyncSession = Depends(get_db)):
            ...
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
