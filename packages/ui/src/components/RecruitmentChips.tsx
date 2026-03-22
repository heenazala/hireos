'use client';

import * as React from 'react';
import { cn } from '../utils';

/**
 * MatchScoreChip — "The Match-Score Intel Moment"
 * Uses tertiary-container bg with mono-spaced text for AI scores.
 * Score thresholds: 80+ = excellent (green glow), 60-79 = good, <60 = low.
 */
interface MatchScoreChipProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function MatchScoreChip({ score, size = 'md', showLabel = false, className }: MatchScoreChipProps) {
  const tier = score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'low';

  const tierStyles = {
    excellent: 'bg-tertiary-container/40 text-tertiary border-tertiary-container/30 shadow-[0_0_8px_rgba(246,188,117,0.2)]',
    good:      'bg-primary-container/20 text-primary border-primary-container/30',
    low:       'bg-surface-container-high text-on-surface-variant border-outline-variant/20',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-1.5 py-0.5',
    md: 'text-xs px-2 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono rounded border',
        tierStyles[tier],
        sizeStyles[size],
        className
      )}
    >
      <span>{score}%</span>
      {showLabel && (
        <span className="uppercase tracking-wider text-[0.6rem] opacity-70">
          {tier === 'excellent' ? 'Match' : tier === 'good' ? 'Partial' : 'Low'}
        </span>
      )}
    </span>
  );
}

/**
 * StatusBadge — application/job status indicator
 */
type StatusType =
  | 'active' | 'draft' | 'closed' | 'paused'           // job statuses
  | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'hired'  // application
  | 'pending' | 'approved' | 'suspended'                 // account
  | 'running' | 'idle' | 'error';                        // agent/system

const statusConfig: Record<StatusType, { label: string; classes: string }> = {
  active:    { label: 'Active',    classes: 'bg-[#1a3a2a] text-[#4ade80] border-[#4ade80]/20' },
  draft:     { label: 'Draft',     classes: 'bg-surface-container-high text-on-surface-variant border-outline-variant/20' },
  closed:    { label: 'Closed',    classes: 'bg-surface-container text-outline border-outline-variant/10' },
  paused:    { label: 'Paused',    classes: 'bg-tertiary-container/30 text-tertiary border-tertiary-container/20' },
  applied:   { label: 'Applied',   classes: 'bg-primary-container/20 text-primary border-primary-container/30' },
  screening: { label: 'Screening', classes: 'bg-tertiary-container/30 text-tertiary border-tertiary-container/20' },
  interview: { label: 'Interview', classes: 'bg-[#1a2a3a] text-[#60a5fa] border-[#60a5fa]/20' },
  offer:     { label: 'Offer',     classes: 'bg-[#1a3a2a] text-[#4ade80] border-[#4ade80]/20' },
  rejected:  { label: 'Rejected',  classes: 'bg-error-container/30 text-error border-error/20' },
  hired:     { label: 'Hired',     classes: 'bg-[#1a3a2a] text-[#4ade80] border-[#4ade80]/30 font-semibold' },
  pending:   { label: 'Pending',   classes: 'bg-tertiary-container/30 text-tertiary border-tertiary-container/20' },
  approved:  { label: 'Approved',  classes: 'bg-[#1a3a2a] text-[#4ade80] border-[#4ade80]/20' },
  suspended: { label: 'Suspended', classes: 'bg-error-container/30 text-error border-error/20' },
  running:   { label: 'Running',   classes: 'bg-[#1a3a2a] text-[#4ade80] border-[#4ade80]/20' },
  idle:      { label: 'Idle',      classes: 'bg-surface-container-high text-on-surface-variant border-outline-variant/20' },
  error:     { label: 'Error',     classes: 'bg-error-container/30 text-error border-error/20' },
};

interface StatusBadgeProps {
  status: StatusType;
  dot?: boolean;
  className?: string;
}

export function StatusBadge({ status, dot = true, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.draft;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[10px] font-mono font-medium uppercase tracking-widest px-2 py-0.5 rounded border',
        config.classes,
        className
      )}
    >
      {dot && <span className="w-1 h-1 rounded-full bg-current" />}
      {config.label}
    </span>
  );
}

/**
 * AIInsightToast — glassmorphic badge for AI-generated suggestions
 */
interface AIInsightToastProps {
  children: React.ReactNode;
  className?: string;
}

export function AIInsightToast({ children, className }: AIInsightToastProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 p-3 rounded-lg',
        'bg-secondary-container/40 backdrop-blur-[12px]',
        'border border-secondary/20',
        'text-on-secondary-container text-sm',
        className
      )}
    >
      <span className="material-symbols-outlined text-sm text-tertiary mt-0.5">auto_awesome</span>
      <div>{children}</div>
    </div>
  );
}
