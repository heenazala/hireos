'use client';

/**
 * Dashboard small components — all used in the candidate dashboard page.
 * StatsCard:      KPI metric card with icon, delta, optional highlight
 * ApplicationRow: Single row in the applications table
 * AIMatchCard:    AI-recommended job card with match score and skills
 */

import Link from 'next/link';
import { MatchScoreChip, StatusBadge } from '@hireos/ui';

// ════════════════════════════════
// StatsCard
// ════════════════════════════════

interface StatsCardProps {
  label:     string;
  value:     string;
  icon:      string;
  delta?:    string;
  highlight?: boolean;
}

export function StatsCard({ label, value, icon, delta, highlight }: StatsCardProps) {
  return (
    <div
      className={`rounded-lg p-4 transition-all ${
        highlight
          ? 'bg-primary/10 border border-primary/20 shadow-glow'
          : 'bg-surface-container border border-outline-variant/10 hover:border-outline-variant/20'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
          {label}
        </span>
        <span
          className={`material-symbols-outlined text-lg ${
            highlight ? 'text-primary' : 'text-outline'
          }`}
        >
          {icon}
        </span>
      </div>
      <div
        className={`text-2xl font-bold font-mono mb-1 ${
          highlight ? 'text-primary' : 'text-on-surface'
        }`}
      >
        {value}
      </div>
      {delta && (
        <p className="text-[10px] text-outline">{delta}</p>
      )}
    </div>
  );
}

// ════════════════════════════════
// ApplicationRow
// ════════════════════════════════

type AppStatus =
  | 'applied' | 'screening' | 'shortlisted' | 'interview'
  | 'technical_test' | 'offer' | 'hired' | 'rejected' | 'withdrawn';

interface ApplicationRowProps {
  id:          string;
  company:     string;
  role:        string;
  appliedAt:   string;
  status:      AppStatus;
  matchScore?: number;
}

export function ApplicationRow({
  id, company, role, appliedAt, status, matchScore,
}: ApplicationRowProps) {
  const statusColors: Record<string, string> = {
    applied:        'text-outline bg-surface-container-high',
    screening:      'text-primary bg-primary/10',
    shortlisted:    'text-[#60a5fa] bg-[#1a2a3a]',
    interview:      'text-tertiary bg-tertiary-container/20',
    technical_test: 'text-secondary bg-secondary-container/20',
    offer:          'text-[#4ade80] bg-[#1a3a2a]',
    hired:          'text-[#4ade80] bg-[#1a3a2a] font-semibold',
    rejected:       'text-error bg-error-container/20',
    withdrawn:      'text-outline bg-surface-container-high line-through',
  };

  return (
    <Link
      href={`/applications/${id}`}
      className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-container-highest transition-colors group border-l-2 border-transparent hover:border-primary"
    >
      {/* Company avatar */}
      <div className="w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center text-xs font-bold text-on-surface-variant flex-shrink-0">
        {company.charAt(0)}
      </div>

      {/* Job info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-on-surface truncate group-hover:text-primary transition-colors">
          {role}
        </p>
        <p className="text-[10px] font-mono text-outline">{company}</p>
      </div>

      {/* Status */}
      <span
        className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded ${
          statusColors[status] || statusColors.applied
        }`}
      >
        {status.replace('_', ' ')}
      </span>

      {/* Match score */}
      {matchScore != null && <MatchScoreChip score={matchScore} size="sm" />}

      {/* Time */}
      <span className="text-[10px] font-mono text-outline flex-shrink-0">{appliedAt}</span>

      <span className="material-symbols-outlined text-outline text-lg group-hover:text-primary transition-colors">
        chevron_right
      </span>
    </Link>
  );
}

// ════════════════════════════════
// AIMatchCard
// ════════════════════════════════

interface AIMatchCardProps {
  id:          string;
  company:     string;
  role:        string;
  matchScore:  number;
  mode:        string;
  salaryRange: string;
  skills:      string[];
}

export function AIMatchCard({
  id, company, role, matchScore, mode, salaryRange, skills,
}: AIMatchCardProps) {
  const isExcellent = matchScore >= 85;

  return (
    <div
      className={`p-4 rounded-lg border transition-all group cursor-pointer ${
        isExcellent
          ? 'bg-primary/5 border-primary/20 hover:bg-primary/10 hover:border-primary/40'
          : 'bg-surface-container border-outline-variant/10 hover:border-outline-variant/20 hover:bg-surface-container-high'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface-container-highest flex items-center justify-center text-sm font-bold text-on-surface-variant flex-shrink-0">
            {company.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">
              {role}
            </p>
            <p className="text-[10px] font-mono text-outline">{company}</p>
          </div>
        </div>
        <MatchScoreChip score={matchScore} size="md" showLabel />
      </div>

      {/* Meta */}
      <div className="flex items-center gap-4 text-[10px] font-mono text-outline mb-3">
        <span className="flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">computer</span>
          {mode}
        </span>
        <span className="text-tertiary">{salaryRange}</span>
      </div>

      {/* Skills */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {skills.slice(0, 4).map(skill => (
          <span
            key={skill}
            className="px-2 py-0.5 text-[9px] font-mono bg-surface-container text-on-surface-variant rounded border border-outline-variant/15"
          >
            {skill}
          </span>
        ))}
      </div>

      {/* AI insight */}
      {isExcellent && (
        <div className="flex items-center gap-1.5 text-[10px] text-tertiary">
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
          AI recommends this role for your profile
        </div>
      )}

      {/* CTA */}
      <div className="flex gap-2 mt-3">
        <Link
          href={`/jobs/${id}`}
          className="flex-1 py-2 text-xs font-medium text-center bg-gradient-to-br from-primary to-primary-container text-on-primary rounded hover:brightness-110 transition-all"
        >
          View Job
        </Link>
        <Link
          href={`/jobs/${id}/apply`}
          className="px-4 py-2 text-xs font-medium bg-surface-container-high text-on-surface-variant rounded hover:bg-surface-container-highest transition-colors border border-outline-variant/15"
        >
          Apply
        </Link>
      </div>
    </div>
  );
}
