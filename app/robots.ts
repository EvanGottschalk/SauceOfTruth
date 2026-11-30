import type { MetadataRoute } from 'next';
import { ROBOTS, SITE_URL } from '@config/site_metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ROBOTS.allow, disallow: [...ROBOTS.disallow] },
    sitemap: new URL('/sitemap.xml', SITE_URL).toString(),
  };
}
