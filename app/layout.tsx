import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import { PRIVY_ENV } from '@config/accounts';
import { bodyFont, displayFont } from '@config/fonts';
import {
  SITE_COLOR_SCHEME,
  SITE_DESCRIPTION,
  SITE_LANG,
  SITE_LOCALE,
  SITE_NAME,
  SITE_THEME_COLOR,
  SITE_TITLE,
  SITE_TITLE_TEMPLATE,
  SITE_URL,
} from '@config/site_metadata';
import { THEME_CSS_VARIABLES } from '@config/ui_config';
import { AccountProvider } from '@/components/account/AccountProvider';
import { DevicePixelRatio } from '@/components/ui/DevicePixelRatio';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: SITE_TITLE_TEMPLATE },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: SITE_THEME_COLOR,
  colorScheme: SITE_COLOR_SCHEME,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang={SITE_LANG}
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
      style={THEME_CSS_VARIABLES as CSSProperties}
    >
      <body className="flex min-h-full flex-col">
        <DevicePixelRatio />
        {/* The Privy app ID is public; it's read here on the server so no NEXT_PUBLIC_ copy is needed */}
        <AccountProvider appId={process.env[PRIVY_ENV.appId] || null}>{children}</AccountProvider>
      </body>
    </html>
  );
}
