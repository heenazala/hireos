/**
 * @hireos/types — Shared TypeScript types across all apps
 */

// ── User & Auth ──
export type UserRole = 'CANDIDATE' | 'EMPLOYER' | 'ADMIN';

export interface User {
  id:        string;
  email:     string;
  name:      string;
  role:      UserRole;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken:  string;
  refreshToken: string;
  expiresAt:    number;
}

export interface AuthSession {
  user:   User;
  tokens: AuthTokens;
}

// ── Company ──
export interface Company {
  id:          string;
  name:        string;
  slug:        string;
  logoUrl?:    string;
  website?:    string;
  industry?:   string;
  size?:       string;
  location?:   string;
  description?: string;
  status:      'PENDING' | 'APPROVED' | 'SUSPENDED';
  createdAt:   string;
}

// ── Job ──
export type JobType      = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';
export type JobMode      = 'ONSITE' | 'REMOTE' | 'HYBRID';
export type JobStatus    = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED';
export type ExperienceLevel = 'ENTRY' | 'MID' | 'SENIOR' | 'LEAD' | 'EXECUTIVE';

export interface Job {
  id:               string;
  title:            string;
  companyId:        string;
  company?:         Company;
  description:      string;
  requirements:     string;
  responsibilities: string;
  skills:           string[];
  type:             JobType;
  mode:             JobMode;
  status:           JobStatus;
  experienceLevel:  ExperienceLevel;
  salaryMin?:       number;
  salaryMax?:       number;
  currency:         string;
  location?:        string;
  deadline?:        string;
  viewCount:        number;
  applicationCount: number;
  createdAt:        string;
  updatedAt:        string;
}

// ── Application ──
export type ApplicationStatus =
  | 'APPLIED'
  | 'SCREENING'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'TECHNICAL_TEST'
  | 'OFFER'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface Application {
  id:            string;
  jobId:         string;
  job?:          Job;
  candidateId:   string;
  candidate?:    CandidateProfile;
  status:        ApplicationStatus;
  coverLetter?:  string;
  resumeUrl?:    string;
  matchScore?:   number;
  aiNotes?:      string;
  notes?:        string;
  createdAt:     string;
  updatedAt:     string;
}

// ── Candidate ──
export interface CandidateProfile {
  id:             string;
  userId:         string;
  user?:          User;
  headline?:      string;
  summary?:       string;
  skills:         string[];
  experienceYears?: number;
  educationLevel?: string;
  location?:      string;
  resumeUrl?:     string;
  linkedinUrl?:   string;
  githubUrl?:     string;
  portfolioUrl?:  string;
  availability?:  string;
  expectedSalary?: number;
  currency?:      string;
  createdAt:      string;
  updatedAt:      string;
}

// ── AI ──
export interface MatchResult {
  score:           number;  // 0-100
  strengths:       string[];
  gaps:            string[];
  recommendation:  string;
  confidence:      number;  // 0-1
  breakdown: {
    skills:      number;
    experience:  number;
    education:   number;
    keywords:    number;
  };
}

export interface ParsedResume {
  name:       string;
  email?:     string;
  phone?:     string;
  location?:  string;
  summary?:   string;
  skills:     string[];
  education:  Array<{
    degree:      string;
    institution: string;
    year?:       number;
  }>;
  experience: Array<{
    title:     string;
    company:   string;
    startDate: string;
    endDate?:  string;
    current:   boolean;
    summary?:  string;
  }>;
  totalExperienceYears: number;
}

// ── Coding Test ──
export type TestDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type TestStatus     = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED';

export interface CodingTest {
  id:            string;
  title:         string;
  description:   string;
  difficulty:    TestDifficulty;
  duration:      number; // minutes
  questions:     TestQuestion[];
  jobId?:        string;
  createdAt:     string;
}

export interface TestQuestion {
  id:          string;
  type:        'MULTIPLE_CHOICE' | 'CODING' | 'ESSAY';
  content:     string;
  options?:    string[];
  answer?:     string;
  points:      number;
  language?:   string;
  starterCode?: string;
}

export interface TestSubmission {
  id:           string;
  testId:       string;
  candidateId:  string;
  applicationId?: string;
  answers:      Record<string, string>;
  score?:       number;
  status:       TestStatus;
  startedAt?:   string;
  submittedAt?: string;
  timeSpent?:   number; // seconds
}

// ── Interview ──
export type InterviewType   = 'PHONE' | 'VIDEO' | 'ONSITE' | 'TECHNICAL';
export type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';

export interface Interview {
  id:            string;
  applicationId: string;
  application?:  Application;
  type:          InterviewType;
  status:        InterviewStatus;
  scheduledAt:   string;
  duration:      number; // minutes
  location?:     string;
  meetingUrl?:   string;
  interviewers:  string[];
  notes?:        string;
  feedback?:     string;
  rating?:       number;
  createdAt:     string;
}

// ── Pagination & API ──
export interface PaginatedResponse<T> {
  data:       T[];
  total:      number;
  page:       number;
  pageSize:   number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data:     T;
  message?: string;
  success:  boolean;
}

export interface ApiError {
  message:    string;
  statusCode: number;
  errors?:    Record<string, string[]>;
}

// ── Filters ──
export interface JobFilters {
  search?:         string;
  type?:           JobType[];
  mode?:           JobMode[];
  experienceLevel?: ExperienceLevel[];
  salaryMin?:      number;
  salaryMax?:      number;
  location?:       string;
  industry?:       string;
  skills?:         string[];
  companyId?:      string;
  status?:         JobStatus;
  page?:           number;
  pageSize?:       number;
  sortBy?:         string;
  sortOrder?:      'asc' | 'desc';
}
