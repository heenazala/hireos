'use client';

import { useState } from 'react';
import Link from 'next/link';
import { StatusBadge, MatchScoreChip } from '@hireos/ui';

/**
 * Company Dashboard — implements stitch/main_dashboard exactly.
 * KPI cards, pipeline kanban, recent activity.
 * "Cognitive Architect" aesthetic: data-dense, no decorative borders.
 */
export default function CompanyDashboardPage() {
  const [activeFilter, setActiveFilter] = useState('all');

  const kpis = [
    { label: 'Active Jobs',        value: '12',  delta: '+2 this week',  icon: 'work',         color: 'text-primary' },
    { label: 'Total Applicants',   value: '847', delta: '+124 this week', icon: 'group',        color: 'text-tertiary' },
    { label: 'Interviews Sched.',  value: '23',  delta: '8 this week',   icon: 'video_chat',   color: 'text-[#60a5fa]' },
    { label: 'Avg. Match Score',   value: '78%', delta: '↑ 4% vs last',  icon: 'auto_awesome', color: 'text-[#4ade80]' },
    { label: 'Time-to-Hire',       value: '18d', delta: '↓ 3d vs avg',   icon: 'schedule',     color: 'text-secondary' },
    { label: 'Offer Acceptance',   value: '84%', delta: '↑ 6%',          icon: 'handshake',    color: 'text-tertiary' },
  ];

  const pipelineStages = [
    { label: 'Applied',   count: 247, color: 'bg-surface-container-high' },
    { label: 'Screening', count: 89,  color: 'bg-primary/10' },
    { label: 'Interview', count: 34,  color: 'bg-[#1a2a3a]' },
    { label: 'Offer',     count: 8,   color: 'bg-[#1a3a2a]/60' },
    { label: 'Hired',     count: 4,   color: 'bg-[#1a3a2a]' },
  ];

  const recentApplicants = [
    { id: '1', name: 'Sarah Lin',      role: 'Sr. Frontend Eng.', company: 'Ex-Stripe',  matchScore: 94, status: 'screening' as const,  appliedAt: '2h ago' },
    { id: '2', name: 'Marcus Webb',    role: 'Staff Engineer',    company: 'Ex-Google',  matchScore: 88, status: 'interview' as const,  appliedAt: '4h ago' },
    { id: '3', name: 'Priya Patel',    role: 'ML Engineer',       company: 'Ex-OpenAI',  matchScore: 92, status: 'shortlisted' as const, appliedAt: '1d ago' },
    { id: '4', name: 'James Ko',       role: 'Backend Engineer',  company: 'Ex-Airbnb',  matchScore: 76, status: 'applied' as const,    appliedAt: '1d ago' },
    { id: '5', name: 'Aisha Okonkwo', role: 'Product Designer',   company: 'Ex-Figma',   matchScore: 85, status: 'interview' as const,  appliedAt: '2d ago' },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <CompanySideNav />

      <main className="flex-1 ml-64 overflow-y-auto no-scrollbar">
        <div className="p-8 max-w-7xl">

          {/* Page header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-on-surface">Dashboard</h1>
              <p className="text-sm text-outline mt-1 font-mono">
                Acme Corp · 12 active roles · Last updated 3 min ago
              </p>
            </div>
            <Link
              href="/jobs/new"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all shadow-glow"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              Post a Job
            </Link>
          </div>

          {/* KPI grid */}
          <div className="grid grid-cols-6 gap-3 mb-8">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="bg-surface-container rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-outline">{kpi.label}</span>
                  <span className={`material-symbols-outlined text-lg ${kpi.color}`}>{kpi.icon}</span>
                </div>
                <div className={`text-2xl font-bold font-mono ${kpi.color} mb-1`}>{kpi.value}</div>
                <div className="text-[10px] text-outline">{kpi.delta}</div>
              </div>
            ))}
          </div>

          {/* Pipeline funnel */}
          <div className="bg-surface-container rounded-lg p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-on-surface">Hiring Pipeline</h2>
              <span className="text-xs text-outline font-mono">All jobs · this quarter</span>
            </div>
            <div className="flex items-end gap-2 h-24">
              {pipelineStages.map((stage, i) => {
                const maxCount = Math.max(...pipelineStages.map(s => s.count));
                const heightPct = (stage.count / maxCount) * 100;
                return (
                  <div key={stage.label} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-xs font-mono text-on-surface font-bold">{stage.count}</span>
                    <div
                      className={`w-full rounded-t transition-all ${stage.color}`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] text-outline whitespace-nowrap">{stage.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent applicants */}
          <div className="bg-surface-container rounded-lg overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between border-b border-outline-variant/10">
              <h2 className="text-sm font-semibold text-on-surface">Recent Applicants</h2>
              <div className="flex items-center gap-2">
                {['all', 'shortlisted', 'interview'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={`px-3 py-1 text-xs rounded capitalize transition-colors ${
                      activeFilter === f
                        ? 'bg-primary/20 text-primary'
                        : 'text-outline hover:text-on-surface-variant'
                    }`}
                  >
                    {f}
                  </button>
                ))}
                <Link href="/candidates" className="text-xs text-primary hover:underline ml-2">
                  View all →
                </Link>
              </div>
            </div>

            {/* Table header */}
            <div className="px-5 py-2 grid grid-cols-[1fr_160px_120px_100px_100px] gap-4 border-b border-outline-variant/10">
              {['Candidate', 'Applied For', 'Status', 'Match', 'Applied'].map((h) => (
                <span key={h} className="text-[10px] font-mono uppercase tracking-widest text-outline">{h}</span>
              ))}
            </div>

            {/* Rows — tonal alternating */}
            {recentApplicants.map((app, i) => (
              <Link
                key={app.id}
                href={`/candidates/${app.id}`}
                className={`px-5 py-3 grid grid-cols-[1fr_160px_120px_100px_100px] gap-4 items-center
                  transition-all duration-150 group border-l-2 border-transparent
                  hover:bg-surface-container-highest hover:border-primary
                  ${i % 2 === 1 ? 'bg-surface-container-low/50' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary-container flex items-center justify-center text-on-primary text-xs font-bold flex-shrink-0">
                    {app.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-on-surface group-hover:text-primary transition-colors">{app.name}</p>
                    <p className="text-[10px] text-outline font-mono">{app.company}</p>
                  </div>
                </div>
                <span className="text-xs text-on-surface-variant truncate">{app.role}</span>
                <StatusBadge status={app.status} />
                <MatchScoreChip score={app.matchScore} size="sm" />
                <span className="text-[10px] font-mono text-outline">{app.appliedAt}</span>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// Inline company sidebar (import from components in real app)
function CompanySideNav() {
  const items = [
    { href: '/dashboard', label: 'Dashboard',  icon: 'dashboard' },
    { href: '/jobs',      label: 'Jobs',        icon: 'work',      badge: 12 },
    { href: '/candidates', label: 'Candidates', icon: 'group',     badge: 47 },
    { href: '/pipeline',  label: 'Pipeline',    icon: 'view_kanban' },
    { href: '/interviews', label: 'Interviews', icon: 'video_chat', badge: 3 },
    { href: '/analytics', label: 'Analytics',   icon: 'bar_chart' },
    { href: '/tests',     label: 'Tests',        icon: 'quiz' },
    { href: '/settings',  label: 'Settings',     icon: 'settings' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen flex flex-col w-64 bg-surface-container-low z-50">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
          <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-on-surface">HireOS</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-primary font-mono">Company Portal</p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-4 py-2.5 rounded text-outline hover:bg-surface-container/50 hover:text-on-surface-variant transition-all border-l-2 border-transparent ml-[-2px]"
          >
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            <span className="text-sm font-medium flex-1">{item.label}</span>
            {item.badge && (
              <span className="text-[10px] font-mono bg-primary/20 text-primary px-1.5 py-0.5 rounded">
                {item.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="p-4">
        <div className="flex items-center gap-3 px-3 py-3 bg-surface-container rounded">
          <div className="w-8 h-8 rounded bg-tertiary-container/40 flex items-center justify-center text-tertiary text-xs font-bold">A</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface truncate">Acme Corp</p>
            <p className="text-[10px] font-mono text-outline">Admin</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
