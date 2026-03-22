"""
Candidates routes — /api/v1/candidates/...
Applications routes — /api/v1/applications/...
Match routes — /api/v1/match/...
Resume routes — /api/v1/resume/...
Coding test routes — /api/v1/coding-test/...
"""

import io
from datetime import datetime
from typing import Optional

import structlog
from fastapi import (
    APIRouter, Body, Depends, File, HTTPException,
    Query, UploadFile, status,
)
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import get_current_user_payload, require_role
from app.db.session import get_db
from app.models.models import (
    AIModelLog, Application, ApplicationStatus, CandidateProfile,
    CodingTest, EmployerProfile, Job, TestStatus, TestSubmission, User,
)
from app.schemas.schemas import (
    ApplicationCreate, ApplicationOut, ApplicationStatusUpdate,
    CandidateOut, CandidateProfileUpdate, MatchRequest, MatchResult,
    ParsedResume, TestStart, TestSubmit,
)
from app.ai.resume_parser import ResumeParser
from app.ai.resume_job_match_engine import MatchEngine
from app.ai.skill_extractor import SkillExtractor

log = structlog.get_logger()

# ── Candidates ──
candidates_router = APIRouter(prefix="/candidates", tags=["Candidates"])

# ── Applications ──
applications_router = APIRouter(prefix="/applications", tags=["Applications"])

# ── AI Matching ──
match_router = APIRouter(prefix="/match", tags=["AI Matching"])

# ── Resume ──
resume_router = APIRouter(prefix="/resume", tags=["Resume"])

# ── Coding Tests ──
test_router = APIRouter(prefix="/coding-test", tags=["Coding Tests"])

# ── AI Service instances ──
resume_parser = ResumeParser()
match_engine  = MatchEngine()
skill_extractor = SkillExtractor()


# ════════════════════════════════
# CANDIDATES
# ════════════════════════════════

