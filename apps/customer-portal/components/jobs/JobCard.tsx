'use client';

import { MatchScoreChip } from '@hireos/ui';

interface JobCardProps {
  id:               string;
  title:            string;
  company:          string;
  location:         string;
  type:             string;
  mode:             string;
  salaryMin:        number;
  salaryMax:        number;
  skills:           string[];
  postedAt:         string;
  applicationCount: number;
  matchScore?:      number;
  isSelected:       boolean;
  onClick:          () => void;
}

/**
 * JobCard — tonal row in the jobs list.
 * On hover: surface-container-highest + 2px primary left accent (from design system).
 * On selected: same styling, maintained.
 */
export function JobCard({
  title, company, location, mode, salaryMin, salaryMax,
  skills, postedAt, applicationCount, matchScore, isSelected, onClick,
}: JobCardProps) {
  const salaryStr = salaryMin
    ? `$${Math.round(salaryMin / 1000)}k–$${Math.round(salaryMax / 1000)}k`
    : null;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-5 py-4 transition-all duration-150 group relative
        ${isSelected
          ? 'bg-surface-container-highest border-l-2 border-primary ml-0'
          : 'hover:bg-surface-container-highest border-l-2 border-transparent hover:border-primary/60'
        }`}
    >
      {/* Company + match score */}
      <div className="flex items-start justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-surface-container-highest flex items-center justify-center text-xs font-bold text-on-surface-variant flex-shrink-0">
            {company.charAt(0)}
          </div>
          <span className="text-xs text-outline">{company}</span>
        </div>
        {matchScore != null && (
          <MatchScoreChip score={matchScore} size="sm" />
        )}
      </div>

      {/* Job title */}
      <h3 className={`text-sm font-semibold mb-2 ${isSelected ? 'text-primary' : 'text-on-surface group-hover:text-primary transition-colors'}`}>
        {title}
      </h3>

      {/* Meta */}
      <div className="flex items-center gap-3 text-xs text-outline mb-3">
        <span className="flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">location_on</span>
          {location}
        </span>
        <span className="flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">computer</span>
          {mode.replace('_', '-').toLowerCase()}
        </span>
        {salaryStr && (
          <span className="font-mono text-tertiary">{salaryStr}</span>
        )}
      </div>

      {/* Skills */}
      <div className="flex flex-wrap gap-1.5">
        {skills.slice(0, 3).map((skill) => (
          <span key={skill} className="px-2 py-0.5 bg-surface-container text-on-surface-variant text-[10px] font-mono rounded border border-outline-variant/15">
            {skill}
          </span>
        ))}
        {skills.length > 3 && (
          <span className="px-2 py-0.5 text-[10px] font-mono text-outline">+{skills.length - 3}</span>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-3">
        <span className="text-[10px] font-mono text-outline">{postedAt}</span>
        <span className="text-[10px] text-outline">{applicationCount} applied</span>
      </div>
    </button>
  );
}
