'use client';

import { useState } from 'react';
import { AIInsightToast } from '@hireos/ui';

type JobType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
type JobMode = 'ONSITE' | 'REMOTE' | 'HYBRID';
type Level   = 'ENTRY' | 'MID' | 'SENIOR' | 'LEAD' | 'EXECUTIVE';

/**
 * Create Job Page — faithful to stitch/job_upload_page.
 * Two-panel: left form, right AI-assistance panel.
 * AI generates full JD from minimal inputs (title + skills).
 */
export default function CreateJobPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  const [form, setForm] = useState({
    title:            '',
    type:             'FULL_TIME' as JobType,
    mode:             'REMOTE' as JobMode,
    experienceLevel:  'SENIOR' as Level,
    skills:           [] as string[],
    location:         '',
    salaryMin:        '',
    salaryMax:        '',
    currency:         'USD',
    deadline:         '',
    description:      '',
    requirements:     '',
    responsibilities: '',
    aiNotes:          '',
  });

  const update = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !form.skills.includes(trimmed)) {
      update('skills', [...form.skills, trimmed]);
    }
    setSkillInput('');
  };

  const removeSkill = (s: string) => update('skills', form.skills.filter(x => x !== s));

  const generateWithAI = async () => {
    if (!form.title) return;
    setIsGenerating(true);
    // Call POST /api/v1/jobs/generate-description
    await new Promise(r => setTimeout(r, 2000)); // simulate
    update('description',      `We're looking for a talented ${form.title} to join our growing team. You'll work on challenging problems at scale, collaborating with world-class engineers to build products that delight millions of users.\n\nThis role requires someone who thrives in fast-paced environments and takes ownership of outcomes from design to production.`);
    update('responsibilities', `• Lead development of core product features from conception to production\n• Collaborate with cross-functional teams (Product, Design, Data)\n• Mentor junior engineers and contribute to engineering culture\n• Drive architectural decisions and technical standards\n• Participate in on-call rotation and incident response`);
    update('requirements',     `• ${form.experienceLevel === 'SENIOR' ? '5+' : '3+'} years of professional software engineering experience\n• Strong proficiency in ${form.skills.slice(0, 3).join(', ')}\n• Experience with production systems at scale\n• Excellent communication and collaboration skills\n• Passion for clean, maintainable code`);
    setAiGenerated(true);
    setIsGenerating(false);
  };

  const handleSubmit = async (status: 'DRAFT' | 'ACTIVE') => {
    // POST /api/v1/jobs
    console.log({ ...form, status });
  };

  const typeOptions: { value: JobType; label: string }[] = [
    { value: 'FULL_TIME',  label: 'Full-time' },
    { value: 'PART_TIME',  label: 'Part-time' },
    { value: 'CONTRACT',   label: 'Contract' },
    { value: 'INTERNSHIP', label: 'Internship' },
  ];

  const modeOptions: { value: JobMode; label: string }[] = [
    { value: 'REMOTE', label: 'Remote' },
    { value: 'HYBRID', label: 'Hybrid' },
    { value: 'ONSITE', label: 'On-site' },
  ];

  const levelOptions: { value: Level; label: string }[] = [
    { value: 'ENTRY',     label: 'Entry' },
    { value: 'MID',       label: 'Mid' },
    { value: 'SENIOR',    label: 'Senior' },
    { value: 'LEAD',      label: 'Lead' },
    { value: 'EXECUTIVE', label: 'Executive' },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sticky left form */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        <div className="p-8 max-w-3xl">

          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <button className="text-outline hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-on-surface">Create Job Posting</h1>
              <p className="text-xs text-outline font-mono mt-0.5">
                Use AI to generate a compelling JD in seconds
              </p>
            </div>
          </div>

          {/* Basic info */}
          <section className="mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Basic Information</h2>
            <div className="space-y-4">

              {/* Title */}
              <div>
                <label className="text-xs text-on-surface-variant mb-1.5 block font-medium">Job Title *</label>
                <input
                  className="w-full bg-surface-container-lowest border-0 rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="e.g. Senior Frontend Engineer"
                  value={form.title}
                  onChange={e => update('title', e.target.value)}
                />
              </div>

              {/* Type + Mode + Level row */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Job Type', key: 'type', options: typeOptions },
                  { label: 'Work Mode', key: 'mode', options: modeOptions },
                  { label: 'Seniority', key: 'experienceLevel', options: levelOptions },
                ].map(({ label, key, options }) => (
                  <div key={key}>
                    <label className="text-xs text-on-surface-variant mb-1.5 block font-medium">{label}</label>
                    <select
                      className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface outline-none focus:ring-1 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
                      value={(form as any)[key]}
                      onChange={e => update(key, e.target.value)}
                    >
                      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                ))}
              </div>

              {/* Location */}
              <div>
                <label className="text-xs text-on-surface-variant mb-1.5 block font-medium">Location</label>
                <input
                  className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="San Francisco, CA or Remote"
                  value={form.location}
                  onChange={e => update('location', e.target.value)}
                />
              </div>

              {/* Salary */}
              <div>
                <label className="text-xs text-on-surface-variant mb-1.5 block font-medium">Salary Range</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    className="flex-1 bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="120000"
                    value={form.salaryMin}
                    onChange={e => update('salaryMin', e.target.value)}
                  />
                  <span className="text-outline text-sm">–</span>
                  <input
                    type="number"
                    className="flex-1 bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="180000"
                    value={form.salaryMax}
                    onChange={e => update('salaryMax', e.target.value)}
                  />
                  <select
                    className="bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface outline-none focus:ring-1 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
                    value={form.currency}
                    onChange={e => update('currency', e.target.value)}
                  >
                    <option>USD</option>
                    <option>SGD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Skills */}
          <section className="mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Required Skills</h2>
            <div className="flex gap-2 mb-3">
              <input
                className="flex-1 bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="Add a skill (e.g. React, TypeScript, Python)"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              />
              <button
                onClick={addSkill}
                className="px-4 py-2.5 bg-surface-container-high text-on-surface-variant text-sm rounded hover:bg-surface-container-highest transition-colors"
              >
                Add
              </button>
            </div>
            {form.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.skills.map(skill => (
                  <span key={skill} className="flex items-center gap-1.5 px-2.5 py-1 bg-primary/15 text-primary text-xs font-mono rounded border border-primary/20">
                    {skill}
                    <button onClick={() => removeSkill(skill)} className="text-primary/60 hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* AI Generate button */}
          <div className="mb-6">
            <button
              onClick={generateWithAI}
              disabled={!form.title || isGenerating}
              className="w-full flex items-center justify-center gap-2.5 py-3 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-glow"
            >
              {isGenerating ? (
                <>
                  <span className="material-symbols-outlined text-lg animate-spin-slow">auto_awesome</span>
                  AI is writing your job description...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-lg">auto_awesome</span>
                  Generate Job Description with AI
                </>
              )}
            </button>

            {aiGenerated && (
              <div className="mt-3">
                <AIInsightToast>
                  <p className="text-sm font-medium">AI-generated content ready</p>
                  <p className="text-xs mt-0.5 opacity-80">
                    Review and edit the description below. AI suggestions are bias-free and optimized for candidate conversion.
                  </p>
                </AIInsightToast>
              </div>
            )}
          </div>

          {/* Description */}
          <section className="mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-outline mb-4">Job Description</h2>
            <div className="space-y-4">
              {[
                { key: 'description',      label: 'Overview',         rows: 6 },
                { key: 'responsibilities', label: 'Responsibilities', rows: 5 },
                { key: 'requirements',     label: 'Requirements',     rows: 5 },
              ].map(({ key, label, rows }) => (
                <div key={key}>
                  <label className="text-xs text-on-surface-variant mb-1.5 block font-medium">{label}</label>
                  <textarea
                    rows={rows}
                    className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all resize-none"
                    placeholder={`Enter ${label.toLowerCase()}...`}
                    value={(form as any)[key]}
                    onChange={e => update(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Submit */}
          <div className="flex gap-3 pb-8">
            <button
              onClick={() => handleSubmit('DRAFT')}
              className="flex-1 py-2.5 bg-surface-container-high text-on-surface text-sm font-medium rounded hover:bg-surface-container-highest transition-colors"
            >
              Save as Draft
            </button>
            <button
              onClick={() => handleSubmit('ACTIVE')}
              className="flex-1 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all shadow-glow"
            >
              Publish Job
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
