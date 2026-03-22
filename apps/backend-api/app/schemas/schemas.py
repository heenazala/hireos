"""
Pydantic v2 schemas for API request/response validation.
These replace the NestJS class-validator DTOs.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.models import (
    ApplicationStatus, CompanyStatus, ExperienceLevel,
    InterviewStatus, InterviewType, JobMode, JobStatus, JobType,
    TestDifficulty, TestStatus, UserRole, UserStatus,
)


# ════════════════════════════════
# BASE
# ════════════════════════════════

class BaseResponse(BaseModel):
    model_config = {"from_attributes": True}


# ════════════════════════════════
# AUTH
# ════════════════════════════════

class RegisterRequest(BaseModel):
    email:        EmailStr
    password:     str = Field(..., min_length=8)
    name:         str = Field(..., min_length=2, max_length=255)
    role:         UserRole = UserRole.CANDIDATE
    company_name: Optional[str] = None  # Required if role=EMPLOYER


class LoginRequest(BaseModel):
    email:    EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token:  str
    refresh_token: str
    expires_at:    int  # Unix timestamp
    token_type:    str = "bearer"


class UserOut(BaseResponse):
    id:          str
    email:       str
    name:        str
    role:        UserRole
    status:      UserStatus
    avatar_url:  Optional[str] = None
    created_at:  datetime


# ════════════════════════════════
# COMPANIES
# ════════════════════════════════

class CompanyCreate(BaseModel):
    name:        str = Field(..., min_length=2, max_length=255)
    industry:    Optional[str] = None
    size:        Optional[str] = None
    website:     Optional[str] = None
    description: Optional[str] = None
    location:    Optional[str] = None


class CompanyOut(BaseResponse):
    id:          str
    name:        str
    slug:        str
    logo_url:    Optional[str] = None
    industry:    Optional[str] = None
    size:        Optional[str] = None
    location:    Optional[str] = None
    description: Optional[str] = None
    status:      CompanyStatus
    is_verified: bool
    created_at:  datetime


# ════════════════════════════════
# JOBS
# ════════════════════════════════

class JobCreate(BaseModel):
    title:            str = Field(..., min_length=2, max_length=255)
    description:      str = Field(..., min_length=50)
    requirements:     Optional[str] = None
    responsibilities: Optional[str] = None
    skills:           List[str] = Field(default_factory=list)
    type:             JobType = JobType.FULL_TIME
    mode:             JobMode = JobMode.ONSITE
    experience_level: ExperienceLevel = ExperienceLevel.MID
    salary_min:       Optional[int] = Field(None, ge=0)
    salary_max:       Optional[int] = Field(None, ge=0)
    currency:         str = "USD"
    location:         Optional[str] = None
    deadline:         Optional[datetime] = None
    generate_with_ai: bool = False
    ai_notes:         Optional[str] = None

    @field_validator("salary_max")
    @classmethod
    def salary_max_gt_min(cls, v, info):
        if v and info.data.get("salary_min") and v < info.data["salary_min"]:
            raise ValueError("salary_max must be >= salary_min")
        return v


class JobUpdate(BaseModel):
    title:            Optional[str] = None
    description:      Optional[str] = None
    requirements:     Optional[str] = None
    responsibilities: Optional[str] = None
    skills:           Optional[List[str]] = None
    type:             Optional[JobType] = None
    mode:             Optional[JobMode] = None
    status:           Optional[JobStatus] = None
    experience_level: Optional[ExperienceLevel] = None
    salary_min:       Optional[int] = None
    salary_max:       Optional[int] = None
    location:         Optional[str] = None
    deadline:         Optional[datetime] = None


class CompanyBrief(BaseModel):
    model_config = {"from_attributes": True}
    id:       str
    name:     str
    logo_url: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None


class JobOut(BaseResponse):
    id:               str
    title:            str
    slug:             str
    description:      str
    requirements:     Optional[str] = None
    responsibilities: Optional[str] = None
    skills:           List[str] = []
    type:             JobType
    mode:             JobMode
    status:           JobStatus
    experience_level: ExperienceLevel
    salary_min:       Optional[int] = None
    salary_max:       Optional[int] = None
    currency:         str = "USD"
    location:         Optional[str] = None
    deadline:         Optional[datetime] = None
    view_count:       int = 0
    application_count: int = 0
    company:          Optional[CompanyBrief] = None
    created_at:       datetime
    updated_at:       datetime


class JobFilters(BaseModel):
    search:           Optional[str] = None
    type:             Optional[List[JobType]] = None
    mode:             Optional[List[JobMode]] = None
    experience_level: Optional[List[ExperienceLevel]] = None
    salary_min:       Optional[int] = None
    salary_max:       Optional[int] = None
    location:         Optional[str] = None
    company_id:       Optional[str] = None
    status:           Optional[JobStatus] = None
    page:             int = Field(1, ge=1)
    page_size:        int = Field(20, ge=1, le=100)
    sort_by:          str = "created_at"
    sort_order:       str = "desc"


class PaginatedJobs(BaseModel):
    data:        List[JobOut]
    total:       int
    page:        int
    page_size:   int
    total_pages: int


# ════════════════════════════════
# CANDIDATES
# ════════════════════════════════

class CandidateProfileUpdate(BaseModel):
    headline:        Optional[str] = None
    summary:         Optional[str] = None
    skills:          Optional[List[str]] = None
    experience_years: Optional[int] = None
    education_level: Optional[str] = None
    location:        Optional[str] = None
    linkedin_url:    Optional[str] = None
    github_url:      Optional[str] = None
    portfolio_url:   Optional[str] = None
    availability:    Optional[str] = None
    expected_salary: Optional[int] = None
    currency:        Optional[str] = None
    is_open_to_work: Optional[bool] = None


class CandidateOut(BaseResponse):
    id:              str
    headline:        Optional[str] = None
    summary:         Optional[str] = None
    skills:          List[str] = []
    experience_years: Optional[int] = None
    location:        Optional[str] = None
    resume_url:      Optional[str] = None
    linkedin_url:    Optional[str] = None
    github_url:      Optional[str] = None
    is_open_to_work: bool = True
    user:            Optional[UserOut] = None
    created_at:      datetime


# ════════════════════════════════
# APPLICATIONS
# ════════════════════════════════

class ApplicationCreate(BaseModel):
    job_id:       str
    cover_letter: Optional[str] = None
    resume_url:   Optional[str] = None


class ApplicationStatusUpdate(BaseModel):
    status:         ApplicationStatus
    notes:          Optional[str] = None
    rejection_note: Optional[str] = None


class ApplicationOut(BaseResponse):
    id:             str
    job_id:         str
    candidate_id:   str
    status:         ApplicationStatus
    cover_letter:   Optional[str] = None
    resume_url:     Optional[str] = None
    match_score:    Optional[float] = None
    match_details:  Optional[Dict[str, Any]] = None
    notes:          Optional[str] = None
    job:            Optional[JobOut] = None
    created_at:     datetime
    updated_at:     datetime


# ════════════════════════════════
# AI MATCHING
# ════════════════════════════════

class MatchRequest(BaseModel):
    job_id:      str
    candidate_id: Optional[str] = None  # if None, uses current user
    resume_text: Optional[str] = None   # provide text directly or use stored resume


class MatchBreakdown(BaseModel):
    skills:     float
    experience: float
    education:  float
    keywords:   float


class MatchResult(BaseModel):
    score:          float = Field(..., ge=0, le=100)
    confidence:     float = Field(..., ge=0, le=1)
    breakdown:      MatchBreakdown
    strengths:      List[str]
    gaps:           List[str]
    recommendation: str
    tier:           str  # EXCELLENT | GOOD | FAIR | POOR


# ════════════════════════════════
# RESUME
# ════════════════════════════════

class ParsedEducation(BaseModel):
    degree:      str
    institution: str
    field:       Optional[str] = None
    year:        Optional[int] = None


class ParsedExperience(BaseModel):
    title:      str
    company:    str
    start_date: str
    end_date:   Optional[str] = None
    current:    bool = False
    summary:    Optional[str] = None


class ParsedResume(BaseModel):
    name:                  str
    email:                 Optional[str] = None
    phone:                 Optional[str] = None
    location:              Optional[str] = None
    summary:               Optional[str] = None
    skills:                List[str]
    education:             List[ParsedEducation]
    experience:            List[ParsedExperience]
    total_experience_years: float


# ════════════════════════════════
# CODING TESTS
# ════════════════════════════════

class TestStart(BaseModel):
    test_id:        str
    application_id: Optional[str] = None


class TestSubmit(BaseModel):
    submission_id: str
    answers:       Dict[str, str]  # question_id → answer


class TestOut(BaseResponse):
    id:           str
    title:        str
    description:  str
    difficulty:   TestDifficulty
    duration:     int
    passing_score: int


# ════════════════════════════════
# INTERVIEWS
# ════════════════════════════════

class InterviewCreate(BaseModel):
    application_id: str
    type:           InterviewType = InterviewType.VIDEO
    scheduled_at:   datetime
    duration:       int = 60
    location:       Optional[str] = None
    meeting_url:    Optional[str] = None
    interviewers:   List[str] = Field(default_factory=list)


class InterviewOut(BaseResponse):
    id:             str
    application_id: str
    type:           InterviewType
    status:         InterviewStatus
    scheduled_at:   datetime
    duration:       int
    location:       Optional[str] = None
    meeting_url:    Optional[str] = None
    interviewers:   List[str] = []
    notes:          Optional[str] = None
    feedback:       Optional[str] = None
    rating:         Optional[float] = None
    created_at:     datetime


# ════════════════════════════════
# DASHBOARD / ANALYTICS
# ════════════════════════════════

class DashboardStats(BaseModel):
    active_jobs:          int
    total_candidates:     int
    avg_match_score:      float
    interviews_scheduled: int
    pipeline:             Dict[str, int]
    recent_activity:      List[Dict[str, Any]]


class AdminStats(BaseModel):
    total_users:     int
    total_companies: int
    total_jobs:      int
    total_applications: int
    ai_calls_24h:    int
    ai_cost_24h:     float
