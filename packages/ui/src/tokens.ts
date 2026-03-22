/**
 * HireOS Design System — "The Cognitive Architect"
 * Tokens extracted from Stitch design files
 * Bloomberg Terminal precision meets Linear UX
 */

export const colors = {
  // ── Core Surfaces (use bg-shift, never borders) ──
  background:              '#121315',
  surface:                 '#121315',
  surfaceDim:              '#121315',
  surfaceContainerLowest:  '#0d0e0f',
  surfaceContainerLow:     '#1b1c1d',
  surfaceContainer:        '#1f2021',
  surfaceContainerHigh:    '#292a2b',
  surfaceContainerHighest: '#343536',
  surfaceBright:           '#38393a',
  surfaceVariant:          '#343536',
  surfaceTint:             '#b4c5ff',

  // ── Primary (Electric Periwinkle) ──
  primary:               '#b4c5ff',
  primaryContainer:      '#638aff',
  primaryFixed:          '#dbe1ff',
  primaryFixedDim:       '#b4c5ff',
  onPrimary:             '#002979',
  onPrimaryContainer:    '#00236b',
  onPrimaryFixed:        '#00174c',
  onPrimaryFixedVariant: '#003daa',
  inversePrimary:        '#1453d6',

  // ── Secondary (Warm Coral) ──
  secondary:               '#ffb4a4',
  secondaryContainer:      '#7f2f1e',
  secondaryFixed:          '#ffdad3',
  secondaryFixedDim:       '#ffb4a4',
  onSecondary:             '#5e1708',
  onSecondaryContainer:    '#ff9f8a',
  onSecondaryFixed:        '#3e0500',
  onSecondaryFixedVariant: '#7c2d1c',

  // ── Tertiary (Amber Gold — AI accent) ──
  tertiary:               '#f6bc75',
  tertiaryContainer:      '#ba8745',
  tertiaryFixed:          '#ffddb8',
  tertiaryFixedDim:       '#f6bc75',
  onTertiary:             '#472a00',
  onTertiaryContainer:    '#3e2400',
  onTertiaryFixed:        '#2a1700',
  onTertiaryFixedVariant: '#653e00',

  // ── Error ──
  error:            '#ffb4ab',
  errorContainer:   '#93000a',
  onError:          '#690005',
  onErrorContainer: '#ffdad6',

  // ── Text ──
  onBackground:    '#e3e2e3',
  onSurface:       '#e3e2e3',
  onSurfaceVariant: '#c3c6d7',
  outline:         '#8d90a0',
  outlineVariant:  '#434654',

  // ── Inverse ──
  inverseSurface:   '#e3e2e3',
  inverseOnSurface: '#303032',
} as const;

export const typography = {
  fontFamily: {
    sans:  ['Inter', 'sans-serif'],
    mono:  ['Berkeley Mono', 'ui-monospace', 'monospace'],
  },
  // Scale following design system
  displayLg:   { size: '3.5rem',    weight: '800', tracking: '-0.03em' },
  displayMd:   { size: '2.75rem',   weight: '700', tracking: '-0.02em' },
  headlineLg:  { size: '2rem',      weight: '700', tracking: '-0.02em' },
  headlineMd:  { size: '1.75rem',   weight: '600', tracking: '-0.02em' },
  headlineSm:  { size: '1.5rem',    weight: '600', tracking: '-0.02em' },
  titleLg:     { size: '1.125rem',  weight: '600', tracking: '-0.01em' },
  titleMd:     { size: '1rem',      weight: '500', tracking: 'normal' },
  titleSm:     { size: '0.875rem',  weight: '500', tracking: 'normal' },
  bodyLg:      { size: '1rem',      weight: '400', tracking: 'normal' },
  bodyMd:      { size: '0.875rem',  weight: '400', tracking: 'normal' },
  bodySm:      { size: '0.75rem',   weight: '400', tracking: 'normal' },
  labelLg:     { size: '0.875rem',  weight: '500', tracking: '0.01em' },
  labelMd:     { size: '0.75rem',   weight: '500', tracking: '0.06em' },
  labelSm:     { size: '0.6875rem', weight: '500', tracking: '0.06em' },
} as const;

