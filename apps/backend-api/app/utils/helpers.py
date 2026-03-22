"""
Shared utility helpers used across the FastAPI backend.
Keep these pure functions — no DB calls, no HTTP calls.
"""

import hashlib
import math
import re
import unicodedata
import uuid
from datetime import datetime, timezone
from typing import Any, TypeVar

T = TypeVar("T")


# ════════════════════════════════
# STRING / SLUG HELPERS
# ════════════════════════════════

def slugify(text: str, max_length: int = 100) -> str:
    """
    Convert text to a URL-safe slug.
    Handles Unicode, strips special characters, collapses hyphens.

    Examples:
        "Senior Python Engineer" → "senior-python-engineer"
        "C++ Developer (Remote)" → "c-developer-remote"
        "Développeur React"      → "developpeur-react"
    """
    # Normalize unicode (convert accented chars to ASCII equivalents)
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii")

    # Lowercase, replace spaces with hyphens
    text = text.lower().strip()
    text = re.sub(r"[\s_]+", "-", text)

    # Remove all non-alphanumeric characters except hyphens
    text = re.sub(r"[^\w-]", "", text)

    # Collapse multiple hyphens, strip leading/trailing
    text = re.sub(r"-+", "-", text).strip("-")

    return text[:max_length]


def make_unique_slug(title: str, suffix: str = "") -> str:
    """Generate a unique slug by appending a short UUID suffix."""
    base = slugify(title)
    short_id = str(uuid.uuid4()).replace("-", "")[:8]
    suffix_part = f"-{slugify(suffix)}" if suffix else ""
    return f"{base}{suffix_part}-{short_id}"


def truncate(text: str, max_length: int, suffix: str = "…") -> str:
    """Truncate text to max_length, appending suffix if truncated."""
    if len(text) <= max_length:
        return text
    return text[: max_length - len(suffix)] + suffix


def sanitize_filename(filename: str) -> str:
    """Remove dangerous characters from a filename."""
    # Keep only alphanumeric, spaces, dots, hyphens, underscores
    cleaned = re.sub(r"[^\w\s.\-]", "", filename).strip()
    # Replace spaces with underscores
    return re.sub(r"\s+", "_", cleaned) or "file"


# ════════════════════════════════
# PAGINATION HELPERS
# ════════════════════════════════

def paginate_query(page: int, page_size: int) -> tuple[int, int]:
    """
    Calculate SQL OFFSET and LIMIT from page/page_size.
    Returns (offset, limit).
    """
    page     = max(1, page)
    page_size = max(1, min(page_size, 200))  # cap at 200
    return (page - 1) * page_size, page_size


def total_pages(total: int, page_size: int) -> int:
    """Calculate total page count."""
    if total <= 0 or page_size <= 0:
        return 0
    return math.ceil(total / page_size)


def build_pagination_response(
    data: list[Any],
    total: int,
    page: int,
    page_size: int,
) -> dict:
    """Build a standard paginated response dict."""
    return {
        "data":        data,
        "total":       total,
        "page":        page,
        "page_size":   page_size,
        "total_pages": total_pages(total, page_size),
    }


# ════════════════════════════════
# DATE / TIME HELPERS
# ════════════════════════════════

def now_utc() -> datetime:
    """Current UTC datetime (timezone-aware)."""
    return datetime.now(timezone.utc)


def format_relative(dt: datetime) -> str:
    """
    Format a datetime as a human-relative string.
    Examples: "just now", "2 minutes ago", "3 hours ago", "2 days ago"
    """
    now    = now_utc()
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    delta  = now - dt
    secs   = int(delta.total_seconds())

    if secs < 60:
        return "just now"
    elif secs < 3600:
        m = secs // 60
        return f"{m} minute{'s' if m != 1 else ''} ago"
    elif secs < 86400:
        h = secs // 3600
        return f"{h} hour{'s' if h != 1 else ''} ago"
    elif secs < 604800:
        d = secs // 86400
        return f"{d} day{'s' if d != 1 else ''} ago"
    else:
        return dt.strftime("%b %d, %Y")


def is_expired(dt: datetime) -> bool:
    """Check if a datetime is in the past."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt < now_utc()


# ════════════════════════════════
# HASH / CRYPTO HELPERS
# ════════════════════════════════

def hash_text(text: str) -> str:
    """SHA-256 hash of text — used as embedding cache key."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def short_id() -> str:
    """Generate a short random ID (8 hex chars)."""
    return uuid.uuid4().hex[:8]


# ════════════════════════════════
# SALARY HELPERS
# ════════════════════════════════

def format_salary(
    salary_min: int | None,
    salary_max: int | None,
    currency: str = "USD",
) -> str:
    """Format salary range as human-readable string."""
    symbols = {"USD": "$", "SGD": "S$", "EUR": "€", "GBP": "£"}
    sym = symbols.get(currency, currency + " ")

    def fmt(n: int) -> str:
        if n >= 1_000_000:
            return f"{sym}{n / 1_000_000:.1f}M"
        elif n >= 1_000:
            return f"{sym}{n // 1_000}k"
        return f"{sym}{n}"

    if salary_min and salary_max:
        return f"{fmt(salary_min)} – {fmt(salary_max)}"
    elif salary_min:
        return f"From {fmt(salary_min)}"
    elif salary_max:
        return f"Up to {fmt(salary_max)}"
    return "Competitive"


# ════════════════════════════════
# VALIDATION HELPERS
# ════════════════════════════════

def is_valid_email(email: str) -> bool:
    """Simple email format check (Pydantic handles proper validation)."""
    return bool(re.match(r"^[^@]+@[^@]+\.[^@]+$", email))


def is_valid_url(url: str) -> bool:
    """Check if string looks like an HTTP/HTTPS URL."""
    return bool(re.match(r"^https?://[^\s/$.?#].[^\s]*$", url, re.IGNORECASE))


def mask_email(email: str) -> str:
    """
    Mask an email for logs/display.
    "sarah.lin@stripe.com" → "s*****n@stripe.com"
    """
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        return f"{'*' * len(local)}@{domain}"
    return f"{local[0]}{'*' * (len(local) - 2)}{local[-1]}@{domain}"


def clamp(value: float, min_val: float, max_val: float) -> float:
    """Clamp a float between min and max."""
    return max(min_val, min(max_val, value))


# ════════════════════════════════
# FILE / MIME HELPERS
# ════════════════════════════════

ALLOWED_RESUME_TYPES = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/msword": ".doc",
}

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png":  ".png",
    "image/webp": ".webp",
    "image/gif":  ".gif",
}


def is_allowed_resume(content_type: str) -> bool:
    return content_type in ALLOWED_RESUME_TYPES


def is_allowed_image(content_type: str) -> bool:
    return content_type in ALLOWED_IMAGE_TYPES


def get_extension(content_type: str) -> str:
    """Get file extension for a MIME type."""
    all_types = {**ALLOWED_RESUME_TYPES, **ALLOWED_IMAGE_TYPES}
    return all_types.get(content_type, "")
