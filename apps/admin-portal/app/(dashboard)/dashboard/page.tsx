'use client';

import { useState } from 'react';
import { StatusBadge } from '@hireos/ui';

/**
 * Admin Analytics Dashboard — implements stitch/ai_agent_status_page.
 * Platform-wide metrics, AI model monitoring, user/company management.
 * Highest surface density — Bloomberg Terminal aesthetic.
 */
export default function AdminDashboardPage() {
  const [timeRange, setTimeRange] = useState('7d');

  const platformStats = [
    { label: 'Total Users',     value: '12,847',  delta: '+847 this week',   icon: 'people',       color: 'text-primary' },
    { label: 'Companies',       value: '284',      delta: '+12 this week',    icon: 'business',     color: 'text-tertiary' },
    { label: 'Active Jobs',     value: '1,203',    delta: '+89 this week',    icon: 'work',         color: 'text-[#60a5fa]' },
    { label: 'Applications',    value: '48,291',   delta: '+3,847 this week', icon: 'send',         color: 'text-[#4ade80]' },
    { label: 'AI Ops (24h)',    value: '94,201',   delta: '↑ 12% vs avg',    icon: 'auto_awesome', color: 'text-secondary' },
    { label: 'Revenue MRR',     value: '$142k',    delta: '+$18k this month', icon: 'payments',     color: 'text-tertiary' },
  ];

  const aiModelMetrics = [
    { operation: 'resume_parse',  calls: 12847, avgLatency: 1240, successRate: 99.2, avgTokens: 1850, cost: '$24.80' },
    { operation: 'jd_match',      calls: 8291,  avgLatency: 890,  successRate: 99.7, avgTokens: 1200, cost: '$12.40' },
    { operation: 'jd_generate',   calls: 1204,  avgLatency: 2100, successRate: 98.8, avgTokens: 2400, cost: '$18.20' },
    { operation: 'test_evaluate', calls: 847,   avgLatency: 3200, successRate: 97.4, avgTokens: 3200, cost: '$16.10' },
  ];

  const recentCompanies = [
    { id: '1', name: 'TechCorp Asia', industry: 'SaaS', jobs: 8,  users: 3,  status: 'approved', createdAt: '2d ago' },
    { id: '2', name: 'FinanceHub',    industry: 'Fintech', jobs: 4, users: 2, status: 'pending',  createdAt: '3d ago' },
    { id: '3', name: 'AI Ventures',   industry: 'AI/ML',   jobs: 12, users: 5, status: 'approved', createdAt: '5d ago' },
    { id: '4', name: 'RetailGlobal',  industry: 'Retail',  jobs: 2,  users: 1, status: 'suspended', createdAt: '1w ago' },
  ];

  const agentStatus = [
    { name: 'Resume Parser',      status: 'running', queue: 142, processed: 12847, errorRate: 0.8 },
    { name: 'JD Matcher',         status: 'running', queue: 89,  processed: 8291,  errorRate: 0.3 },
    { name: 'JD Generator',       status: 'idle',    queue: 0,   processed: 1204,  errorRate: 1.2 },
    { name: 'Test Evaluator',     status: 'running', queue: 23,  processed: 847,   errorRate: 2.6 },
    { name: 'Email Notifier',     status: 'running', queue: 8,   processed: 24801, errorRate: 0.1 },
    { name: 'Match Recommender',  status: 'error',   queue: 0,   processed: 3291,  errorRate: 12.4 },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <AdminSideNav />

      <main className="flex-1 ml-64 overflow-y-auto no-scrollbar">
        <div className="p-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-on-surface">Platform Analytics</h1>
              <p className="text-xs font-mono text-outline mt-1">
                Real-time platform health · Updated every 60s
              </p>
            </div>
            <div className="flex items-center gap-2">
              {['24h', '7d', '30d', '90d'].map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={`px-3 py-1.5 text-xs font-mono rounded transition-colors ${
                    timeRange === r
                      ? 'bg-primary/20 text-primary'
                      : 'text-outline hover:text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* KPI grid */}
          <div className="grid grid-cols-6 gap-3 mb-8">
            {platformStats.map((stat) => (
              <div key={stat.label} className="bg-surface-container rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-outline">{stat.label}</span>
                  <span className={`material-symbols-outlined text-base ${stat.color}`}>{stat.icon}</span>
                </div>
                <div className={`text-xl font-bold font-mono ${stat.color} mb-1`}>{stat.value}</div>
                <div className="text-[10px] text-outline">{stat.delta}</div>
              </div>
            ))}
          </div>

          {/* AI Agent Status */}
          <div className="bg-surface-container rounded-lg overflow-hidden mb-6">
            <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-lg">auto_awesome</span>
                <h2 className="text-sm font-semibold text-on-surface">AI Agent Cluster</h2>
                <span className="text-[10px] font-mono text-outline ml-1">claude-sonnet-4-20250514</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
                <span className="text-xs font-mono text-[#4ade80]">5/6 agents healthy</span>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-outline-variant/10">
              {agentStatus.map((agent) => (
                <div key={agent.name} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-on-surface">{agent.name}</span>
                    <span className={`text-[10px] font-mono uppercase tracking-wider ${
                      agent.status === 'running' ? 'text-[#4ade80]' :
                      agent.status === 'error'   ? 'text-error' : 'text-outline'
                    }`}>
                      {agent.status === 'running' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#4ade80] mr-1 animate-pulse" />}
                      {agent.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { k: 'Queue',     v: agent.queue.toLocaleString() },
                      { k: 'Processed', v: agent.processed.toLocaleString() },
                      { k: 'Error Rate',v: `${agent.errorRate}%`, warn: agent.errorRate > 5 },
                    ].map(({ k, v, warn }) => (
                      <div key={k}>
                        <p className="text-[10px] font-mono text-outline">{k}</p>
                        <p className={`text-sm font-mono font-medium ${warn ? 'text-error' : 'text-on-surface'}`}>{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Two column: AI cost table + Companies */}
          <div className="grid grid-cols-2 gap-6">

            {/* AI Cost Monitor */}
            <div className="bg-surface-container rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-outline-variant/10">
                <h2 className="text-sm font-semibold text-on-surface">AI Cost Monitor (24h)</h2>
              </div>
              <div>
                <div className="px-5 py-2 grid grid-cols-[1fr_60px_80px_60px_60px] gap-3 border-b border-outline-variant/10">
                  {['Operation', 'Calls', 'Latency', 'Succ.', 'Cost'].map(h => (
                    <span key={h} className="text-[10px] font-mono uppercase tracking-widest text-outline">{h}</span>
                  ))}
                </div>
                {aiModelMetrics.map((m, i) => (
                  <div
                    key={m.operation}
                    className={`px-5 py-3 grid grid-cols-[1fr_60px_80px_60px_60px] gap-3 items-center border-l-2 border-transparent hover:bg-surface-container-highest hover:border-primary transition-all ${i % 2 === 1 ? 'bg-surface-container-low/40' : ''}`}
                  >
                    <span className="text-xs font-mono text-on-surface-variant">{m.operation}</span>
                    <span className="text-xs font-mono text-on-surface">{m.calls.toLocaleString()}</span>
                    <span className="text-xs font-mono text-outline">{m.avgLatency}ms</span>
                    <span className={`text-xs font-mono ${m.successRate >= 99 ? 'text-[#4ade80]' : m.successRate >= 97 ? 'text-tertiary' : 'text-error'}`}>
                      {m.successRate}%
                    </span>
                    <span className="text-xs font-mono text-tertiary">{m.cost}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent companies */}
            <div className="bg-surface-container rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface">Recent Companies</h2>
                <a href="/companies" className="text-xs text-primary hover:underline">Manage all →</a>
              </div>
              <div className="divide-y divide-outline-variant/10">
                {recentCompanies.map((co) => (
                  <div key={co.id} className="px-5 py-3 flex items-center justify-between hover:bg-surface-container-high transition-colors group border-l-2 border-transparent hover:border-primary">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center text-sm font-bold text-on-surface-variant flex-shrink-0">
                        {co.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-on-surface group-hover:text-primary transition-colors">{co.name}</p>
                        <p className="text-[10px] font-mono text-outline">{co.industry} · {co.jobs} jobs · {co.users} users</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={co.status as any} />
                      <span className="text-[10px] font-mono text-outline">{co.createdAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function AdminSideNav() {
  const items = [
    { href: '/dashboard',  label: 'Dashboard',  icon: 'dashboard' },
    { href: '/companies',  label: 'Companies',  icon: 'business',  badge: 3 },
    { href: '/users',      label: 'Users',       icon: 'people' },
    { href: '/jobs',       label: 'Jobs',         icon: 'work' },
    { href: '/analytics',  label: 'Analytics',   icon: 'bar_chart' },
    { href: '/ai-monitor', label: 'AI Monitor',  icon: 'auto_awesome', badge: 1 },
    { href: '/emails',     label: 'Email Logs',  icon: 'mail' },
    { href: '/settings',   label: 'Settings',    icon: 'settings' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen flex flex-col w-64 bg-surface-container-low z-50">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
          <span className="material-symbols-outlined text-on-primary text-lg">shield</span>
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-on-surface">HireOS</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-error font-mono">Admin Portal</p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {items.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-4 py-2.5 rounded text-outline hover:bg-surface-container/50 hover:text-on-surface-variant transition-all border-l-2 border-transparent ml-[-2px]"
          >
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            <span className="text-sm font-medium flex-1">{item.label}</span>
            {item.badge && (
              <span className="text-[10px] font-mono bg-error/20 text-error px-1.5 py-0.5 rounded">{item.badge}</span>
            )}
          </a>
        ))}
      </nav>

      <div className="p-4">
        <div className="flex items-center gap-3 px-3 py-3 bg-surface-container rounded">
          <div className="w-8 h-8 rounded-full bg-error-container/40 flex items-center justify-center text-error text-xs font-bold flex-shrink-0">S</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface">Super Admin</p>
            <p className="text-[10px] font-mono text-outline">Platform Root</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
