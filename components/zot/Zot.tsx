// Zot at the altar. He listens while the council convenes, raises his staff to speak, and
// shakes his head when something goes wrong.
import {
  ALTAR_LAYERS,
  ALTAR_PALETTE,
  ALTAR_SIZE,
  FIGURE_LAYERS_STAFF_DOWN,
  FIGURE_LAYERS_STAFF_UP,
  FIGURE_SIZE,
  ZOT_BODY_LAYER,
  ZOT_PALETTE,
} from '@config/sprites';
import { ZOT_TEXT } from '@config/ui_text';
import { PixelSprite } from '@/components/ui/PixelSprite';
import type { ZotMood } from '@/lib/temple/askState';

const MOOD_CLASSES: Record<ZotMood, string> = {
  idle: '',
  pondering: 'anim-ponder',
  speaking: 'zot-glow',
  troubled: 'anim-shake',
};

export function Zot({ mood }: { mood: ZotMood }) {
  return (
    <div
      role="img"
      aria-label={ZOT_TEXT.mood[mood]}
      data-mood={mood}
      className="flex flex-col items-center"
    >
      <PixelSprite
        width={FIGURE_SIZE.width}
        height={FIGURE_SIZE.height}
        palette={ZOT_PALETTE}
        layers={[
          ZOT_BODY_LAYER,
          ...(mood === 'speaking' ? FIGURE_LAYERS_STAFF_UP : FIGURE_LAYERS_STAFF_DOWN),
        ]}
        className={`relative w-20 md:w-24 ${MOOD_CLASSES[mood]}`}
      />
      {/* Zot stands behind the altar, so it overlaps his robe */}
      <PixelSprite
        width={ALTAR_SIZE.width}
        height={ALTAR_SIZE.height}
        palette={ALTAR_PALETTE}
        layers={ALTAR_LAYERS}
        className="relative -mt-8 w-28 md:-mt-10 md:w-36"
      />
      <span aria-hidden="true" className="mt-1 font-display text-xs text-temple-gold">
        {ZOT_TEXT.name}
      </span>
    </div>
  );
}
