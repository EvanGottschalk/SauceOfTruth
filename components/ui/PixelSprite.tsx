// Renders a character-grid sprite (config/sprites.ts) as crisp SVG pixels. Runs of the same
// color in a row become one <rect>, which keeps the DOM small. Decorative: hidden from
// screen readers, so give the surrounding element a label when the sprite carries meaning.
import { TRANSPARENT_PIXEL, type SpriteLayer, type SpritePalette } from '@config/sprites';

export interface PixelLayer extends SpriteLayer {
  className?: string; // e.g. an animation class for one layer (a torch's flame)
}

interface PixelSpriteProps {
  width: number;
  height: number;
  palette: SpritePalette;
  layers: readonly PixelLayer[];
  className?: string;
}

interface Run {
  x: number;
  y: number;
  length: number;
  color: string;
}

function toRuns(layer: SpriteLayer, palette: SpritePalette): Run[] {
  const runs: Run[] = [];
  const dx = layer.dx ?? 0;
  const dy = layer.dy ?? 0;
  layer.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const color = palette[ch];
      if (ch !== TRANSPARENT_PIXEL && color) {
        runs.push({ x: x + dx, y: y + dy, length: end - x, color });
      }
      x = end;
    }
  });
  return runs;
}

export function PixelSprite({ width, height, palette, layers, className }: PixelSpriteProps) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {layers.map((layer, i) => (
        <g key={i} className={layer.className}>
          {toRuns(layer, palette).map((r) => (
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
