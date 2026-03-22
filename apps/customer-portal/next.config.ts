import type { NextConfig } from 'next';

/**
 * Next.js configuration for customer-portal.
 *
 * KEY CHANGE from NestJS to Python:
 * Rewrites route old Next.js API paths to the new Python FastAPI backend.
 * This means existing code calling /api/... will be transparently proxied.
 *
 * BEFORE: /api/jobs → Next.js app/api/jobs/route.ts
 * AFTER:  /api/jobs → http://localhost:8000/api/v1/jobs (Python)
 */
const nextConfig: NextConfig = {
  async rewrites() {
    const API_URL = process.env.API_URL ?? 'http://localhost:8000';
    return [
      // Proxy all /api/* calls to Python FastAPI
      // This is the key migration path: no code changes needed in pages
      {
        source:      '/api/:path*',
        destination: `${API_URL}/api/v1/:path*`,
      },
    ];
  },

  // Environment variables exposed to the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000',
  },

  // Image domains for company logos
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.hireos.io' },
      { protocol: 'https', hostname: '*.amazonaws.com' },
    ],
  },

  // Compiler options
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Turborepo: transpile shared packages
  transpilePackages: ['@hireos/ui', '@hireos/utils', '@hireos/types'],
};

export default nextConfig;
