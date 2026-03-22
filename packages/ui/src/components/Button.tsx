'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils';

/**
 * HireOS Button — "The Cognitive Architect" design system
 * Primary uses gradient fill, Secondary uses surface-container-high,
 * Tertiary is ghost. NO bubbly rounded corners — max radius is 0.25rem.
 */
const buttonVariants = cva(
  // Base — tight radius, fast transition, no pure-white text
  'inline-flex items-center justify-center gap-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 select-none',
  {
    variants: {
      variant: {
        // Primary: gradient from primary→primary-container
        primary: [
          'bg-gradient-to-br from-primary to-primary-container',
          'text-on-primary',
          'hover:brightness-110 active:brightness-90',
          'shadow-glow',
        ],
        // Secondary: surface-container-high bg, ghost border
        secondary: [
          'bg-surface-container-high',
          'text-on-surface',
          'border border-outline-variant/20',
          'hover:bg-surface-container-highest hover:border-outline-variant/40',
          'active:bg-surface-container',
        ],
        // Tertiary: ghost — no bg until hover
        tertiary: [
          'bg-transparent',
          'text-primary',
          'hover:bg-surface-variant/60',
          'active:bg-surface-variant',
        ],
        // Destructive
        destructive: [
          'bg-error-container',
          'text-on-error-container',
          'hover:brightness-110',
        ],
        // AI/amber special — tertiary color
        ai: [
          'bg-tertiary-container/40',
          'text-tertiary',
          'border border-tertiary-container/30',
          'hover:bg-tertiary-container/60',
        ],
        // Link style
        link: [
          'bg-transparent text-primary-fixed-dim underline-offset-4',
          'hover:underline',
        ],
      },
      size: {
        sm:   'h-7  px-3   text-xs  rounded',
        md:   'h-9  px-4   text-sm  rounded',
        lg:   'h-11 px-5   text-base rounded-lg',
        icon: 'h-9  w-9              rounded',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        disabled={disabled || loading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin h-3.5 w-3.5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { buttonVariants };
