"""
Unit tests for app.core.security
Tests JWT creation/validation, password hashing, and role enforcement.
No database or HTTP required — pure unit tests.
"""

import pytest
from datetime import datetime, timezone, timedelta

import jwt

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.core.config import settings


class TestPasswordHashing:
    def test_hash_is_not_plaintext(self):
        plain = "SuperSecret123!"
        hashed = hash_password(plain)
        assert hashed != plain
        assert len(hashed) > 20

    def test_verify_correct_password(self):
        plain = "SuperSecret123!"
        hashed = hash_password(plain)
        assert verify_password(plain, hashed) is True

    def test_reject_wrong_password(self):
        hashed = hash_password("CorrectPassword")
        assert verify_password("WrongPassword", hashed) is False

    def test_different_salts_for_same_password(self):
        plain = "SamePassword"
        hash1 = hash_password(plain)
        hash2 = hash_password(plain)
        assert hash1 != hash2  # bcrypt generates different salts
        assert verify_password(plain, hash1)
        assert verify_password(plain, hash2)


class TestJWTTokens:
    def test_create_access_token(self):
        token = create_access_token("user-123", extra={"role": "CANDIDATE", "email": "test@test.com"})
        assert isinstance(token, str)
        assert len(token) > 50

    def test_decode_valid_access_token(self):
        token = create_access_token("user-456", extra={"role": "EMPLOYER"})
        payload = decode_token(token)
        assert payload["sub"] == "user-456"
        assert payload["role"] == "EMPLOYER"
        assert payload["type"] == "access"

    def test_create_refresh_token(self):
        token = create_refresh_token("user-789")
        payload = decode_token(token)
        assert payload["sub"] == "user-789"
        assert payload["type"] == "refresh"

    def test_expired_token_raises(self):
        from fastapi import HTTPException
        # Create a token that expired 1 second ago
        expired_payload = {
            "sub": "user-xxx",
            "exp": datetime.now(timezone.utc) - timedelta(seconds=1),
            "iat": datetime.now(timezone.utc) - timedelta(hours=1),
            "type": "access",
        }
        expired_token = jwt.encode(
            expired_payload,
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )
        with pytest.raises(HTTPException) as exc_info:
            decode_token(expired_token)
        assert exc_info.value.status_code == 401
        assert "expired" in exc_info.value.detail.lower()

    def test_invalid_token_raises(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            decode_token("not.a.valid.jwt")
        assert exc_info.value.status_code == 401

    def test_tampered_token_raises(self):
        from fastapi import HTTPException
        token = create_access_token("user-111")
        # Tamper with the payload section
        parts = token.split(".")
        parts[1] = parts[1][:-4] + "XXXX"
        tampered = ".".join(parts)
        with pytest.raises(HTTPException):
            decode_token(tampered)

    def test_extra_claims_in_token(self):
        extra = {"role": "ADMIN", "email": "admin@hireos.io", "custom": "value"}
        token = create_access_token("admin-999", extra=extra)
        payload = decode_token(token)
        assert payload["role"] == "ADMIN"
        assert payload["email"] == "admin@hireos.io"
        assert payload["custom"] == "value"
