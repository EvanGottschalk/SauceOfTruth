// The cave temple: the cauldron of sauce at the center, the council of wizards around it, and
// optional pillars and wall torches (switched on or off in SCENE_DECOR, config/ui_config.ts).
import { useId, useRef } from 'react';
import { PILLAR_LAYERS, PILLAR_PALETTE, PILLAR_SIZE } from '@config/sprites';
import { SCENE_DECOR } from '@config/ui_config';
import { SAUCE_TEXT, TEMPLE_TEXT } from '@config/ui_text';
import { CouncilCircle } from '@/components/council/CouncilCircle';
import { Cauldron } from '@/components/sauce/Cauldron';
import { PixelSprite } from '@/components/ui/PixelSprite';
import type { AskState, SauceMood } from '@/lib/temple/askState';
import type { SauceLook } from '@/lib/temple/sauce';
import type { Seat } from '@/lib/temple/seats';
import { Torch } from './Torch';

interface TempleSceneProps {
  seats: readonly Seat[];
  statuses: AskState['seats'];
  mood: SauceMood;
  look: SauceLook;
  onSelectWizard: (oracleId: string) => void;
  onOpenAbout: () => void; // Clicking the cauldron opens "About the Sauce"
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

export function TempleScene({
  seats,
  statuses,
  mood,
  look,
  onSelectWizard,
  onOpenAbout,
}: TempleSceneProps) {
  const sceneRef = useRef<HTMLElement>(null); // The sages' speech bubbles stay inside it
  const cauldronStateId = useId();
  return (
    <section
      ref={sceneRef}
      aria-label={TEMPLE_TEXT.sceneLabel}
      data-torches={SCENE_DECOR.torches}
      className="temple-cave relative isolate flex flex-col items-center gap-5 overflow-hidden px-3 pt-6 pb-6 md:block md:aspect-(--temple-scene-aspect) md:p-0"
    >
      {SCENE_DECOR.pillars && (
        <>
          <Pillar className="left-0" />
          <Pillar className="right-0" />
        </>
      )}
      {SCENE_DECOR.torches && (
        <>
          <Torch className="absolute top-4 left-4 w-4 md:top-20 md:left-14 md:w-6" />
          <Torch className="absolute top-4 right-4 w-4 md:top-20 md:right-14 md:w-6" />
        </>
      )}
      <div className="relative md:absolute md:top-(--temple-centerpiece-y) md:left-1/2 md:-translate-x-1/2 md:-translate-y-full">
        {/* Clicking the cauldron opens "About the Sauce", like the "?" by the tagline. A
            button's contents aren't read out, so the sauce's state is its description. */}
        <button
          type="button"
          onClick={onOpenAbout}
          aria-label={TEMPLE_TEXT.cauldronLabel}
          aria-describedby={cauldronStateId}
          title={TEMPLE_TEXT.cauldronLabel}
          className="flex cursor-pointer"
        >
          <Cauldron mood={mood} look={look} />
        </button>
        <span id={cauldronStateId} className="sr-only">
          {SAUCE_TEXT.describe(mood, SAUCE_TEXT.colorName(look))}
        </span>
      </div>
      <CouncilCircle
        seats={seats}
        statuses={statuses}
        onSelect={onSelectWizard}
        boundsRef={sceneRef}
      />
    </section>
  );
}
