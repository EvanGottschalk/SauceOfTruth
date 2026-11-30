// App icons: Zot's portrait, generated at build time in each size listed in APP_ICONS.
import { ImageResponse } from 'next/og';
import { APP_ICONS, ICON_CONTENT_TYPE } from '@config/site_metadata';
import { PortraitIcon } from '@/lib/sprites/images';

export function generateImageMetadata() {
  return APP_ICONS.map(({ id, size }) => ({
    id,
    size: { width: size, height: size },
    contentType: ICON_CONTENT_TYPE,
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const iconId = await id;
  const { size } = APP_ICONS.find((icon) => icon.id === iconId) ?? APP_ICONS[0];
  return new ImageResponse(<PortraitIcon size={size} />, { width: size, height: size });
}
