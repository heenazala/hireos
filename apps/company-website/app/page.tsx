import Link from 'next/link';

/**
 * HireOS Marketing Homepage — implements stitch/hireos_marketing_home + hireos_homepage_revamped.
 * Dark, data-dense, Bloomberg-meets-Linear. Not a typical SaaS landing page.
 * Primary CTA drives to company signup; secondary to candidate portal.
 */
export default function HomePage() {
  const stats = [
    { value: '12M+',  label: 'Candidates in network' },
    { value: '284',   label: 'Companies hiring' },
    { value: '94%',   label: 'Avg. match accuracy' },
    { value: '18d',   label: 'Average time to hire' },
  ];

  const features = [
    { icon: 'description',  title: 'AI Resume Parsing',       desc: 'Extract structured data from any resume format in under 2 seconds. 99.2% accuracy across 40+ languages.' },
    { icon: 'auto_awesome', title: 'JD ↔ Resume Matching',    desc: 'Score candidates against job requirements across 4 dimensions: skills, experience, education, and keyword alignment.' },
    { icon: 'quiz',         title: 'Automated Coding Tests',   desc: 'Assign AI-generated coding challenges. Auto-evaluation delivers score + detailed feedback in minutes.' },
    { icon: 'video_chat',   title: 'Interview Scheduling',     desc: 'AI-powered calendar negotiation. Schedule across time zones with zero back-and-forth emails.' },
    { icon: 'view_kanban',  title: 'Pipeline Management',      desc: 'Kanban-style candidate pipeline. Move candidates through stages with one click and automated notifications.' },
    { icon: 'bar_chart',    title: 'Recruitment Analytics',    desc: 'Real-time funnel metrics, time-to-hire tracking, source attribution, and AI cost monitoring.' },
  ];

  const pricing = [
    {
      tier: 'Starter', price: '$0', period: 'free forever',
      desc: 'Perfect for indie recruiters',
      features: ['5 active jobs', '100 applications/month', 'AI matching (basic)', 'Email support'],
      cta: 'Start free', ctaHref: '/signup', primary: false,
    },
    {
      tier: 'Growth', price: '$199', period: '/month',
      desc: 'For scaling teams',
      features: ['Unlimited jobs', 'Unlimited applications', 'Full AI suite', 'Coding tests', 'Analytics', 'Priority support'],
      cta: 'Start 14-day trial', ctaHref: '/signup?plan=growth', primary: true,
    },
    {
      tier: 'Enterprise', price: 'Custom', period: '',
      desc: 'For large organizations',
      features: ['Everything in Growth', 'SSO / SAML', 'Custom AI models', 'SLA guarantee', 'Dedicated success manager', 'On-premise option'],
      cta: 'Book a demo', ctaHref: '/demo', primary: false,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-outline-variant/10 bg-background/80 backdrop-blur-[12px]">
        <div className="max-w-7xl mx-auto px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-base">architecture</span>
            </div>
            <span className="text-base font-bold tracking-tight">HireOS</span>
            <span className="text-[10px] font-mono text-primary uppercase tracking-widest ml-1 hidden sm:block">Intelligence Platform</span>
          </div>

          <div className="hidden md:flex items-center gap-6">
            {['Features', 'Pricing', 'Blog', 'About', 'Contact'].map(link => (
              <Link key={link} href={`/${link.toLowerCase()}`} className="text-sm text-outline hover:text-on-surface transition-colors">
                {link}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-outline hover:text-on-surface transition-colors">Log in</Link>
            <Link
              href="/signup"
              className="px-4 py-1.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all shadow-glow"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-8 pt-24 pb-20">
        <div className="max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-tertiary-container/30 text-tertiary border border-tertiary-container/30 rounded text-xs font-mono mb-8">
            <span className="material-symbols-outlined text-sm">auto_awesome</span>
            Powered by Claude · State-of-the-art AI matching
          </div>

          <h1 className="text-6xl font-bold tracking-tight leading-[1.05] mb-6">
            The{' '}
            <span className="bg-gradient-to-r from-primary to-primary-container bg-clip-text text-transparent">
              Cognitive Architect
            </span>
            <br />
            for Modern Recruitment
          </h1>

          <p className="text-xl text-on-surface-variant leading-relaxed mb-10 max-w-2xl">
            HireOS replaces your ATS, LinkedIn sourcing, and manual screening with a unified AI platform.
            Parse resumes, score candidates, schedule interviews — all in one terminal.
          </p>

          <div className="flex items-center gap-4 flex-wrap">
            <Link
              href="/signup"
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold rounded-lg hover:brightness-110 transition-all shadow-glow text-base"
            >
              <span className="material-symbols-outlined">rocket_launch</span>
              Start hiring for free
            </Link>
            <Link
              href="/demo"
              className="flex items-center gap-2 px-6 py-3 bg-surface-container-high text-on-surface border border-outline-variant/20 font-medium rounded-lg hover:bg-surface-container-highest transition-colors text-base"
            >
              <span className="material-symbols-outlined">play_circle</span>
              Watch demo
            </Link>
          </div>

          {/* Social proof */}
          <div className="flex items-center gap-6 mt-10 flex-wrap">
            <span className="text-xs text-outline font-mono">Trusted by teams at</span>
            {['Stripe', 'Vercel', 'Linear', 'Anthropic', 'PlanetScale'].map(co => (
              <span key={co} className="text-sm font-medium text-on-surface-variant opacity-60">{co}</span>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mt-20 pt-16 border-t border-outline-variant/10">
          {stats.map(({ value, label }) => (
            <div key={label}>
              <div className="text-4xl font-bold font-mono text-primary mb-1">{value}</div>
              <div className="text-sm text-outline">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-surface-container-low py-24">
        <div className="max-w-7xl mx-auto px-8">
          <div className="mb-16">
            <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Capabilities</p>
            <h2 className="text-4xl font-bold tracking-tight">
              Everything you need to hire<br />
              <span className="text-on-surface-variant font-normal">without the spreadsheet chaos</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {features.map(({ icon, title, desc }) => (
              <div
                key={title}
                className="p-6 bg-surface-container rounded-lg border border-outline-variant/10 hover:border-outline-variant/30 hover:bg-surface-container-high transition-all group"
              >
                <div className="w-10 h-10 bg-primary/10 rounded flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-primary text-xl">{icon}</span>
                </div>
                <h3 className="text-base font-semibold text-on-surface mb-2 group-hover:text-primary transition-colors">{title}</h3>
                <p className="text-sm text-outline leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-8 py-24">
        <div className="text-center mb-16">
          <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Pricing</p>
          <h2 className="text-4xl font-bold tracking-tight mb-4">Simple, transparent pricing</h2>
          <p className="text-on-surface-variant">No per-seat fees. No surprise bills. Pay for what you need.</p>
        </div>

        <div className="grid grid-cols-3 gap-6 max-w-5xl mx-auto">
          {pricing.map(({ tier, price, period, desc, features, cta, ctaHref, primary }) => (
            <div
              key={tier}
              className={`p-8 rounded-xl border transition-all ${
                primary
                  ? 'bg-surface-container border-primary/40 ring-1 ring-primary/30 shadow-glow'
                  : 'bg-surface-container border-outline-variant/15 hover:border-outline-variant/30'
              }`}
            >
              {primary && (
                <div className="text-[10px] font-mono uppercase tracking-widest text-primary mb-4">Most popular</div>
              )}
              <div className="mb-6">
                <h3 className="text-lg font-bold text-on-surface mb-1">{tier}</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold font-mono text-on-surface">{price}</span>
                  <span className="text-sm text-outline">{period}</span>
                </div>
                <p className="text-sm text-outline">{desc}</p>
              </div>

              <ul className="space-y-2.5 mb-8">
                {features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-sm text-[#4ade80]">check</span>
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href={ctaHref}
                className={`w-full flex items-center justify-center py-2.5 text-sm font-semibold rounded transition-all ${
                  primary
                    ? 'bg-gradient-to-br from-primary to-primary-container text-on-primary hover:brightness-110 shadow-glow'
                    : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest border border-outline-variant/15'
                }`}
              >
                {cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-outline-variant/10 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-12">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary text-sm">architecture</span>
              </div>
              <span className="font-bold text-on-surface">HireOS</span>
            </div>
            <div className="flex gap-6">
              {['Privacy', 'Terms', 'Security', 'Status'].map(l => (
                <Link key={l} href={`/${l.toLowerCase()}`} className="text-xs text-outline hover:text-on-surface transition-colors">
                  {l}
                </Link>
              ))}
            </div>
            <p className="text-xs font-mono text-outline">© 2025 HireOS · Singapore</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
