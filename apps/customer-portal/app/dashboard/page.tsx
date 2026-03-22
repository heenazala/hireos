'use client';

import React, { useState } from 'react';
import { SideNav, SideNavUserCard, MatchScoreChip, StatusBadge } from '@hireos/ui';
import type { NavItem } from '@hireos/ui';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';

const navItems: NavItem[] = [
  { href: '/dashboard',     label: 'Dashboard',   icon: 'dashboard' },
  { href: '/jobs',          label: 'Jobs',         icon: 'work' },
  { href: '/applications',  label: 'Applications', icon: 'description', badge: 3 },
  { href: '/tests',         label: 'Tests',        icon: 'quiz' },
  { href: '/interviews',    label: 'Interviews',   icon: 'video_chat' },
  { href: '/profile',       label: 'Profile',      icon: 'person' },
];

export default function CandidateDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['candidate-stats'],
    queryFn: () => api.get('/candidates/me/stats').then(r => r.data),
  });

  const { data: recentApps } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => api.get('/applications/candidate?pageSize=5').then(r => r.data),
  });

  const { data: recommendedJobs } = useQuery({
    queryKey: ['recommended-jobs'],
    queryFn: () => api.get('/jobs?pageSize=4').then(r => r.data),
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <SideNav
        items={navItems}
        footer={
          <SideNavUserCard
            name="Jordan Chen"
            email="jordan@example.com"
            role="Senior Frontend Engineer"
          />
        }
      />

      {/* Main content — offset by sidebar width */}
      <main className="flex-1 ml-64 overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-40 bg-surface-container-low/80 backdrop-blur-sm border-b border-outline-variant/10 px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-on-surface">Dashboard</span>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 text-xs font-mono text-outline hover:text-on-surface transition-colors px-3 py-1.5 rounded bg-surface-container">
              <span className="material-symbols-outlined text-base">search</span>
              <span>Search jobs</span>
              <kbd className="text-[10px] bg-surface-container-high px-1.5 py-0.5 rounded text-outline">⌘K</kbd>
            </button>
            <button className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary text-sm font-semibold">
              JC
            </button>
          </div>
        </header>

        <div className="px-8 py-6 space-y-6">
          {/* Welcome + AI status */}
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-on-surface tracking-tight">
                Good morning, Jordan 👋
              </h1>
              <p className="text-sm text-outline mt-1">
                You have <span className="text-primary font-medium">3 new matches</span> and
                <span className="text-tertiary font-medium"> 1 interview</span> this week.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono bg-tertiary-container/20 text-tertiary border border-tertiary-container/30 px-3 py-1.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
              AI Matching Active
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Applications', value: stats?.applications || 12, icon: 'description', color: 'text-primary' },
              { label: 'AI Match Score', value: `${stats?.avgMatch || 87}%`, icon: 'auto_awesome', color: 'text-tertiary' },
              { label: 'Profile Views', value: stats?.profileViews || 34, icon: 'visibility', color: 'text-on-surface-variant' },
              { label: 'Interviews', value: stats?.interviews || 2, icon: 'video_chat', color: 'text-[#60a5fa]' },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface-container rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono text-outline uppercase tracking-widest">{stat.label}</span>
                  <span className={`material-symbols-outlined text-base ${stat.color}`}>{stat.icon}</span>
                </div>
                <div className={`text-3xl font-mono font-bold ${stat.color}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-6">
            {/* Recent Applications */}
            <div className="col-span-2 bg-surface-container rounded-lg overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface">Recent Applications</h2>
                <a href="/applications" className="text-xs text-primary hover:underline">View all →</a>
              </div>
              <div className="divide-y divide-outline-variant/5">
                {(recentApps?.data || DEMO_APPLICATIONS).map((app: any) => (
                  <ApplicationRow key={app.id} app={app} />
                ))}
              </div>
            </div>

            {/* Upcoming */}
            <div className="space-y-4">
              <div className="bg-surface-container rounded-lg p-5">
                <h2 className="text-sm font-semibold text-on-surface mb-4">Upcoming Interviews</h2>
                <div className="space-y-3">
                  {DEMO_INTERVIEWS.map((iv) => (
                    <div key={iv.id} className="flex gap-3">
                      <div className="w-10 h-10 rounded bg-primary-container/30 flex flex-col items-center justify-center flex-shrink-0">
                        <span className="text-[10px] font-mono text-primary">{iv.month}</span>
                        <span className="text-sm font-bold text-primary">{iv.day}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-on-surface truncate">{iv.role}</p>
                        <p className="text-xs text-outline">{iv.company} · {iv.time}</p>
                        <span className="text-[10px] font-mono text-primary uppercase">{iv.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Profile strength */}
              <div className="bg-surface-container rounded-lg p-5">
                <h2 className="text-sm font-semibold text-on-surface mb-1">Profile Strength</h2>
                <p className="text-xs text-outline mb-4">Complete your profile for better matches</p>
                <div className="space-y-2.5">
                  {[
                    { label: 'Resume',     done: true },
                    { label: 'Skills',     done: true },
                    { label: 'Photo',      done: false },
                    { label: 'LinkedIn',   done: false },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2.5">
                      <span className={`material-symbols-outlined text-base ${item.done ? 'text-[#4ade80]' : 'text-outline'}`}>
                        {item.done ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <span className={`text-xs ${item.done ? 'text-on-surface' : 'text-outline'}`}>{item.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full w-1/2 bg-gradient-to-r from-primary to-primary-container rounded-full" />
                </div>
                <p className="text-[10px] font-mono text-outline mt-1">50% complete</p>
              </div>
            </div>
          </div>

          {/* AI-Recommended Jobs */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-base">auto_awesome</span>
                <h2 className="text-sm font-semibold text-on-surface">AI-Recommended Jobs</h2>
                <span className="text-[10px] font-mono text-tertiary bg-tertiary-container/20 px-2 py-0.5 rounded border border-tertiary-container/30">
                  Based on your profile
                </span>
              </div>
              <a href="/jobs" className="text-xs text-primary hover:underline">Browse all jobs →</a>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {(recommendedJobs?.data || DEMO_JOBS).slice(0, 4).map((job: any) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Sub-components ──

function ApplicationRow({ app }: { app: any }) {
  return (
    <div className="px-5 py-3.5 flex items-center gap-4 hover:bg-surface-container-highest/50 transition-colors cursor-pointer group">
      <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center flex-shrink-0 text-xs font-bold text-on-surface-variant">
        {(app.job?.company?.name || app.company || 'Co')[0]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-on-surface truncate">{app.job?.title || app.role}</p>
        <p className="text-xs text-outline">{app.job?.company?.name || app.company}</p>
      </div>
      {app.matchScore != null && (
        <MatchScoreChip score={app.matchScore} size="sm" />
      )}
      <StatusBadge status={(app.status || 'applied').toLowerCase()} />
      <span className="text-xs font-mono text-outline whitespace-nowrap">
        {app.createdAt ? new Date(app.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : app.date}
      </span>
    </div>
  );
}

function JobCard({ job }: { job: any }) {
  return (
    <a href={`/jobs/${job.id}`} className="block bg-surface-container rounded-lg p-4 hover:bg-surface-container-highest transition-colors border-l-2 border-transparent hover:border-primary group">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-9 h-9 rounded bg-surface-container-high flex items-center justify-center flex-shrink-0 text-sm font-bold text-on-surface-variant">
          {(job.company?.name || 'Co')[0]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{job.title}</p>
          <p className="text-xs text-outline">{job.company?.name}</p>
        </div>
        {job.matchScore != null && <MatchScoreChip score={job.matchScore} />}
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {(job.skills || []).slice(0, 3).map((skill: string) => (
          <span key={skill} className="text-[10px] font-mono bg-surface-container-high text-outline px-2 py-0.5 rounded">
            {skill}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs text-outline">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">location_on</span>
            {job.mode || 'Remote'}
          </span>
          {job.salaryMin && (
            <span className="font-mono text-on-surface-variant">
              ${(job.salaryMin / 1000).toFixed(0)}k–${(job.salaryMax / 1000).toFixed(0)}k
            </span>
          )}
        </div>
        <StatusBadge status="active" />
      </div>
    </a>
  );
}

// Demo data
const DEMO_APPLICATIONS = [
  { id: '1', role: 'Senior Frontend Engineer', company: 'Stripe', status: 'interview', matchScore: 94, date: 'Jan 14' },
  { id: '2', role: 'Staff Engineer', company: 'Vercel', status: 'screening', matchScore: 88, date: 'Jan 12' },
  { id: '3', role: 'React Developer', company: 'Linear', status: 'applied', matchScore: 76, date: 'Jan 10' },
  { id: '4', role: 'Frontend Lead', company: 'Notion', status: 'rejected', matchScore: 65, date: 'Jan 8' },
];

const DEMO_INTERVIEWS = [
  { id: '1', month: 'JAN', day: '18', role: 'Senior Frontend Engineer', company: 'Stripe', time: '10:00 AM', type: 'Technical' },
  { id: '2', month: 'JAN', day: '22', role: 'Staff Engineer', company: 'Vercel', time: '2:00 PM', type: 'Video' },
];

const DEMO_JOBS = [
  { id: '1', title: 'Senior React Engineer', company: { name: 'Linear' }, skills: ['React', 'TypeScript', 'GraphQL'], mode: 'Remote', salaryMin: 150000, salaryMax: 200000, matchScore: 96 },
  { id: '2', title: 'Staff Frontend Engineer', company: { name: 'Vercel' }, skills: ['Next.js', 'TypeScript', 'Node.js'], mode: 'Hybrid', salaryMin: 180000, salaryMax: 240000, matchScore: 91 },
  { id: '3', title: 'Frontend Lead', company: { name: 'Figma' }, skills: ['React', 'CSS', 'WebGL'], mode: 'Onsite', salaryMin: 200000, salaryMax: 260000, matchScore: 83 },
  { id: '4', title: 'UI Engineer', company: { name: 'Loom' }, skills: ['React', 'TypeScript', 'WASM'], mode: 'Remote', salaryMin: 140000, salaryMax: 190000, matchScore: 78 },
];
