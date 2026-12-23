// The site logo: the golden cauldron from the browser-tab icon, drawn as crisp pixels.
// SiteLogo is the picture alone (decorative; e.g. beside the About title). SiteLogoLink pins it
// to the page's top-left corner as a link home. Sizes and spacing are in SITE_LOGO.
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { HOME_PATH } from '@config/site_metadata';
import { CAULDRON_ICON, GOLDEN_CAULDRON_PALETTE } from '@config/sprites';
import { SITE_LOGO } from '@config/ui_config';
import { TEMPLE_TEXT } from '@config/ui_text';
import { PixelSprite } from '@/components/ui/PixelSprite';

export function SiteLogo({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <PixelSprite
      width={CAULDRON_ICON.width}
      height={CAULDRON_ICON.height}
      palette={GOLDEN_CAULDRON_PALETTE}
      layers={CAULDRON_ICON.layers}
      className={`block ${className}`}
      style={style}
    />
  );
}

const { sizePx, offsetPx } = SITE_LOGO.corner;
const CORNER_STYLE = {
  '--logo-w': `${sizePx.base}px`,
  '--logo-w-sm': `${sizePx.sm}px`,
  '--logo-inset': `${offsetPx.base}px`,
  '--logo-inset-sm': `${offsetPx.sm}px`,
} as CSSProperties;

export function SiteLogoLink() {
  return (
    <Link
      href={HOME_PATH}
      aria-label={TEMPLE_TEXT.logoLabel}
      title={TEMPLE_TEXT.logoLabel}
      style={CORNER_STYLE}
      className="absolute top-(--logo-inset) left-(--logo-inset) z-30 block sm:top-(--logo-inset-sm) sm:left-(--logo-inset-sm)"
    >
      <SiteLogo className="w-(--logo-w) sm:w-(--logo-w-sm)" />
    </Link>
  );
}

// How far the header must stay from the left edge, on screens where it would otherwise run under
// the logo (see TempleHeader).
export const LOGO_CLEARANCE_PX = offsetPx.sm + sizePx.sm + SITE_LOGO.corner.titleGapPx;
