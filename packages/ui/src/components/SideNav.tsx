'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../utils';

export interface NavItem {
  href:   string;
  label:  string;
  icon:   string;  // Material Symbols name
  badge?: number;
}

interface SideNavProps {
  items:      NavItem[];
  logo?:      React.ReactNode;
  footer?:    React.ReactNode;
  collapsed?: boolean;
  className?: string;
}

/**
 * SideNav — shared across all HireOS portals.
 * Follows the "No-Line Rule": boundaries defined by surface color shifts, never borders.
 * Active state: surface-container bg + 2px primary left accent + scale-[0.98].
 */
export function SideNav({ items, logo, footer, collapsed = false, className }: SideNavProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen flex flex-col z-50 transition-all duration-200',
        collapsed ? 'w-16' : 'w-64',
        'bg-surface-container-low', // No border — surface shift defines boundary
        className
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-3 p-6', collapsed && 'justify-center px-4')}>
        <div className="w-8 h-8 flex-shrink-0 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
          <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-lg font-bold tracking-tight text-on-surface">HireOS</h1>
            <p className="text-[10px] uppercase tracking-[0.25em] text-primary font-mono">
              Intelligence Platform
            </p>
          </div>
        )}
        {logo}
      </div>

      {/* Navigation */}
      <nav className="flex-1 mt-2 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 rounded transition-all duration-150 group',
                isActive
                  ? 'bg-surface-container text-primary border-l-2 border-primary scale-[0.98] ml-[-2px]'
                  : 'text-outline hover:bg-surface-container/50 hover:text-on-surface border-l-2 border-transparent ml-[-2px]'
              )}
            >
              <span
                className={cn(
                  'material-symbols-outlined text-xl transition-all',
                  isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface-variant'
                )}
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {item.icon}
              </span>
              {!collapsed && (
                <>
                  <span className="text-sm font-medium flex-1">{item.label}</span>
                  {item.badge != null && item.badge > 0 && (
                    <span className="text-[10px] font-mono bg-primary/20 text-primary px-1.5 py-0.5 rounded min-w-[1.25rem] text-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      {footer && (
        <div className="p-4 border-t border-outline-variant/10">
          {footer}
        </div>
      )}
    </aside>
  );
}

/**
 * SideNavUserCard — user info shown at bottom of nav
 */
interface SideNavUserCardProps {
  name:     string;
  email:    string;
  role:     string;
  avatar?:  string;
  collapsed?: boolean;
}

export function SideNavUserCard({ name, email, role, avatar, collapsed }: SideNavUserCardProps) {
  return (
    <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
      <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center flex-shrink-0 text-on-primary font-semibold text-sm">
        {avatar ? (
          <img src={avatar} alt={name} className="w-full h-full rounded-full object-cover" />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>
      {!collapsed && (
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-on-surface truncate">{name}</p>
          <p className="text-[10px] font-mono text-outline truncate">{role}</p>
        </div>
      )}
    </div>
  );
}
