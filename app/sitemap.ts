import type { MetadataRoute } from 'next';
import { HOME_PATH, SITE_URL } from '@config/site_metadata';

// V1 has one page: the Temple.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: new URL(HOME_PATH, SITE_URL).toString() }];
}
