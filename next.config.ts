import type { NextConfig } from 'next';
import { SECURITY_HEADERS_SOURCE, securityHeaders } from './config/security';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Security headers on every response (values in config/security.ts)
  async headers() {
    return [{ source: SECURITY_HEADERS_SOURCE, headers: securityHeaders(process.env.NODE_ENV) }];
  },
};

export default nextConfig;
