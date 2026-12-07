// The centerpiece: a cauldron of the Sauce of Truth bubbling on its fire. The sauce simmers
// in molten gold, boils while the council speaks, takes on the answer's color when it speaks
// its verdict, and sputters when something goes wrong. Every motion is a CSS frame animation
// (globals.css), switched off under prefers-reduced-motion.
import type { CSSProperties } from 'react';
import { SAUCE_EFFECTS, SAUCE_MOTION } from '@config/sauce';
import {
  CAULDRON_BUBBLES,
  CAULDRON_FIRE_FRAMES,
  CAULDRON_LOGS_LAYER,
  CAULDRON_POT_LAYER,
  CAULDRON_SHIMMER_FRAMES,
  CAULDRON_SIZE,
  CAULDRON_STEAM,
  CAULDRON_WIDTHS,
  cauldronPalette,
} from '@config/sprites';
import { SPRITE_VERSIONS } from '@config/ui_config';
import { SAUCE_TEXT } from '@config/ui_text';
import { PixelSprite, type PixelLayer } from '@/components/ui/PixelSprite';
import type { SauceMood } from '@/lib/temple/askState';
import { sauceShade, type SauceLook } from '@/lib/temple/sauce';

const delay = (ms: number | undefined): CSSProperties => ({ animationDelay: `${ms ?? 0}ms` });

// The fire and its logs, the pot, then everything that moves on and above the sauce.
const LAYERS: readonly PixelLayer[] = [
  ...CAULDRON_FIRE_FRAMES.map((frame, i) => ({ ...frame, className: `anim-fire-${i}` })),
  CAULDRON_LOGS_LAYER,
  CAULDRON_POT_LAYER,
  ...CAULDRON_SHIMMER_FRAMES.map((frame, i) => ({ ...frame, className: `anim-shimmer-${i}` })),
  ...CAULDRON_BUBBLES.flatMap((frames, b) =>
    frames.map((frame, i) => ({
      ...frame,
      className: `anim-bubble-${i}`,
      style: delay(SAUCE_MOTION.bubbleDelaysMs[b]),
    })),
  ),
  ...CAULDRON_STEAM.map((wisp, i) => ({
    ...wisp,
    className: 'sauce-steam',
    style: delay(SAUCE_MOTION.steamDelaysMs[i]),
  })),
];

export function Cauldron({ mood, look }: { mood: SauceMood; look: SauceLook }) {
  const shade = sauceShade(look);
  const glowPx = mood === 'speaking' ? SAUCE_EFFECTS.speakingGlowPx : SAUCE_EFFECTS.glowPx;
  const style = {
    '--sauce-color': shade.surface,
    '--sauce-glow-radius': `${glowPx}px`,
  } as CSSProperties;
  return (
    <div
      role="img"
      aria-label={SAUCE_TEXT.describe(mood, SAUCE_TEXT.colorName(look))}
      data-mood={mood}
      data-tone={look.tone}
      data-testid="cauldron"
      className="cauldron relative isolate flex flex-col items-center"
      style={style}
    >
      <div aria-hidden="true" className="sauce-aura" />
      <PixelSprite
        width={CAULDRON_SIZE.width}
        height={CAULDRON_SIZE.height}
        palette={cauldronPalette(shade)}
        layers={LAYERS}
        widths={CAULDRON_WIDTHS[SPRITE_VERSIONS.cauldron]}
        className={`sauce-glow relative ${mood === 'troubled' ? 'anim-shake' : ''}`}
      />
    </div>
  );
}
