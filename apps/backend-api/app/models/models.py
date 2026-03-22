"""
SQLAlchemy ORM Models — mirrors apps/api/prisma/schema.prisma exactly.
All models use async-compatible types and UUID primary keys.
"""

import enum
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from sqlalchemy import (
    JSON, Boolean, DateTime, Enum, Float, ForeignKey, Integer,
    String, Text, func, UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


# ════════════════════════════════
# ENUMS
# ════════════════════════════════

class UserRole(str, enum.Enum):
    CANDIDATE = "CANDIDATE"
    EMPLOYER  = "EMPLOYER"
    ADMIN     = "ADMIN"


class UserStatus(str, enum.Enum):
    ACTIVE                 = "ACTIVE"
    SUSPENDED              = "SUSPENDED"
    PENDING_VERIFICATION   = "PENDING_VERIFICATION"
    DEACTIVATED            = "DEACTIVATED"


class CompanyStatus(str, enum.Enum):
    PENDING  = "PENDING"
    APPROVED = "APPROVED"
    SUSPENDED = "SUSPENDED"
    REJECTED = "REJECTED"


class JobType(str, enum.Enum):
    FULL_TIME  = "FULL_TIME"
    PART_TIME  = "PART_TIME"
    CONTRACT   = "CONTRACT"
    INTERNSHIP = "INTERNSHIP"
    FREELANCE  = "FREELANCE"


class JobMode(str, enum.Enum):
    ONSITE = "ONSITE"
    REMOTE = "REMOTE"
    HYBRID = "HYBRID"


class JobStatus(str, enum.Enum):
    DRAFT  = "DRAFT"
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    CLOSED = "CLOSED"


class ExperienceLevel(str, enum.Enum):
    ENTRY     = "ENTRY"
    MID       = "MID"
    SENIOR    = "SENIOR"
    LEAD      = "LEAD"
    EXECUTIVE = "EXECUTIVE"


class ApplicationStatus(str, enum.Enum):
    APPLIED        = "APPLIED"
    SCREENING      = "SCREENING"
    SHORTLISTED    = "SHORTLISTED"
    INTERVIEW      = "INTERVIEW"
    TECHNICAL_TEST = "TECHNICAL_TEST"
    OFFER          = "OFFER"
    HIRED          = "HIRED"
    REJECTED       = "REJECTED"
    WITHDRAWN      = "WITHDRAWN"


class InterviewType(str, enum.Enum):
    PHONE     = "PHONE"
    VIDEO     = "VIDEO"
    ONSITE    = "ONSITE"
    TECHNICAL = "TECHNICAL"


class InterviewStatus(str, enum.Enum):
    SCHEDULED    = "SCHEDULED"
    COMPLETED    = "COMPLETED"
    CANCELLED    = "CANCELLED"
    RESCHEDULED  = "RESCHEDULED"


class TestDifficulty(str, enum.Enum):
    EASY   = "EASY"
    MEDIUM = "MEDIUM"
    HARD   = "HARD"


class TestStatus(str, enum.Enum):
    PENDING     = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED   = "COMPLETED"
    EXPIRED     = "EXPIRED"


class NotificationType(str, enum.Enum):
    APPLICATION_RECEIVED       = "APPLICATION_RECEIVED"
    APPLICATION_STATUS_CHANGED = "APPLICATION_STATUS_CHANGED"
    INTERVIEW_SCHEDULED        = "INTERVIEW_SCHEDULED"
    TEST_ASSIGNED              = "TEST_ASSIGNED"
    JOB_MATCH                  = "JOB_MATCH"
    SYSTEM                     = "SYSTEM"


# ════════════════════════════════
# HELPERS
# ════════════════════════════════

def gen_uuid() -> str:
    return str(uuid.uuid4())


def now_utc() -> datetime:
    return datetime.utcnow()


# ════════════════════════════════
# MODELS
# ════════════════════════════════

class User(Base):
    __tablename__ = "users"

    id:            Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    email:         Mapped[str]           = mapped_column(String(255), unique=True, nullable=False, index=True)
    email_verified: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    password_hash: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    name:          Mapped[str]           = mapped_column(String(255), nullable=False)
    avatar_url:    Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    role:          Mapped[UserRole]      = mapped_column(Enum(UserRole), default=UserRole.CANDIDATE, nullable=False, index=True)
    status:        Mapped[UserStatus]    = mapped_column(Enum(UserStatus), default=UserStatus.PENDING_VERIFICATION, nullable=False)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at:    Mapped[datetime]      = mapped_column(DateTime, default=now_utc, nullable=False)
    updated_at:    Mapped[datetime]      = mapped_column(DateTime, default=now_utc, onupdate=now_utc, nullable=False)

    # Relations
    candidate_profile: Mapped[Optional["CandidateProfile"]] = relationship("CandidateProfile", back_populates="user", uselist=False)
    employer_profile:  Mapped[Optional["EmployerProfile"]]  = relationship("EmployerProfile",  back_populates="user", uselist=False)
    sessions:          Mapped[List["Session"]]              = relationship("Session", back_populates="user", cascade="all, delete-orphan")
    notifications:     Mapped[List["Notification"]]         = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    test_submissions:  Mapped[List["TestSubmission"]]       = relationship("TestSubmission", back_populates="user")


class Session(Base):
    __tablename__ = "sessions"

    id:            Mapped[str]      = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id:       Mapped[str]      = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    token:         Mapped[str]      = mapped_column(String(512), unique=True, nullable=False, index=True)
    refresh_token: Mapped[str]      = mapped_column(String(512), unique=True, nullable=False, index=True)
    expires_at:    Mapped[datetime] = mapped_column(DateTime, nullable=False)
    ip_address:    Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    user_agent:    Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at:    Mapped[datetime] = mapped_column(DateTime, default=now_utc, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="sessions")


class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id:               Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id:          Mapped[str]           = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    headline:         Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    summary:          Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    skills:           Mapped[List[str]]     = mapped_column(JSON, default=list)
    experience_years: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    education_level:  Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    location:         Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    resume_url:       Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    resume_parsed:    Mapped[Optional[Dict]] = mapped_column(JSON, nullable=True)
    resume_embedding: Mapped[Optional[List[float]]] = mapped_column(JSON, nullable=True)  # stored as list
    linkedin_url:     Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    github_url:       Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    portfolio_url:    Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    availability:     Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    expected_salary:  Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    currency:         Mapped[str]           = mapped_column(String(3), default="USD")
    is_open_to_work:  Mapped[bool]          = mapped_column(Boolean, default=True)
    created_at:       Mapped[datetime]      = mapped_column(DateTime, default=now_utc)
    updated_at:       Mapped[datetime]      = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    user:         Mapped["User"]          = relationship("User", back_populates="candidate_profile")
    applications: Mapped[List["Application"]] = relationship("Application", back_populates="candidate")
    education:    Mapped[List["Education"]]   = relationship("Education", back_populates="profile", cascade="all, delete-orphan")
    experience:   Mapped[List["WorkExperience"]] = relationship("WorkExperience", back_populates="profile", cascade="all, delete-orphan")


class Education(Base):
    __tablename__ = "education"

    id:          Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    profile_id:  Mapped[str]           = mapped_column(String(36), ForeignKey("candidate_profiles.id", ondelete="CASCADE"), nullable=False)
    degree:      Mapped[str]           = mapped_column(String(255), nullable=False)
    field:       Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    institution: Mapped[str]           = mapped_column(String(255), nullable=False)
    start_year:  Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    end_year:    Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    current:     Mapped[bool]          = mapped_column(Boolean, default=False)
    gpa:         Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at:  Mapped[datetime]      = mapped_column(DateTime, default=now_utc)

    profile: Mapped["CandidateProfile"] = relationship("CandidateProfile", back_populates="education")


class WorkExperience(Base):
    __tablename__ = "work_experience"

    id:          Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    profile_id:  Mapped[str]           = mapped_column(String(36), ForeignKey("candidate_profiles.id", ondelete="CASCADE"), nullable=False)
    title:       Mapped[str]           = mapped_column(String(255), nullable=False)
    company:     Mapped[str]           = mapped_column(String(255), nullable=False)
    location:    Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    start_date:  Mapped[str]           = mapped_column(String(20), nullable=False)   # ISO date string
    end_date:    Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    current:     Mapped[bool]          = mapped_column(Boolean, default=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    skills:      Mapped[List[str]]     = mapped_column(JSON, default=list)
    created_at:  Mapped[datetime]      = mapped_column(DateTime, default=now_utc)

    profile: Mapped["CandidateProfile"] = relationship("CandidateProfile", back_populates="experience")


class Company(Base):
    __tablename__ = "companies"

    id:          Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    name:        Mapped[str]           = mapped_column(String(255), nullable=False)
    slug:        Mapped[str]           = mapped_column(String(255), unique=True, nullable=False, index=True)
    logo_url:    Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    banner_url:  Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    website:     Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    industry:    Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    size:        Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    location:    Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status:      Mapped[CompanyStatus] = mapped_column(Enum(CompanyStatus), default=CompanyStatus.PENDING, nullable=False, index=True)
    is_verified: Mapped[bool]          = mapped_column(Boolean, default=False)
    created_at:  Mapped[datetime]      = mapped_column(DateTime, default=now_utc)
    updated_at:  Mapped[datetime]      = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    employers: Mapped[List["EmployerProfile"]] = relationship("EmployerProfile", back_populates="company")
    jobs:      Mapped[List["Job"]]             = relationship("Job", back_populates="company")


class EmployerProfile(Base):
    __tablename__ = "employer_profiles"

    id:         Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id:    Mapped[str]           = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    company_id: Mapped[str]           = mapped_column(String(36), ForeignKey("companies.id"), nullable=False)
    job_title:  Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_admin:   Mapped[bool]          = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime]      = mapped_column(DateTime, default=now_utc)
    updated_at: Mapped[datetime]      = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    user:    Mapped["User"]    = relationship("User", back_populates="employer_profile")
    company: Mapped["Company"] = relationship("Company", back_populates="employers")


class Job(Base):
    __tablename__ = "jobs"

    id:               Mapped[str]            = mapped_column(String(36), primary_key=True, default=gen_uuid)
    company_id:       Mapped[str]            = mapped_column(String(36), ForeignKey("companies.id"), nullable=False, index=True)
    title:            Mapped[str]            = mapped_column(String(255), nullable=False)
    slug:             Mapped[str]            = mapped_column(String(255), unique=True, nullable=False, index=True)
    description:      Mapped[str]            = mapped_column(Text, nullable=False)
    requirements:     Mapped[Optional[str]]  = mapped_column(Text, nullable=True)
    responsibilities: Mapped[Optional[str]]  = mapped_column(Text, nullable=True)
    skills:           Mapped[List[str]]      = mapped_column(JSON, default=list)
    type:             Mapped[JobType]        = mapped_column(Enum(JobType), default=JobType.FULL_TIME, nullable=False)
    mode:             Mapped[JobMode]        = mapped_column(Enum(JobMode), default=JobMode.ONSITE, nullable=False)
    status:           Mapped[JobStatus]      = mapped_column(Enum(JobStatus), default=JobStatus.DRAFT, nullable=False, index=True)
    experience_level: Mapped[ExperienceLevel] = mapped_column(Enum(ExperienceLevel), default=ExperienceLevel.MID, nullable=False)
    salary_min:       Mapped[Optional[int]]  = mapped_column(Integer, nullable=True)
    salary_max:       Mapped[Optional[int]]  = mapped_column(Integer, nullable=True)
    currency:         Mapped[str]            = mapped_column(String(3), default="USD")
    location:         Mapped[Optional[str]]  = mapped_column(String(255), nullable=True)
    deadline:         Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    view_count:       Mapped[int]            = mapped_column(Integer, default=0)
    application_count: Mapped[int]           = mapped_column(Integer, default=0)
    ai_job_description: Mapped[Optional[Dict]] = mapped_column(JSON, nullable=True)
    jd_embedding:     Mapped[Optional[List[float]]] = mapped_column(JSON, nullable=True)
    created_at:       Mapped[datetime]       = mapped_column(DateTime, default=now_utc)
    updated_at:       Mapped[datetime]       = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    company:      Mapped["Company"]       = relationship("Company", back_populates="jobs")
    applications: Mapped[List["Application"]] = relationship("Application", back_populates="job")


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("job_id", "candidate_id"),)

    id:             Mapped[str]               = mapped_column(String(36), primary_key=True, default=gen_uuid)
    job_id:         Mapped[str]               = mapped_column(String(36), ForeignKey("jobs.id"), nullable=False, index=True)
    candidate_id:   Mapped[str]               = mapped_column(String(36), ForeignKey("candidate_profiles.id"), nullable=False, index=True)
    status:         Mapped[ApplicationStatus] = mapped_column(Enum(ApplicationStatus), default=ApplicationStatus.APPLIED, nullable=False, index=True)
    cover_letter:   Mapped[Optional[str]]     = mapped_column(Text, nullable=True)
    resume_url:     Mapped[Optional[str]]     = mapped_column(String(500), nullable=True)
    match_score:    Mapped[Optional[float]]   = mapped_column(Float, nullable=True)
    match_details:  Mapped[Optional[Dict]]    = mapped_column(JSON, nullable=True)
    notes:          Mapped[Optional[str]]     = mapped_column(Text, nullable=True)
    rejection_note: Mapped[Optional[str]]     = mapped_column(Text, nullable=True)
    created_at:     Mapped[datetime]          = mapped_column(DateTime, default=now_utc)
    updated_at:     Mapped[datetime]          = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    job:        Mapped["Job"]              = relationship("Job", back_populates="applications")
    candidate:  Mapped["CandidateProfile"] = relationship("CandidateProfile", back_populates="applications")
    interviews: Mapped[List["Interview"]]  = relationship("Interview", back_populates="application")
    test_results: Mapped[List["TestSubmission"]] = relationship("TestSubmission", back_populates="application")


