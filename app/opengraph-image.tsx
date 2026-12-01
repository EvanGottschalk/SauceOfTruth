// The link-preview image (Open Graph; X/Twitter falls back to it): the cauldron and the council.
import { ImageResponse } from 'next/og';
import { ORACLES } from '@config/oracles';
import { OG_IMAGE } from '@config/site_metadata';
import { TempleCard } from '@/lib/sprites/images';

export const alt = OG_IMAGE.alt;
export const size = OG_IMAGE.size;
export const contentType = OG_IMAGE.contentType;

export default function OpenGraphImage() {
  const colors = ORACLES.filter((o) => o.enabled).map((o) => o.color);
  return new ImageResponse(<TempleCard wizardColors={colors} />, OG_IMAGE.size);
}
