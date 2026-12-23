// Renders a character-grid sprite (config/sprites.ts) as crisp SVG pixels. Decorative: hidden
// from screen readers, so give the surrounding element a label when the sprite carries meaning.
import type { CSSProperties } from 'react';
import {
  SPRITE_FALLBACK_SCALE,
  type SpriteLayer,
  type SpritePalette,
  type SpriteWidths,
} from '@config/sprites';
import { spriteRuns } from '@/lib/sprites/svg';

export interface PixelLayer extends SpriteLayer {
  className?: string; // e.g. an animation class for one layer (a torch's flame)
  style?: CSSProperties; // e.g. an animation delay, so frames of several layers don't sync
}

interface PixelSpriteProps {
  width: number;
  height: number;
  palette: SpritePalette;
  layers: readonly PixelLayer[];
  widths?: SpriteWidths; // On-screen width per screen size; or set it with a width class
  className?: string;
  style?: CSSProperties; // e.g. a size set from config
}

const WIDTH_CLASSES = 'w-(--sprite-w) md:w-(--sprite-w-md) lg:w-(--sprite-w-lg)';

export function PixelSprite({
  width,
  height,
  palette,
  layers,
  widths,
  className = '',
  style,
}: PixelSpriteProps) {
  const widthStyle = widths && {
    '--sprite-w': `${widths.base}px`,
    '--sprite-w-md': `${widths.md}px`,
    '--sprite-w-lg': `${widths.lg}px`,
  };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      // A built-in width (the height follows from the viewBox). CSS width classes override it.
      width={width * SPRITE_FALLBACK_SCALE}
      className={widths ? `${WIDTH_CLASSES} ${className}` : className}
      style={{ ...(widthStyle as CSSProperties | undefined), ...style }}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {layers.map((layer, i) => (
        <g key={i} className={layer.className} style={layer.style}>
          {spriteRuns(layer, palette).map((r) => (
            <rect
              key={`${r.x}-${r.y}`}
              x={r.x}
              y={r.y}
              width={r.length}
              height={1}
              style={{ fill: r.color }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