class Interview(Base):
    __tablename__ = "interviews"

    id:             Mapped[str]             = mapped_column(String(36), primary_key=True, default=gen_uuid)
    application_id: Mapped[str]             = mapped_column(String(36), ForeignKey("applications.id"), nullable=False, index=True)
    type:           Mapped[InterviewType]   = mapped_column(Enum(InterviewType), default=InterviewType.VIDEO)
    status:         Mapped[InterviewStatus] = mapped_column(Enum(InterviewStatus), default=InterviewStatus.SCHEDULED)
    scheduled_at:   Mapped[datetime]        = mapped_column(DateTime, nullable=False)
    duration:       Mapped[int]             = mapped_column(Integer, default=60)
    location:       Mapped[Optional[str]]   = mapped_column(String(255), nullable=True)
    meeting_url:    Mapped[Optional[str]]   = mapped_column(String(500), nullable=True)
    interviewers:   Mapped[List[str]]       = mapped_column(JSON, default=list)
    notes:          Mapped[Optional[str]]   = mapped_column(Text, nullable=True)
    feedback:       Mapped[Optional[str]]   = mapped_column(Text, nullable=True)
    rating:         Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at:     Mapped[datetime]        = mapped_column(DateTime, default=now_utc)
    updated_at:     Mapped[datetime]        = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    application: Mapped["Application"] = relationship("Application", back_populates="interviews")


