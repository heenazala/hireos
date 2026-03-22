/**
 * HireOS API Client
 * 
 * BEFORE (NestJS): fetch('/api/jobs')
 * AFTER  (Python): fetch('http://localhost:8000/api/v1/jobs')
 * 
 * This module centralizes ALL API calls to the Python FastAPI backend.
 * All Next.js portals import from here — never call fetch() directly.
 * 
 * Token management: stored in localStorage + auto-refreshed on 401.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';
const API_V1   = `${API_BASE}/api/v1`;

// ── Token storage ──
const TOKEN_KEY   = 'hireos_access_token';
const REFRESH_KEY = 'hireos_refresh_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(TOKEN_KEY,   accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// ── Base fetch wrapper ──
async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = getAccessToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_V1}${path}`, { ...options, headers });

  // Auto-refresh on 401
  if (response.status === 401 && retry) {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      try {
        const refreshed = await refreshAccessToken(refreshToken);
        setTokens(refreshed.access_token, refreshed.refresh_token);
        return apiFetch(path, options, false); // retry once
      } catch {
        clearTokens();
        window.location.href = '/login';
        throw new Error('Session expired');
      }
    } else {
      clearTokens();
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new APIError(response.status, error.detail ?? 'Request failed', error);
  }

  // Handle 204 No Content
  if (response.status === 204) return undefined as T;

  return response.json();
}

export class APIError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// ── Convenience methods ──
export const api = {
  get:    <T>(path: string) => apiFetch<T>(path, { method: 'GET' }),
  post:   <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'POST',  body: JSON.stringify(body) }),
  patch:  <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
};


// ════════════════════════════════
// AUTH
// POST /auth/login
// POST /auth/register
// POST /auth/refresh
// GET  /auth/me
// ════════════════════════════════

export interface TokenResponse {
  access_token:  string;
  refresh_token: string;
  expires_at:    number;
}

export interface User {
  id:         string;
  email:      string;
  name:       string;
  role:       'CANDIDATE' | 'EMPLOYER' | 'ADMIN';
  status:     string;
  avatar_url?: string;
  created_at: string;
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const tokens = await api.post<TokenResponse>('/auth/login', { email, password });
  setTokens(tokens.access_token, tokens.refresh_token);
  return tokens;
}

export async function register(data: {
  email: string; password: string; name: string;
  role: string; company_name?: string;
}): Promise<TokenResponse> {
  const tokens = await api.post<TokenResponse>('/auth/register', data);
  setTokens(tokens.access_token, tokens.refresh_token);
  return tokens;
}

export async function refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
  // Direct fetch — no auth header needed for refresh
  const response = await fetch(`${API_V1}/auth/refresh`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!response.ok) throw new Error('Refresh failed');
  return response.json();
}

export async function getCurrentUser(): Promise<User> {
  return api.get<User>('/auth/me');
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout').catch(() => {});
  clearTokens();
}


// ════════════════════════════════
// JOBS
// GET  /jobs
// GET  /jobs/:id
// POST /jobs
// PATCH /jobs/:id
// DELETE /jobs/:id
// ════════════════════════════════

export interface Job {
  id:               string;
  title:            string;
  slug:             string;
  description:      string;
  requirements?:    string;
  responsibilities?: string;
  skills:           string[];
  type:             string;
  mode:             string;
  status:           string;
  experience_level: string;
  salary_min?:      number;
  salary_max?:      number;
  currency:         string;
  location?:        string;
  deadline?:        string;
  view_count:       number;
  application_count: number;
  company?: {
    id:       string;
    name:     string;
    logo_url?: string;
    industry?: string;
    location?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface PaginatedJobs {
  data:        Job[];
  total:       number;
  page:        number;
  page_size:   number;
  total_pages: number;
}

export interface JobFilters {
  search?:           string;
  type?:             string;
  mode?:             string;
  experience_level?: string;
  salary_min?:       number;
  salary_max?:       number;
  location?:         string;
  company_id?:       string;
  page?:             number;
  page_size?:        number;
  sort_by?:          string;
  sort_order?:       string;
}

export async function fetchJobs(filters: JobFilters = {}): Promise<PaginatedJobs> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v != null && v !== '') params.set(k, String(v));
  });
  const qs = params.toString() ? `?${params}` : '';
  return api.get<PaginatedJobs>(`/jobs${qs}`);
}

export async function fetchJob(id: string): Promise<Job> {
  return api.get<Job>(`/jobs/${id}`);
}

export async function createJob(data: Partial<Job> & { generate_with_ai?: boolean; ai_notes?: string }): Promise<Job> {
  return api.post<Job>('/jobs', data);
}

export async function updateJob(id: string, data: Partial<Job>): Promise<Job> {
  return api.patch<Job>(`/jobs/${id}`, data);
}

export async function deleteJob(id: string): Promise<void> {
  return api.delete(`/jobs/${id}`);
}

export async function fetchCompanyJobStats(): Promise<{
  total: number; active: number; draft: number; closed: number;
}> {
  return api.get('/jobs/company/stats');
}


// ════════════════════════════════
// APPLICATIONS
// POST /applications
// GET  /applications/my
// PATCH /applications/:id/status
// ════════════════════════════════

export interface Application {
  id:            string;
  job_id:        string;
  candidate_id:  string;
  status:        string;
  cover_letter?: string;
  resume_url?:   string;
  match_score?:  number;
  match_details?: Record<string, unknown>;
  job?:          Job;
  created_at:    string;
  updated_at:    string;
}

export async function applyToJob(data: {
  job_id: string; cover_letter?: string; resume_url?: string;
}): Promise<Application> {
  return api.post<Application>('/applications', data);
}

export async function fetchMyApplications(): Promise<Application[]> {
  return api.get<Application[]>('/applications/my');
}

export async function updateApplicationStatus(
  appId: string,
  data: { status: string; notes?: string; rejection_note?: string },
): Promise<Application> {
  return api.patch<Application>(`/applications/${appId}/status`, data);
}


// ════════════════════════════════
// AI MATCH
// POST /match/candidate-job
// ════════════════════════════════

export interface MatchResult {
  score:          number;
  confidence:     number;
  breakdown:      { skills: number; experience: number; education: number; keywords: number };
  strengths:      string[];
  gaps:           string[];
  recommendation: string;
  tier:           string;
}

export async function matchCandidateToJob(data: {
  job_id: string; candidate_id?: string; resume_text?: string;
}): Promise<MatchResult> {
  return api.post<MatchResult>('/match/candidate-job', data);
}


// ════════════════════════════════
// RESUME
// POST /resume/upload
// ════════════════════════════════

export interface ParsedResume {
  name:                   string;
  email?:                 string;
  phone?:                 string;
  location?:              string;
  summary?:               string;
  skills:                 string[];
  total_experience_years: number;
  education:              Array<{ degree: string; institution: string; field?: string; year?: number }>;
  experience:             Array<{ title: string; company: string; start_date: string; end_date?: string; current: boolean }>;
}

export async function uploadResume(file: File): Promise<ParsedResume> {
  const token = getAccessToken();
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_V1}/resume/upload`, {
    method:  'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body:    formData,
    // Don't set Content-Type — browser sets it with boundary for multipart
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new APIError(response.status, err.detail ?? 'Upload failed');
  }
  return response.json();
}


// ════════════════════════════════
// CODING TESTS
// POST /coding-test/start
// POST /coding-test/submit
// ════════════════════════════════

export async function startCodingTest(data: {
  test_id: string; application_id?: string;
}): Promise<{ submission_id: string; questions: unknown[]; duration: number }> {
  return api.post('/coding-test/start', data);
}

export async function submitCodingTest(data: {
  submission_id: string; answers: Record<string, string>;
}): Promise<{ score: number; status: string }> {
  return api.post('/coding-test/submit', data);
}


// ════════════════════════════════
// CANDIDATE PROFILE
// GET  /candidates/me
// PATCH /candidates/me
// ════════════════════════════════

export interface CandidateProfile {
  id:              string;
  headline?:       string;
  summary?:        string;
  skills:          string[];
  experience_years?: number;
  location?:       string;
  resume_url?:     string;
  linkedin_url?:   string;
  github_url?:     string;
  is_open_to_work: boolean;
  user?:           User;
}

export async function getMyProfile(): Promise<CandidateProfile> {
  return api.get<CandidateProfile>('/candidates/me');
}

export async function updateMyProfile(data: Partial<CandidateProfile>): Promise<CandidateProfile> {
  return api.patch<CandidateProfile>('/candidates/me', data);
}


// ════════════════════════════════
// COMPANIES
// GET  /companies/me
// PATCH /companies/me
// ════════════════════════════════

export interface Company {
  id:          string;
  name:        string;
  slug:        string;
  logo_url?:   string;
  industry?:   string;
  size?:       string;
  location?:   string;
  description?: string;
  status:      string;
  is_verified: boolean;
}

export async function getMyCompany(): Promise<Company> {
  return api.get<Company>('/companies/me');
}

export async function updateMyCompany(data: Partial<Company>): Promise<Company> {
  return api.patch<Company>('/companies/me', data);
}


// ════════════════════════════════
// ADMIN
// GET  /admin/stats
// GET  /admin/analytics/ai
// GET  /admin/companies
// ════════════════════════════════

export async function getAdminStats() {
  return api.get('/admin/stats');
}

export async function getAIAnalytics(hours = 24) {
  return api.get(`/admin/analytics/ai?hours=${hours}`);
}

export async function getAdminDashboard() {
  return api.get('/admin/dashboard');
}

export async function approveCompany(companyId: string): Promise<Company> {
  return api.patch<Company>(`/admin/companies/${companyId}/approve`);
}

export async function suspendUser(userId: string) {
  return api.patch(`/admin/users/${userId}/suspend`);
}
