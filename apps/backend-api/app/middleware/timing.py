"""
HTTP middleware for HireOS FastAPI application.
  1. RequestTimingMiddleware  — adds X-Process-Time header, logs every request
  2. RateLimitMiddleware      — per-IP sliding window rate limiting via Redis
"""

import time
import uuid
from typing import Callable

import structlog
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.services.cache_service import cache

log = structlog.get_logger()

# Auth endpoints get a tighter limit
AUTH_PATHS = {"/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/refresh"}


class RequestTimingMiddleware(BaseHTTPMiddleware):
    """
    Logs every HTTP request with method, path, status code, and duration.
    Adds X-Request-ID and X-Process-Time response headers.
    Binds a request_id to the structlog context for distributed tracing.
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        request_id = str(uuid.uuid4())[:8]
        t0 = time.monotonic()

        # Bind request context to all log statements in this request
        with structlog.contextvars.bind_contextvars(
            request_id=request_id,
            method=request.method,
            path=request.url.path,
        ):
            response = await call_next(request)
            duration_ms = round((time.monotonic() - t0) * 1000, 1)

            # Skip logging for health checks to reduce noise
            if request.url.path != "/health":
                log.info(
                    "http.request",
                    status=response.status_code,
                    duration_ms=duration_ms,
                    client_ip=request.client.host if request.client else "unknown",
                )

            response.headers["X-Request-ID"]   = request_id
            response.headers["X-Process-Time"] = f"{duration_ms}ms"
            return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Sliding window rate limiter using Redis.
    - Regular endpoints:  RATE_LIMIT_PER_MINUTE requests/minute per IP
    - Auth endpoints:     AUTH_RATE_LIMIT_PER_MINUTE requests/minute per IP (tighter)

    Returns 429 with Retry-After header when limit exceeded.
    Degrades gracefully if Redis is unavailable (allows all requests).
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip rate limiting for health checks
        if request.url.path in {"/health", "/"}:
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path

        is_auth = path in AUTH_PATHS
        limit   = settings.AUTH_RATE_LIMIT_PER_MINUTE if is_auth else settings.RATE_LIMIT_PER_MINUTE
        key     = f"{'auth' if is_auth else 'api'}:{client_ip}"

        allowed = await cache.check_rate_limit(key, limit, window_seconds=60)

        if not allowed:
            log.warning(
                "rate_limit.exceeded",
                client_ip=client_ip,
                path=path,
                limit=limit,
            )
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please slow down."},
                headers={
                    "Retry-After": "60",
                    "X-RateLimit-Limit": str(limit),
                    "X-RateLimit-Reset": "60",
                },
            )

        return await call_next(request)
