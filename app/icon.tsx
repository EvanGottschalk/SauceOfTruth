// App icons: the cauldron of golden sauce, generated at build time in each size listed in
// APP_ICONS.
import { ImageResponse } from 'next/og';
import { APP_ICONS, ICON_CONTENT_TYPE } from '@config/site_metadata';
import { CauldronIcon } from '@/lib/sprites/images';

export function generateImageMetadata() {
  return APP_ICONS.map(({ id, size }) => ({
    id,
    size: { width: size, height: size },
    contentType: ICON_CONTENT_TYPE,
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const iconId = await id;
  const { size, background } = APP_ICONS.find((icon) => icon.id === iconId) ?? APP_ICONS[0];
  return new ImageResponse(<CauldronIcon size={size} background={background} />, {
    width: size,
    height: size,
  });
}