class CodingTest(Base):
    __tablename__ = "coding_tests"

    id:           Mapped[str]          = mapped_column(String(36), primary_key=True, default=gen_uuid)
    title:        Mapped[str]          = mapped_column(String(255), nullable=False)
    description:  Mapped[str]          = mapped_column(Text, nullable=False)
    difficulty:   Mapped[TestDifficulty] = mapped_column(Enum(TestDifficulty), default=TestDifficulty.MEDIUM)
    duration:     Mapped[int]          = mapped_column(Integer, default=60)
    passing_score: Mapped[int]         = mapped_column(Integer, default=70)
    is_public:    Mapped[bool]         = mapped_column(Boolean, default=False)
    created_at:   Mapped[datetime]     = mapped_column(DateTime, default=now_utc)
    updated_at:   Mapped[datetime]     = mapped_column(DateTime, default=now_utc, onupdate=now_utc)

    questions:    Mapped[List["TestQuestion"]]   = relationship("TestQuestion", back_populates="test", cascade="all, delete-orphan")
    submissions:  Mapped[List["TestSubmission"]] = relationship("TestSubmission", back_populates="test")


class TestQuestion(Base):
    __tablename__ = "test_questions"

    id:           Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    test_id:      Mapped[str]           = mapped_column(String(36), ForeignKey("coding_tests.id", ondelete="CASCADE"), nullable=False, index=True)
    type:         Mapped[str]           = mapped_column(String(30), nullable=False)  # MULTIPLE_CHOICE | CODING | ESSAY
    content:      Mapped[str]           = mapped_column(Text, nullable=False)
    options:      Mapped[List[str]]     = mapped_column(JSON, default=list)
    answer:       Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    points:       Mapped[int]           = mapped_column(Integer, default=10)
    language:     Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    starter_code: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    order:        Mapped[int]           = mapped_column(Integer, default=0)
    created_at:   Mapped[datetime]      = mapped_column(DateTime, default=now_utc)

    test: Mapped["CodingTest"] = relationship("CodingTest", back_populates="questions")


