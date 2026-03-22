'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SideNav, SideNavUserCard, MatchScoreChip, StatusBadge, AIInsightToast } from '@hireos/ui';
import type { NavItem } from '@hireos/ui';
import { api } from '../../services/api';

const navItems: NavItem[] = [
  { href: '/dashboard',   label: 'Dashboard',   icon: 'dashboard' },
  { href: '/jobs',        label: 'Jobs',         icon: 'work', badge: 5 },
  { href: '/candidates',  label: 'Candidates',   icon: 'group' },
  { href: '/pipeline',    label: 'Pipeline',     icon: 'view_kanban' },
  { href: '/interviews',  label: 'Interviews',   icon: 'video_chat' },
  { href: '/tests',       label: 'Tests',        icon: 'quiz' },
  { href: '/analytics',   label: 'Analytics',    icon: 'bar_chart' },
  { href: '/settings',    label: 'Settings',     icon: 'settings' },
];

export default function CompanyDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['company-stats'],
    queryFn: () => api.get('/companies/me/stats').then(r => r.data),
  });

  const { data: jobs } = useQuery({
    queryKey: ['company-jobs'],
    queryFn: () => api.get('/jobs?companyId=me&pageSize=5').then(r => r.data),
  });

  const { data: recentApps } = useQuery({
    queryKey: ['company-recent-apps'],
    queryFn: () => api.get('/applications/company?pageSize=6').then(r => r.data),
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <SideNav
        items={navItems}
        footer={
          <SideNavUserCard
            name="Sarah Mitchell"
            email="sarah@acme.io"
            role="Hiring Manager · Acme Corp"
          />
        }
      />

      <main className="flex-1 ml-64 overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-40 bg-surface-container-low/80 backdrop-blur-sm border-b border-outline-variant/10 px-8 h-14 flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-on-surface">Company Dashboard</span>
            <span className="ml-3 text-xs font-mono text-outline">Acme Corp</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/jobs/new"
              className="flex items-center gap-2 text-sm font-medium bg-gradient-to-br from-primary to-primary-container text-on-primary px-4 py-2 rounded transition-all hover:brightness-110"
            >
              <span className="material-symbols-outlined text-base">add</span>
              Post Job
            </a>
          </div>
        </header>

        <div className="px-8 py-6 space-y-6">
          {/* KPI Stats */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Active Jobs',       value: stats?.activeJobs || 8,   icon: 'work',        color: 'text-primary',    sub: '+2 this week' },
              { label: 'Total Applicants',  value: stats?.applicants || 247, icon: 'group',       color: 'text-tertiary',   sub: '+34 today' },
              { label: 'In Interview',      value: stats?.interviews || 12,  icon: 'video_chat',  color: 'text-[#60a5fa]',  sub: '3 this week' },
              { label: 'Avg Time-to-Hire',  value: '18d',                    icon: 'schedule',    color: 'text-on-surface-variant', sub: 'Industry: 42d' },
            ].map(stat => (
              <div key={stat.label} className="bg-surface-container rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono text-outline uppercase tracking-widest">{stat.label}</span>
                  <span className={`material-symbols-outlined text-base ${stat.color}`}>{stat.icon}</span>
                </div>
                <div className={`text-3xl font-mono font-bold ${stat.color} mb-1`}>{stat.value}</div>
                <div className="text-[10px] text-outline">{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* AI Insight */}
          <AIInsightToast>
            <strong className="text-on-secondary-container">AI Insight:</strong>{' '}
            Your Senior React Engineer role has a 94% candidate pool match rate. 
            3 candidates in your pipeline exceed your requirements — recommend fast-tracking.
          </AIInsightToast>

          <div className="grid grid-cols-5 gap-6">
            {/* Active Jobs */}
            <div className="col-span-2 bg-surface-container rounded-lg overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface">Active Jobs</h2>
                <a href="/jobs" className="text-xs text-primary hover:underline">Manage →</a>
              </div>
              <div className="divide-y divide-outline-variant/5">
                {(jobs?.data || DEMO_JOBS).map((job: any) => (
                  <div key={job.id} className="px-5 py-3 flex items-center gap-3 hover:bg-surface-container-highest/40 transition-colors cursor-pointer">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{job.title}</p>
                      <p className="text-xs text-outline mt-0.5">
                        {job.applicationCount || 0} applicants · {job.mode}
                      </p>
                    </div>
                    <StatusBadge status={job.status?.toLowerCase() || 'active'} />
                  </div>
                ))}
              </div>
              <div className="p-4">
                <a
                  href="/jobs/new"
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-mono text-outline border border-outline-variant/20 rounded hover:border-primary/30 hover:text-primary transition-all"
                >
                  <span className="material-symbols-outlined text-base">add</span>
                  Post new job
                </a>
              </div>
            </div>

            {/* Recent Applicants */}
            <div className="col-span-3 bg-surface-container rounded-lg overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface">Recent Applicants</h2>
                <a href="/candidates" className="text-xs text-primary hover:underline">View all →</a>
              </div>
              <div className="divide-y divide-outline-variant/5">
                {(recentApps?.data || DEMO_APPLICANTS).map((app: any) => (
                  <ApplicantRow key={app.id} app={app} />
                ))}
              </div>
            </div>
          </div>

          {/* Pipeline Overview */}
          <PipelineOverview />
        </div>
      </main>
    </div>
  );
}

function ApplicantRow({ app }: { app: any }) {
  return (
    <div className="px-5 py-3 flex items-center gap-4 hover:bg-surface-container-highest/40 transition-colors cursor-pointer">
      <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary text-xs font-bold flex-shrink-0">
        {(app.candidate?.user?.name || app.name || 'A')[0]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-on-surface">{app.candidate?.user?.name || app.name}</p>
        <p className="text-xs text-outline truncate">{app.job?.title || app.role}</p>
      </div>
      {app.matchScore != null && <MatchScoreChip score={app.matchScore} size="sm" />}
      <StatusBadge status={(app.status || 'applied').toLowerCase()} />
      <div className="flex items-center gap-1 flex-shrink-0">
        <button className="w-7 h-7 rounded flex items-center justify-center text-outline hover:bg-surface-container-high hover:text-[#4ade80] transition-colors">
          <span className="material-symbols-outlined text-sm">thumb_up</span>
        </button>
        <button className="w-7 h-7 rounded flex items-center justify-center text-outline hover:bg-surface-container-high hover:text-error transition-colors">
          <span className="material-symbols-outlined text-sm">thumb_down</span>
        </button>
      </div>
    </div>
  );
}

function PipelineOverview() {
  const stages = [
    { label: 'Applied',     count: 89, color: 'bg-outline/30' },
    { label: 'Screening',   count: 34, color: 'bg-primary/40' },
    { label: 'Shortlisted', count: 18, color: 'bg-primary/60' },
    { label: 'Interview',   count: 12, color: 'bg-primary/80' },
    { label: 'Offer',       count: 3,  color: 'bg-primary' },
    { label: 'Hired',       count: 2,  color: 'bg-[#4ade80]' },
  ];

  const max = Math.max(...stages.map(s => s.count));

  return (
    <div className="bg-surface-container rounded-lg p-6">
      <h2 className="text-sm font-semibold text-on-surface mb-4">Hiring Pipeline</h2>
      <div className="flex items-end gap-4">
        {stages.map((stage) => (
          <div key={stage.label} className="flex-1 flex flex-col items-center gap-2">
            <span className="text-xs font-mono text-on-surface font-semibold">{stage.count}</span>
            <div className="w-full bg-surface-container-high rounded-t-sm" style={{ height: 80 }}>
              <div
                className={`w-full rounded-t-sm transition-all duration-500 ${stage.color}`}
                style={{ height: `${(stage.count / max) * 100}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-outline text-center leading-tight">{stage.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const DEMO_JOBS = [
  { id: '1', title: 'Senior React Engineer',   applicationCount: 47, mode: 'Remote', status: 'active' },
  { id: '2', title: 'Product Designer',         applicationCount: 32, mode: 'Hybrid', status: 'active' },
  { id: '3', title: 'Backend Engineer (Go)',     applicationCount: 28, mode: 'Onsite', status: 'active' },
  { id: '4', title: 'DevOps Engineer',           applicationCount: 19, mode: 'Remote', status: 'paused' },
  { id: '5', title: 'Data Scientist',            applicationCount: 41, mode: 'Hybrid', status: 'active' },
];

const DEMO_APPLICANTS = [
  { id: '1', name: 'Marcus Thorne',  role: 'Senior React Engineer', status: 'interview',  matchScore: 94 },
  { id: '2', name: 'Sarah Ling',     role: 'Product Designer',       status: 'screening',  matchScore: 88 },
  { id: '3', name: 'Alex Rivera',    role: 'Backend Engineer (Go)',   status: 'shortlisted', matchScore: 82 },
  { id: '4', name: 'Jordan Park',    role: 'DevOps Engineer',         status: 'applied',    matchScore: 76 },
  { id: '5', name: 'Riley Chen',     role: 'Senior React Engineer',   status: 'applied',    matchScore: 71 },
  { id: '6', name: 'Taylor Brooks',  role: 'Data Scientist',          status: 'rejected',   matchScore: 58 },
];
