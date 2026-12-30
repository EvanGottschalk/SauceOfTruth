import type { NextConfig } from 'next';
import { SECURITY_HEADERS_SOURCE, securityHeaders } from './config/security';
import { SHOW_NEXT_DEV_INDICATOR } from './config/ui_config';

const nextConfig: NextConfig = {
  // Hides Next's dev badge (errors still show); see config/ui_config.ts
  ...(SHOW_NEXT_DEV_INDICATOR ? {} : { devIndicators: false as const }),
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
