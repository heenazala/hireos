"""
Integration tests for /api/v1/jobs/...
Tests CRUD, auth enforcement, and pagination.
"""

import pytest
from httpx import AsyncClient

from tests.conftest import auth_headers


class TestListJobs:
    @pytest.mark.asyncio
    async def test_list_jobs_public(self, client: AsyncClient):
        """Job listing is public — no auth required."""
        response = await client.get("/api/v1/jobs")
        assert response.status_code == 200
        data = response.json()
        assert "data"        in data
        assert "total"       in data
        assert "page"        in data
        assert "total_pages" in data
        assert isinstance(data["data"], list)

    @pytest.mark.asyncio
    async def test_list_jobs_pagination(self, client: AsyncClient):
        response = await client.get("/api/v1/jobs?page=1&page_size=5")
        assert response.status_code == 200
        data = response.json()
        assert data["page"]      == 1
        assert data["page_size"] == 5

    @pytest.mark.asyncio
    async def test_list_jobs_search_filter(self, client: AsyncClient):
        response = await client.get("/api/v1/jobs?search=engineer")
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_list_jobs_mode_filter(self, client: AsyncClient):
        response = await client.get("/api/v1/jobs?mode=REMOTE")
        assert response.status_code == 200
        data = response.json()
        # All returned jobs should be REMOTE
        for job in data["data"]:
            assert job["mode"] == "REMOTE"


class TestCreateJob:
    @pytest.mark.asyncio
    async def test_create_job_requires_auth(self, client: AsyncClient):
        response = await client.post("/api/v1/jobs", json={
            "title": "Test Job",
            "description": "A" * 60,
        })
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_create_job_candidate_forbidden(self, client: AsyncClient, candidate_user):
        response = await client.post(
            "/api/v1/jobs",
            json={"title": "Test Job", "description": "A" * 60},
            headers=auth_headers(candidate_user),
        )
        assert response.status_code == 403

    @pytest.mark.asyncio
    async def test_create_job_employer_success(self, client: AsyncClient, employer_user):
        response = await client.post(
            "/api/v1/jobs",
            json={
                "title":            "Senior Python Engineer",
                "description":      "We are looking for an experienced Python engineer to join our team. " * 3,
                "skills":           ["Python", "FastAPI", "PostgreSQL"],
                "type":             "FULL_TIME",
                "mode":             "REMOTE",
                "experience_level": "SENIOR",
                "salary_min":       120000,
                "salary_max":       160000,
                "currency":         "USD",
            },
            headers=auth_headers(employer_user),
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"]   == "Senior Python Engineer"
        assert data["status"]  == "DRAFT"  # New jobs start as DRAFT
        assert "Python" in data["skills"]
        assert data["company"]["id"] is not None

    @pytest.mark.asyncio
    async def test_create_job_description_too_short(self, client: AsyncClient, employer_user):
        response = await client.post(
            "/api/v1/jobs",
            json={"title": "Test", "description": "Too short"},
            headers=auth_headers(employer_user),
        )
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_job_salary_validation(self, client: AsyncClient, employer_user):
        """salary_max must be >= salary_min."""
        response = await client.post(
            "/api/v1/jobs",
            json={
                "title":       "Test Job",
                "description": "A" * 60,
                "salary_min":  100000,
                "salary_max":  80000,  # Invalid: max < min
            },
            headers=auth_headers(employer_user),
        )
        assert response.status_code == 422


class TestGetJob:
    @pytest.mark.asyncio
    async def test_get_nonexistent_job(self, client: AsyncClient):
        response = await client.get("/api/v1/jobs/nonexistent-id")
        assert response.status_code == 404

    @pytest.mark.asyncio
    async def test_get_job_by_id(self, client: AsyncClient, employer_user):
        # Create a job first
        create_resp = await client.post(
            "/api/v1/jobs",
            json={
                "title":       "Target Job",
                "description": "B" * 60,
                "status":      "ACTIVE",
            },
            headers=auth_headers(employer_user),
        )
        # Activate the job
        job_id = create_resp.json()["id"]
        await client.patch(
            f"/api/v1/jobs/{job_id}",
            json={"status": "ACTIVE"},
            headers=auth_headers(employer_user),
        )

        response = await client.get(f"/api/v1/jobs/{job_id}")
        assert response.status_code == 200
        assert response.json()["id"] == job_id


class TestUpdateJob:
    @pytest.mark.asyncio
    async def test_update_own_job(self, client: AsyncClient, employer_user):
        # Create a job
        create_resp = await client.post(
            "/api/v1/jobs",
            json={"title": "Original Title", "description": "C" * 60},
            headers=auth_headers(employer_user),
        )
        job_id = create_resp.json()["id"]

        # Update it
        update_resp = await client.patch(
            f"/api/v1/jobs/{job_id}",
            json={"title": "Updated Title", "status": "ACTIVE"},
            headers=auth_headers(employer_user),
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["title"]  == "Updated Title"
        assert update_resp.json()["status"] == "ACTIVE"

    @pytest.mark.asyncio
    async def test_update_other_employers_job_forbidden(self, client: AsyncClient, employer_user, db_session):
        """Employers cannot modify other companies' jobs."""
        # Create a second employer
        from app.models.models import User, Company, EmployerProfile, UserStatus
        from app.core.security import hash_password

        co2 = Company(name="OtherCo", slug="other-co-xyz", status="APPROVED")
        db_session.add(co2)
        await db_session.flush()

        user2 = User(
            email="other_employer@test.com",
            password_hash=hash_password("Pass123!"),
            name="Other Employer",
            role="EMPLOYER",
            status=UserStatus.ACTIVE,
        )
        db_session.add(user2)
        await db_session.flush()

        db_session.add(EmployerProfile(user_id=user2.id, company_id=co2.id, is_admin=True))
        await db_session.commit()

        # Employer 1 creates a job
        create_resp = await client.post(
            "/api/v1/jobs",
            json={"title": "Private Job", "description": "D" * 60},
            headers=auth_headers(employer_user),
        )
        job_id = create_resp.json()["id"]

        # Employer 2 tries to update it
        update_resp = await client.patch(
            f"/api/v1/jobs/{job_id}",
            json={"title": "Stolen Title"},
            headers=auth_headers(user2),
        )
        assert update_resp.status_code == 403
