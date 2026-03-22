"""
Database seeder for development and staging environments.
Creates realistic test data: users, companies, jobs, applications, candidates.

Run:
  cd apps/backend-api
  python -m app.db.seed           # seed everything
  python -m app.db.seed --reset   # drop all data first, then seed
  python -m app.db.seed --minimal # just admin + 1 company + 3 jobs

DO NOT run this in production.
"""

import asyncio
import argparse
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base
from app.models.models import (
    User, UserRole, UserStatus,
    Company, CompanyStatus,
    EmployerProfile,
    CandidateProfile,
    WorkExperience,
    Education,
    Job, JobType, JobMode, JobStatus, ExperienceLevel,
    Application, ApplicationStatus,
    CodingTest, TestDifficulty, TestQuestion,
)

# ── Seed data ──

COMPANIES = [
    {"name": "Stripe",    "slug": "stripe",    "industry": "Fintech",       "size": "1000+",   "location": "San Francisco, CA", "status": CompanyStatus.APPROVED, "is_verified": True},
    {"name": "Vercel",    "slug": "vercel",    "industry": "Developer Tools","size": "201-1000","location": "Remote",            "status": CompanyStatus.APPROVED, "is_verified": True},
    {"name": "Linear",    "slug": "linear",    "industry": "SaaS",          "size": "51-200",  "location": "San Francisco, CA", "status": CompanyStatus.APPROVED, "is_verified": True},
    {"name": "Anthropic", "slug": "anthropic", "industry": "AI/ML",         "size": "201-1000","location": "San Francisco, CA", "status": CompanyStatus.APPROVED, "is_verified": True},
    {"name": "StartupCo", "slug": "startupco", "industry": "SaaS",          "size": "11-50",   "location": "Singapore",         "status": CompanyStatus.PENDING,  "is_verified": False},
]

JOBS_PER_COMPANY = [
    [
        {"title": "Senior Frontend Engineer",    "skills": ["React", "TypeScript", "CSS", "GraphQL"], "type": JobType.FULL_TIME, "mode": JobMode.REMOTE, "level": ExperienceLevel.SENIOR, "salary_min": 160000, "salary_max": 210000, "status": JobStatus.ACTIVE},
        {"title": "Staff Backend Engineer",       "skills": ["Go", "PostgreSQL", "gRPC", "Kubernetes"], "type": JobType.FULL_TIME, "mode": JobMode.HYBRID, "level": ExperienceLevel.LEAD,   "salary_min": 200000, "salary_max": 260000, "status": JobStatus.ACTIVE},
        {"title": "Product Engineer",             "skills": ["React", "Ruby on Rails", "PostgreSQL"],  "type": JobType.FULL_TIME, "mode": JobMode.HYBRID, "level": ExperienceLevel.MID,    "salary_min": 130000, "salary_max": 170000, "status": JobStatus.ACTIVE},
    ],
    [
        {"title": "Framework Engineer",          "skills": ["Next.js", "React", "TypeScript", "Rust"], "type": JobType.FULL_TIME,  "mode": JobMode.REMOTE, "level": ExperienceLevel.SENIOR, "salary_min": 170000, "salary_max": 220000, "status": JobStatus.ACTIVE},
        {"title": "Edge Infrastructure Engineer","skills": ["Rust", "WebAssembly", "Edge Computing"],  "type": JobType.FULL_TIME,  "mode": JobMode.REMOTE, "level": ExperienceLevel.SENIOR, "salary_min": 180000, "salary_max": 240000, "status": JobStatus.ACTIVE},
        {"title": "DevRel Engineer",             "skills": ["React", "TypeScript", "Technical Writing"],"type": JobType.FULL_TIME, "mode": JobMode.REMOTE, "level": ExperienceLevel.MID,    "salary_min": 140000, "salary_max": 180000, "status": JobStatus.DRAFT},
    ],
    [
        {"title": "Product Engineer",            "skills": ["TypeScript", "Electron", "PostgreSQL"],   "type": JobType.FULL_TIME, "mode": JobMode.ONSITE, "level": ExperienceLevel.SENIOR, "salary_min": 150000, "salary_max": 200000, "status": JobStatus.ACTIVE},
        {"title": "Platform Engineer",           "skills": ["Go", "Kubernetes", "AWS", "Terraform"],   "type": JobType.FULL_TIME, "mode": JobMode.REMOTE, "level": ExperienceLevel.SENIOR, "salary_min": 160000, "salary_max": 210000, "status": JobStatus.ACTIVE},
    ],
    [
        {"title": "ML Research Engineer",        "skills": ["Python", "PyTorch", "CUDA", "LLMs"],      "type": JobType.FULL_TIME, "mode": JobMode.HYBRID, "level": ExperienceLevel.SENIOR, "salary_min": 200000, "salary_max": 280000, "status": JobStatus.ACTIVE},
        {"title": "Safety Engineer",             "skills": ["Python", "ML", "Statistics", "Research"], "type": JobType.FULL_TIME, "mode": JobMode.HYBRID, "level": ExperienceLevel.SENIOR, "salary_min": 210000, "salary_max": 290000, "status": JobStatus.ACTIVE},
        {"title": "Interpretability Researcher", "skills": ["Python", "PyTorch", "ML Theory"],          "type": JobType.FULL_TIME, "mode": JobMode.ONSITE, "level": ExperienceLevel.SENIOR, "salary_min": 220000, "salary_max": 300000, "status": JobStatus.ACTIVE},
    ],
    [
        {"title": "Full Stack Engineer",         "skills": ["React", "FastAPI", "PostgreSQL"],          "type": JobType.FULL_TIME, "mode": JobMode.HYBRID, "level": ExperienceLevel.MID, "salary_min": 80000,  "salary_max": 120000, "status": JobStatus.ACTIVE},
    ],
]

