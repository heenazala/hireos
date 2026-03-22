'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { AIInsightToast } from '@hireos/ui';

/**
 * Resume Upload — candidate can upload PDF/DOCX.
 * AI parses and extracts profile data automatically.
 * Glassmorphic AI insight toast shows extracted summary.
 */
export default function ResumeUploadPage() {
  const [stage, setStage] = useState<'idle' | 'uploading' | 'parsing' | 'done' | 'error'>('idle');
  const [parsedData, setParsedData] = useState<any>(null);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback(async (accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;

    setStage('uploading');
    setProgress(20);

    // Simulate upload + parse flow
    // In prod: POST /api/v1/candidates/resume with FormData
    await new Promise(r => setTimeout(r, 800));
    setProgress(50);
    setStage('parsing');

    await new Promise(r => setTimeout(r, 1200));
    setProgress(100);

    // Mock parsed result
    setParsedData({
      name: 'Alex Chen',
      headline: 'Senior Frontend Engineer · 6 years exp.',
      skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'PostgreSQL', 'AWS'],
      experience: [
        { title: 'Senior SWE', company: 'Stripe', startDate: '2022-01', current: true },
        { title: 'SWE', company: 'Vercel', startDate: '2020-06', endDate: '2022-01', current: false },
      ],
      education: [{ degree: 'BSc Computer Science', institution: 'UC Berkeley', year: 2019 }],
      totalExperienceYears: 6,
    });

    setStage('done');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-on-surface mb-2">
            Upload Your Resume
          </h1>
          <p className="text-sm text-outline">
            Our AI will parse your resume and auto-fill your profile. PDF or DOCX, up to 10MB.
          </p>
        </div>

        {/* Drop zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all duration-200
            ${isDragActive
              ? 'border-primary bg-primary/5 scale-[1.01]'
              : stage === 'done'
                ? 'border-[#4ade80]/40 bg-[#1a3a2a]/30'
                : 'border-outline-variant/30 hover:border-outline-variant/60 hover:bg-surface-container/30'
            }`}
        >
          <input {...getInputProps()} />

          {stage === 'idle' || stage === 'error' ? (
            <>
              <div className="w-16 h-16 bg-surface-container rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-3xl text-outline">upload_file</span>
              </div>
              <p className="text-base font-medium text-on-surface mb-1">
                {isDragActive ? 'Drop your resume here' : 'Drag & drop or click to upload'}
              </p>
              <p className="text-sm text-outline">PDF or DOCX · Max 10MB</p>
            </>
          ) : stage === 'uploading' || stage === 'parsing' ? (
            <div>
              <div className="w-16 h-16 bg-surface-container rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-3xl text-primary animate-spin-slow">
                  {stage === 'parsing' ? 'auto_awesome' : 'sync'}
                </span>
              </div>
              <p className="text-sm font-medium text-on-surface mb-3">
                {stage === 'parsing' ? 'AI is parsing your resume...' : 'Uploading...'}
              </p>
              <div className="w-48 mx-auto h-1 bg-surface-container rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-primary-container rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="w-16 h-16 bg-[#1a3a2a] rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-3xl text-[#4ade80]">check_circle</span>
              </div>
              <p className="text-base font-medium text-on-surface">Resume parsed successfully</p>
              <p className="text-sm text-outline mt-1">Review the extracted data below</p>
            </div>
          )}
        </div>

        {/* Parsed data preview */}
        {parsedData && stage === 'done' && (
          <div className="mt-6 space-y-4 animate-slide-up">

            <AIInsightToast>
              <p className="font-medium text-sm">AI extracted your profile</p>
              <p className="text-xs mt-0.5 opacity-80">
                Found {parsedData.skills.length} skills, {parsedData.experience.length} positions,
                {parsedData.totalExperienceYears} years experience. Review and confirm below.
              </p>
            </AIInsightToast>

            {/* Extracted info */}
            <div className="bg-surface-container rounded-lg divide-y divide-outline-variant/10">

              {/* Basic info */}
              <div className="p-5">
                <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-3">Extracted Info</h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold">
                    {parsedData.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-on-surface">{parsedData.name}</p>
                    <p className="text-sm text-outline">{parsedData.headline}</p>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="p-5">
                <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-3">
                  Skills ({parsedData.skills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {parsedData.skills.map((skill: string) => (
                    <span key={skill} className="px-2 py-1 bg-surface-container-high text-on-surface-variant text-xs font-mono rounded border border-outline-variant/15">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Experience */}
              <div className="p-5">
                <h3 className="text-xs font-mono uppercase tracking-widest text-outline mb-3">Experience</h3>
                <div className="space-y-2">
                  {parsedData.experience.map((exp: any) => (
                    <div key={exp.company} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-on-surface">{exp.title}</p>
                        <p className="text-xs text-outline">{exp.company}</p>
                      </div>
                      <span className="text-xs font-mono text-outline">
                        {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button className="flex-1 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all">
                Save to Profile
              </button>
              <button
                onClick={() => { setStage('idle'); setParsedData(null); setProgress(0); }}
                className="px-4 py-2.5 bg-surface-container-high text-on-surface-variant text-sm font-medium rounded hover:bg-surface-container-highest transition-colors"
              >
                Upload Different File
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
