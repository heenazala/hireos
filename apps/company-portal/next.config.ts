import type { NextConfig } from 'next';

/**
 * Company Portal Next.js config.
 * Proxies /api/* → Python FastAPI backend on port 8000.
 */
const nextConfig: NextConfig = {
  async rewrites() {
    const API_URL = process.env.API_URL ?? 'http://localhost:8000';
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/v1/:path*` },
    ];
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000',
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.hireos.io' },
      { protocol: 'https', hostname: '*.amazonaws.com' },
    ],
  },
  transpilePackages: ['@hireos/ui', '@hireos/utils', '@hireos/types'],
};

export default nextConfig;
