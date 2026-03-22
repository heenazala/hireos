'use client';

import { useState } from 'react';
import { MatchScoreChip, StatusBadge } from '@hireos/ui';
import { CandidateProfileCard } from '@/components/candidates/CandidateProfileCard';

/**
 * Candidates list page — employer view.
 * Shows all applicants across all jobs with match scores.
 * Clicking a row opens the slide-over profile card.
 */
export default function CandidatesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState('ALL');
  const [jobFilter,   setJobFilter]   = useState('ALL');

  const candidates = [
    { id: '1', name: 'Sarah Lin',     role: 'Sr. Frontend Eng.',  company: 'Ex-Stripe',   matchScore: 94, status: 'screening' as const, appliedAt: '2h ago',  jobTitle: 'Staff Engineer' },
    { id: '2', name: 'Marcus Webb',   role: 'Staff Engineer',     company: 'Ex-Google',   matchScore: 88, status: 'interview' as const, appliedAt: '4h ago',  jobTitle: 'Staff Engineer' },
    { id: '3', name: 'Priya Patel',   role: 'ML Engineer',        company: 'Ex-OpenAI',   matchScore: 92, status: 'shortlisted' as const, appliedAt: '1d ago', jobTitle: 'ML Engineer' },
    { id: '4', name: 'James Ko',      role: 'Backend Engineer',   company: 'Ex-Airbnb',   matchScore: 76, status: 'applied' as const,   appliedAt: '1d ago',  jobTitle: 'Backend Engineer' },
    { id: '5', name: 'Aisha Okonkwo', role: 'Product Designer',   company: 'Ex-Figma',    matchScore: 85, status: 'interview' as const, appliedAt: '2d ago',  jobTitle: 'Product Designer' },
    { id: '6', name: 'Ryan Chen',     role: 'DevOps Engineer',    company: 'Ex-HashiCorp',matchScore: 79, status: 'technical_test' as const, appliedAt: '3d ago', jobTitle: 'DevOps Lead' },
    { id: '7', name: 'Emma Wilson',   role: 'Senior PM',          company: 'Ex-Notion',   matchScore: 91, status: 'offer' as const,     appliedAt: '5d ago',  jobTitle: 'Product Manager' },
    { id: '8', name: 'David Park',    role: 'iOS Engineer',       company: 'Ex-Apple',    matchScore: 68, status: 'rejected' as const,  appliedAt: '1w ago',  jobTitle: 'Mobile Engineer' },
  ];

  const stages = ['ALL', 'applied', 'screening', 'shortlisted', 'interview', 'technical_test', 'offer', 'rejected'];
  const jobs   = ['ALL', 'Staff Engineer', 'ML Engineer', 'Backend Engineer', 'Product Designer', 'DevOps Lead', 'Product Manager', 'Mobile Engineer'];

  const filtered = candidates.filter(c => {
    if (stageFilter !== 'ALL' && c.status !== stageFilter) return false;
    if (jobFilter   !== 'ALL' && c.jobTitle !== jobFilter) return false;
    return true;
  });

  const selectedCandidate = candidates.find(c => c.id === selectedId);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* CompanySideNav inline */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-container-low z-50 flex flex-col">
        <div className="p-6 flex items-center gap-3 border-b border-outline-variant/10">
          <div className="w-7 h-7 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
            <span className="material-symbols-outlined text-on-primary text-base">architecture</span>
          </div>
          <span className="font-bold text-on-surface">HireOS</span>
        </div>
        <nav className="flex-1 px-3 py-3 space-y-0.5">
          {[
            { href: '/dashboard',  label: 'Dashboard',  icon: 'dashboard' },
            { href: '/jobs',       label: 'Jobs',        icon: 'work',    badge: 12 },
            { href: '/candidates', label: 'Candidates',  icon: 'group',   badge: 47, active: true },
            { href: '/pipeline',   label: 'Pipeline',    icon: 'view_kanban' },
            { href: '/interviews', label: 'Interviews',  icon: 'video_chat', badge: 3 },
            { href: '/analytics',  label: 'Analytics',   icon: 'bar_chart' },
          ].map(item => (
            <a key={item.href} href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded transition-all border-l-2 ml-[-2px]
                ${item.active
                  ? 'bg-surface-container text-primary border-primary scale-[0.98]'
                  : 'text-outline hover:bg-surface-container/50 border-transparent'
                }`}
            >
              <span className={`material-symbols-outlined text-xl ${item.active ? 'text-primary' : ''}`}
                style={{ fontVariationSettings: item.active ? "'FILL' 1" : "'FILL' 0" }}>
                {item.icon}
              </span>
              <span className="text-sm font-medium flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-mono bg-primary/20 text-primary px-1.5 py-0.5 rounded">
                  {item.badge}
                </span>
              )}
            </a>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 ml-64 flex overflow-hidden">

        {/* Candidates panel */}
        <div className={`flex flex-col transition-all duration-200 ${selectedId ? 'w-[520px]' : 'flex-1'} overflow-hidden`}>

          {/* Topbar */}
          <div className="px-6 py-5 bg-surface-container-low border-b border-outline-variant/10">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-on-surface">Candidates</h1>
                <p className="text-xs font-mono text-outline mt-0.5">
                  {filtered.length} candidates · {candidates.filter(c => c.status === 'shortlisted' || c.status === 'interview').length} in active stages
                </p>
              </div>
              <button className="flex items-center gap-2 px-3 py-2 bg-surface-container text-on-surface-variant text-xs rounded hover:bg-surface-container-high transition-colors">
                <span className="material-symbols-outlined text-sm">download</span>
                Export CSV
              </button>
            </div>

            {/* Stage filter pills */}
            <div className="flex gap-1.5 flex-wrap">
              {stages.map(s => (
                <button key={s}
                  onClick={() => setStageFilter(s)}
                  className={`px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded transition-all ${
                    stageFilter === s
                      ? 'bg-primary/20 text-primary'
                      : 'bg-surface-container text-outline hover:text-on-surface-variant'
                  }`}
                >
                  {s === 'ALL' ? 'All Stages' : s.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Table header */}
          <div className="px-6 py-2.5 grid grid-cols-[1fr_140px_100px_100px_80px] gap-4 border-b border-outline-variant/10 bg-surface-container-low">
            {['Candidate', 'Applied For', 'Stage', 'Match', 'When'].map(h => (
              <span key={h} className="text-[10px] font-mono uppercase tracking-widest text-outline">{h}</span>
            ))}
          </div>

          {/* Rows */}
          <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-outline-variant/10">
            {filtered.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(selectedId === c.id ? null : c.id)}
                className={`w-full text-left px-6 py-3.5 grid grid-cols-[1fr_140px_100px_100px_80px] gap-4 items-center
                  transition-all duration-150 group border-l-2
                  ${selectedId === c.id
                    ? 'bg-surface-container-highest border-primary'
                    : 'border-transparent hover:bg-surface-container-high hover:border-primary/60'
                  }
                  ${i % 2 === 1 ? 'bg-surface-container-low/40' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary-container/30 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                    {c.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate transition-colors ${selectedId === c.id ? 'text-primary' : 'text-on-surface group-hover:text-primary'}`}>
                      {c.name}
                    </p>
                    <p className="text-[10px] font-mono text-outline truncate">{c.company}</p>
                  </div>
                </div>
                <span className="text-xs text-on-surface-variant truncate">{c.jobTitle}</span>
                <StatusBadge status={c.status} />
                <MatchScoreChip score={c.matchScore} size="sm" />
                <span className="text-[10px] font-mono text-outline">{c.appliedAt}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Slide-over profile */}
        {selectedCandidate ? (
          <div className="flex-1 border-l border-outline-variant/10 overflow-hidden">
            <CandidateProfileCard
              candidate={selectedCandidate}
              onClose={() => setSelectedId(null)}
              onStatusChange={(id, status) => {
                console.log('Status change:', id, status);
                setSelectedId(null);
              }}
            />
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-surface-container-low border-l border-outline-variant/10">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl text-outline block mb-3">person_outline</span>
              <p className="text-sm text-outline">Select a candidate to view their profile</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
