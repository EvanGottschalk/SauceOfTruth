// Turns character-grid sprites (config/sprites.ts) into pixel runs, and into standalone SVG
// markup for generated images (icons, link previews). Pure, so it's unit-tested.
import { TRANSPARENT_PIXEL, type SpriteLayer, type SpritePalette } from '@config/sprites';

export interface PixelRun {
  x: number;
  y: number;
  length: number;
  color: string;
}

// Each row's runs of the same color become one run, which keeps the output small.
export function spriteRuns(layer: SpriteLayer, palette: SpritePalette): PixelRun[] {
  const runs: PixelRun[] = [];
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

// A standalone SVG document. `scale` multiplies the pixel size of the output.
export function spriteSvg(
  width: number,
  height: number,
  palette: SpritePalette,
  layers: readonly SpriteLayer[],
  scale = 1,
): string {
  const rects = layers
    .flatMap((layer) => spriteRuns(layer, palette))
    .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.length}" height="1" fill="${r.color}"/>`)
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" ` +
    `viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects}</svg>`
  );
}

export const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
