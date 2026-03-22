'use client';

import { useState } from 'react';
import { CompanySideNav } from '@/components/layout/CompanySideNav';
import { MatchScoreChip } from '@hireos/ui';

type Stage = 'applied' | 'screening' | 'shortlisted' | 'interview' | 'technical_test' | 'offer' | 'hired' | 'rejected';

interface Candidate {
  id:         string;
  name:       string;
  role:       string;
  company:    string;
  matchScore: number;
  stage:      Stage;
  updatedAt:  string;
  avatar?:    string;
}

const STAGES: { key: Stage; label: string; color: string }[] = [
  { key: 'applied',        label: 'Applied',       color: 'border-outline-variant/20' },
  { key: 'screening',      label: 'Screening',      color: 'border-primary/30' },
  { key: 'shortlisted',    label: 'Shortlisted',    color: 'border-[#60a5fa]/30' },
  { key: 'interview',      label: 'Interview',      color: 'border-tertiary/30' },
  { key: 'technical_test', label: 'Tech Test',      color: 'border-secondary/30' },
  { key: 'offer',          label: 'Offer',          color: 'border-[#4ade80]/30' },
  { key: 'hired',          label: 'Hired',          color: 'border-[#4ade80]/50' },
];

const MOCK_CANDIDATES: Candidate[] = [
  { id: '1', name: 'Sarah Lin',     role: 'Sr. Frontend Eng.', company: 'Ex-Stripe',   matchScore: 94, stage: 'interview',      updatedAt: '2h ago' },
  { id: '2', name: 'Marcus Webb',   role: 'Staff Engineer',    company: 'Ex-Google',   matchScore: 88, stage: 'shortlisted',    updatedAt: '4h ago' },
  { id: '3', name: 'Priya Patel',   role: 'ML Engineer',       company: 'Ex-OpenAI',   matchScore: 92, stage: 'technical_test', updatedAt: '1d ago' },
  { id: '4', name: 'James Ko',      role: 'Backend Engineer',  company: 'Ex-Airbnb',   matchScore: 76, stage: 'applied',        updatedAt: '1d ago' },
  { id: '5', name: 'Aisha Okonkwo', role: 'Product Designer',  company: 'Ex-Figma',    matchScore: 85, stage: 'screening',      updatedAt: '2d ago' },
  { id: '6', name: 'Leon Schmidt',  role: 'Platform Eng.',     company: 'Ex-Vercel',   matchScore: 79, stage: 'applied',        updatedAt: '3d ago' },
  { id: '7', name: 'Mei Chen',      role: 'DevOps Engineer',   company: 'Ex-CF',       matchScore: 83, stage: 'interview',      updatedAt: '4d ago' },
  { id: '8', name: 'David Adeyemi', role: 'Full Stack Eng.',   company: 'Ex-Notion',   matchScore: 71, stage: 'offer',          updatedAt: '1w ago' },
  { id: '9', name: 'Yuki Tanaka',   role: 'ML Engineer',       company: 'Ex-Reka',     matchScore: 89, stage: 'shortlisted',    updatedAt: '5d ago' },
];

/**
 * Pipeline page — Kanban view of all candidates across hiring stages.
 * Drag-and-drop would be added with @dnd-kit in production.
 * For now: click a card to see detail, click move buttons to change stage.
 */
