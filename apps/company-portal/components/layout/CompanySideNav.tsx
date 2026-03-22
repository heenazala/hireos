'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMyCompany } from '@hireos/utils';

const navItems = [
  { href: '/dashboard',  label: 'Dashboard',  icon: 'dashboard' },
  { href: '/jobs',       label: 'Jobs',        icon: 'work',          badge: null },
  { href: '/candidates', label: 'Candidates',  icon: 'group',         badge: null },
  { href: '/pipeline',   label: 'Pipeline',    icon: 'view_kanban' },
  { href: '/interviews', label: 'Interviews',  icon: 'video_chat',    badge: null },
  { href: '/tests',      label: 'Tests',        icon: 'quiz' },
  { href: '/analytics',  label: 'Analytics',   icon: 'bar_chart' },
  { href: '/settings',   label: 'Settings',    icon: 'settings' },
];

/**
 * CompanySideNav — shared sidebar for the company portal.
 * Auto-highlights active route using usePathname.
 * Shows company logo + name fetched from /api/v1/companies/me.
 */
export function CompanySideNav() {
  const pathname  = usePathname();
  const { data: company } = useMyCompany();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-container-low z-50 flex flex-col border-r-0">

      {/* Logo + company */}
      <div className="p-6 flex items-center gap-3 border-b border-outline-variant/10">
        <div className="w-8 h-8 flex-shrink-0">
          {company?.logo_url ? (
            <img
              src={company.logo_url}
              alt={company.name}
              className="w-8 h-8 rounded object-cover"
            />
          ) : (
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
              <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold tracking-tight text-on-surface truncate">
            {company?.name ?? 'HireOS'}
          </h1>
          <p className="text-[10px] font-mono text-primary uppercase tracking-widest">
            Company Portal
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        {navItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded transition-all duration-150 border-l-2 ml-[-2px] group ${
                isActive
                  ? 'bg-surface-container text-primary border-primary scale-[0.98]'
                  : 'text-outline hover:bg-surface-container/50 hover:text-on-surface-variant border-transparent'
              }`}
            >
              <span
                className={`material-symbols-outlined text-xl transition-all ${
                  isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface-variant'
                }`}
                style={{
                  fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                {item.icon}
              </span>
              <span className="text-sm font-medium flex-1">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer — user card */}
      <div className="p-4 border-t border-outline-variant/10">
        <div className="flex items-center gap-3 p-3 bg-surface-container rounded hover:bg-surface-container-high transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-tertiary-container/40 flex items-center justify-center text-tertiary text-xs font-bold flex-shrink-0">
            {company?.name?.charAt(0) ?? 'H'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface truncate">
              {company?.name ?? 'Company'}
            </p>
            <p className="text-[10px] font-mono text-outline">
              {company?.status === 'APPROVED' ? '✓ Verified' : 'Pending review'}
            </p>
          </div>
          <span className="material-symbols-outlined text-outline text-base">more_vert</span>
        </div>
      </div>
    </aside>
  );
}
