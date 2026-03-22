"""
Redis cache service.
Handles: result caching, rate limiting, token blacklisting, job queuing.

In development, if Redis is not running the service degrades gracefully
and returns cache misses (so the app still works, just uncached).
"""

import json
from typing import Any, Optional

import redis.asyncio as aioredis
import structlog

from app.core.config import settings

log = structlog.get_logger()

# Key prefixes — prevents namespace collisions
PREFIX_MATCH_CACHE  = "match:"      # AI match results
PREFIX_JOB_CACHE    = "job:"        # Job detail cache
PREFIX_RATE_LIMIT   = "rl:"         # Rate limiting counters
PREFIX_TOKEN_BAN    = "ban:"        # Revoked access tokens
PREFIX_EMBED_CACHE  = "emb:"        # Embedding vectors


class CacheService:
    """
    Async Redis wrapper with graceful degradation.
    Falls back to no-op if Redis is unavailable.
    """

    def __init__(self):
        self._client: Optional[aioredis.Redis] = None

    async def _get_client(self) -> Optional[aioredis.Redis]:
        if self._client is None:
            try:
                self._client = await aioredis.from_url(
                    settings.REDIS_URL,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=2,
                    socket_timeout=2,
                )
                await self._client.ping()
                log.info("cache.connected")
            except Exception as e:
                log.warning("cache.unavailable", error=str(e))
                self._client = None
        return self._client

    async def get(self, key: str) -> Optional[Any]:
        """Get JSON-decoded value or None on miss/error."""
        client = await self._get_client()
        if not client:
            return None
        try:
            raw = await client.get(key)
            return json.loads(raw) if raw else None
        except Exception as e:
            log.warning("cache.get_error", key=key, error=str(e))
            return None

    async def set(self, key: str, value: Any, ttl: int = settings.REDIS_TTL_SECONDS) -> bool:
        """Set JSON-encoded value with TTL in seconds."""
        client = await self._get_client()
        if not client:
            return False
        try:
            await client.setex(key, ttl, json.dumps(value))
            return True
        except Exception as e:
            log.warning("cache.set_error", key=key, error=str(e))
            return False

    async def delete(self, key: str) -> bool:
        """Delete a key."""
        client = await self._get_client()
        if not client:
            return False
        try:
            await client.delete(key)
            return True
        except Exception:
            return False

    async def delete_pattern(self, pattern: str) -> int:
        """Delete all keys matching a pattern. Returns count deleted."""
        client = await self._get_client()
        if not client:
            return 0
        try:
            keys = await client.keys(pattern)
            if keys:
                return await client.delete(*keys)
            return 0
        except Exception:
            return 0

    # ── Match score caching ──

    async def get_match_score(self, job_id: str, candidate_id: str) -> Optional[dict]:
        return await self.get(f"{PREFIX_MATCH_CACHE}{job_id}:{candidate_id}")

    async def set_match_score(self, job_id: str, candidate_id: str, result: dict) -> None:
        # Cache match results for 1 hour — they're expensive to compute
        await self.set(f"{PREFIX_MATCH_CACHE}{job_id}:{candidate_id}", result, ttl=3600)

    async def invalidate_match_scores(self, candidate_id: str) -> None:
        """Invalidate all match scores for a candidate (after resume update)."""
        await self.delete_pattern(f"{PREFIX_MATCH_CACHE}*:{candidate_id}")

    # ── Rate limiting ──

    async def check_rate_limit(self, key: str, limit: int, window_seconds: int = 60) -> bool:
        """
        Check and increment rate limit counter.
        Returns True if under limit, False if exceeded.

        Uses sliding window via INCR + EXPIRE pattern.
        """
        client = await self._get_client()
        if not client:
            return True  # Allow if Redis is down

        full_key = f"{PREFIX_RATE_LIMIT}{key}"
        try:
            pipe = client.pipeline()
            pipe.incr(full_key)
            pipe.expire(full_key, window_seconds)
            results = await pipe.execute()
            count = results[0]
            return count <= limit
        except Exception:
            return True  # Allow on error

    # ── Token blacklist (logout) ──

    async def blacklist_token(self, token_jti: str, expire_seconds: int) -> None:
        """Add a token JTI to the blacklist (for logout/revocation)."""
        await self.set(f"{PREFIX_TOKEN_BAN}{token_jti}", "1", ttl=expire_seconds)

    async def is_token_blacklisted(self, token_jti: str) -> bool:
        """Check if a token has been revoked."""
        result = await self.get(f"{PREFIX_TOKEN_BAN}{token_jti}")
        return result is not None

    # ── Embedding caching ──

    async def get_embedding(self, text_hash: str) -> Optional[list]:
        return await self.get(f"{PREFIX_EMBED_CACHE}{text_hash}")

    async def set_embedding(self, text_hash: str, embedding: list) -> None:
        # Embeddings are stable — cache for 7 days
        await self.set(f"{PREFIX_EMBED_CACHE}{text_hash}", embedding, ttl=7 * 24 * 3600)

    # ── Job detail caching ──

    async def get_job(self, job_id: str) -> Optional[dict]:
        return await self.get(f"{PREFIX_JOB_CACHE}{job_id}")

    async def set_job(self, job_id: str, job_data: dict, ttl: int = 300) -> None:
        await self.set(f"{PREFIX_JOB_CACHE}{job_id}", job_data, ttl=ttl)

    async def invalidate_job(self, job_id: str) -> None:
        await self.delete(f"{PREFIX_JOB_CACHE}{job_id}")


# Singleton instance — import this everywhere
cache = CacheService()