export default function PipelinePage() {
  const [candidates, setCandidates] = useState<Candidate[]>(MOCK_CANDIDATES);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const moveCandidate = (id: string, newStage: Stage) => {
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, stage: newStage } : c));
    setSelectedId(null);
  };

  const selectedCandidate = candidates.find(c => c.id === selectedId);

  const columnCount = (stage: Stage) => candidates.filter(c => c.stage === stage).length;
  const totalActive = candidates.filter(c => c.stage !== 'hired' && c.stage !== 'rejected').length;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <CompanySideNav />

      <main className="flex-1 ml-64 flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/10 flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-lg font-bold text-on-surface">Hiring Pipeline</h1>
            <p className="text-xs font-mono text-outline mt-0.5">
              {totalActive} active candidates · {columnCount('hired')} hired
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-outline">Filter by job:</span>
            <select className="bg-surface-container text-sm text-on-surface rounded px-3 py-1.5 outline-none border border-outline-variant/15">
              <option>All jobs</option>
              <option>Senior Frontend Engineer</option>
              <option>ML Engineer</option>
              <option>Platform Engineer</option>
            </select>
          </div>
        </div>

        {/* Kanban board */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-0 h-full min-w-max">
            {STAGES.map(({ key: stage, label, color }) => {
              const stageCandidates = candidates.filter(c => c.stage === stage);
              return (
                <div
                  key={stage}
                  className={`w-[220px] flex-shrink-0 flex flex-col border-r border-outline-variant/10 ${
                    stage === 'hired' ? 'bg-[#0a1a0a]' : ''
                  }`}
                >
                  {/* Column header */}
                  <div className={`px-4 py-3 border-b-2 ${color} bg-surface-container-low flex items-center justify-between flex-shrink-0`}>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
                      {label}
                    </span>
                    <span className="text-[10px] font-mono bg-surface-container-high text-on-surface-variant px-1.5 py-0.5 rounded">
                      {stageCandidates.length}
                    </span>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
                    {stageCandidates.map(candidate => (
                      <div
                        key={candidate.id}
                        onClick={() => setSelectedId(selectedId === candidate.id ? null : candidate.id)}
                        className={`p-3 rounded-lg cursor-pointer transition-all ${
                          selectedId === candidate.id
                            ? 'bg-surface-container-highest border border-primary/30 shadow-glow'
                            : 'bg-surface-container border border-outline-variant/10 hover:border-outline-variant/25 hover:bg-surface-container-high'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="w-7 h-7 rounded-full bg-primary-container/30 flex items-center justify-center text-primary text-xs font-bold border border-primary/20 flex-shrink-0">
                            {candidate.name.charAt(0)}
                          </div>
                          <MatchScoreChip score={candidate.matchScore} size="sm" />
                        </div>
                        <p className="text-xs font-semibold text-on-surface mb-0.5 leading-tight">
                          {candidate.name}
                        </p>
                        <p className="text-[9px] font-mono text-outline truncate">{candidate.role}</p>
                        <p className="text-[9px] font-mono text-outline/60 mt-1">{candidate.updatedAt}</p>
                      </div>
                    ))}

                    {stageCandidates.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-20 text-outline">
                        <span className="material-symbols-outlined text-2xl">inbox</span>
                        <p className="text-[9px] font-mono mt-1">Empty</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Candidate action drawer */}
      {selectedCandidate && (
        <div className="fixed right-0 top-0 bottom-0 w-72 bg-surface-container shadow-xl border-l border-outline-variant/10 z-40 overflow-y-auto no-scrollbar animate-slide-right">
          <div className="p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-bold text-on-surface">Quick Actions</h2>
              <button
                onClick={() => setSelectedId(null)}
                className="text-outline hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Candidate info */}
            <div className="flex items-center gap-3 p-3 bg-surface-container-low rounded-lg mb-5">
              <div className="w-10 h-10 rounded-full bg-primary-container/30 flex items-center justify-center text-primary font-bold border border-primary/20">
                {selectedCandidate.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface">{selectedCandidate.name}</p>
                <p className="text-[10px] font-mono text-outline">{selectedCandidate.role}</p>
              </div>
            </div>

            <MatchScoreChip score={selectedCandidate.matchScore} size="md" showLabel />

            {/* Move stage */}
            <div className="mt-5">
              <p className="text-[10px] font-mono uppercase tracking-widest text-outline mb-3">Move to Stage</p>
              <div className="space-y-1.5">
                {STAGES.filter(s => s.key !== selectedCandidate.stage).map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => moveCandidate(selectedCandidate.id, key)}
                    className="w-full text-left px-3 py-2 text-xs text-on-surface-variant hover:bg-surface-container-high rounded transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm text-outline">arrow_forward</span>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 space-y-2">
              <button className="w-full py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-semibold rounded hover:brightness-110 transition-all flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-sm">video_chat</span>
                Schedule Interview
              </button>
              <button className="w-full py-2 bg-surface-container-high text-on-surface-variant text-xs font-medium rounded hover:bg-surface-container-highest transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-sm">open_in_full</span>
                View Full Profile
              </button>
              <button
                onClick={() => moveCandidate(selectedCandidate.id, 'rejected')}
                className="w-full py-2 bg-error-container/20 text-error text-xs font-medium rounded hover:bg-error-container/40 transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">cancel</span>
                Reject Candidate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
