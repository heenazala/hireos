import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hireos/ui', '@hireos/types'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.hireos.io' }],
  },
};

export default nextConfig;
