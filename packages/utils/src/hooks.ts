/**
 * React Query hooks for HireOS API.
 * 
 * These hooks replace all direct fetch() calls in Next.js pages.
 * They handle caching, background refetching, and error states.
 * 
 * Usage:
 *   const { data: jobs, isLoading } = useJobs({ mode: 'REMOTE' });
 *   const { data: user } = useCurrentUser();
 *   const applyMutation = useApplyToJob();
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import * as api from './api-client';

// ── Query keys (centralized to avoid typos) ──
export const queryKeys = {
  currentUser:     ['currentUser'] as const,
  jobs:            (filters?: api.JobFilters) => ['jobs', filters] as const,
  job:             (id: string) => ['job', id] as const,
  myApplications:  ['myApplications'] as const,
  myProfile:       ['candidateProfile'] as const,
  myCompany:       ['myCompany'] as const,
  companyStats:    ['companyJobStats'] as const,
  adminStats:      ['adminStats'] as const,
  aiAnalytics:     (hours: number) => ['aiAnalytics', hours] as const,
  adminDashboard:  ['adminDashboard'] as const,
};


// ════════════════════════════════
// AUTH HOOKS
// ════════════════════════════════

export function useCurrentUser(options?: UseQueryOptions<api.User>) {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn:  api.getCurrentUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
    ...options,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      api.login(email, password),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.currentUser });
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (data: Parameters<typeof api.register>[0]) => api.register(data),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      qc.clear(); // Clear all cached data on logout
    },
  });
}


// ════════════════════════════════
// JOBS HOOKS
// ════════════════════════════════

export function useJobs(filters: api.JobFilters = {}) {
  return useQuery({
    queryKey: queryKeys.jobs(filters),
    queryFn:  () => api.fetchJobs(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

export function useJob(id: string) {
  return useQuery({
    queryKey: queryKeys.job(id),
    queryFn:  () => api.fetchJob(id),
    enabled:  !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createJob,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: queryKeys.companyStats });
    },
  });
}

export function useUpdateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<api.Job> }) =>
      api.updateJob(id, data),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.job(id) });
      qc.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteJob,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
}

export function useCompanyJobStats() {
  return useQuery({
    queryKey: queryKeys.companyStats,
    queryFn:  api.fetchCompanyJobStats,
  });
}


// ════════════════════════════════
// APPLICATION HOOKS
// ════════════════════════════════

export function useMyApplications() {
  return useQuery({
    queryKey: queryKeys.myApplications,
    queryFn:  api.fetchMyApplications,
    staleTime: 60 * 1000,
  });
}

export function useApplyToJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.applyToJob,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.myApplications });
    },
  });
}

export function useUpdateApplicationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ appId, data }: {
      appId: string;
      data: { status: string; notes?: string; rejection_note?: string };
    }) => api.updateApplicationStatus(appId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.myApplications });
    },
  });
}


// ════════════════════════════════
// AI MATCH HOOKS
// ════════════════════════════════

export function useMatchScore(jobId: string, candidateId?: string) {
  return useQuery({
    queryKey: ['matchScore', jobId, candidateId],
    queryFn:  () => api.matchCandidateToJob({ job_id: jobId, candidate_id: candidateId }),
    enabled:  !!jobId,
    staleTime: 10 * 60 * 1000, // Match scores are stable for 10min
  });
}

export function useMatchCandidateToJob() {
  return useMutation({
    mutationFn: api.matchCandidateToJob,
  });
}


// ════════════════════════════════
// RESUME HOOKS
// ════════════════════════════════

export function useUploadResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.uploadResume,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.myProfile });
    },
  });
}


// ════════════════════════════════
// PROFILE HOOKS
// ════════════════════════════════

export function useMyProfile() {
  return useQuery({
    queryKey: queryKeys.myProfile,
    queryFn:  api.getMyProfile,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateMyProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.updateMyProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.myProfile });
    },
  });
}


// ════════════════════════════════
// COMPANY HOOKS
// ════════════════════════════════

export function useMyCompany() {
  return useQuery({
    queryKey: queryKeys.myCompany,
    queryFn:  api.getMyCompany,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateMyCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.updateMyCompany,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.myCompany });
    },
  });
}


// ════════════════════════════════
// ADMIN HOOKS
// ════════════════════════════════

export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.adminStats,
    queryFn:  api.getAdminStats,
    staleTime: 60 * 1000, // Refresh every minute
    refetchInterval: 60 * 1000,
  });
}

export function useAIAnalytics(hours = 24) {
  return useQuery({
    queryKey: queryKeys.aiAnalytics(hours),
    queryFn:  () => api.getAIAnalytics(hours),
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: queryKeys.adminDashboard,
    queryFn:  api.getAdminDashboard,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useApproveCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.approveCompany,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['companies'] });
      qc.invalidateQueries({ queryKey: queryKeys.adminDashboard });
    },
  });
}
