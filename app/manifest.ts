import type { MetadataRoute } from 'next';
import {
  APP_ICONS,
  HOME_PATH,
  ICON_CONTENT_TYPE,
  MANIFEST,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_THEME_COLOR,
} from '@config/site_metadata';

// The PWA manifest. Icons point at the generated icon routes (app/icon.tsx).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: MANIFEST.shortName,
    description: SITE_DESCRIPTION,
    start_url: HOME_PATH,
    display: MANIFEST.display,
    background_color: SITE_THEME_COLOR,
    theme_color: SITE_THEME_COLOR,
    icons: APP_ICONS.map(({ id, size }) => ({
      src: `/icon/${id}`,
      sizes: `${size}x${size}`,
      type: ICON_CONTENT_TYPE,
    })),
  };
}
