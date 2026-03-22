import type { Config } from 'tailwindcss';
import { tailwindExtend } from '../../packages/ui/src/tokens';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: { extend: tailwindExtend },
  plugins: [],
};

export default config;
