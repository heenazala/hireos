import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features — HireOS Intelligence Platform',
  description: 'AI-powered resume parsing, JD matching, automated screening, coding tests, and interview scheduling — all in one platform.',
};

/**
 * Features page — detailed breakdown of every HireOS capability.
 * Follows the Stitch design system: dark, data-dense, no decorative borders.
 */
export default function FeaturesPage() {
  const features = [
    {
      category:   'AI Resume Intelligence',
      icon:       'description',
      color:      'text-primary',
      bgColor:    'bg-primary/10',
      headline:   'Parse any resume in under 2 seconds',
      description:
        'Upload PDF or DOCX resumes and our AI extracts structured data with 99.2% accuracy — skills, experience, education, tenure patterns, and career trajectory signals. Works across 40+ languages.',
      capabilities: [
        'PDF & DOCX parsing with OCR fallback for scanned documents',
        'Semantic skill extraction and normalization (e.g. "JS" → "JavaScript")',
        'Career gap detection and tenure analysis',
        'Education level and field classification',
        'Automatic profile creation from resume upload',
      ],
    },
    {
      category:   'JD ↔ Resume Matching',
      icon:       'auto_awesome',
      color:      'text-tertiary',
      bgColor:    'bg-tertiary/10',
      headline:   'Score candidates against job requirements with AI',
      description:
        'Our two-stage scoring engine combines semantic embeddings (fast) with LLM reasoning (accurate) to produce a 0–100 match score with a detailed breakdown across skills, experience, education, and keyword alignment.',
      capabilities: [
        '4-dimension scoring: skills, experience, education, keywords',
        'Explicit gap analysis with skill transfer suggestions',
        'Confidence score and reasoning transparency',
        'Batch scoring: rank 500+ candidates against a JD in minutes',
        'Pre-computed embeddings for instant re-scoring as JDs evolve',
      ],
    },
    {
      category:   'AI Job Description Generator',
      icon:       'edit_document',
      color:      'text-primary',
      bgColor:    'bg-primary/10',
      headline:   'Write compelling JDs from a title and skills list',
      description:
        'Enter a job title, required skills, and seniority level. HireOS generates a complete, inclusive, conversion-optimized job description including responsibilities, requirements, and benefits — in under 10 seconds.',
      capabilities: [
        'Complete JD generation from minimal inputs',
        'Bias-detection and inclusive language enforcement',
        'SEO-optimized title suggestions for job boards',
        'Tone calibration: startup vs enterprise vs agency',
        'Skill gap suggestions based on similar market roles',
      ],
    },
    {
      category:   'Automated Coding Tests',
      icon:       'quiz',
      color:      'text-secondary',
      bgColor:    'bg-secondary/10',
      headline:   'Assign and auto-evaluate technical assessments',
      description:
        'Create role-specific coding tests with multiple choice, coding challenges, and essay questions. AI evaluates all submissions and produces detailed feedback reports — no human review required for first-pass filtering.',
      capabilities: [
        'AI-generated question banks tailored to job requirements',
        'Support for 20+ programming languages',
        'Auto-evaluation with line-by-line code feedback',
        'Plagiarism detection across submissions',
        'Configurable passing thresholds and test expiry',
      ],
    },
    {
      category:   'Pipeline Management',
      icon:       'view_kanban',
      color:      'text-[#60a5fa]',
      bgColor:    'bg-[#60a5fa]/10',
      headline:   'Kanban pipeline with one-click stage transitions',
      description:
        'Visualize your entire hiring pipeline in a structured Kanban board. Move candidates between stages, trigger automated notifications, and maintain a full audit trail of every hiring decision.',
      capabilities: [
        'Configurable pipeline stages per job or company',
        'Automated candidate email notifications on stage change',
        'Bulk actions: shortlist, reject, or move multiple candidates',
        'SLA alerts for candidates stuck in a stage too long',
        'Full audit log with timestamps and decision notes',
      ],
    },
    {
      category:   'Interview Scheduling',
      icon:       'video_chat',
      color:      'text-tertiary',
      bgColor:    'bg-tertiary/10',
      headline:   'Schedule interviews with zero back-and-forth',
      description:
        'AI-powered calendar negotiation that syncs with Google Calendar and Outlook. Send one-click interview invitations, auto-generate meeting links, and handle reschedules automatically.',
      capabilities: [
        'Google Calendar & Outlook integration',
        'Automatic timezone detection for global candidates',
        'AI-drafted interview invitation emails',
        'Panel interview coordination across multiple interviewers',
        'Post-interview feedback collection and scoring',
      ],
    },
    {
      category:   'Recruitment Analytics',
      icon:       'bar_chart',
      color:      'text-primary',
      bgColor:    'bg-primary/10',
      headline:   'Real-time metrics from sourcing to hire',
      description:
        'Track every metric that matters: time-to-hire, offer acceptance rate, source attribution, pipeline velocity, and AI model cost — all in one dashboard updated in real time.',
      capabilities: [
        'Time-to-hire and time-in-stage tracking',
        'Source attribution: where are your best hires coming from?',
        'Offer acceptance and rejection reason analysis',
        'AI model cost monitoring per operation',
        'Exportable reports for board and management decks',
      ],
    },
    {
      category:   'Multi-Portal Architecture',
      icon:       'grid_view',
      color:      'text-[#4ade80]',
      bgColor:    'bg-[#4ade80]/10',
      headline:   'Separate portals for candidates, employers, and admins',
      description:
        'HireOS is built as a multi-tenant platform with dedicated, purpose-built portals for each user type — candidates get a job discovery experience, employers get a hiring command center, and platform admins get full visibility.',
      capabilities: [
        'Candidate portal: job discovery, application tracking, resume upload',
        'Company portal: job posting, candidate management, pipeline',
        'Admin portal: company approvals, AI monitoring, platform analytics',
        'Marketing website: landing pages, pricing, blog',
        'All portals share a single Python FastAPI backend',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-outline-variant/10 bg-background/80 backdrop-blur-[12px]">
        <div className="max-w-7xl mx-auto px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-7 h-7 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-base">architecture</span>
            </div>
            <span className="text-base font-bold tracking-tight">HireOS</span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            {['Features', 'Pricing', 'Blog', 'About', 'Contact'].map(l => (
              <Link key={l} href={`/${l.toLowerCase()}`}
                className={`text-sm transition-colors ${l === 'Features' ? 'text-primary' : 'text-outline hover:text-on-surface'}`}>
                {l}
              </Link>
            ))}
          </div>
          <Link href="/signup"
            className="px-4 py-1.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-8 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded text-xs font-mono mb-6">
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
          8 AI-powered capabilities
        </div>
        <h1 className="text-5xl font-bold tracking-tight mb-5">
          Everything your hiring team needs<br />
          <span className="text-on-surface-variant font-normal">to move from JD to hire, faster.</span>
        </h1>
        <p className="text-lg text-on-surface-variant max-w-2xl mx-auto">
          HireOS replaces 6+ point solutions with a unified AI platform.
          No more spreadsheets, no more LinkedIn tab switching, no more manual screening.
        </p>
      </section>

      {/* Features grid */}
      <section className="max-w-7xl mx-auto px-8 pb-24">
        <div className="space-y-4">
          {features.map((feature, i) => (
            <div
              key={feature.category}
              className="bg-surface-container rounded-xl p-8 border border-outline-variant/10 hover:border-outline-variant/20 transition-all"
            >
              <div className={`flex ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'} gap-12 items-start`}>
                {/* Left: text */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-9 h-9 ${feature.bgColor} rounded flex items-center justify-center`}>
                      <span className={`material-symbols-outlined text-lg ${feature.color}`}>{feature.icon}</span>
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-outline">{feature.category}</span>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-on-surface mb-3">{feature.headline}</h2>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-6">{feature.description}</p>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    Try this feature free
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </Link>
                </div>

                {/* Right: capabilities */}
                <div className="w-[360px] flex-shrink-0 bg-surface-container-low rounded-lg p-5">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-outline mb-4">Capabilities</p>
                  <ul className="space-y-3">
                    {feature.capabilities.map((cap, j) => (
                      <li key={j} className="flex items-start gap-2.5 text-sm text-on-surface-variant">
                        <span className="material-symbols-outlined text-sm text-[#4ade80] mt-0.5 flex-shrink-0">check</span>
                        {cap}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-surface-container-low py-20">
        <div className="max-w-2xl mx-auto px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight mb-4">Ready to try HireOS?</h2>
          <p className="text-on-surface-variant mb-8">Start with our free plan. No credit card required.</p>
          <Link href="/signup"
            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold rounded-lg hover:brightness-110 transition-all shadow-glow text-base">
            <span className="material-symbols-outlined">rocket_launch</span>
            Get started free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-outline-variant/10 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-10 flex items-center justify-between">
          <span className="font-bold text-on-surface">HireOS</span>
          <p className="text-xs font-mono text-outline">© 2025 HireOS · Singapore</p>
        </div>
      </footer>
    </div>
  );
}
