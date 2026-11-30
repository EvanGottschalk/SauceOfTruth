// The cave temple: pillars and torches on the walls, Zot at the central altar, and the
// council around him.
import { PILLAR_LAYERS, PILLAR_PALETTE, PILLAR_SIZE } from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { CouncilCircle } from '@/components/council/CouncilCircle';
import { PixelSprite } from '@/components/ui/PixelSprite';
import { Zot } from '@/components/zot/Zot';
import type { AskState, ZotMood } from '@/lib/temple/askState';
import type { Seat } from '@/lib/temple/seats';
import { Torch } from './Torch';

interface TempleSceneProps {
  seats: readonly Seat[];
  statuses: AskState['seats'];
  mood: ZotMood;
  onSelectWizard: (oracleId: string) => void;
}

function Pillar({ className }: { className: string }) {
  return (
    <PixelSprite
      width={PILLAR_SIZE.width}
      height={PILLAR_SIZE.height}
      palette={PILLAR_PALETTE}
      layers={PILLAR_LAYERS}
      className={`absolute bottom-(--temple-floor-bottom) hidden w-10 md:block ${className}`}
    />
  );
}

export function TempleScene({ seats, statuses, mood, onSelectWizard }: TempleSceneProps) {
  return (
    <section
      aria-label={TEMPLE_TEXT.sceneLabel}
      className="temple-cave relative flex flex-col items-center gap-5 overflow-hidden px-3 pt-6 pb-6 md:block md:aspect-(--temple-scene-aspect) md:p-0"
    >
      <Pillar className="left-0" />
      <Pillar className="right-0" />
      <Torch className="absolute top-4 left-4 w-4 md:top-20 md:left-14 md:w-6" />
      <Torch className="absolute top-4 right-4 w-4 md:top-20 md:right-14 md:w-6" />
      <div className="relative md:absolute md:top-(--temple-zot-y) md:left-1/2 md:-translate-x-1/2 md:-translate-y-full">
        <Zot mood={mood} />
      </div>
      <CouncilCircle seats={seats} statuses={statuses} onSelect={onSelectWizard} />
    </section>
  );
}