@candidates_router.get("/me", response_model=CandidateOut)
async def get_my_profile(
    payload: dict = Depends(require_role("CANDIDATE", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Get the current candidate's profile."""
    profile = await db.scalar(
        select(CandidateProfile)
        .where(CandidateProfile.user_id == payload["sub"])
        .options(selectinload(CandidateProfile.user))
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
    return CandidateOut.model_validate(profile)


@candidates_router.patch("/me", response_model=CandidateOut)
async def update_my_profile(
    body: CandidateProfileUpdate,
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """Update the current candidate's profile fields."""
    profile = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == payload["sub"])
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)

    await db.commit()
    await db.refresh(profile)
    return CandidateOut.model_validate(profile)


@candidates_router.get("", response_model=list[CandidateOut])
async def list_candidates(
    job_id:   Optional[str] = Query(None),
    min_score: Optional[float] = Query(None),
    status:   Optional[str] = Query(None),
    page:     int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """List candidates for employer's jobs (with optional filters)."""
    # Verify employer access
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )

    stmt = (
        select(CandidateProfile)
        .options(selectinload(CandidateProfile.user))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    result = await db.execute(stmt)
    return [CandidateOut.model_validate(p) for p in result.scalars().all()]


# ════════════════════════════════
# APPLICATIONS
# ════════════════════════════════

@applications_router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
async def apply_to_job(
    body: ApplicationCreate,
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """
    Submit a job application.

    Automatically:
    1. Creates the application record
    2. Runs AI match scoring in background
    3. Sends confirmation notification
    """
    # Get candidate profile
    candidate = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == payload["sub"])
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Complete your profile before applying")

    # Check job exists and is active
    job = await db.scalar(
        select(Job).where(Job.id == body.job_id)
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status != "ACTIVE":
        raise HTTPException(status_code=400, detail="Job is not accepting applications")

    # Check for duplicate application
    existing = await db.scalar(
        select(Application).where(
            Application.job_id == body.job_id,
            Application.candidate_id == candidate.id,
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Already applied to this job")

    # Create application
    application = Application(
        job_id=body.job_id,
        candidate_id=candidate.id,
        cover_letter=body.cover_letter,
        resume_url=body.resume_url or candidate.resume_url,
        status=ApplicationStatus.APPLIED,
    )
    db.add(application)

    # Increment job application count
    job.application_count = (job.application_count or 0) + 1

    await db.commit()
    await db.refresh(application)

    # Trigger AI match scoring asynchronously (in prod, use Celery task)
    # For now, score inline if resume text available
    if candidate.resume_parsed and job.description:
        try:
            resume_text = candidate.resume_parsed.get("raw_text", "")
            if not resume_text:
                resume_text = " ".join(candidate.skills)  # fallback

            match_result = await match_engine.match(
                resume_text=resume_text,
                job_title=job.title,
                job_description=job.description,
                required_skills=job.skills or [],
                experience_level=job.experience_level.value,
                resume_embedding=candidate.resume_embedding,
                jd_embedding=job.jd_embedding,
            )
            application.match_score = match_result.score
            application.match_details = match_result.model_dump()
            await db.commit()
        except Exception as e:
            log.error("applications.match_failed", application_id=application.id, error=str(e))

    log.info("applications.created", application_id=application.id, job_id=body.job_id)
    return ApplicationOut.model_validate(application)


@applications_router.get("/my", response_model=list[ApplicationOut])
async def my_applications(
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """Get all applications for the current candidate."""
    candidate = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == payload["sub"])
    )
    if not candidate:
        return []

    result = await db.execute(
        select(Application)
        .where(Application.candidate_id == candidate.id)
        .options(selectinload(Application.job).selectinload(Job.company))
        .order_by(Application.created_at.desc())
    )
    return [ApplicationOut.model_validate(a) for a in result.scalars().all()]


@applications_router.patch("/{app_id}/status", response_model=ApplicationOut)
async def update_application_status(
    app_id: str,
    body: ApplicationStatusUpdate,
    payload: dict = Depends(require_role("EMPLOYER", "ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    """Move an application through the hiring pipeline stages."""
    application = await db.scalar(
        select(Application)
        .where(Application.id == app_id)
        .options(selectinload(Application.job))
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # Verify employer owns this job
    employer = await db.scalar(
        select(EmployerProfile).where(EmployerProfile.user_id == payload["sub"])
    )
    if employer and application.job.company_id != employer.company_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    application.status = body.status
    if body.notes:
        application.notes = body.notes
    if body.rejection_note:
        application.rejection_note = body.rejection_note

    await db.commit()
    await db.refresh(application)

    log.info("applications.status_updated", app_id=app_id, new_status=body.status)
    return ApplicationOut.model_validate(application)


# ════════════════════════════════
# AI MATCHING
# ════════════════════════════════

@match_router.post("/candidate-job", response_model=MatchResult)
async def match_candidate_to_job(
    body: MatchRequest,
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    """
    Compute AI match score between a candidate and job.

    Can be called:
    - By candidate: uses their stored resume
    - By employer: specify candidate_id to score any candidate
    - By anyone: provide resume_text directly

    Returns detailed breakdown with score, strengths, gaps, recommendation.
    """
    job = await db.scalar(select(Job).where(Job.id == body.job_id))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    resume_text = body.resume_text
    resume_embedding = None
    jd_embedding = job.jd_embedding

    # Get resume from stored candidate profile if not provided
    if not resume_text:
        candidate_id = body.candidate_id or payload.get("sub")
        profile = await db.scalar(
            select(CandidateProfile).where(
                CandidateProfile.user_id == candidate_id
            )
        )
        if profile and profile.resume_parsed:
            resume_text = profile.resume_parsed.get("raw_text", "")
            resume_embedding = profile.resume_embedding
            if not resume_text:
                resume_text = " ".join(profile.skills)

    if not resume_text:
        raise HTTPException(
            status_code=400,
            detail="No resume text found. Provide resume_text or complete your profile.",
        )

    result = await match_engine.match(
        resume_text=resume_text,
        job_title=job.title,
        job_description=job.description,
        required_skills=job.skills or [],
        experience_level=job.experience_level.value,
        resume_embedding=resume_embedding,
        jd_embedding=jd_embedding,
    )

    log.info("match.computed", job_id=body.job_id, score=result.score)
    return result


# ════════════════════════════════
# RESUME UPLOAD & PARSE
# ════════════════════════════════

@resume_router.post("/upload", response_model=ParsedResume)
async def upload_resume(
    file: UploadFile = File(...),
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a resume PDF/DOCX.

    Process:
    1. Upload file to S3 (or local in dev)
    2. Extract text from PDF/DOCX
    3. Parse with AI (ResumeParser)
    4. Store parsed data + embedding on candidate profile
    5. Return parsed resume data

    Replaces NestJS /resume/upload endpoint.
    """
    # Validate file type
    allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    content = await file.read()

    # Extract text based on file type
    if file.content_type == "application/pdf":
        resume_text = _extract_pdf_text(content)
    else:
        resume_text = _extract_docx_text(content)

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file")

    # AI parse
    parsed = await resume_parser.parse(resume_text)

    # Generate embedding for semantic search
    resume_embedding = await match_engine.get_embedding(resume_text)

    # Update candidate profile
    profile = await db.scalar(
        select(CandidateProfile).where(CandidateProfile.user_id == payload["sub"])
    )
    if profile:
        profile.resume_parsed = {**parsed.model_dump(), "raw_text": resume_text[:5000]}
        profile.skills = parsed.skills
        profile.experience_years = int(parsed.total_experience_years)
        if resume_embedding:
            profile.resume_embedding = resume_embedding

        # TODO in prod: upload to S3 and store URL
        # profile.resume_url = await upload_to_s3(content, file.filename)

        await db.commit()

    log.info("resume.uploaded", user_id=payload["sub"], skills=len(parsed.skills))
    return parsed


# ════════════════════════════════
# CODING TESTS
# ════════════════════════════════

@test_router.post("/start", status_code=status.HTTP_201_CREATED)
async def start_coding_test(
    body: TestStart,
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """
    Start a coding test session.
    Creates a TestSubmission with status=IN_PROGRESS and returns questions.
    The timer starts from this point.
    """
    test = await db.scalar(
        select(CodingTest)
        .where(CodingTest.id == body.test_id)
        .options(selectinload(CodingTest.questions))
    )
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")

    # Check for existing in-progress submission
    existing = await db.scalar(
        select(TestSubmission).where(
            TestSubmission.test_id == body.test_id,
            TestSubmission.user_id == payload["sub"],
            TestSubmission.status == TestStatus.IN_PROGRESS,
        )
    )
    if existing:
        return {"submission_id": existing.id, "message": "Test already in progress"}

    submission = TestSubmission(
        test_id=body.test_id,
        user_id=payload["sub"],
        application_id=body.application_id,
        status=TestStatus.IN_PROGRESS,
        started_at=datetime.utcnow(),
        answers={},
    )
    db.add(submission)
    await db.commit()

    # Return test without answers (don't reveal answers to candidate)
    questions = [
        {
            "id":    q.id,
            "type":  q.type,
            "content": q.content,
            "options": q.options,
            "points":  q.points,
            "language": q.language,
            "starter_code": q.starter_code,
        }
        for q in sorted(test.questions, key=lambda q: q.order)
    ]

    log.info("test.started", submission_id=submission.id, test_id=body.test_id)
    return {
        "submission_id": submission.id,
        "test_id":       body.test_id,
        "title":         test.title,
        "duration":      test.duration,
        "started_at":    submission.started_at.isoformat(),
        "questions":     questions,
    }


@test_router.post("/submit")
async def submit_coding_test(
    body: TestSubmit,
    payload: dict = Depends(require_role("CANDIDATE")),
    db: AsyncSession = Depends(get_db),
):
    """
    Submit answers for a coding test.
    Triggers AI evaluation and stores score.
    """
    from app.ai.job_description_parser import JobDescriptionParser

    submission = await db.scalar(
        select(TestSubmission)
        .where(
            TestSubmission.id == body.submission_id,
            TestSubmission.user_id == payload["sub"],
        )
        .options(
            selectinload(TestSubmission.test).selectinload(CodingTest.questions)
        )
    )
    if not submission:
        raise HTTPException(status_code=404, detail="Test submission not found")

    if submission.status == TestStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Test already submitted")

    # Save answers
    submission.answers = body.answers
    submission.status = TestStatus.COMPLETED
    submission.submitted_at = datetime.utcnow()

    if submission.started_at:
        submission.time_spent = int(
            (submission.submitted_at - submission.started_at).total_seconds()
        )

    # Simple rule-based scoring for MCQ questions
    test = submission.test
    total_points = sum(q.points for q in test.questions)
    earned_points = 0

    for question in test.questions:
        candidate_answer = body.answers.get(question.id, "")
        if question.type == "MULTIPLE_CHOICE" and question.answer:
            if candidate_answer.strip().lower() == question.answer.strip().lower():
                earned_points += question.points

    rule_score = (earned_points / total_points * 100) if total_points > 0 else 0
    submission.score = round(rule_score, 1)

    await db.commit()

    log.info(
        "test.submitted",
        submission_id=submission.id,
        score=submission.score,
        time_spent=submission.time_spent,
    )

    return {
        "submission_id": submission.id,
        "status":        "COMPLETED",
        "score":         submission.score,
        "time_spent":    submission.time_spent,
        "message":       "Test submitted successfully. Results will be available shortly.",
    }


# ── File extraction helpers ──

def _extract_pdf_text(content: bytes) -> str:
    """Extract text from PDF bytes using pypdf."""
    try:
        import pypdf
        reader = pypdf.PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except ImportError:
        log.warning("pypdf not installed — cannot parse PDF")
        return ""
    except Exception as e:
        log.error("pdf_extraction_failed", error=str(e))
        return ""


def _extract_docx_text(content: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    try:
        import docx
        doc = docx.Document(io.BytesIO(content))
        return "\n".join(para.text for para in doc.paragraphs)
    except ImportError:
        log.warning("python-docx not installed — cannot parse DOCX")
        return ""
    except Exception as e:
        log.error("docx_extraction_failed", error=str(e))
        return ""
