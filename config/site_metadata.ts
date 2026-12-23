// Site-wide metadata used by the Next.js `metadata` and `viewport` exports in app/layout.tsx.
// Drives <title>, <meta description>, Open Graph and Twitter/X link previews, plus the generated
// link-preview image and icons, the PWA manifest, robots.txt, sitemap.xml, and the 404/error pages.
import { THEME_COLORS } from './ui_config';

// Production URL of the deployed site. Must be an absolute URL with protocol.
// TODO: update to the real production domain when known.
export const SITE_URL = 'http://localhost:3000';

// Short site name. Appears as the suffix on browser tabs and as og:site_name.
export const SITE_NAME = 'The Sauce of Truth';

// Default page title. Shown in the browser tab and in link previews.
export const SITE_TITLE = 'The Sauce of Truth — Ask the Council of AI Wizards';

// Title template applied to child pages. `%s` is replaced with the page's own title.
export const SITE_TITLE_TEMPLATE = `%s | ${SITE_NAME}`;

// One-to-two sentence pitch for search results and link previews (~150–160 characters).
export const SITE_DESCRIPTION =
  'Ask one question, hear from many AI minds. The Sauce of Truth polls a council of LLMs and tells you where they agree — and where they don’t.';

// Default OpenGraph locale.
export const SITE_LOCALE = 'en_US';

// Language attribute on <html>.
export const SITE_LANG = 'en';

// Mobile browser chrome color; matches the cave background so the frame blends in.
export const SITE_THEME_COLOR = THEME_COLORS.bg;

// The temple is always dark; prevents a white flash and darkens native controls.
export const SITE_COLOR_SCHEME: 'dark' | 'light' | 'normal' | 'dark light' | 'light dark' = 'dark';

// The Temple's path (links back from the 404 and error pages; the sitemap's only entry).
export const HOME_PATH = '/';

// Link-preview image (app/opengraph-image.tsx): the cauldron and the council, drawn from the
// sprites. With an odd number of wizards, the middle one stands behind the cauldron.
export const OG_IMAGE = {
  alt: 'A cauldron of golden sauce bubbling on a fire, with the council of AI wizards around it',
  size: { width: 1200, height: 630 },
  contentType: 'image/png',
  // Pixel size of the cauldron and of each wizard in the image, for each sprite version
  // (SPRITE_VERSIONS, config/ui_config.ts). The detailed cauldron and the detailed and shaded
  // wizards share one size, so their pixels match.
  wizardScales: { classic: 6, detailed: 6, shaded: 6 },
  cauldronScales: { classic: 8, detailed: 6 },
  titleSize: 64, // Font size of the title, in px
  taglineSize: 30,
  titleSpacing: 2, // Letter spacing of the title, in px
  paddingPx: 48, // Space inside the frame
  framePx: 12, // Stone border around the card
  textGapPx: 12, // Between title and tagline
  figureGapPx: 16, // Between neighboring wizards
  cauldronMarginPx: 24, // Extra space on each side of the cauldron
  torchGlowAlpha: '44', // Hex alpha of the golden glow behind the cauldron
} as const;

// App icons (app/icon.tsx, app/apple-icon.tsx): the cauldron of golden sauce. `background`
// puts it on the cave color; without it, the area around the cauldron is transparent.
// Each `id` becomes a URL: /icon/<id>.
export const APP_ICONS = [
  { id: 'small', size: 32, background: false }, // Browser tab
  { id: 'pwa', size: 192, background: true }, // Installed app
  { id: 'large', size: 512, background: true }, // Installed app splash screen
] as const;
export const APPLE_ICON_SIZE = 180;
export const APPLE_ICON_BACKGROUND = true; // Keep on: iOS fills transparent areas with black
export const ICON_FILL = 0.85; // How much of the icon's width the cauldron fills
export const ICON_CONTENT_TYPE = 'image/png';

// PWA manifest (app/manifest.ts).
export const MANIFEST = {
  shortName: 'Sauce of Truth',
  display: 'standalone',
} as const;

// robots.txt (app/robots.ts). The API route has nothing for search engines.
export const ROBOTS = { allow: '/', disallow: ['/api/'] } as const;

// The 404 page (app/not-found.tsx).
export const NOT_FOUND_TEXT = {
  title: 'Lost in the Caves',
  heading: 'You have wandered off the path',
  body: 'No chamber of the temple lies here, traveler. The torches are this way.',
  back: 'Return to the Temple',
} as const;

// The error pages (app/error.tsx, and app/global-error.tsx if the whole page fails).
export const ERROR_PAGE_TEXT = {
  title: 'The Torches Have Gone Out',
  heading: 'The torches have gone out',
  body: 'Something went wrong in the temple. Relight the torches, or return to the entrance.',
  retry: 'Relight the torches',
  back: 'Return to the Temple',
} as const;
