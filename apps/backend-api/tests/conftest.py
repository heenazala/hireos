"""
pytest configuration and shared fixtures for HireOS backend tests.

Test architecture:
  tests/unit/        — pure unit tests (no DB, no HTTP)
  tests/integration/ — tests against a real test database

Run:
  pytest                          # all tests
  pytest tests/unit/              # unit only
  pytest tests/integration/       # integration only
  pytest -k "test_auth"           # filter by name
  pytest --cov=app --cov-report=html  # with coverage
"""

import asyncio
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from main import app
from app.core.config import settings
from app.db.session import Base, get_db
from app.models.models import User, CandidateProfile, Company, EmployerProfile, UserRole, UserStatus
from app.core.security import hash_password, create_access_token

# ── Use SQLite for tests (no PostgreSQL needed in CI) ──
TEST_DATABASE_URL = "sqlite+aiosqlite:///./test_hireos.db"

test_engine = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(bind=test_engine, expire_on_commit=False)


@pytest.fixture(scope="session")
def event_loop():
    """Single event loop for the entire test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_database():
    """Create all tables once per test session, drop them after."""
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await test_engine.dispose()


@pytest_asyncio.fixture
async def db_session() -> AsyncSession:
    """Provide a clean DB session per test, rolled back after each test."""
    async with TestSessionLocal() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(db_session: AsyncSession) -> AsyncClient:
    """
    HTTP test client bound to the FastAPI app.
    Overrides get_db to use the test session.
    """
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://testserver",
    ) as ac:
        yield ac

    app.dependency_overrides.clear()


# ── User factories ──

@pytest_asyncio.fixture
async def candidate_user(db_session: AsyncSession) -> User:
    """Create a candidate user with profile."""
    user = User(
        email="candidate@test.com",
        password_hash=hash_password("TestPass123!"),
        name="Test Candidate",
        role=UserRole.CANDIDATE,
        status=UserStatus.ACTIVE,
    )
    db_session.add(user)
    await db_session.flush()

    profile = CandidateProfile(
        user_id=user.id,
        skills=["Python", "FastAPI", "PostgreSQL"],
        experience_years=5,
    )
    db_session.add(profile)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def employer_user(db_session: AsyncSession) -> User:
    """Create an employer user with company and profile."""
    company = Company(name="Test Corp", slug="test-corp", status="APPROVED")
    db_session.add(company)
    await db_session.flush()

    user = User(
        email="employer@test.com",
        password_hash=hash_password("TestPass123!"),
        name="Test Employer",
        role=UserRole.EMPLOYER,
        status=UserStatus.ACTIVE,
    )
    db_session.add(user)
    await db_session.flush()

    employer = EmployerProfile(user_id=user.id, company_id=company.id, is_admin=True)
    db_session.add(employer)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def admin_user(db_session: AsyncSession) -> User:
    """Create an admin user."""
    user = User(
        email="admin@test.com",
        password_hash=hash_password("AdminPass123!"),
        name="Test Admin",
        role=UserRole.ADMIN,
        status=UserStatus.ACTIVE,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


# ── Auth header helpers ──

def auth_headers(user: User) -> dict:
    """Generate Authorization headers for a user."""
    token = create_access_token(
        user.id,
        extra={"role": user.role.value, "email": user.email},
    )
    return {"Authorization": f"Bearer {token}"}
