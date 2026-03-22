import type { Config } from 'tailwindcss';

/**
 * Shared Tailwind config for all HireOS Next.js apps.
 * Inline tokens instead of importing from packages to avoid
 * circular resolution during build.
 */
const sharedConfig: Omit<Config, 'content'> = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Surfaces (The "No-Line" rule: boundaries via color shift) ──
        background:                  '#121315',
        surface:                     '#121315',
        'surface-dim':               '#121315',
        'surface-container-lowest':  '#0d0e0f',
        'surface-container-low':     '#1b1c1d',
        'surface-container':         '#1f2021',
        'surface-container-high':    '#292a2b',
        'surface-container-highest': '#343536',
        'surface-bright':            '#38393a',
        'surface-variant':           '#343536',
        'surface-tint':              '#b4c5ff',
        // ── Primary ──
        primary:                '#b4c5ff',
        'primary-container':    '#638aff',
        'primary-fixed':        '#dbe1ff',
        'primary-fixed-dim':    '#b4c5ff',
        'on-primary':           '#002979',
        'on-primary-container': '#00236b',
        'inverse-primary':      '#1453d6',
        // ── Secondary ──
        secondary:                '#ffb4a4',
        'secondary-container':    '#7f2f1e',
        'on-secondary':           '#5e1708',
        'on-secondary-container': '#ff9f8a',
        // ── Tertiary (AI / amber accent) ──
        tertiary:                '#f6bc75',
        'tertiary-container':    '#ba8745',
        'on-tertiary':           '#472a00',
        'on-tertiary-container': '#3e2400',
        // ── Error ──
        error:                '#ffb4ab',
        'error-container':    '#93000a',
        'on-error':           '#690005',
        'on-error-container': '#ffdad6',
        // ── Text ──
        'on-background':      '#e3e2e3',
        'on-surface':         '#e3e2e3',
        'on-surface-variant': '#c3c6d7',
        outline:              '#8d90a0',
        'outline-variant':    '#434654',
        // ── Inverse ──
        'inverse-surface':    '#e3e2e3',
        'inverse-on-surface': '#303032',
      },
      fontFamily: {
        sans:     ['Inter', 'system-ui', 'sans-serif'],
        mono:     ['Berkeley Mono', 'ui-monospace', 'Menlo', 'monospace'],
        headline: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.125rem',   // 2px — sharp professional edge
        lg:      '0.25rem',    // 4px
        xl:      '0.5rem',     // 8px
        '2xl':   '0.75rem',    // 12px — never on buttons
        full:    '9999px',
      },
      boxShadow: {
        sm:     '0 2px 8px rgba(0,0,0,0.2)',
        md:     '0 4px 16px rgba(0,0,0,0.3)',
        lg:     '0 8px 24px rgba(0,0,0,0.35)',
        drawer: '0 20px 40px rgba(0,0,0,0.4)',
        glow:   '0 0 20px rgba(180,197,255,0.12)',
      },
      backgroundImage: {
        'primary-gradient': 'linear-gradient(135deg, #b4c5ff, #638aff)',
        'surface-gradient': 'linear-gradient(180deg, #1f2021, #121315)',
      },
      animation: {
        'fade-in':   'fadeIn 0.2s ease',
        'slide-up':  'slideUp 0.2s ease',
        'scale-in':  'scaleIn 0.15s ease',
        'shimmer':   'shimmer 1.5s infinite linear',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                            to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.95)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer: { from: { backgroundPosition: '-200% 0' },           to:   { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
};

export default sharedConfig;