export const spacing = {
  // HireOS spacing scale
  1:  '0.25rem',   // 4px
  2:  '0.5rem',    // 8px
  3:  '0.75rem',   // 12px
  4:  '1rem',      // 16px
  5:  '1.25rem',   // 20px
  6:  '1.5rem',    // 24px
  7:  '1.75rem',   // 28px — major module gap
  8:  '2rem',      // 32px
  10: '2.5rem',    // 40px
  12: '3rem',      // 48px
  16: '4rem',      // 64px
  20: '5rem',      // 80px
  24: '6rem',      // 96px
} as const;

export const borderRadius = {
  DEFAULT: '0.125rem',  // 2px — "sharp" professional
  lg:      '0.25rem',   // 4px
  xl:      '0.5rem',    // 8px
  full:    '0.75rem',   // 12px — never for buttons
} as const;

export const shadows = {
  // Ambient shadows — tinted, never pure black
  sm:     '0 2px 8px rgba(0, 0, 0, 0.2)',
  md:     '0 4px 16px rgba(0, 0, 0, 0.3)',
  lg:     '0 8px 24px rgba(0, 0, 0, 0.35)',
  drawer: '0 20px 40px rgba(0, 0, 0, 0.4)',
  glow:   '0 0 20px rgba(180, 197, 255, 0.12)',
} as const;

export const animation = {
  fast:    '150ms ease',
  normal:  '200ms ease',
  slow:    '350ms ease',
  spring:  '400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

// Tailwind config extend object (used in all apps' tailwind.config.ts)
export const tailwindExtend = {
  colors: {
    // Surfaces
    background:                colors.background,
    surface:                   colors.surface,
    'surface-dim':             colors.surfaceDim,
    'surface-container-lowest': colors.surfaceContainerLowest,
    'surface-container-low':   colors.surfaceContainerLow,
    'surface-container':       colors.surfaceContainer,
    'surface-container-high':  colors.surfaceContainerHigh,
    'surface-container-highest': colors.surfaceContainerHighest,
    'surface-bright':          colors.surfaceBright,
    'surface-variant':         colors.surfaceVariant,
    'surface-tint':            colors.surfaceTint,
    // Primary
    primary:                   colors.primary,
    'primary-container':       colors.primaryContainer,
    'primary-fixed':           colors.primaryFixed,
    'primary-fixed-dim':       colors.primaryFixedDim,
    'on-primary':              colors.onPrimary,
    'on-primary-container':    colors.onPrimaryContainer,
    'inverse-primary':         colors.inversePrimary,
    // Secondary
    secondary:                 colors.secondary,
    'secondary-container':     colors.secondaryContainer,
    'on-secondary':            colors.onSecondary,
    'on-secondary-container':  colors.onSecondaryContainer,
    // Tertiary
    tertiary:                  colors.tertiary,
    'tertiary-container':      colors.tertiaryContainer,
    'on-tertiary':             colors.onTertiary,
    'on-tertiary-container':   colors.onTertiaryContainer,
    // Error
    error:                     colors.error,
    'error-container':         colors.errorContainer,
    'on-error':                colors.onError,
    // Text
    'on-background':           colors.onBackground,
    'on-surface':              colors.onSurface,
    'on-surface-variant':      colors.onSurfaceVariant,
    outline:                   colors.outline,
    'outline-variant':         colors.outlineVariant,
    // Inverse
    'inverse-surface':         colors.inverseSurface,
    'inverse-on-surface':      colors.inverseOnSurface,
  },
  fontFamily: {
    sans:  typography.fontFamily.sans,
    mono:  typography.fontFamily.mono,
    headline: typography.fontFamily.sans,
    body:  typography.fontFamily.sans,
    label: typography.fontFamily.sans,
  },
  borderRadius: borderRadius,
  boxShadow: {
    sm:     shadows.sm,
    md:     shadows.md,
    lg:     shadows.lg,
    drawer: shadows.drawer,
    glow:   shadows.glow,
  },
};
