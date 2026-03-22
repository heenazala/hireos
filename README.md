# ⚡ HireOS — Intelligence Platform
## Full-Stack AI Recruitment Monorepo

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    HireOS Monorepo                          │
│                                                             │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  customer-portal │  │  company-portal  │                │
│  │  Next.js :3000   │  │  Next.js :3001   │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                     │                           │
│  ┌────────┴─────────┐  ┌────────┴─────────┐                │
│  │  admin-portal    │  │  company-website  │                │
│  │  Next.js :3002   │  │  Next.js :3003    │                │
│  └────────┬─────────┘  └─────────────────┘                 │
│           │                                                  │
│           ▼  HTTP (JWT Bearer)                               │
│  ┌────────────────────────────────────┐                     │
│  │   Python FastAPI  :8000            │                     │
│  │   apps/backend-api                 │                     │
│  │                                    │                     │
│  │   /api/v1/auth       (JWT auth)    │                     │
│  │   /api/v1/jobs       (CRUD + AI)   │                     │
│  │   /api/v1/candidates (profiles)    │                     │
│  │   /api/v1/applications             │                     │
│  │   /api/v1/match      (AI scoring)  │                     │
│  │   /api/v1/resume     (upload+parse)│                     │
│  │   /api/v1/coding-test              │                     │
│  │   /api/v1/admin      (analytics)   │                     │
│  └────────┬───────────────────────────┘                     │
│           │                                                  │
│    ┌──────┴──────┐    ┌───────────┐                        │
│    │ PostgreSQL  │    │   Redis   │                        │
│    │    :5432    │    │   :6379   │                        │
│    └─────────────┘    └───────────┘                        │
│                                                             │
│  ┌─────────────────────────────────────┐                   │
│  │  Claude AI (Anthropic)              │                   │
│  │  • Resume parsing                   │                   │
│  │  • JD ↔ Resume match scoring        │                   │
│  │  • Job description generation       │                   │
│  │  • Interview question generation    │                   │
│  │  • Email generation                 │                   │
│  └─────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Migration: NestJS → Python FastAPI

### What changed

| Layer | Before (NestJS) | After (Python FastAPI) |
|-------|-----------------|------------------------|
| Framework | NestJS + Express | FastAPI + uvicorn |
| ORM | Prisma | SQLAlchemy 2.0 async |
| Auth | NestJS JwtModule | python-jose + bcrypt |
| Validation | class-validator | Pydantic v2 |
| DB Driver | @prisma/client | asyncpg |
| Migrations | `prisma migrate` | Alembic |
| AI Service | TypeScript | Python (anthropic SDK) |
| Embeddings | N/A | OpenAI text-embedding-3-small |
| Logging | NestJS Logger | structlog (JSON/colored) |

### What did NOT change

- All Next.js frontend pages — zero UI changes
- Database schema — identical tables/columns
- API contract — same endpoints, same JSON shapes
- Auth flow — same JWT tokens, same Bearer header

### How Next.js talks to Python

**Option A — Proxy rewrites (zero frontend changes):**
In `next.config.ts`, rewrites map `/api/*` → Python:
```js
rewrites: () => [{ source: '/api/:path*', destination: 'http://localhost:8000/api/v1/:path*' }]
```

**Option B — Direct API calls (recommended, already implemented):**
Use `packages/utils/src/api-client.ts` which calls `NEXT_PUBLIC_API_URL/api/v1/...` directly.

---

## Quick Start

### Prerequisites
- Python 3.12+
- Node.js 20+
- PostgreSQL 16
- Redis 7

### 1. Clone and install

```bash
git clone https://github.com/yourorg/hireos.git
cd hireos

# Install Node packages (Turborepo handles all apps)
npm install
```

### 2. Backend setup

```bash
cd apps/backend-api

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — add ANTHROPIC_API_KEY + DATABASE_URL
```

### 3. Database setup

```bash
# Create PostgreSQL database
psql -U postgres -c "CREATE DATABASE hireos_db;"
psql -U postgres -c "CREATE USER hireos WITH PASSWORD 'password';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE hireos_db TO hireos;"

# Run migrations
cd apps/backend-api
alembic upgrade head

# Or in development, tables auto-create on startup (ENVIRONMENT=development)
```

### 4. Start development servers

```bash
# Terminal 1: Python API
cd apps/backend-api
uvicorn main:app --reload --port 8000

# Terminal 2: All Next.js apps (Turborepo)
cd ../..   # monorepo root
npm run dev
```

### 5. Access

| Service | URL |
|---------|-----|
| API Docs (Swagger) | http://localhost:8000/api/docs |
| Customer Portal | http://localhost:3000 |
| Company Portal | http://localhost:3001 |
| Admin Portal | http://localhost:3002 |
| Marketing Website | http://localhost:3003 |

