'use client';

import { useState } from 'react';
import { StatusBadge } from '@hireos/ui';

/**
 * Admin Company Management page.
 * Lists all companies with pending approvals highlighted.
 * Connects to GET /api/v1/admin/companies
 * Actions: approve → PATCH /admin/companies/{id}/approve
 *          suspend → PATCH /admin/companies/{id}/suspend
 */
export default function AdminCompaniesPage() {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const companies = [
    { id: '1', name: 'Stripe',      slug: 'stripe',      industry: 'Fintech',    size: '1000+',  jobs: 12, users: 8,  status: 'approved', verified: true,  createdAt: '6mo ago' },
    { id: '2', name: 'Vercel',      slug: 'vercel',      industry: 'DevTools',   size: '51-200', jobs: 7,  users: 4,  status: 'approved', verified: true,  createdAt: '3mo ago' },
    { id: '3', name: 'NewTech Ltd', slug: 'newtech-ltd', industry: 'SaaS',       size: '11-50',  jobs: 3,  users: 2,  status: 'pending',  verified: false, createdAt: '2d ago'  },
    { id: '4', name: 'AIVentures',  slug: 'aiventures',  industry: 'AI/ML',      size: '11-50',  jobs: 8,  users: 5,  status: 'pending',  verified: false, createdAt: '1d ago'  },
    { id: '5', name: 'SpamCorp',    slug: 'spamcorp',    industry: 'Unknown',    size: '1-10',   jobs: 0,  users: 1,  status: 'suspended',verified: false, createdAt: '1w ago'  },
    { id: '6', name: 'RetailHub',   slug: 'retailhub',   industry: 'Retail',     size: '201-1k', jobs: 5,  users: 3,  status: 'approved', verified: true,  createdAt: '2mo ago' },
  ];

  const filtered = companies.filter(c => {
    if (filter !== 'ALL' && c.status.toUpperCase() !== filter) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const pendingCount = companies.filter(c => c.status === 'pending').length;

  return (
    <div className="p-8 max-w-7xl">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">Company Management</h1>
          <p className="text-xs font-mono text-outline mt-1">
            {companies.length} total ·
            {pendingCount > 0 && (
              <span className="text-error ml-1">{pendingCount} awaiting approval</span>
            )}
          </p>
        </div>
      </div>

      {/* Pending approval alert */}
      {pendingCount > 0 && (
        <div className="flex items-start gap-3 p-4 bg-tertiary/10 border border-tertiary/20 rounded-lg mb-5">
          <span className="material-symbols-outlined text-tertiary text-lg mt-0.5">warning</span>
          <div>
            <p className="text-sm font-semibold text-on-surface">
              {pendingCount} {pendingCount === 1 ? 'company needs' : 'companies need'} approval
            </p>
            <p className="text-xs text-outline mt-0.5">
              Review and approve new company registrations before they can post jobs.
            </p>
          </div>
          <button
            onClick={() => setFilter('PENDING')}
            className="ml-auto text-xs font-mono text-tertiary hover:underline whitespace-nowrap"
          >
            View pending →
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 max-w-sm flex items-center gap-2 bg-surface-container px-3 py-2 rounded">
          <span className="material-symbols-outlined text-outline text-lg">search</span>
          <input
            className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-outline outline-none"
            placeholder="Search companies..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 bg-surface-container-low p-1 rounded-lg">
          {['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'].map(s => (
            <button key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 text-xs font-mono rounded capitalize transition-colors relative ${
                filter === s ? 'bg-surface-container text-on-surface' : 'text-outline hover:text-on-surface-variant'
              }`}
            >
              {s.toLowerCase()}
              {s === 'PENDING' && pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-error rounded-full text-[8px] flex items-center justify-center text-white font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Company cards grid */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map(company => (
          <div
            key={company.id}
            className={`bg-surface-container rounded-lg p-5 border-l-2 transition-all group hover:bg-surface-container-high ${
              company.status === 'pending'
                ? 'border-tertiary bg-tertiary/5'
                : company.status === 'suspended'
                  ? 'border-error/40'
                  : 'border-transparent hover:border-primary/40'
            }`}
          >
            <div className="flex items-start gap-3 mb-4">
              {/* Logo placeholder */}
              <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center
                text-base font-bold text-on-surface-variant flex-shrink-0">
                {company.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
                    {company.name}
                  </h3>
                  {company.verified && (
                    <span className="material-symbols-outlined text-[#4ade80] text-sm" title="Verified">
                      verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-outline font-mono">{company.industry} · {company.size} employees</p>
              </div>
              <StatusBadge status={company.status as any} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { label: 'Jobs',       value: company.jobs  },
                { label: 'Team Users', value: company.users },
                { label: 'Since',      value: company.createdAt },
              ].map(stat => (
                <div key={stat.label}>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-outline">{stat.label}</p>
                  <p className="text-sm font-mono font-semibold text-on-surface mt-0.5">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-3 border-t border-outline-variant/10">
              <button className="text-xs font-mono text-primary hover:underline">View Details</button>

              {company.status === 'pending' && (
                <>
                  <button
                    onClick={() => alert(`Approve ${company.name}`)}
                    className="ml-auto flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-br from-primary to-primary-container
                      text-on-primary text-xs font-semibold rounded hover:brightness-110 transition-all"
                  >
                    <span className="material-symbols-outlined text-sm">check</span>
                    Approve
                  </button>
                  <button
                    onClick={() => alert(`Reject ${company.name}`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-error/15 text-error text-xs font-medium rounded
                      border border-error/20 hover:bg-error/25 transition-colors"
                  >
                    Reject
                  </button>
                </>
              )}

              {company.status === 'approved' && (
                <button
                  onClick={() => alert(`Suspend ${company.name}`)}
                  className="ml-auto text-xs font-mono text-outline hover:text-error transition-colors"
                >
                  Suspend
                </button>
              )}

              {company.status === 'suspended' && (
                <button
                  onClick={() => alert(`Reinstate ${company.name}`)}
                  className="ml-auto text-xs font-mono text-outline hover:text-[#4ade80] transition-colors"
                >
                  Reinstate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-surface-container rounded-lg p-16 text-center">
          <span className="material-symbols-outlined text-4xl text-outline block mb-3">business</span>
          <p className="text-sm text-outline">No companies match your filters</p>
        </div>
      )}
    </div>
  );
}
