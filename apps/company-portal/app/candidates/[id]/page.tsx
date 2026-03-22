'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MatchScoreChip, StatusBadge, AIInsightToast } from '@hireos/ui';
import toast from 'react-hot-toast';
import { api } from '../../../services/api';

interface CandidateProfileProps {
  params: { id: string };
}

export default function CandidateProfilePage({ params }: CandidateProfileProps) {
  const { id } = params;
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'profile' | 'resume' | 'tests' | 'notes'>('profile');

  const { data: app, isLoading } = useQuery({
    queryKey: ['application', id],
    queryFn: () => api.get(`/applications/${id}`).then(r => r.data),
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, note }: { status: string; note?: string }) =>
      api.patch(`/applications/${id}/status`, { status, note }).then(r => r.data),
    onSuccess: () => {
      toast.success('Status updated');
      qc.invalidateQueries({ queryKey: ['application', id] });
    },
    onError: () => toast.error('Failed to update status'),
  });

  if (isLoading) return <ProfileSkeleton />;

  const candidate = app?.candidate || DEMO_CANDIDATE;
  const matchScore = app?.matchScore ?? 94;
  const status = (app?.status || 'SCREENING').toLowerCase();

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <header className="sticky top-0 z-40 bg-surface-container-low/80 backdrop-blur-sm border-b border-outline-variant/10 px-6 h-14 flex items-center gap-4">
        <button onClick={() => history.back()} className="text-outline hover:text-on-surface transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <nav className="flex items-center gap-1 text-xs text-outline">
          <a href="/candidates" className="hover:text-primary transition-colors">Candidates</a>
          <span className="mx-2">›</span>
          <span className="text-on-surface font-medium">{candidate.user?.name || candidate.name}</span>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button className="px-3 py-1.5 text-xs text-outline border border-outline-variant/20 rounded hover:border-outline-variant/40 transition-colors">
            Download CV
          </button>
          <button className="px-3 py-1.5 text-xs text-outline border border-outline-variant/20 rounded hover:border-outline-variant/40 transition-colors">
            Compare
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-3 gap-6">
        {/* Main column */}
        <div className="col-span-2 space-y-5">
          {/* Hero card */}
          <div className="bg-surface-container rounded-lg p-6">
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className="w-16 h-16 rounded-xl bg-primary-container flex items-center justify-center text-on-primary text-2xl font-bold flex-shrink-0">
                {(candidate.user?.name || candidate.name || 'A')[0]}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-on-surface tracking-tight">
                      {candidate.user?.name || candidate.name}
                    </h1>
                    <p className="text-sm text-outline mt-0.5">
                      {candidate.headline || 'Senior Software Engineer'}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-outline">
                      {candidate.location && (
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">location_on</span>
                          {candidate.location}
                        </span>
                      )}
                      {candidate.experienceYears && (
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">work_history</span>
                          {candidate.experienceYears}y exp
                        </span>
                      )}
                      {candidate.expectedSalary && (
                        <span className="font-mono">
                          ${(candidate.expectedSalary / 1000).toFixed(0)}k expected
                        </span>
                      )}
                    </div>
                  </div>
                  <MatchScoreChip score={matchScore} size="lg" showLabel />
                </div>

                {/* External links */}
                <div className="flex items-center gap-2 mt-3">
                  {candidate.linkedinUrl && (
                    <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-outline hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-sm">link</span>
                      LinkedIn
                    </a>
                  )}
                  {candidate.githubUrl && (
                    <a href={candidate.githubUrl} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-outline hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-sm">code</span>
                      GitHub
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-0 bg-surface-container rounded-lg overflow-hidden">
            {(['profile','resume','tests','notes'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-xs font-mono uppercase tracking-widest transition-colors ${
                  activeTab === tab
                    ? 'bg-surface-container-high text-primary'
                    : 'text-outline hover:text-on-surface-variant'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {activeTab === 'profile' && <ProfileTab candidate={candidate} matchScore={matchScore} app={app} />}
          {activeTab === 'resume' && <ResumeTab candidate={candidate} />}
          {activeTab === 'tests' && <TestsTab submissions={app?.testSubmissions || []} />}
          {activeTab === 'notes' && <NotesTab appId={id} />}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Action panel */}
          <div className="bg-surface-container rounded-lg p-5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Actions</h3>
            <div className="space-y-2">
              {[
                { label: 'Move to Interview', status: 'INTERVIEW', icon: 'video_chat', style: 'text-[#60a5fa]' },
                { label: 'Send Test',          status: 'TECHNICAL_TEST', icon: 'quiz', style: 'text-tertiary' },
                { label: 'Shortlist',          status: 'SHORTLISTED', icon: 'star', style: 'text-primary' },
                { label: 'Extend Offer',       status: 'OFFER', icon: 'local_offer', style: 'text-[#4ade80]' },
                { label: 'Reject',             status: 'REJECTED', icon: 'block', style: 'text-error' },
              ].map(action => (
                <button
                  key={action.status}
                  onClick={() => statusMutation.mutate({ status: action.status })}
                  disabled={statusMutation.isPending}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-on-surface bg-surface-container-high rounded border border-outline-variant/10 hover:border-outline-variant/30 transition-colors text-left"
                >
                  <span className={`material-symbols-outlined text-base ${action.style}`}>{action.icon}</span>
                  {action.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status history */}
          <div className="bg-surface-container rounded-lg p-5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Status History</h3>
            <div className="space-y-3">
              {(app?.statusHistory || DEMO_HISTORY).map((h: any, i: number) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-outline mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-on-surface">{h.toStatus || h.status}</p>
                    <p className="text-[10px] font-mono text-outline">{h.date || h.createdAt}</p>
                    {h.note && <p className="text-xs text-outline mt-0.5">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Recommendation */}
          <AIInsightToast>
            <p className="text-sm font-semibold text-on-secondary-container mb-1">AI Recommendation</p>
            <p className="text-xs">
              Strong match on technical skills. Gap in team leadership experience but high growth potential.
              Recommend proceeding to technical interview.
            </p>
          </AIInsightToast>
        </div>
      </div>
    </div>
  );
}

// ── Tab components ──

function ProfileTab({ candidate, matchScore, app }: any) {
  const matched  = app?.job?.skills?.filter((s: string) => candidate.skills?.includes(s)) || DEMO_MATCHED;
  const missing  = app?.job?.skills?.filter((s: string) => !candidate.skills?.includes(s)) || DEMO_MISSING;

  return (
    <div className="space-y-4">
      {/* Skills match */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface-container rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-mono uppercase tracking-widest text-outline">Matched Skills</h3>
            <span className="text-xs font-mono text-[#4ade80]">{matched.length}/{(matched.length + missing.length) || 8}</span>
          </div>
          <div className="space-y-2">
            {matched.map((skill: string) => (
              <div key={skill} className="flex items-center gap-2 text-sm">
                <span className="material-symbols-outlined text-sm text-[#4ade80]">check_circle</span>
                {skill}
              </div>
            ))}
          </div>
        </div>
        <div className="bg-surface-container rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-mono uppercase tracking-widest text-outline">Skill Gaps</h3>
            <span className="text-xs font-mono text-error">{missing.length}</span>
          </div>
          <div className="space-y-2">
            {missing.map((skill: string) => (
              <div key={skill} className="flex items-center gap-2 text-sm text-error">
                <span className="material-symbols-outlined text-sm">cancel</span>
                {skill}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Experience */}
      <div className="bg-surface-container rounded-lg p-5">
        <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Experience</h3>
        <div className="space-y-4">
          {(candidate.workExperiences || DEMO_EXP).map((exp: any, i: number) => (
            <div key={i} className="flex gap-3">
              <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center flex-shrink-0 text-xs font-bold text-on-surface-variant">
                {exp.company[0]}
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface">{exp.title}</p>
                <p className="text-xs text-outline">{exp.company} · {exp.startDate} – {exp.current ? 'Present' : exp.endDate}</p>
                {exp.description && <p className="text-xs text-on-surface-variant mt-1">{exp.description}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResumeTab({ candidate }: any) {
  return (
    <div className="bg-surface-container rounded-lg p-6">
      {candidate.resumeUrl ? (
        <div className="flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-5xl text-outline">description</span>
          <p className="text-sm text-on-surface">Resume on file</p>
          <a href={candidate.resumeUrl} target="_blank" rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 text-sm bg-surface-container-high text-on-surface rounded border border-outline-variant/20 hover:border-primary/40 transition-colors">
            <span className="material-symbols-outlined text-base">download</span>
            Download Resume
          </a>
        </div>
      ) : (
        <p className="text-sm text-outline text-center py-8">No resume uploaded</p>
      )}
    </div>
  );
}

function TestsTab({ submissions }: { submissions: any[] }) {
  return (
    <div className="bg-surface-container rounded-lg p-5">
      <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Test Results</h3>
      {submissions.length === 0 ? (
        <p className="text-sm text-outline">No tests assigned yet</p>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub: any) => (
            <div key={sub.id} className="flex items-center justify-between p-3 bg-surface-container-high rounded">
              <span className="text-sm text-on-surface">{sub.test?.title || 'Coding Assessment'}</span>
              {sub.score != null && (
                <span className="text-sm font-mono text-primary">{sub.score}%</span>
              )}
              <StatusBadge status={(sub.status || 'pending').toLowerCase()} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NotesTab({ appId }: { appId: string }) {
  const [note, setNote] = useState('');
  return (
    <div className="bg-surface-container rounded-lg p-5">
      <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Internal Notes</h3>
      <textarea
        value={note}
        onChange={e => setNote(e.target.value)}
        placeholder="Add a note about this candidate..."
        rows={4}
        className="w-full bg-surface-container-high border border-outline-variant/15 rounded text-sm text-on-surface placeholder:text-outline p-3 outline-none focus:border-primary/30 resize-none"
      />
      <button className="mt-2 px-4 py-2 text-xs bg-surface-container-high text-on-surface rounded border border-outline-variant/20 hover:border-outline-variant/40 transition-colors">
        Save Note
      </button>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="bg-surface-container rounded-lg p-6 h-40 shimmer" />
          <div className="bg-surface-container rounded-lg h-10 shimmer" />
          <div className="bg-surface-container rounded-lg h-64 shimmer" />
        </div>
        <div className="space-y-4">
          <div className="bg-surface-container rounded-lg h-64 shimmer" />
          <div className="bg-surface-container rounded-lg h-40 shimmer" />
        </div>
      </div>
    </div>
  );
}

// Demo data
const DEMO_CANDIDATE = {
  name: 'Marcus Thorne',
  headline: 'Senior Software Engineer · Meta',
  location: 'New York, NY',
  experienceYears: 7,
  expectedSalary: 180000,
  skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS'],
  linkedinUrl: '#',
  githubUrl: '#',
};

const DEMO_MATCHED = ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS', 'Docker'];
const DEMO_MISSING = ['Kubernetes', 'Go'];

const DEMO_EXP = [
  { title: 'Senior Software Engineer', company: 'Meta', startDate: '2021', current: true, description: 'Led migration of internal dashboard system to micro-frontend architecture.' },
  { title: 'Software Engineer', company: 'Stripe', startDate: '2019', endDate: '2021', current: false },
];

const DEMO_HISTORY = [
  { status: 'APPLIED',    date: 'Jan 10, 2025' },
  { status: 'SCREENING',  date: 'Jan 12, 2025' },
  { status: 'SHORTLISTED', date: 'Jan 14, 2025', note: 'Strong technical profile' },
];
