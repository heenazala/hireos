import type { Config } from 'tailwindcss';
import { tailwindExtend } from '../../../packages/ui/src/tokens';

/**
 * HireOS shared Tailwind configuration.
 * All apps extend this config — ensuring consistent design token usage.
 */
const config: Omit<Config, 'content'> = {
  darkMode: 'class',
  theme: {
    extend: {
      ...tailwindExtend,
      animation: {
        'fade-in':      'fadeIn 0.2s ease',
        'slide-up':     'slideUp 0.2s ease',
        'slide-right':  'slideRight 0.2s ease',
        'scale-in':     'scaleIn 0.15s ease',
        'shimmer':      'shimmer 1.5s infinite linear',
        'spin-slow':    'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                    to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideRight: { from: { opacity: '0', transform: 'translateX(-6px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.95)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
      },
      backgroundImage: {
        'primary-gradient':  'linear-gradient(135deg, #b4c5ff, #638aff)',
        'surface-gradient':  'linear-gradient(180deg, #1f2021, #121315)',
        'shimmer-gradient':  'linear-gradient(90deg, transparent, rgba(180,197,255,0.05), transparent)',
      },
    },
  },
  plugins: [],
};

export default config;
