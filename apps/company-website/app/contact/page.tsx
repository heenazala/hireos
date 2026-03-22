'use client';

import { useState } from 'react';
import Link from 'next/link';

/**
 * Contact / Newsletter page — faithful to stitch/contact_newsletter design.
 * Dark, data-dense, no decorative borders.
 */
export default function ContactPage() {
  const [email, setEmail] = useState('');
  const [name,  setName]  = useState('');
  const [msg,   setMsg]   = useState('');
  const [subscribeEmail, setSubscribeEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    setSubscribed(true);
  };

  return (
    <div className="min-h-screen bg-background">

      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-outline-variant/10 bg-background/80 backdrop-blur-[12px]">
        <div className="max-w-6xl mx-auto px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-base">architecture</span>
            </div>
            <span className="font-bold text-on-surface">HireOS</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login"  className="text-sm text-outline hover:text-on-surface">Log in</Link>
            <Link href="/signup" className="px-4 py-1.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded hover:brightness-110 transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-8 py-20">
        <div className="grid grid-cols-2 gap-16">

          {/* Left: Contact form */}
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Contact</p>
            <h1 className="text-4xl font-bold tracking-tight text-on-surface mb-4">
              Get in touch
            </h1>
            <p className="text-on-surface-variant leading-relaxed mb-8">
              Have a question about HireOS? Want a custom demo for your team?
              We typically respond within one business day.
            </p>

            {!submitted ? (
              <form onSubmit={handleContact} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">
                      Name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full bg-surface-container rounded px-3 py-2.5 text-sm text-on-surface
                        placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full bg-surface-container rounded px-3 py-2.5 text-sm text-on-surface
                        placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">
                    Message
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={msg}
                    onChange={e => setMsg(e.target.value)}
                    className="w-full bg-surface-container rounded px-3 py-2.5 text-sm text-on-surface
                      placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all resize-none"
                    placeholder="Tell us how we can help..."
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary
                    text-sm font-semibold rounded hover:brightness-110 transition-all"
                >
                  Send Message
                </button>
              </form>
            ) : (
              <div className="flex items-start gap-3 p-5 bg-surface-container rounded-lg border border-[#4ade80]/20">
                <span className="material-symbols-outlined text-[#4ade80] text-xl mt-0.5">check_circle</span>
                <div>
                  <p className="font-semibold text-on-surface">Message sent!</p>
                  <p className="text-sm text-outline mt-1">
                    We'll get back to you at <strong className="text-on-surface">{email}</strong> within one business day.
                  </p>
                </div>
              </div>
            )}

            {/* Contact info */}
            <div className="mt-8 pt-8 border-t border-outline-variant/10">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: 'mail',      label: 'Email',    value: 'hello@hireos.io' },
                  { icon: 'location_on', label: 'HQ',    value: 'Singapore' },
                  { icon: 'schedule',  label: 'Support',  value: 'Mon–Fri 9–6 SGT' },
                  { icon: 'chat',      label: 'Live Chat', value: 'In-app (paid plans)' },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-primary text-sm">{item.icon}</span>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-outline uppercase tracking-wider">{item.label}</p>
                      <p className="text-sm text-on-surface mt-0.5">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Newsletter + FAQ */}
          <div className="space-y-8">

            {/* Newsletter */}
            <div className="bg-surface-container rounded-xl p-8">
              <div className="flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined text-tertiary text-lg">auto_awesome</span>
                <p className="text-xs font-mono uppercase tracking-widest text-outline">Newsletter</p>
              </div>
              <h2 className="text-xl font-bold text-on-surface mb-2">Stay in the loop</h2>
              <p className="text-sm text-outline mb-5 leading-relaxed">
                Product updates, hiring intelligence reports, and recruitment AI insights.
                No spam — unsubscribe anytime.
              </p>

              {!subscribed ? (
                <form onSubmit={handleSubscribe} className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={subscribeEmail}
                    onChange={e => setSubscribeEmail(e.target.value)}
                    className="flex-1 bg-surface-container-high rounded px-3 py-2.5 text-sm text-on-surface
                      placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="your@email.com"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary
                      text-sm font-semibold rounded hover:brightness-110 transition-all whitespace-nowrap"
                  >
                    Subscribe
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 text-sm text-[#4ade80]">
                  <span className="material-symbols-outlined text-lg">check_circle</span>
                  You're subscribed! Check your inbox for a confirmation.
                </div>
              )}

              <p className="text-[10px] font-mono text-outline mt-3">
                ~2 emails/month · No third-party sharing
              </p>
            </div>

            {/* FAQ */}
            <div>
              <h2 className="text-lg font-bold text-on-surface mb-4">Common questions</h2>
              <div className="space-y-3">
                {[
                  {
                    q: 'Is there a free tier?',
                    a: 'Yes — our Starter plan is free forever. 5 active jobs, 100 applications/month, and basic AI matching.',
                  },
                  {
                    q: 'How does AI matching work?',
                    a: 'We use Claude (Anthropic) for semantic scoring across skills, experience, education, and keyword alignment. Scores are 0–100 with detailed reasoning.',
                  },
                  {
                    q: 'Can I migrate from my current ATS?',
                    a: 'Yes. We support CSV import from Greenhouse, Lever, and Workday. Our team also offers white-glove migration for Enterprise plans.',
                  },
                  {
                    q: 'Is candidate data secure?',
                    a: 'SOC 2 Type II certified. Data encrypted at rest (AES-256) and in transit (TLS 1.3). GDPR and PDPA compliant.',
                  },
                ].map(faq => (
                  <details key={faq.q} className="group bg-surface-container rounded-lg">
                    <summary className="px-4 py-3 text-sm font-medium text-on-surface cursor-pointer
                      hover:text-primary transition-colors list-none flex items-center justify-between">
                      {faq.q}
                      <span className="material-symbols-outlined text-outline group-open:rotate-180 transition-transform text-lg">
                        expand_more
                      </span>
                    </summary>
                    <p className="px-4 pb-4 text-sm text-outline leading-relaxed">{faq.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