---

## Docker (full stack)

```bash
cp .env.example .env
# Edit .env with your secrets

# Start everything
docker compose up --build

# Production with nginx
docker compose --profile prod up -d
```

---

## API Reference

```
# Auth
POST   /api/v1/auth/register         → {access_token, refresh_token}
POST   /api/v1/auth/login            → {access_token, refresh_token}
POST   /api/v1/auth/refresh          → {access_token, refresh_token}
GET    /api/v1/auth/me               → User object
POST   /api/v1/auth/logout           → 204

# Jobs (public)
GET    /api/v1/jobs                  → Paginated jobs
GET    /api/v1/jobs/{id}             → Job detail (+ view_count++)

# Jobs (employer)
POST   /api/v1/jobs                  → Create job (+ AI JD generation)
PATCH  /api/v1/jobs/{id}             → Update job
DELETE /api/v1/jobs/{id}             → Close job
GET    /api/v1/jobs/company/stats    → Company stats

# Applications
POST   /api/v1/applications          → Apply to job
GET    /api/v1/applications/my       → My applications
PATCH  /api/v1/applications/{id}/status → Move through pipeline

# AI Features
POST   /api/v1/match/candidate-job   → AI match score (0-100 + breakdown)
POST   /api/v1/resume/upload         → Parse PDF/DOCX resume with AI

# Candidates
GET    /api/v1/candidates/me         → My profile
PATCH  /api/v1/candidates/me         → Update profile

# Coding Tests
POST   /api/v1/coding-test/start     → Start test session
POST   /api/v1/coding-test/submit    → Submit answers

# Interviews
POST   /api/v1/interviews            → Schedule interview
GET    /api/v1/interviews            → List interviews

# Admin
GET    /api/v1/admin/stats           → Platform KPIs
GET    /api/v1/admin/analytics/ai    → AI cost & usage
GET    /api/v1/admin/dashboard       → Full dashboard data
PATCH  /api/v1/admin/companies/{id}/approve
GET    /api/v1/admin/users           → User management
```

---

## Database Migrations

```bash
# Auto-generate migration from model changes
alembic revision --autogenerate -m "add resume_embedding column"

# Apply all pending migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1

# Check current revision
alembic current
```

---

## AI Modules

| Module | File | What it does |
|--------|------|-------------|
| Resume Parser | `app/ai/resume_parser.py` | Extracts structured data from PDF/DOCX resumes |
| JD Parser | `app/ai/job_description_parser.py` | Parses JDs + generates new ones from minimal input |
| Match Engine | `app/ai/resume_job_match_engine.py` | Embedding + LLM-based 0-100 match scoring |
| Skill Extractor | `app/ai/skill_extractor.py` | Extracts/normalizes skills + gap analysis |
| Email Generator | `app/ai/email_generator.py` | Interview invites, rejections, offers |

---

## Project Structure

```
hireos-monorepo/
├── apps/
│   ├── backend-api/           ← Python FastAPI (NEW)
│   │   ├── main.py            ← App entry point
│   │   ├── app/
│   │   │   ├── api/v1/routes/ ← All route handlers
│   │   │   ├── ai/            ← AI modules
│   │   │   ├── core/          ← Config, security, logging
│   │   │   ├── db/            ← Session, connection
│   │   │   ├── models/        ← SQLAlchemy models
│   │   │   └── schemas/       ← Pydantic schemas
│   │   ├── alembic/           ← DB migrations
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── customer-portal/       ← Next.js (unchanged UI)
│   ├── company-portal/        ← Next.js (unchanged UI)
│   ├── admin-portal/          ← Next.js (unchanged UI)
│   └── company-website/       ← Next.js (unchanged UI)
│
├── packages/
│   ├── ui/                    ← Shared React components
│   ├── utils/
│   │   ├── src/api-client.ts  ← Centralized Python API calls
│   │   └── src/hooks.ts       ← React Query hooks
│   ├── types/                 ← Shared TypeScript types
│   └── config/                ← Shared Tailwind config
│
├── docker-compose.yml         ← Full stack
├── turbo.json
└── package.json
```

---

## Deployment

### CI/CD (GitHub Actions)

```yaml
# Push to main → deploy to staging
# Push to prod  → deploy to production (with DB backup + rollback)
```

See `.github/workflows/cicd.yml` for full pipeline.

### SSL (Let's Encrypt)

```bash
certbot certonly --standalone -d api.hireos.io -d app.hireos.io
```

### Scale Python API

```bash
# Horizontal scaling
docker compose up -d --scale backend-api=4
```

---

Built with ⚡ by HireOS Team
