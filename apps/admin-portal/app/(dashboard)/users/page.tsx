'use client';

import { useState } from 'react';
import { useAdminDashboard } from '@hireos/utils';
import { StatusBadge } from '@hireos/ui';
import Link from 'next/link';

/**
 * Admin User Management page.
 * Lists all platform users with role/status filters.
 * Connects to GET /api/v1/admin/users
 */
export default function AdminUsersPage() {
  const [roleFilter,   setRoleFilter]   = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search,       setSearch]       = useState('');

  // Mock — replace with: useQuery({ queryFn: () => api.get('/admin/users') })
  const users = [
    { id: '1', name: 'Sarah Lin',     email: 'sarah@example.com', role: 'CANDIDATE', status: 'ACTIVE',    createdAt: '2d ago',  lastLogin: '1h ago' },
    { id: '2', name: 'Acme Corp HR',  email: 'hr@acme.com',       role: 'EMPLOYER',  status: 'ACTIVE',    createdAt: '5d ago',  lastLogin: '3h ago' },
    { id: '3', name: 'Marcus Webb',   email: 'marcus@email.com',  role: 'CANDIDATE', status: 'ACTIVE',    createdAt: '1w ago',  lastLogin: '2d ago' },
    { id: '4', name: 'Bad Actor Co',  email: 'spam@bad.com',      role: 'EMPLOYER',  status: 'SUSPENDED', createdAt: '2w ago',  lastLogin: '2w ago' },
    { id: '5', name: 'Priya Patel',   email: 'priya@email.com',   role: 'CANDIDATE', status: 'ACTIVE',    createdAt: '3d ago',  lastLogin: '30m ago' },
    { id: '6', name: 'Super Admin',   email: 'admin@hireos.io',   role: 'ADMIN',     status: 'ACTIVE',    createdAt: '6mo ago', lastLogin: '5m ago' },
  ];

  const filtered = users.filter(u => {
    if (roleFilter   !== 'ALL' && u.role   !== roleFilter)   return false;
    if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) &&
                  !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const roleColors: Record<string, string> = {
    CANDIDATE: 'bg-primary/15 text-primary border-primary/20',
    EMPLOYER:  'bg-tertiary/15 text-tertiary border-tertiary/20',
    ADMIN:     'bg-error/15 text-error border-error/20',
  };

  return (
    <div className="p-8 max-w-7xl">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">User Management</h1>
          <p className="text-xs font-mono text-outline mt-1">
            {filtered.length} users · {users.filter(u => u.status === 'SUSPENDED').length} suspended
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 max-w-sm flex items-center gap-2 bg-surface-container px-3 py-2 rounded">
          <span className="material-symbols-outlined text-outline text-lg">search</span>
          <input
            className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-outline outline-none"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Role filter */}
        <div className="flex gap-1 bg-surface-container-low p-1 rounded-lg">
          {['ALL', 'CANDIDATE', 'EMPLOYER', 'ADMIN'].map(r => (
            <button key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1 text-xs rounded capitalize transition-all font-mono ${
                roleFilter === r
                  ? 'bg-surface-container text-on-surface'
                  : 'text-outline hover:text-on-surface-variant'
              }`}
            >
              {r.toLowerCase()}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex gap-1 bg-surface-container-low p-1 rounded-lg">
          {['ALL', 'ACTIVE', 'SUSPENDED'].map(s => (
            <button key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 text-xs rounded capitalize transition-all font-mono ${
                statusFilter === s
                  ? 'bg-surface-container text-on-surface'
                  : 'text-outline hover:text-on-surface-variant'
              }`}
            >
              {s.toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-container rounded-lg overflow-hidden">
        {/* Header row */}
        <div className="px-5 py-2.5 grid grid-cols-[1fr_220px_100px_100px_100px_120px] gap-4 border-b border-outline-variant/10">
          {['User', 'Email', 'Role', 'Status', 'Last Login', 'Actions'].map(h => (
            <span key={h} className="text-[10px] font-mono uppercase tracking-widest text-outline">{h}</span>
          ))}
        </div>

        {/* Rows */}
        {filtered.map((user, i) => (
          <div
            key={user.id}
            className={`px-5 py-3 grid grid-cols-[1fr_220px_100px_100px_100px_120px] gap-4 items-center
              border-l-2 border-transparent hover:bg-surface-container-high hover:border-primary
              transition-all group ${i % 2 === 1 ? 'bg-surface-container-low/40' : ''}`}
          >
            {/* Name */}
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-primary-container/30 flex items-center justify-center
                text-primary text-xs font-bold flex-shrink-0">
                {user.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium text-on-surface group-hover:text-primary transition-colors">
                  {user.name}
                </p>
                <p className="text-[10px] font-mono text-outline">{user.createdAt}</p>
              </div>
            </div>

            {/* Email */}
            <span className="text-xs text-on-surface-variant truncate font-mono">{user.email}</span>

            {/* Role badge */}
            <span className={`inline-flex items-center text-[9px] font-mono uppercase tracking-widest
              px-2 py-0.5 rounded border ${roleColors[user.role] ?? 'text-outline border-outline-variant/20'}`}>
              {user.role.toLowerCase()}
            </span>

            {/* Status */}
            <StatusBadge status={user.status.toLowerCase() as any} />

            {/* Last login */}
            <span className="text-xs font-mono text-outline">{user.lastLogin}</span>

            {/* Actions */}
            <div className="flex items-center gap-1.5">
              <Link href={`/users/${user.id}`}
                className="p-1.5 rounded text-outline hover:text-on-surface hover:bg-surface-container-highest
                  transition-colors text-xs font-mono">
                View
              </Link>
              {user.status === 'ACTIVE' && user.role !== 'ADMIN' && (
                <button
                  onClick={() => alert(`Suspend ${user.name}`)}
                  className="p-1.5 rounded text-outline hover:text-error hover:bg-error/10
                    transition-colors text-xs font-mono"
                >
                  Suspend
                </button>
              )}
              {user.status === 'SUSPENDED' && (
                <button
                  onClick={() => alert(`Reactivate ${user.name}`)}
                  className="p-1.5 rounded text-outline hover:text-[#4ade80] hover:bg-[#4ade80]/10
                    transition-colors text-xs font-mono"
                >
                  Activate
                </button>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="px-5 py-10 text-center text-sm text-outline font-mono">
            No users match your filters
          </div>
        )}
      </div>
    </div>
  );
}
