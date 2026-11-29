// Site-wide metadata used by the Next.js `metadata` and `viewport` exports in app/layout.tsx.
// Drives <title>, <meta description>, Open Graph and Twitter/X link previews.
// OG image, robots, sitemap, manifest, and 404/error copy are added in Phase 5.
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
  'Ask one question, hear from many AI minds. Zot polls a council of LLMs and tells you where they agree — and where they don’t.';

// Default OpenGraph locale.
export const SITE_LOCALE = 'en_US';

// Language attribute on <html>.
export const SITE_LANG = 'en';

// Mobile browser chrome color; matches the cave background so the frame blends in.
export const SITE_THEME_COLOR = THEME_COLORS.bg;

// The temple is always dark; prevents a white flash and darkens native controls.
export const SITE_COLOR_SCHEME: 'dark' | 'light' | 'normal' | 'dark light' | 'light dark' = 'dark';
