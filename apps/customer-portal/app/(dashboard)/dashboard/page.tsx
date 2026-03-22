'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MatchScoreChip, StatusBadge } from '@hireos/ui';
import { CandidateSideNav } from '@/components/layout/CandidateSideNav';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { ApplicationRow } from '@/components/dashboard/ApplicationRow';
import { AIMatchCard } from '@/components/dashboard/AIMatchCard';

/**
 * Candidate Dashboard — faithful to stitch/candidate_dashboard design.
 * Surface hierarchy: background → surface-container-low (nav) → surface-container (cards)
 * No divider lines between sections — tonal shift defines boundaries.
 */
export default function CandidateDashboardPage() {
  const [activeTab, setActiveTab] = useState<'applications' | 'matches'>('applications');

  // Mock data — replace with React Query hooks
  const stats = [
    { label: 'Applications', value: '12', icon: 'send', delta: '+3 this week' },
    { label: 'Interviews', value: '3',  icon: 'video_chat', delta: '2 upcoming' },
    { label: 'Match Score', value: '87%', icon: 'auto_awesome', delta: 'Top 15%', highlight: true },
    { label: 'Profile Views', value: '48', icon: 'visibility', delta: '+12 this week' },
  ];

  const applications = [
    { id: '1', company: 'Stripe', role: 'Senior Frontend Engineer', appliedAt: '2d ago', status: 'screening' as const, matchScore: 91 },
    { id: '2', company: 'Vercel', role: 'Staff Engineer', appliedAt: '5d ago', status: 'interview' as const, matchScore: 86 },
    { id: '3', company: 'Linear', role: 'Product Engineer', appliedAt: '1w ago', status: 'applied' as const, matchScore: 79 },
    { id: '4', company: 'Figma', role: 'Senior Fullstack', appliedAt: '2w ago', status: 'rejected' as const, matchScore: 65 },
  ];

  const aiMatches = [
    { id: 'j1', company: 'Anthropic', role: 'ML Engineer', matchScore: 94, mode: 'Remote', salaryRange: '$180k–$240k', skills: ['Python', 'PyTorch', 'LLMs'] },
    { id: 'j2', company: 'Notion', role: 'Senior SWE', matchScore: 88, mode: 'Hybrid', salaryRange: '$160k–$200k', skills: ['TypeScript', 'React', 'Node.js'] },
    { id: 'j3', company: 'Retool', role: 'Platform Engineer', matchScore: 82, mode: 'Remote', salaryRange: '$140k–$180k', skills: ['Go', 'Kubernetes', 'PostgreSQL'] },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <CandidateSideNav />

      {/* Main content */}
      <main className="flex-1 ml-64 overflow-y-auto no-scrollbar">
        <div className="p-8 max-w-6xl">

          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-on-surface">
                Good morning, Alex 👋
              </h1>
              <p className="text-sm text-outline mt-1">
                You have <span className="text-primary font-medium">2 interviews</span> this week
                and <span className="text-tertiary font-medium">3 new AI matches</span>.
              </p>
            </div>
            <Link
              href="/jobs"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-medium rounded hover:brightness-110 transition-all"
            >
              <span className="material-symbols-outlined text-lg">search</span>
              Browse Jobs
            </Link>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            {stats.map((s) => (
              <StatsCard key={s.label} {...s} />
            ))}
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-3 gap-6">

            {/* Applications & Matches — 2 cols */}
            <div className="col-span-2 space-y-6">

              {/* Tab switcher */}
              <div className="flex gap-1 bg-surface-container-low p-1 rounded-lg w-fit">
                {(['applications', 'matches'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-1.5 text-sm font-medium rounded transition-all capitalize ${
                      activeTab === tab
                        ? 'bg-surface-container text-on-surface shadow-sm'
                        : 'text-outline hover:text-on-surface-variant'
                    }`}
                  >
                    {tab === 'matches' ? '✦ AI Matches' : tab}
                  </button>
                ))}
              </div>

              {activeTab === 'applications' ? (
                <div className="bg-surface-container rounded-lg overflow-hidden">
                  <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-on-surface">Recent Applications</h2>
                    <Link href="/applications" className="text-xs text-primary hover:underline">
                      View all →
                    </Link>
                  </div>
                  <div className="divide-y divide-outline-variant/10">
                    {applications.map((app) => (
                      <ApplicationRow key={app.id} {...app} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {aiMatches.map((match) => (
                    <AIMatchCard key={match.id} {...match} />
                  ))}
                </div>
              )}
            </div>

            {/* Right sidebar — profile completeness + upcoming */}
            <div className="space-y-4">
              {/* Profile strength */}
              <div className="bg-surface-container rounded-lg p-5">
                <h3 className="text-sm font-semibold text-on-surface mb-3">Profile Strength</h3>
                <div className="flex items-center gap-3 mb-4">
                  <div className="relative w-14 h-14">
                    <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r="24" fill="none" stroke="#1f2021" strokeWidth="5" />
                      <circle cx="28" cy="28" r="24" fill="none" stroke="#638aff" strokeWidth="5"
                        strokeDasharray={`${2 * Math.PI * 24 * 0.78} ${2 * Math.PI * 24}`}
                        strokeLinecap="round" />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold text-primary">78%</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-on-surface">Good</p>
                    <p className="text-xs text-outline">3 items missing</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {[
                    { label: 'Add portfolio link', done: false },
                    { label: 'Upload resume', done: true },
                    { label: 'Set availability', done: false },
                    { label: 'Add LinkedIn', done: true },
                    { label: 'Expected salary', done: false },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-xs">
                      <span className={`material-symbols-outlined text-sm ${item.done ? 'text-[#4ade80]' : 'text-outline'}`}>
                        {item.done ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <span className={item.done ? 'text-outline line-through' : 'text-on-surface-variant'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>

                <Link
                  href="/profile"
                  className="mt-4 w-full flex items-center justify-center gap-2 py-2 text-xs font-medium bg-surface-container-high text-on-surface rounded hover:bg-surface-container-highest transition-colors"
                >
                  Complete Profile
                </Link>
              </div>

              {/* Upcoming interviews */}
              <div className="bg-surface-container rounded-lg p-5">
                <h3 className="text-sm font-semibold text-on-surface mb-3">Upcoming</h3>
                <div className="space-y-3">
                  {[
                    { company: 'Stripe', type: 'Technical', date: 'Thu, Mar 26', time: '10:00 AM' },
                    { company: 'Vercel', type: 'Culture Fit', date: 'Mon, Mar 30', time: '2:00 PM' },
                  ].map((interview) => (
                    <div key={interview.company} className="flex items-start gap-3 p-3 bg-surface-container-high rounded">
                      <div className="w-8 h-8 rounded bg-primary-container/30 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-primary text-sm">video_chat</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-on-surface">{interview.company}</p>
                        <p className="text-xs text-outline">{interview.type} Interview</p>
                        <p className="text-xs font-mono text-tertiary mt-1">
                          {interview.date} · {interview.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
