import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async rewrites() {
    const API_URL = process.env.API_URL ?? 'http://localhost:8000';
    return [{ source: '/api/:path*', destination: `${API_URL}/api/v1/:path*` }];
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000',
  },
  transpilePackages: ['@hireos/ui', '@hireos/utils', '@hireos/types'],
};

export default nextConfig;
