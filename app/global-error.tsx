'use client'; // Error boundaries must be Client Components

import type { CSSProperties } from 'react';
import { bodyFont, displayFont } from '@config/fonts';
import { ERROR_PAGE_TEXT, HOME_PATH, SITE_LANG } from '@config/site_metadata';
import { THEME_CSS_VARIABLES } from '@config/ui_config';
import { NOTICE_LINK_CLASSES, TempleNotice } from '@/components/temple/TempleNotice';
import { PixelButton } from '@/components/ui/PixelButton';
import './globals.css';

// Shown only if the root layout itself fails. It replaces the whole document, so it brings its
// own <html>, fonts and theme. A plain <a> reloads the page fully, which is what's needed here.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html
      lang={SITE_LANG}
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
      style={THEME_CSS_VARIABLES as CSSProperties}
    >
      <body className="flex min-h-full flex-col">
        <title>{ERROR_PAGE_TEXT.title}</title>
        <TempleNotice heading={ERROR_PAGE_TEXT.heading} body={ERROR_PAGE_TEXT.body}>
          <PixelButton onClick={() => retry()}>{ERROR_PAGE_TEXT.retry}</PixelButton>
          <a href={HOME_PATH} className={NOTICE_LINK_CLASSES}>
            {ERROR_PAGE_TEXT.back}
          </a>
        </TempleNotice>
      </body>
    </html>
  );
}
