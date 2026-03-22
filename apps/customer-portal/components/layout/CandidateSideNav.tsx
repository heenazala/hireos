'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/dashboard', label: 'Dashboard',    icon: 'dashboard' },
  { href: '/jobs',      label: 'Jobs',         icon: 'work' },
  { href: '/applications', label: 'Applications', icon: 'send', badge: 12 },
  { href: '/tests',     label: 'Tests',        icon: 'quiz', badge: 1 },
  { href: '/interviews', label: 'Interviews',  icon: 'video_chat', badge: 2 },
  { href: '/profile',   label: 'Profile',      icon: 'person' },
];

/**
 * CandidateSideNav — implements stitch/candidate_dashboard nav exactly.
 * surface-container-low bg, active state with border-l + primary color.
 */
export function CandidateSideNav({ activeItem }: { activeItem?: string }) {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen flex flex-col w-64 bg-surface-container-low z-50">

      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
          <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-on-surface">HireOS</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-primary font-mono">
            Intelligence Platform
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 mt-2 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded transition-all duration-150 group border-l-2 ml-[-2px]
                ${isActive
                  ? 'bg-surface-container text-primary border-primary scale-[0.98]'
                  : 'text-outline hover:bg-surface-container/50 hover:text-on-surface-variant border-transparent'
                }`}
            >
              <span
                className={`material-symbols-outlined text-xl ${isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface-variant'}`}
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              <span className="text-sm font-medium flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-mono bg-primary/20 text-primary px-1.5 py-0.5 rounded min-w-[1.25rem] text-center">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer: settings + user */}
      <div className="p-4 space-y-1">
        <Link
          href="/settings"
          className="flex items-center gap-3 px-4 py-2.5 text-outline hover:text-on-surface-variant hover:bg-surface-container/50 rounded transition-colors"
        >
          <span className="material-symbols-outlined text-xl">settings</span>
          <span className="text-sm font-medium">Settings</span>
        </Link>

        {/* User card */}
        <div className="flex items-center gap-3 px-3 py-3 mt-2 bg-surface-container rounded">
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-semibold text-sm flex-shrink-0">
            A
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface truncate">Alex Chen</p>
            <p className="text-[10px] font-mono text-outline truncate">Senior Engineer</p>
          </div>
          <button className="text-outline hover:text-on-surface-variant transition-colors">
            <span className="material-symbols-outlined text-lg">more_vert</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
