// The Apple touch icon (home-screen icon on iOS): the cauldron of golden sauce.
import { ImageResponse } from 'next/og';
import { APPLE_ICON_BACKGROUND, APPLE_ICON_SIZE, ICON_CONTENT_TYPE } from '@config/site_metadata';
import { CauldronIcon } from '@/lib/sprites/images';

export const size = { width: APPLE_ICON_SIZE, height: APPLE_ICON_SIZE };
export const contentType = ICON_CONTENT_TYPE;

export default function AppleIcon() {
  return new ImageResponse(
    <CauldronIcon size={APPLE_ICON_SIZE} background={APPLE_ICON_BACKGROUND} />,
    size,
  );
}