CANDIDATES = [
    {"name": "Sarah Lin",      "email": "sarah.lin@example.com",     "skills": ["React", "TypeScript", "GraphQL", "Node.js", "CSS"], "years": 7, "location": "San Francisco, CA"},
    {"name": "Marcus Webb",    "email": "marcus.webb@example.com",   "skills": ["Go", "Kubernetes", "PostgreSQL", "gRPC", "AWS"],    "years": 9, "location": "New York, NY"},
    {"name": "Priya Patel",    "email": "priya.patel@example.com",   "skills": ["Python", "PyTorch", "MLOps", "FastAPI", "SQL"],     "years": 5, "location": "Seattle, WA"},
    {"name": "James Ko",       "email": "james.ko@example.com",      "skills": ["Node.js", "PostgreSQL", "Redis", "Docker"],         "years": 4, "location": "Austin, TX"},
    {"name": "Aisha Okonkwo",  "email": "aisha.o@example.com",       "skills": ["React", "Figma", "TypeScript", "Design Systems"],   "years": 6, "location": "London, UK"},
    {"name": "Leon Schmidt",   "email": "leon.s@example.com",        "skills": ["Rust", "WebAssembly", "C++", "Systems"],            "years": 8, "location": "Berlin, Germany"},
    {"name": "Mei Chen",       "email": "mei.chen@example.com",      "skills": ["Kubernetes", "Terraform", "AWS", "Python", "CI/CD"],"years": 6, "location": "Singapore"},
    {"name": "David Adeyemi",  "email": "david.a@example.com",       "skills": ["Next.js", "Prisma", "tRPC", "PostgreSQL"],          "years": 3, "location": "Lagos, Nigeria"},
    {"name": "Yuki Tanaka",    "email": "yuki.t@example.com",        "skills": ["Python", "FastAPI", "LLMs", "RAG", "Embeddings"],   "years": 5, "location": "Tokyo, Japan"},
    {"name": "Fatima Al-Harbi","email": "fatima.h@example.com",      "skills": ["React", "TypeScript", "Redux", "Testing"],          "years": 4, "location": "Dubai, UAE"},
]

JD_TEMPLATE = """
We are looking for a talented {title} to join our world-class engineering team.

You will work on challenging problems at scale, collaborating with other senior engineers
to design, build, and ship products used by millions of developers and companies worldwide.

This is a high-impact role where your work will directly shape the product roadmap.
"""


