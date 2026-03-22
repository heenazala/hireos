'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { cn } from '../utils';

// ════════════════════════════════
// INPUT
// Replaces plain <input> with design-system styling.
// Focus state: primary ring (no border approach per design doc).
// ════════════════════════════════

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?:       string;
  error?:       string;
  hint?:        string;
  leadingIcon?: string;   // Material Symbol name
  trailingIcon?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, leadingIcon, trailingIcon, id, ...props }, ref) => {
    const inputId = id ?? React.useId();

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[10px] font-mono uppercase tracking-widest text-on-surface-variant mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leadingIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px] pointer-events-none">
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              // Minimalist: filled bg, no bottom line, ring focus
              'w-full bg-surface-container-lowest rounded',
              'px-3 py-2.5 text-sm text-on-surface',
              'placeholder:text-outline outline-none',
              'transition-all duration-150',
              'focus:ring-1 focus:ring-primary/60',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              error && 'ring-1 ring-error/60',
              leadingIcon && 'pl-9',
              trailingIcon && 'pr-9',
              className,
            )}
            {...props}
          />
          {trailingIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[18px] pointer-events-none">
              {trailingIcon}
            </span>
          )}
        </div>
        {error && (
          <p className="mt-1.5 text-[10px] font-mono text-error">{error}</p>
        )}
        {hint && !error && (
          <p className="mt-1.5 text-[10px] font-mono text-outline">{hint}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';


// ════════════════════════════════
// CARD
// Surface-container wrapper.
// Elevation via tonal layering, not shadows (per design doc).
// ════════════════════════════════

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?:   boolean;
  elevated?: boolean;  // use surface-container-high instead of surface-container
  bordered?: boolean;
}

export function Card({ className, padded = true, elevated = false, bordered = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg',
        elevated ? 'bg-surface-container-high' : 'bg-surface-container',
        bordered && 'border border-outline-variant/10',
        padded && 'p-5',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-between pb-4 mb-4 border-b border-outline-variant/10', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-sm font-semibold text-on-surface', className)} {...props}>
      {children}
    </h3>
  );
}


// ════════════════════════════════
// MODAL (Dialog)
// Uses Radix Dialog with HireOS glassmorphism overlay.
// Follows "popovers use surface-container-highest" rule.
// ════════════════════════════════

interface ModalProps {
  open:         boolean;
  onOpenChange: (open: boolean) => void;
  title:        string;
  description?: string;
  children:     React.ReactNode;
  size?:        'sm' | 'md' | 'lg' | 'xl';
  footer?:      React.ReactNode;
}

const modalSizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

export function Modal({ open, onOpenChange, title, description, children, size = 'md', footer }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Backdrop */}
        <Dialog.Overlay
          className="fixed inset-0 z-50 bg-background/60 backdrop-blur-[6px] data-[state=open]:animate-fade-in"
        />

        {/* Panel */}
        <Dialog.Content
          className={cn(
            'fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
            'w-full mx-4',
            modalSizes[size],
            'bg-surface-container-highest',
            'rounded-xl shadow-drawer',
            'border border-outline-variant/15',
            'data-[state=open]:animate-scale-in',
            'outline-none',
          )}
        >
          {/* Header */}
          <div className="flex items-start justify-between p-5 pb-4 border-b border-outline-variant/10">
            <div>
              <Dialog.Title className="text-base font-bold text-on-surface">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-sm text-outline mt-1">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close className="text-outline hover:text-on-surface transition-colors ml-4">
              <span className="material-symbols-outlined">close</span>
            </Dialog.Close>
          </div>

          {/* Content */}
          <div className="p-5">{children}</div>

          {/* Footer */}
          {footer && (
            <div className="px-5 pb-5 flex justify-end gap-3">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}


// ════════════════════════════════
// DATA TABLE
// High-density table following "Bloomberg Terminal" aesthetic.
// No divider lines — alternating tonal rows separate items.
// Hover state: surface-container-highest + 2px left primary accent.
// ════════════════════════════════

export interface Column<T> {
  key:       keyof T | string;
  label:     string;
  width?:    string;
  className?: string;
  render?:   (value: T[keyof T], row: T) => React.ReactNode;
  mono?:     boolean;
}

interface DataTableProps<T extends { id: string }> {
  columns:    Column<T>[];
  data:       T[];
  onRowClick?: (row: T) => void;
  loading?:   boolean;
  emptyMessage?: string;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  onRowClick,
  loading = false,
  emptyMessage = 'No data found',
  className,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className={cn('rounded-lg overflow-hidden', className)}>
        {/* Header skeleton */}
        <div className="px-5 py-2.5 bg-surface-container-low border-b border-outline-variant/10 flex gap-4">
          {columns.map((col) => (
            <div key={String(col.key)} className={cn('h-2.5 bg-surface-container rounded shimmer', col.width ?? 'flex-1')} />
          ))}
        </div>
        {/* Row skeletons */}
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={cn('px-5 py-4 flex gap-4', i % 2 === 1 && 'bg-surface-container-low/30')}>
            {columns.map((col) => (
              <div key={String(col.key)} className={cn('h-3 bg-surface-container-high rounded shimmer', col.width ?? 'flex-1')} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('rounded-lg overflow-hidden', className)}>
      {/* Column headers — mono, uppercase, tight tracking */}
      <div className="px-5 py-2.5 bg-surface-container-low border-b border-outline-variant/10 flex items-center gap-4">
        {columns.map((col) => (
          <div key={String(col.key)} className={cn('flex-1', col.width)}>
            <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
              {col.label}
            </span>
          </div>
        ))}
      </div>

      {/* Rows */}
      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-outline">
          <span className="material-symbols-outlined text-3xl mb-2">inbox</span>
          <p className="text-sm">{emptyMessage}</p>
        </div>
      ) : (
        data.map((row, i) => (
          <div
            key={row.id}
            onClick={() => onRowClick?.(row)}
            className={cn(
              'px-5 py-3.5 flex items-center gap-4',
              'border-l-2 border-transparent',
              'transition-all duration-100',
              i % 2 === 1 && 'bg-surface-container-low/40',
              onRowClick && 'cursor-pointer hover:bg-surface-container-highest hover:border-primary',
            )}
          >
            {columns.map((col) => {
              const value = (row as any)[col.key];
              const rendered = col.render ? col.render(value, row) : value;
              return (
                <div
                  key={String(col.key)}
                  className={cn(
                    'flex-1 min-w-0',
                    col.width,
                    col.className,
                    col.mono && 'font-mono text-xs',
                  )}
                >
                  {rendered != null ? rendered : (
                    <span className="text-outline text-xs">—</span>
                  )}
                </div>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}
