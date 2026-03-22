'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MatchScoreChip, AIInsightToast } from '@hireos/ui';
import { useApplyToJob } from '@hireos/utils';

interface Job {
  id:               string;
  title:            string;
  company:          string;
  location:         string;
  type:             string;
  mode:             string;
  salaryMin?:       number;
  salaryMax?:       number;
  skills:           string[];
  postedAt:         string;
  applicationCount: number;
  matchScore?:      number;
  description?:     string;
  requirements?:    string[];
}

interface JobDetailProps {
  job:     Job;
  onClose: () => void;
}

/**
 * JobDetail — slide-in panel shown alongside the jobs list.
 * Displays full JD, skills, match breakdown, and apply CTA.
 * Follows the "No-Line Rule": sections separated by tonal shift only.
 */
export function JobDetail({ job, onClose }: JobDetailProps) {
  const [activeTab,    setActiveTab]    = useState<'overview' | 'requirements' | 'match'>('overview');
  const [coverLetter,  setCoverLetter]  = useState('');
  const [showApply,    setShowApply]    = useState(false);
  const [applied,      setApplied]      = useState(false);

  const applyMutation = useApplyToJob();

  const salaryStr = job.salaryMin
    ? `$${Math.round(job.salaryMin / 1000)}k – $${Math.round((job.salaryMax ?? job.salaryMin) / 1000)}k`
    : null;

  const handleApply = async () => {
    try {
      await applyMutation.mutateAsync({
        job_id:       job.id,
        cover_letter: coverLetter,
      });
      setApplied(true);
      setShowApply(false);
    } catch (err) {
      console.error('Application failed:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-container-low animate-slide-right">

      {/* Header */}
      <div className="p-5 border-b border-outline-variant/10 bg-surface-container">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center text-base font-bold text-on-surface-variant flex-shrink-0">
              {job.company.charAt(0)}
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface leading-tight">{job.title}</h2>
              <p className="text-xs text-outline">{job.company}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-outline hover:text-on-surface transition-colors flex-shrink-0"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Job meta */}
        <div className="flex items-center gap-4 text-[10px] font-mono text-outline mb-3">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">location_on</span>
            {job.location}
          </span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">computer</span>
            {job.mode.replace('_', '-').toLowerCase()}
          </span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">schedule</span>
            {job.type.replace('_', ' ').toLowerCase()}
          </span>
          {salaryStr && <span className="text-tertiary">{salaryStr}</span>}
        </div>

        {/* Match score */}
        {job.matchScore != null && (
          <div className="flex items-center gap-2 mb-3">
            <MatchScoreChip score={job.matchScore} size="md" showLabel />
            {job.matchScore >= 80 && (
              <span className="text-[10px] font-mono text-tertiary flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">auto_awesome</span>
                Strong match for your profile
              </span>
            )}
          </div>
        )}

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {job.skills.slice(0, 6).map(skill => (
            <span key={skill} className="px-2 py-0.5 bg-surface-container-highest text-on-surface-variant text-[9px] font-mono rounded border border-outline-variant/15">
              {skill}
            </span>
          ))}
          {job.skills.length > 6 && (
            <span className="text-[10px] text-outline font-mono">+{job.skills.length - 6} more</span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-outline-variant/10 bg-surface-container px-3">
        {(['overview', 'requirements', 'match'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 text-xs font-medium border-b-2 transition-all capitalize ${
              activeTab === tab
                ? 'border-primary text-primary'
                : 'border-transparent text-outline hover:text-on-surface-variant'
            }`}
          >
            {tab === 'match' ? '✦ AI Match' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-5">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {job.description ? (
              <div>
                <h3 className="text-[10px] font-mono uppercase tracking-widest text-outline mb-3">About the Role</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">{job.description}</p>
              </div>
            ) : (
              <p className="text-sm text-outline italic">Job description loading...</p>
            )}
            <div className="pt-2 border-t border-outline-variant/10 flex items-center justify-between text-[10px] font-mono text-outline">
              <span>Posted {job.postedAt}</span>
              <span>{job.applicationCount} applicants</span>
            </div>
          </div>
        )}

        {activeTab === 'requirements' && (
          <div>
            <h3 className="text-[10px] font-mono uppercase tracking-widest text-outline mb-3">Requirements</h3>
            {job.requirements && job.requirements.length > 0 ? (
              <ul className="space-y-2">
                {job.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-sm text-outline mt-0.5 flex-shrink-0">arrow_right</span>
                    {req}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-outline italic">View full job description for requirements.</p>
            )}
          </div>
        )}

        {activeTab === 'match' && job.matchScore != null && (
          <div className="space-y-4">
            {/* Score ring */}
            <div className="flex items-center gap-4 p-4 bg-surface-container rounded-lg">
              <div className="relative w-16 h-16 flex-shrink-0">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#1f2021" strokeWidth="6"/>
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#638aff" strokeWidth="6"
                    strokeDasharray={`${2 * Math.PI * 26 * (job.matchScore / 100)} ${2 * Math.PI * 26}`}
                    strokeLinecap="round"/>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-mono font-bold text-primary">{job.matchScore}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface mb-1">
                  {job.matchScore >= 85 ? 'Excellent Match' : job.matchScore >= 70 ? 'Good Match' : 'Partial Match'}
                </p>
                <p className="text-xs text-outline">Based on your profile and this job's requirements</p>
              </div>
            </div>

            <AIInsightToast>
              <p className="text-sm font-medium mb-0.5">AI Recommendation</p>
              <p className="text-xs opacity-85">
                {job.matchScore >= 85
                  ? 'Your profile is a strong match. Apply promptly — this role gets competitive quickly.'
                  : job.matchScore >= 70
                  ? 'Good alignment on core skills. A strong cover letter will help differentiate you.'
                  : 'Partial match — highlight transferable skills in your cover letter.'}
              </p>
            </AIInsightToast>
          </div>
        )}

        {activeTab === 'match' && job.matchScore == null && (
          <div className="text-center py-10 text-outline">
            <span className="material-symbols-outlined text-3xl block mb-2">auto_awesome</span>
            <p className="text-sm">Upload your resume to see your AI match score</p>
            <Link
              href="/profile/resume"
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-surface-container-high text-on-surface-variant text-xs rounded hover:bg-surface-container-highest transition-colors"
            >
              Upload Resume
            </Link>
          </div>
        )}
      </div>

      {/* Apply section */}
      <div className="p-4 border-t border-outline-variant/10 bg-surface-container">
        {applied ? (
          <div className="flex items-center justify-center gap-2 py-3 text-[#4ade80]">
            <span className="material-symbols-outlined">check_circle</span>
            <span className="text-sm font-medium">Application submitted!</span>
          </div>
        ) : showApply ? (
          <div className="space-y-3">
            <textarea
              value={coverLetter}
              onChange={e => setCoverLetter(e.target.value)}
              placeholder="Add a cover letter (optional)..."
              rows={4}
              className="w-full bg-surface-container-lowest rounded px-3 py-2 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={handleApply}
                disabled={applyMutation.isPending}
                className="flex-1 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all disabled:opacity-50"
              >
                {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
              </button>
              <button
                onClick={() => setShowApply(false)}
                className="px-4 py-2.5 bg-surface-container-high text-on-surface-variant text-sm rounded hover:bg-surface-container-highest transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-3">
            <button
              onClick={() => setShowApply(true)}
              className="flex-1 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all shadow-glow"
            >
              Apply Now
            </button>
            <button className="px-4 py-2.5 bg-surface-container-high text-on-surface-variant text-sm rounded hover:bg-surface-container-highest transition-colors border border-outline-variant/15">
              <span className="material-symbols-outlined text-lg">bookmark</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
