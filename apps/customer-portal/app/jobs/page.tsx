'use client';

import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { SideNav } from '@hireos/ui';
import { MatchScoreChip, StatusBadge } from '@hireos/ui';
import { api } from '../../services/api';
import type { NavItem } from '@hireos/ui';

const navItems: NavItem[] = [
  { href: '/dashboard',    label: 'Dashboard',   icon: 'dashboard' },
  { href: '/jobs',         label: 'Jobs',         icon: 'work' },
  { href: '/applications', label: 'Applications', icon: 'description', badge: 3 },
  { href: '/tests',        label: 'Tests',        icon: 'quiz' },
  { href: '/interviews',   label: 'Interviews',   icon: 'video_chat' },
  { href: '/profile',      label: 'Profile',      icon: 'person' },
];

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'];
const JOB_MODES = ['ONSITE', 'REMOTE', 'HYBRID'];
const EXP_LEVELS = ['ENTRY', 'MID', 'SENIOR', 'LEAD', 'EXECUTIVE'];
const INDUSTRIES = ['Technology', 'Finance', 'Healthcare', 'E-Commerce', 'Media', 'Education'];

export default function JobsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [filters, setFilters] = useState({
    search:         searchParams.get('search') || '',
    type:           searchParams.get('type') || '',
    mode:           searchParams.get('mode') || '',
    experienceLevel: searchParams.get('experienceLevel') || '',
    salaryMin:      Number(searchParams.get('salaryMin')) || 0,
    page:           Number(searchParams.get('page')) || 1,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', filters],
    queryFn:  () => api.get('/jobs', { params: { ...filters, pageSize: 20 } }).then(r => r.data),
    placeholderData: (prev) => prev,
  });

  const updateFilter = useCallback((key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  }, []);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <SideNav items={navItems} />

      <main className="flex-1 ml-64 flex overflow-hidden">
        {/* Filter sidebar */}
        <aside className="w-64 bg-surface-container-low flex-shrink-0 overflow-y-auto p-5 space-y-6">
          <h2 className="text-sm font-semibold text-on-surface">Filters</h2>

          {/* Job Type */}
          <FilterSection label="Job Type">
            {JOB_TYPES.map(type => (
              <FilterChip
                key={type}
                label={type.replace('_', ' ')}
                active={filters.type === type}
                onClick={() => updateFilter('type', filters.type === type ? '' : type)}
              />
            ))}
          </FilterSection>

          {/* Work Mode */}
          <FilterSection label="Work Mode">
            {JOB_MODES.map(mode => (
              <FilterChip
                key={mode}
                label={mode}
                active={filters.mode === mode}
                onClick={() => updateFilter('mode', filters.mode === mode ? '' : mode)}
              />
            ))}
          </FilterSection>

          {/* Experience Level */}
          <FilterSection label="Experience Level">
            {EXP_LEVELS.map(level => (
              <FilterChip
                key={level}
                label={level}
                active={filters.experienceLevel === level}
                onClick={() => updateFilter('experienceLevel', filters.experienceLevel === level ? '' : level)}
              />
            ))}
          </FilterSection>

          {/* Salary Range */}
          <FilterSection label="Min Salary">
            <div className="space-y-2">
              {[0, 50000, 100000, 150000, 200000].map(val => (
                <FilterChip
                  key={val}
                  label={val === 0 ? 'Any' : `$${(val / 1000).toFixed(0)}k+`}
                  active={filters.salaryMin === val}
                  onClick={() => updateFilter('salaryMin', val)}
                />
              ))}
            </div>
          </FilterSection>

          <button
            onClick={() => setFilters({ search: '', type: '', mode: '', experienceLevel: '', salaryMin: 0, page: 1 })}
            className="w-full text-xs text-outline hover:text-on-surface transition-colors py-1.5"
          >
            Clear all filters
          </button>
        </aside>

        {/* Job list */}
        <div className="flex-1 overflow-y-auto">
          {/* Search bar */}
          <div className="sticky top-0 z-10 bg-surface-container-low/80 backdrop-blur-sm px-6 py-4 border-b border-outline-variant/10">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-base">search</span>
                <input
                  type="text"
                  placeholder="Search job title, skills, company..."
                  value={filters.search}
                  onChange={e => updateFilter('search', e.target.value)}
                  className="w-full bg-surface-container rounded pl-9 pr-4 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/30"
                />
              </div>
              <span className="text-xs font-mono text-outline whitespace-nowrap">
                {isLoading ? '...' : `${data?.total || 0} jobs`}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-3">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => <JobCardSkeleton key={i} />)
            ) : (
              (data?.data || DEMO_JOBS).map((job: any) => (
                <JobListCard key={job.id} job={job} />
              ))
            )}

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  disabled={filters.page <= 1}
                  onClick={() => updateFilter('page', filters.page - 1)}
                  className="px-3 py-1.5 text-xs font-mono bg-surface-container text-outline rounded disabled:opacity-40 hover:text-on-surface transition-colors"
                >
                  ← Prev
                </button>
                <span className="text-xs font-mono text-outline">
                  {filters.page} / {data.totalPages}
                </span>
                <button
                  disabled={filters.page >= data.totalPages}
                  onClick={() => updateFilter('page', filters.page + 1)}
                  className="px-3 py-1.5 text-xs font-mono bg-surface-container text-outline rounded disabled:opacity-40 hover:text-on-surface transition-colors"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Sub-components ──

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[10px] font-mono uppercase tracking-widest text-outline mb-2.5">{label}</h3>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`text-[11px] font-mono px-2.5 py-1 rounded transition-all border ${
        active
          ? 'bg-primary/15 text-primary border-primary/30'
          : 'bg-surface-container text-outline border-outline-variant/15 hover:border-outline-variant/40 hover:text-on-surface-variant'
      }`}
    >
      {label}
    </button>
  );
}

function JobListCard({ job }: { job: any }) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="bg-surface-container rounded-lg p-5 hover:bg-surface-container-high transition-colors cursor-pointer group border-l-2 border-transparent hover:border-primary">
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0 text-base font-bold text-on-surface-variant">
          {(job.company?.name || 'C')[0]}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">
                {job.title}
              </h3>
              <p className="text-xs text-outline mt-0.5">
                {job.company?.name} · {job.location || job.mode}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {job.matchScore != null && <MatchScoreChip score={job.matchScore} showLabel />}
              <button
                onClick={(e) => { e.stopPropagation(); setSaved(s => !s); }}
                className={`text-xl transition-colors ${saved ? 'text-primary' : 'text-outline hover:text-on-surface'}`}
              >
                <span className={`material-symbols-outlined ${saved ? 'material-symbols-filled' : ''}`}>
                  bookmark
                </span>
              </button>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
            {job.description?.slice(0, 150)}...
          </p>

          <div className="flex items-center gap-4 mt-3">
            <div className="flex flex-wrap gap-1.5">
              {(job.skills || []).slice(0, 4).map((skill: string) => (
                <span key={skill} className="text-[10px] font-mono bg-surface-container-high text-outline px-2 py-0.5 rounded">
                  {skill}
                </span>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-3 text-xs text-outline flex-shrink-0">
              {job.salaryMin && (
                <span className="font-mono text-on-surface-variant">
                  ${(job.salaryMin / 1000).toFixed(0)}k–${((job.salaryMax || job.salaryMin * 1.3) / 1000).toFixed(0)}k
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">schedule</span>
                {job.createdAt
                  ? `${Math.floor((Date.now() - new Date(job.createdAt).getTime()) / 86400000)}d ago`
                  : '2d ago'
                }
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function JobCardSkeleton() {
  return (
    <div className="bg-surface-container rounded-lg p-5">
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-lg shimmer flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-48 shimmer rounded" />
          <div className="h-3 w-32 shimmer rounded" />
          <div className="h-3 w-full shimmer rounded" />
          <div className="flex gap-2">
            {[1,2,3].map(i => <div key={i} className="h-5 w-16 shimmer rounded" />)}
          </div>
        </div>
      </div>
    </div>
  );
}

const DEMO_JOBS = Array.from({ length: 8 }).map((_, i) => ({
  id: `job-${i}`,
  title: ['Senior React Engineer', 'Staff Engineer', 'Frontend Lead', 'UI Engineer', 'Full-Stack Dev', 'Tech Lead', 'React Native Dev', 'GraphQL Engineer'][i],
  company: { name: ['Stripe', 'Vercel', 'Linear', 'Figma', 'Notion', 'Loom', 'Supabase', 'PlanetScale'][i] },
  skills: [['React', 'TypeScript', 'GraphQL'], ['Next.js', 'Rust', 'Go'], ['CSS', 'React', 'WebGL'], ['React', 'Figma'], ['Node.js', 'React', 'AWS'], ['TypeScript', 'Kubernetes'], ['React Native', 'Swift'], ['GraphQL', 'Apollo', 'Prisma']][i],
  mode: ['Remote', 'Hybrid', 'Onsite', 'Remote', 'Hybrid', 'Remote', 'Onsite', 'Remote'][i],
  salaryMin: [150000, 180000, 200000, 140000, 130000, 190000, 120000, 160000][i],
  salaryMax: [200000, 240000, 260000, 190000, 180000, 250000, 170000, 210000][i],
  matchScore: [96, 91, 83, 78, 72, 88, 65, 81][i],
  description: 'We are looking for a highly skilled engineer to join our team and work on cutting-edge products that impact millions of users worldwide.',
}));