class TestSubmission(Base):
    __tablename__ = "test_submissions"

    id:             Mapped[str]          = mapped_column(String(36), primary_key=True, default=gen_uuid)
    test_id:        Mapped[str]          = mapped_column(String(36), ForeignKey("coding_tests.id"), nullable=False, index=True)
    user_id:        Mapped[str]          = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    application_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("applications.id"), nullable=True)
    answers:        Mapped[Dict]         = mapped_column(JSON, default=dict)
    score:          Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    status:         Mapped[TestStatus]   = mapped_column(Enum(TestStatus), default=TestStatus.PENDING)
    started_at:     Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    submitted_at:   Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    time_spent:     Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    ai_evaluation:  Mapped[Optional[Dict]] = mapped_column(JSON, nullable=True)
    created_at:     Mapped[datetime]     = mapped_column(DateTime, default=now_utc)

    test:        Mapped["CodingTest"]        = relationship("CodingTest", back_populates="submissions")
    user:        Mapped["User"]              = relationship("User", back_populates="test_submissions")
    application: Mapped[Optional["Application"]] = relationship("Application", back_populates="test_results")


class Notification(Base):
    __tablename__ = "notifications"

    id:        Mapped[str]               = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id:   Mapped[str]               = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    type:      Mapped[NotificationType]  = mapped_column(Enum(NotificationType), nullable=False)
    title:     Mapped[str]               = mapped_column(String(255), nullable=False)
    body:      Mapped[str]               = mapped_column(Text, nullable=False)
    data:      Mapped[Optional[Dict]]    = mapped_column(JSON, nullable=True)
    read_at:   Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime]         = mapped_column(DateTime, default=now_utc)

    user: Mapped["User"] = relationship("User", back_populates="notifications")


class AIModelLog(Base):
    __tablename__ = "ai_model_logs"

    id:            Mapped[str]           = mapped_column(String(36), primary_key=True, default=gen_uuid)
    operation:     Mapped[str]           = mapped_column(String(50), nullable=False, index=True)
    model:         Mapped[str]           = mapped_column(String(100), nullable=False)
    input_tokens:  Mapped[int]           = mapped_column(Integer, default=0)
    output_tokens: Mapped[int]           = mapped_column(Integer, default=0)
    latency_ms:    Mapped[int]           = mapped_column(Integer, default=0)
    success:       Mapped[bool]          = mapped_column(Boolean, nullable=False)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata:      Mapped[Optional[Dict]] = mapped_column(JSON, nullable=True)
    created_at:    Mapped[datetime]      = mapped_column(DateTime, default=now_utc, index=True)
