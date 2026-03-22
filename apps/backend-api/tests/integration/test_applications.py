"""
Integration tests for /api/v1/applications/...
Tests the apply, list, status-update flow with auth enforcement.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import Company, EmployerProfile, Job, JobStatus, User, UserStatus
from app.core.security import hash_password
from tests.conftest import auth_headers


async def _create_active_job(db: AsyncSession, company_id: str) -> Job:
    """Helper: create an active job for testing applications."""
    import time
    job = Job(
        company_id=company_id,
        title="Test Engineer",
        slug=f"test-engineer-{int(time.time() * 1000) % 100000}",
        description="A great engineering role with lots of responsibility.",
        skills=["Python", "FastAPI"],
        status=JobStatus.ACTIVE,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return job


class TestApplyToJob:
    @pytest.mark.asyncio
    async def test_apply_requires_auth(self, client: AsyncClient):
        """Unauthenticated users cannot apply."""
        response = await client.post("/api/v1/applications", json={
            "job_id": "nonexistent-job-id",
        })
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_employer_cannot_apply(self, client: AsyncClient, employer_user, db_session):
        """Employers cannot apply to jobs (only candidates can)."""
        company = await db_session.get(EmployerProfile, None)
        # Get employer's company
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        response = await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(employer_user),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_apply_to_nonexistent_job(self, client: AsyncClient, candidate_user):
        """Applying to a non-existent job returns 404."""
        response = await client.post(
            "/api/v1/applications",
            json={"job_id": "00000000-does-not-exist"},
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_successful_application(self, client: AsyncClient, candidate_user, employer_user, db_session):
        """Candidate successfully applies to an active job."""
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        response = await client.post(
            "/api/v1/applications",
            json={
                "job_id":       job.id,
                "cover_letter": "I am very excited about this role and believe my skills are a great match.",
            },
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 201
        data = response.json()
        assert data["job_id"]     == job.id
        assert data["status"]     == "APPLIED"
        assert data["cover_letter"] is not None

    @pytest.mark.asyncio
    async def test_no_duplicate_application(self, client: AsyncClient, candidate_user, employer_user, db_session):
        """Candidate cannot apply to the same job twice."""
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        # First application
        r1 = await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(candidate_user),
        )
        assert r1.status_code == 201

        # Second application to same job
        r2 = await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(candidate_user),
        )
        assert r2.status_code == 409

    @pytest.mark.asyncio
    async def test_cannot_apply_to_draft_job(self, client: AsyncClient, candidate_user, employer_user, db_session):
        """Applications to DRAFT jobs are rejected."""
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        import time
        draft_job = Job(
            company_id=ep.company_id,
            title="Draft Job",
            slug=f"draft-{int(time.time() * 1000) % 100000}",
            description="A draft job not yet published.",
            skills=[],
            status=JobStatus.DRAFT,
        )
        db_session.add(draft_job)
        await db_session.commit()

        response = await client.post(
            "/api/v1/applications",
            json={"job_id": draft_job.id},
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 400


class TestListMyApplications:
    @pytest.mark.asyncio
    async def test_list_requires_auth(self, client: AsyncClient):
        response = await client.get("/api/v1/applications/my")
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_candidate_sees_own_applications(
        self, client: AsyncClient, candidate_user, employer_user, db_session
    ):
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        # Apply
        await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(candidate_user),
        )

        # List own applications
        response = await client.get(
            "/api/v1/applications/my",
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # The application we just created should be in the list
        job_ids = [a["job_id"] for a in data]
        assert job.id in job_ids


class TestUpdateApplicationStatus:
    @pytest.mark.asyncio
    async def test_employer_can_update_status(
        self, client: AsyncClient, candidate_user, employer_user, db_session
    ):
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        # Create application
        apply_resp = await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(candidate_user),
        )
        app_id = apply_resp.json()["id"]

        # Employer moves to SCREENING
        update_resp = await client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"status": "SCREENING", "notes": "Strong candidate, proceeding to screening."},
            headers=auth_headers(employer_user),
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["status"] == "SCREENING"

    @pytest.mark.asyncio
    async def test_candidate_cannot_update_status(
        self, client: AsyncClient, candidate_user, employer_user, db_session
    ):
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)

        apply_resp = await client.post(
            "/api/v1/applications",
            json={"job_id": job.id},
            headers=auth_headers(candidate_user),
        )
        app_id = apply_resp.json()["id"]

        # Candidate tries to move themselves to OFFER — should be forbidden
        response = await client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"status": "OFFER"},
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_invalid_status_rejected(
        self, client: AsyncClient, candidate_user, employer_user, db_session
    ):
        from sqlalchemy import select
        ep = await db_session.scalar(
            select(EmployerProfile).where(EmployerProfile.user_id == employer_user.id)
        )
        job = await _create_active_job(db_session, ep.company_id)
        apply_resp = await client.post(
            "/api/v1/applications", json={"job_id": job.id}, headers=auth_headers(candidate_user)
        )
        app_id = apply_resp.json()["id"]

        response = await client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"status": "COMPLETELY_INVALID_STATUS"},
            headers=auth_headers(employer_user),
        )
        assert response.status_code == 422
