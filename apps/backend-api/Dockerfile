# ════════════════════════════════════════════════
# HireOS Backend API — Production Dockerfile
# Multi-stage: deps → production
# ════════════════════════════════════════════════

FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# System dependencies for asyncpg, bcrypt, etc.
RUN apt-get update && apt-get install -y --no-install-recommends \
      gcc libpq-dev curl && \
    rm -rf /var/lib/apt/lists/*

# ── Dependency layer (cache separately from code) ──
FROM base AS deps
COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

# ── Production image ──
FROM deps AS production
COPY . .

# Non-root user for security
RUN useradd -m -u 1001 hireos && chown -R hireos:hireos /app
USER hireos

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -sf http://localhost:8000/health || exit 1

# Run Alembic migrations, then start server
CMD ["sh", "-c", "alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4"]
