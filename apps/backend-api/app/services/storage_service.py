"""
S3 Storage Service — handles file uploads for resumes, avatars, and company logos.

Production: uploads to AWS S3 and returns CDN URLs.
Development: saves to ./uploads/ folder and returns localhost URLs.

Usage:
    storage = StorageService()
    url = await storage.upload_resume(file_bytes, "resume.pdf", user_id)
    url = await storage.upload_logo(file_bytes, "logo.png", company_id)
"""

import asyncio
import io
import os
import uuid
from pathlib import Path
from typing import Optional

import structlog

from app.core.config import settings

log = structlog.get_logger()

# Local dev upload directory
LOCAL_UPLOAD_DIR = Path("./uploads")


class StorageService:
    """
    Async file storage with S3 in production and local filesystem in development.

    All upload methods return a public URL string.
    """

    def __init__(self):
        self._s3_client = None
        LOCAL_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    async def _get_s3(self):
        """Lazy-init boto3 S3 client (avoids import errors if not configured)."""
        if self._s3_client is None:
            if not settings.AWS_ACCESS_KEY_ID:
                return None
            import boto3
            self._s3_client = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_REGION,
            )
        return self._s3_client

    # ── Resume uploads ──

    async def upload_resume(
        self,
        file_bytes: bytes,
        original_filename: str,
        user_id: str,
    ) -> str:
        """
        Upload a resume file (PDF or DOCX).
        Returns the public URL for storing in candidate_profiles.resume_url.

        Key pattern: resumes/{user_id}/{uuid}_{filename}
        """
        from app.utils.helpers import sanitize_filename, get_extension
        ext      = Path(original_filename).suffix.lower() or ".pdf"
        safe_name = sanitize_filename(Path(original_filename).stem)
        key      = f"resumes/{user_id}/{uuid.uuid4().hex[:8]}_{safe_name}{ext}"

        return await self._upload(
            file_bytes=file_bytes,
            key=key,
            content_type=f"application/{'pdf' if ext == '.pdf' else 'vnd.openxmlformats-officedocument.wordprocessingml.document'}",
        )

    # ── Company logo uploads ──

    async def upload_company_logo(
        self,
        file_bytes: bytes,
        original_filename: str,
        company_id: str,
    ) -> str:
        """Upload a company logo image. Returns public URL."""
        ext = Path(original_filename).suffix.lower() or ".png"
        key = f"logos/{company_id}/{uuid.uuid4().hex[:8]}{ext}"
        content_type_map = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}
        return await self._upload(file_bytes, key, content_type_map.get(ext, "image/jpeg"))

    # ── User avatar uploads ──

    async def upload_avatar(
        self,
        file_bytes: bytes,
        original_filename: str,
        user_id: str,
    ) -> str:
        """Upload a user avatar. Returns public URL."""
        ext = Path(original_filename).suffix.lower() or ".jpg"
        key = f"avatars/{user_id}/{uuid.uuid4().hex[:8]}{ext}"
        return await self._upload(file_bytes, key, "image/jpeg")

    # ── Delete ──

    async def delete(self, url: str) -> bool:
        """Delete a file by its URL. Handles both S3 and local."""
        if settings.is_development or not settings.AWS_ACCESS_KEY_ID:
            return self._delete_local(url)
        return await self._delete_s3(url)

    # ── Core upload dispatcher ──

    async def _upload(
        self,
        file_bytes: bytes,
        key: str,
        content_type: str,
    ) -> str:
        """Route to S3 or local storage based on environment."""
        if settings.is_development or not settings.AWS_ACCESS_KEY_ID:
            return self._save_local(file_bytes, key)

        return await self._upload_s3(file_bytes, key, content_type)

    async def _upload_s3(self, file_bytes: bytes, key: str, content_type: str) -> str:
        """Upload to AWS S3 and return CDN URL."""
        s3 = await self._get_s3()
        if s3 is None:
            log.warning("storage.s3_not_configured", key=key)
            return self._save_local(file_bytes, key)

        try:
            # Run blocking S3 call in thread pool
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None,
                lambda: s3.put_object(
                    Bucket=settings.AWS_S3_BUCKET,
                    Key=key,
                    Body=file_bytes,
                    ContentType=content_type,
                    # Files are private — accessed via CloudFront or presigned URLs
                    ACL="private",
                ),
            )

            # Return CDN URL if configured, otherwise S3 URL
            if settings.CDN_URL:
                url = f"{settings.CDN_URL.rstrip('/')}/{key}"
            else:
                url = f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{key}"

            log.info("storage.s3_upload_ok", key=key, size=len(file_bytes))
            return url

        except Exception as e:
            log.error("storage.s3_upload_failed", key=key, error=str(e))
            # Fall back to local storage
            return self._save_local(file_bytes, key)

    def _save_local(self, file_bytes: bytes, key: str) -> str:
        """Save file to local uploads directory (development)."""
        local_path = LOCAL_UPLOAD_DIR / key
        local_path.parent.mkdir(parents=True, exist_ok=True)
        local_path.write_bytes(file_bytes)

        # Return localhost URL — Next.js serves /uploads via static route
        url = f"http://localhost:8000/uploads/{key}"
        log.info("storage.local_save", path=str(local_path), url=url)
        return url

    def _delete_local(self, url: str) -> bool:
        """Delete a locally-stored file."""
        try:
            # Extract path from URL
            key = url.split("/uploads/", 1)[-1]
            path = LOCAL_UPLOAD_DIR / key
            if path.exists():
                path.unlink()
            return True
        except Exception as e:
            log.error("storage.local_delete_failed", url=url, error=str(e))
            return False

    async def _delete_s3(self, url: str) -> bool:
        """Delete a file from S3."""
        s3 = await self._get_s3()
        if not s3:
            return False
        try:
            # Extract key from URL
            if settings.CDN_URL and url.startswith(settings.CDN_URL):
                key = url[len(settings.CDN_URL):].lstrip("/")
            else:
                key = "/".join(url.split("/")[3:])

            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None,
                lambda: s3.delete_object(Bucket=settings.AWS_S3_BUCKET, Key=key),
            )
            log.info("storage.s3_delete_ok", key=key)
            return True
        except Exception as e:
            log.error("storage.s3_delete_failed", url=url, error=str(e))
            return False

    async def generate_presigned_url(self, key: str, expires_in: int = 3600) -> Optional[str]:
        """
        Generate a presigned URL for private S3 objects (e.g., resume download links).
        Returns None in development.
        """
        s3 = await self._get_s3()
        if not s3:
            return f"http://localhost:8000/uploads/{key}"
        try:
            loop = asyncio.get_event_loop()
            url = await loop.run_in_executor(
                None,
                lambda: s3.generate_presigned_url(
                    "get_object",
                    Params={"Bucket": settings.AWS_S3_BUCKET, "Key": key},
                    ExpiresIn=expires_in,
                ),
            )
            return url
        except Exception as e:
            log.error("storage.presign_failed", key=key, error=str(e))
            return None


# Singleton
storage = StorageService()
