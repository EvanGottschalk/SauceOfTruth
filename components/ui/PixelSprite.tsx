// Renders a character-grid sprite (config/sprites.ts) as crisp SVG pixels. Decorative: hidden
// from screen readers, so give the surrounding element a label when the sprite carries meaning.
import type { CSSProperties } from 'react';
import {
  SNAP_SPRITES_TO_SCREEN_PIXELS,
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

// Each screen size picks its width into --sprite-w-now. `pixel-snap` (app/globals.css) then
// rounds it to whole physical pixels per art pixel; without it the width is used as given.
const WIDTH_CLASSES =
  '[--sprite-w-now:var(--sprite-w)] md:[--sprite-w-now:var(--sprite-w-md)] lg:[--sprite-w-now:var(--sprite-w-lg)] w-(--sprite-w-now)';
const SNAP_CLASS = 'pixel-snap';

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
    '--sprite-art-w': width,
  };
  const widthClasses = SNAP_SPRITES_TO_SCREEN_PIXELS
    ? `${WIDTH_CLASSES} ${SNAP_CLASS}`
    : WIDTH_CLASSES;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      // A built-in width (the height follows from the viewBox). CSS width classes override it.
      width={width * SPRITE_FALLBACK_SCALE}
      className={widths ? `${widthClasses} ${className}` : className}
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