async def seed(session: AsyncSession, minimal: bool = False) -> None:
    print("🌱 Seeding HireOS database...")

    # ── 1. Admin user ──
    admin = User(
        email="admin@hireos.io",
        password_hash=hash_password("AdminPass123!"),
        name="HireOS Admin",
        role=UserRole.ADMIN,
        status=UserStatus.ACTIVE,
        email_verified=datetime.utcnow(),
    )
    session.add(admin)
    await session.flush()
    print(f"  ✓ Admin user: admin@hireos.io / AdminPass123!")

    # ── 2. Companies + Employer users ──
    companies = []
    for i, co_data in enumerate(COMPANIES):
        co = Company(**co_data)
        session.add(co)
        await session.flush()
        companies.append(co)

        employer = User(
            email=f"hr@{co_data['slug']}.com",
            password_hash=hash_password("EmployerPass123!"),
            name=f"{co_data['name']} HR",
            role=UserRole.EMPLOYER,
            status=UserStatus.ACTIVE,
            email_verified=datetime.utcnow(),
        )
        session.add(employer)
        await session.flush()

        session.add(EmployerProfile(user_id=employer.id, company_id=co.id, is_admin=True, job_title="Head of Talent"))
        print(f"  ✓ Company + Employer: {co_data['name']} ({employer.email})")

        if minimal and i == 0:
            break

    await session.commit()

    # ── 3. Jobs ──
    all_jobs = []
    for co_idx, (company, jobs_data) in enumerate(zip(companies, JOBS_PER_COMPANY)):
        if minimal and co_idx > 0:
            break
        jobs_to_create = jobs_data[:3] if minimal else jobs_data
        for j_data in jobs_to_create:
            import time
            slug = f"{j_data['title'].lower().replace(' ', '-')}-{company.slug}-{int(time.time() * 1000) % 100000}"
            job = Job(
                company_id=company.id,
                title=j_data["title"],
                slug=slug,
                description=JD_TEMPLATE.format(title=j_data["title"]).strip(),
                requirements="5+ years of professional engineering experience.\nStrong communication and collaboration skills.",
                responsibilities="Design and build core product features.\nMentor junior engineers.",
                skills=j_data["skills"],
                type=j_data["type"],
                mode=j_data["mode"],
                status=j_data["status"],
                experience_level=j_data["level"],
                salary_min=j_data["salary_min"],
                salary_max=j_data["salary_max"],
                currency="USD",
                location=company.location,
            )
            session.add(job)
            all_jobs.append(job)

    await session.flush()
    await session.commit()
    print(f"  ✓ Created {len(all_jobs)} jobs")

    # ── 4. Candidate users + profiles ──
    candidate_profiles = []
    candidates_to_create = CANDIDATES[:3] if minimal else CANDIDATES
    for c_data in candidates_to_create:
        user = User(
            email=c_data["email"],
            password_hash=hash_password("CandidatePass123!"),
            name=c_data["name"],
            role=UserRole.CANDIDATE,
            status=UserStatus.ACTIVE,
            email_verified=datetime.utcnow(),
        )
        session.add(user)
        await session.flush()

        profile = CandidateProfile(
            user_id=user.id,
            headline=f"{c_data['skills'][0]} Engineer · {c_data['years']} years",
            summary=f"Experienced engineer with {c_data['years']} years building scalable systems.",
            skills=c_data["skills"],
            experience_years=c_data["years"],
            location=c_data["location"],
            is_open_to_work=True,
            expected_salary=150000,
            currency="USD",
        )
        session.add(profile)
        await session.flush()

        session.add(WorkExperience(
            profile_id=profile.id,
            title="Senior Software Engineer",
            company="Previous Company",
            start_date=f"{2024 - c_data['years']}-01",
            current=True,
            skills=c_data["skills"][:3],
        ))
        session.add(Education(
            profile_id=profile.id,
            degree="BSc Computer Science",
            institution="State University",
            end_year=2024 - c_data["years"],
        ))

        candidate_profiles.append(profile)

    await session.commit()
    print(f"  ✓ Created {len(candidate_profiles)} candidate profiles")

    # ── 5. Applications (only for ACTIVE jobs) ──
    active_jobs = [j for j in all_jobs if j.status == JobStatus.ACTIVE]
    app_statuses = [
        ApplicationStatus.APPLIED, ApplicationStatus.SCREENING,
        ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW,
        ApplicationStatus.TECHNICAL_TEST, ApplicationStatus.APPLIED,
    ]
    match_scores = [94.0, 88.0, 92.0, 76.0, 85.0, 71.0, 83.0, 79.0]

    applications_created = 0
    for i, candidate in enumerate(candidate_profiles):
        for job in active_jobs[:2]:  # Each candidate applies to 2 jobs
            import random
            app = Application(
                job_id=job.id,
                candidate_id=candidate.id,
                status=app_statuses[i % len(app_statuses)],
                match_score=match_scores[i % len(match_scores)],
                cover_letter=f"I am very excited about the {job.title} opportunity at this company.",
            )
            session.add(app)
            applications_created += 1

    await session.commit()
    print(f"  ✓ Created {applications_created} applications")

    # ── 6. Sample coding test ──
    test = CodingTest(
        title="Python & Algorithms Assessment",
        description="A 60-minute technical assessment covering Python fundamentals and algorithm design.",
        difficulty=TestDifficulty.MEDIUM,
        duration=60,
        passing_score=70,
        is_public=True,
    )
    session.add(test)
    await session.flush()

    questions = [
        TestQuestion(test_id=test.id, type="MULTIPLE_CHOICE", content="What is the time complexity of binary search?", options=["O(n)", "O(log n)", "O(n²)", "O(1)"], answer="O(log n)", points=10, order=0),
        TestQuestion(test_id=test.id, type="MULTIPLE_CHOICE", content="Which Python data structure provides O(1) average lookup?", options=["list", "tuple", "dict", "set"], answer="dict", points=10, order=1),
        TestQuestion(test_id=test.id, type="CODING", content="Write a function that returns the nth Fibonacci number using dynamic programming.", language="python", starter_code="def fibonacci(n: int) -> int:\n    # Your code here\n    pass", points=30, order=2),
        TestQuestion(test_id=test.id, type="CODING", content="Implement a function to check if a string is a palindrome, ignoring case and non-alphanumeric characters.", language="python", starter_code="def is_palindrome(s: str) -> bool:\n    # Your code here\n    pass", points=25, order=3),
        TestQuestion(test_id=test.id, type="ESSAY", content="Describe the CAP theorem and explain how you would choose between consistency and availability in a distributed system you are designing.", points=25, order=4),
    ]
    for q in questions:
        session.add(q)

    await session.commit()
    print(f"  ✓ Created sample coding test with {len(questions)} questions")

    print("\n✅ Database seeded successfully!")
    print("\n📋 Test accounts:")
    print("   Admin:     admin@hireos.io          / AdminPass123!")
    print("   Employer:  hr@stripe.com            / EmployerPass123!")
    print("   Candidate: sarah.lin@example.com    / CandidatePass123!")
    print(f"\n📊 Summary: {len(companies)} companies · {len(all_jobs)} jobs · {len(candidate_profiles)} candidates · {applications_created} applications")


