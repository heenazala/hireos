"""
Integration tests for /api/v1/auth/...
Tests the full HTTP → FastAPI → SQLite stack.
"""

import pytest
from httpx import AsyncClient


class TestRegister:
    @pytest.mark.asyncio
    async def test_register_candidate_success(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/register", json={
            "email":    "new_candidate@test.com",
            "password": "StrongPass123!",
            "name":     "Jane Doe",
            "role":     "CANDIDATE",
        })
        assert response.status_code == 201
        data = response.json()
        assert "access_token"  in data
        assert "refresh_token" in data
        assert "expires_at"    in data

    @pytest.mark.asyncio
    async def test_register_employer_success(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/register", json={
            "email":        "new_employer@test.com",
            "password":     "StrongPass123!",
            "name":         "John Smith",
            "role":         "EMPLOYER",
            "company_name": "StartupCo",
        })
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data

    @pytest.mark.asyncio
    async def test_register_duplicate_email(self, client: AsyncClient, candidate_user):
        response = await client.post("/api/v1/auth/register", json={
            "email":    candidate_user.email,  # already exists
            "password": "AnotherPass123!",
            "name":     "Duplicate User",
            "role":     "CANDIDATE",
        })
        assert response.status_code == 409
        assert "already registered" in response.json()["detail"].lower()

    @pytest.mark.asyncio
    async def test_register_weak_password(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/register", json={
            "email":    "weak@test.com",
            "password": "short",  # < 8 characters
            "name":     "Weak Pass",
            "role":     "CANDIDATE",
        })
        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_register_invalid_email(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/register", json={
            "email":    "not-an-email",
            "password": "StrongPass123!",
            "name":     "Invalid Email",
            "role":     "CANDIDATE",
        })
        assert response.status_code == 422


class TestLogin:
    @pytest.mark.asyncio
    async def test_login_success(self, client: AsyncClient, candidate_user):
        response = await client.post("/api/v1/auth/login", json={
            "email":    candidate_user.email,
            "password": "TestPass123!",
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token"  in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"

    @pytest.mark.asyncio
    async def test_login_wrong_password(self, client: AsyncClient, candidate_user):
        response = await client.post("/api/v1/auth/login", json={
            "email":    candidate_user.email,
            "password": "WrongPassword!",
        })
        assert response.status_code == 401
        assert "invalid" in response.json()["detail"].lower()

    @pytest.mark.asyncio
    async def test_login_nonexistent_user(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/login", json={
            "email":    "doesnotexist@test.com",
            "password": "AnyPassword123!",
        })
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_login_returns_valid_jwt(self, client: AsyncClient, candidate_user):
        response = await client.post("/api/v1/auth/login", json={
            "email":    candidate_user.email,
            "password": "TestPass123!",
        })
        token = response.json()["access_token"]
        # Use the token to call /me
        me_response = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me_response.status_code == 200
        assert me_response.json()["email"] == candidate_user.email


class TestMe:
    @pytest.mark.asyncio
    async def test_me_without_token(self, client: AsyncClient):
        response = await client.get("/api/v1/auth/me")
        assert response.status_code == 403  # Bearer scheme auto_error

    @pytest.mark.asyncio
    async def test_me_with_valid_token(self, client: AsyncClient, candidate_user):
        from tests.conftest import auth_headers
        response = await client.get("/api/v1/auth/me", headers=auth_headers(candidate_user))
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == candidate_user.email
        assert data["role"]  == "CANDIDATE"

    @pytest.mark.asyncio
    async def test_me_with_expired_token(self, client: AsyncClient):
        import jwt as pyjwt
        from datetime import datetime, timezone, timedelta
        from app.core.config import settings

        expired = pyjwt.encode(
            {"sub": "user-999", "exp": datetime.now(timezone.utc) - timedelta(hours=1), "type": "access"},
            settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM,
        )
        response = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired}"},
        )
        assert response.status_code == 401
