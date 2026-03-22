'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CandidateSideNav } from '@/components/layout/CandidateSideNav';
import { JobCard } from '@/components/jobs/JobCard';
import { JobFilters } from '@/components/jobs/JobFilters';
import { JobDetail } from '@/components/jobs/JobDetail';

/**
 * Job Browse Page — split-panel layout.
 * Left: filterable list. Right: job detail drawer (no page navigation).
 * Follows "No-Line Rule": tonal surfaces separate sections.
 */
export default function JobsPage() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    search: '', type: '', mode: '', experienceLevel: '', location: '',
    salaryMin: 0, salaryMax: 0,
  });

  // Mock data — replace with:
  // const { data } = useQuery({ queryKey: ['jobs', filters], queryFn: () => fetchJobs(filters) });
  const jobs = [
    { id: '1', title: 'Senior Frontend Engineer', company: 'Stripe', location: 'Remote', type: 'FULL_TIME', mode: 'REMOTE', salaryMin: 160000, salaryMax: 210000, skills: ['React', 'TypeScript', 'Node.js'], postedAt: '2d ago', applicationCount: 47, matchScore: 91 },
    { id: '2', title: 'Staff Engineer, Platform', company: 'Vercel', location: 'San Francisco, CA', type: 'FULL_TIME', mode: 'HYBRID', salaryMin: 180000, salaryMax: 250000, skills: ['Go', 'Kubernetes', 'Rust'], postedAt: '3d ago', applicationCount: 23, matchScore: 86 },
    { id: '3', title: 'Product Engineer', company: 'Linear', location: 'Remote', type: 'FULL_TIME', mode: 'REMOTE', salaryMin: 140000, salaryMax: 190000, skills: ['TypeScript', 'Electron', 'PostgreSQL'], postedAt: '5d ago', applicationCount: 61, matchScore: 79 },
    { id: '4', title: 'ML Engineer', company: 'Anthropic', location: 'San Francisco, CA', type: 'FULL_TIME', mode: 'HYBRID', salaryMin: 200000, salaryMax: 280000, skills: ['Python', 'PyTorch', 'CUDA'], postedAt: '1w ago', applicationCount: 134, matchScore: 74 },
    { id: '5', title: 'Senior Backend Engineer', company: 'PlanetScale', location: 'Remote', type: 'FULL_TIME', mode: 'REMOTE', salaryMin: 150000, salaryMax: 200000, skills: ['Go', 'MySQL', 'Vitess'], postedAt: '1w ago', applicationCount: 38, matchScore: 68 },
  ];

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <CandidateSideNav activeItem="jobs" />

      <main className="flex-1 ml-64 flex overflow-hidden">

        {/* Jobs list panel */}
        <div className={`flex flex-col ${selectedJobId ? 'w-[400px]' : 'flex-1'} border-r border-outline-variant/10 overflow-hidden transition-all duration-200`}>

          {/* Topbar */}
          <div className="px-5 py-4 bg-surface-container-low">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex-1 flex items-center gap-2 bg-surface-container px-3 py-2 rounded">
                <span className="material-symbols-outlined text-outline text-lg">search</span>
                <input
                  className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-outline outline-none"
                  placeholder="Search jobs, companies, skills..."
                  value={filters.search}
                  onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
                />
              </div>
              <button className="flex items-center gap-1.5 px-3 py-2 bg-surface-container text-sm text-on-surface-variant rounded hover:bg-surface-container-high transition-colors">
                <span className="material-symbols-outlined text-lg">tune</span>
                Filters
              </button>
            </div>

            {/* Quick filters */}
            <div className="flex gap-2 flex-wrap">
              {['Remote', 'Full-time', '$100k+', 'Senior'].map((tag) => (
                <button key={tag}
                  className="px-3 py-1 text-xs font-medium bg-surface-container-high text-on-surface-variant rounded hover:bg-surface-container-highest hover:text-on-surface transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Results header */}
          <div className="px-5 py-2.5 bg-surface-container-low border-b border-outline-variant/10 flex items-center justify-between">
            <span className="text-xs font-mono text-outline">{jobs.length} results · sorted by relevance</span>
            <span className="flex items-center gap-1 text-xs text-tertiary font-mono">
              <span className="material-symbols-outlined text-sm">auto_awesome</span>
              AI-ranked for you
            </span>
          </div>

          {/* Job list */}
          <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-outline-variant/10">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                {...job}
                isSelected={selectedJobId === job.id}
                onClick={() => setSelectedJobId(selectedJobId === job.id ? null : job.id)}
              />
            ))}
          </div>
        </div>

        {/* Job detail panel */}
        {selectedJob && (
          <div className="flex-1 overflow-y-auto no-scrollbar">
            <JobDetail job={selectedJob} onClose={() => setSelectedJobId(null)} />
          </div>
        )}

        {/* Empty state */}
        {!selectedJobId && (
          <div className="flex-1 flex items-center justify-center bg-surface-container-low">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl text-outline mb-3 block">work_outline</span>
              <p className="text-sm text-outline">Select a job to view details</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