async def reset(session: AsyncSession) -> None:
    """Drop all rows from all tables (preserves schema)."""
    print("⚠️  Resetting database (deleting all data)...")
    # Delete in reverse FK dependency order
    from sqlalchemy import text
    tables = [
        "ai_model_logs", "notifications", "test_submissions", "test_questions",
        "coding_tests", "interviews", "applications", "work_experience",
        "education", "jobs", "candidate_profiles", "employer_profiles",
        "sessions", "companies", "users",
    ]
    for table in tables:
        await session.execute(text(f"DELETE FROM {table}"))
    await session.commit()
    print("  ✓ All data deleted")


async def main(args):
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    SessionLocal = async_sessionmaker(bind=engine, expire_on_commit=False)
    async with SessionLocal() as session:
        if args.reset:
            await reset(session)
        await seed(session, minimal=args.minimal)

    await engine.dispose()


if __name__ == "__main__":
    if settings.ENVIRONMENT == "production":
        print("❌ Seeder is disabled in production!")
        sys.exit(1)

    parser = argparse.ArgumentParser(description="HireOS database seeder")
    parser.add_argument("--reset",   action="store_true", help="Delete all data before seeding")
    parser.add_argument("--minimal", action="store_true", help="Seed minimal data only")
    args = parser.parse_args()

    asyncio.run(main(args))
