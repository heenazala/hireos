'use client';

import { useState } from 'react';
import { MatchScoreChip, StatusBadge, AIInsightToast } from '@hireos/ui';

/**
 * CandidateProfileCard — implements stitch/candidate_profile_card.
 * Shows parsed resume, AI match breakdown, action controls.
 * Used as a slide-over panel from the candidates list.
 */
export function CandidateProfileCard({
  candidate,
  onClose,
  onStatusChange,
}: {
  candidate: any;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<'overview' | 'match' | 'tests'>('overview');

  // Mock data
  const c = candidate || {
    id: '1', name: 'Sarah Lin', headline: 'Senior Frontend Engineer · 7 years',
    location: 'San Francisco, CA', matchScore: 94, status: 'screening',
    email: 'sarah@example.com', linkedinUrl: 'linkedin.com/in/sarah',
    skills: ['React', 'TypeScript', 'GraphQL', 'Node.js', 'AWS', 'PostgreSQL'],
    experience: [
      { title: 'Senior SWE', company: 'Stripe', period: '2021 – Present', current: true },
      { title: 'SWE II', company: 'Vercel', period: '2019 – 2021', current: false },
    ],
    education: [{ degree: 'BSc CS', institution: 'Stanford University', year: 2018 }],
    totalExp: 7,
    aiMatch: {
      score: 94,
      confidence: 0.96,
      breakdown: { skills: 96, experience: 92, education: 88, keywords: 98 },
      strengths: ['Deep TypeScript expertise', 'Production systems at scale', 'Open source contributions'],
      gaps: ['No Rust experience', 'Limited mobile development'],
      recommendation: 'Exceptional fit. Strong recommendation to fast-track to technical interview.',
    },
  };

  const statusFlow = ['applied', 'screening', 'shortlisted', 'interview', 'offer', 'hired'];
  const currentIdx = statusFlow.indexOf(c.status);

  return (
    <div className="h-full flex flex-col bg-surface-container overflow-y-auto no-scrollbar">

      {/* Header */}
      <div className="p-5 flex items-start gap-4 border-b border-outline-variant/10">
        <div className="w-12 h-12 rounded-lg bg-primary-container flex items-center justify-center text-on-primary text-xl font-bold flex-shrink-0">
          {c.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-on-surface">{c.name}</h2>
              <p className="text-sm text-outline mt-0.5">{c.headline}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="flex items-center gap-1 text-xs text-outline">
                  <span className="material-symbols-outlined text-xs">location_on</span>
                  {c.location}
                </span>
                <a href={`mailto:${c.email}`} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  <span className="material-symbols-outlined text-xs">mail</span>
                  {c.email}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MatchScoreChip score={c.matchScore} size="md" showLabel />
              <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Status pipeline */}
      <div className="px-5 py-3 border-b border-outline-variant/10">
        <div className="flex items-center gap-1">
          {statusFlow.slice(0, -1).map((status, i) => (
            <div key={status} className="flex items-center flex-1">
              <button
                onClick={() => onStatusChange(c.id, status)}
                className={`flex-1 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded transition-all text-center
                  ${i <= currentIdx
                    ? 'bg-primary/20 text-primary'
                    : 'bg-surface-container-high text-outline hover:bg-surface-container-highest hover:text-on-surface-variant'
                  }`}
              >
                {status}
              </button>
              {i < statusFlow.length - 2 && (
                <span className="material-symbols-outlined text-xs text-outline mx-0.5">chevron_right</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="px-5 pt-3 flex gap-1 bg-surface-container-low">
        {(['overview', 'match', 'tests'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-t capitalize transition-all
              ${activeTab === tab
                ? 'bg-surface-container text-on-surface'
                : 'text-outline hover:text-on-surface-variant'
              }`}
          >
            {tab === 'match' ? '✦ AI Match' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 p-5">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Skills */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-2">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {c.skills.map((skill: string) => (
                  <span key={skill} className="px-2.5 py-1 bg-surface-container-highest text-on-surface-variant text-xs font-mono rounded border border-outline-variant/15">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Experience */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-2">Experience</h3>
              <div className="space-y-3">
                {c.experience.map((exp: any) => (
                  <div key={exp.company} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded bg-surface-container-highest flex items-center justify-center text-xs font-bold text-on-surface-variant flex-shrink-0 mt-0.5">
                      {exp.company.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-on-surface">{exp.title}</p>
                        {exp.current && <span className="text-[10px] font-mono text-[#4ade80]">Current</span>}
                      </div>
                      <p className="text-xs text-outline">{exp.company} · {exp.period}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-2">Education</h3>
              {c.education.map((edu: any) => (
                <div key={edu.institution} className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-outline">school</span>
                  <div>
                    <p className="text-sm font-medium text-on-surface">{edu.degree}</p>
                    <p className="text-xs text-outline">{edu.institution} · {edu.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'match' && (
          <div className="space-y-4">
            {/* Score donut */}
            <div className="flex items-center gap-5 p-4 bg-surface-container-low rounded-lg">
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#1f2021" strokeWidth="7" />
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#638aff" strokeWidth="7"
                    strokeDasharray={`${2 * Math.PI * 32 * (c.aiMatch.score / 100)} ${2 * Math.PI * 32}`}
                    strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-mono font-bold text-primary">{c.aiMatch.score}%</span>
                  <span className="text-[8px] text-outline font-mono">MATCH</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-on-surface mb-1">AI Confidence: {Math.round(c.aiMatch.confidence * 100)}%</p>
                <p className="text-xs text-outline">Based on {Object.keys(c.aiMatch.breakdown).length} dimensions</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2">
                  {Object.entries(c.aiMatch.breakdown).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-1.5">
                      <div className="w-12 h-1 bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${val as number}%` }} />
                      </div>
                      <span className="text-[10px] font-mono text-outline capitalize">{key} {val as number}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Strengths */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-2">Strengths</h3>
              <div className="space-y-1.5">
                {c.aiMatch.strengths.map((s: string) => (
                  <div key={s} className="flex items-start gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[#4ade80] text-sm mt-0.5">check_circle</span>
                    {s}
                  </div>
                ))}
              </div>
            </div>

            {/* Gaps */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-2">Gaps</h3>
              <div className="space-y-1.5">
                {c.aiMatch.gaps.map((g: string) => (
                  <div key={g} className="flex items-start gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-tertiary text-sm mt-0.5">warning</span>
                    {g}
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendation */}
            <AIInsightToast>
              <p className="text-sm font-medium mb-0.5">AI Recommendation</p>
              <p className="text-xs opacity-85">{c.aiMatch.recommendation}</p>
            </AIInsightToast>
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="text-sm text-outline text-center py-12">
            <span className="material-symbols-outlined text-3xl block mb-2">quiz</span>
            No coding tests assigned yet
            <br />
            <button className="mt-4 px-4 py-2 bg-surface-container-high text-on-surface-variant text-xs rounded hover:bg-surface-container-highest transition-colors">
              Assign Test
            </button>
          </div>
        )}
      </div>

      {/* Action bar */}
      <div className="p-4 border-t border-outline-variant/10 flex gap-2">
        <button
          onClick={() => onStatusChange(c.id, 'interview')}
          className="flex-1 py-2 bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-semibold rounded hover:brightness-110 transition-all"
        >
          Schedule Interview
        </button>
        <button
          onClick={() => onStatusChange(c.id, 'rejected')}
          className="px-3 py-2 bg-error-container/30 text-error text-xs font-medium rounded hover:bg-error-container/50 transition-colors"
        >
          Reject
        </button>
        <button className="px-3 py-2 bg-surface-container-high text-on-surface-variant text-xs font-medium rounded hover:bg-surface-container-highest transition-colors">
          <span className="material-symbols-outlined text-sm">mail</span>
        </button>
      </div>
    </div>
  );
}
