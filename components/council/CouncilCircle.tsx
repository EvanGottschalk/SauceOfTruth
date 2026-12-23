'use client';
// The council: a semicircle around the cauldron on desktop. On mobile, rows of three, with a
// short last row centered (seven wizards: 3 + 3 + 1). Choosing a wizard opens its speech
// bubble; only one is open at a time.
import { useCallback, useState, type RefObject } from 'react';
import { MOTION, SCENE_LAYOUT } from '@config/ui_config';
import { WIZARD_TEXT } from '@config/ui_text';
import type { AskState, SeatStatus } from '@/lib/temple/askState';
import { arcPositions, type Seat } from '@/lib/temple/seats';
import { Wizard } from './Wizard';

const IDLE: SeatStatus = { kind: 'idle' };

interface CouncilCircleProps {
  seats: readonly Seat[];
  statuses: AskState['seats'];
  onSelect: (oracleId: string) => void;
  boundsRef: RefObject<HTMLElement | null>; // The scene, which speech bubbles stay inside
}

export function CouncilCircle({ seats, statuses, onSelect, boundsRef }: CouncilCircleProps) {
  const positions = arcPositions(seats.length, SCENE_LAYOUT.councilArc);
  const [bubbleId, setBubbleId] = useState<string | null>(null);
  const toggleBubble = useCallback(
    (id: string) => setBubbleId((open) => (open === id ? null : id)),
    [],
  );
  const closeBubble = useCallback(() => setBubbleId(null), []);
  // On desktop the list covers the whole scene, so it lets clicks through to the cauldron
  // beneath it; each wizard takes its own clicks back (Wizard.tsx).
  return (
    <ul
      aria-label={WIZARD_TEXT.councilLabel}
      className="flex w-full flex-wrap justify-center gap-y-3 md:pointer-events-none md:absolute md:inset-0 md:block"
    >
      {seats.map((seat, i) => (
        <Wizard
          key={seat.id}
          seat={seat}
          status={statuses[seat.id] ?? IDLE}
          position={positions[i]!}
          delayMs={i * MOTION.seatStaggerMs}
          onSelect={onSelect}
          bubbleOpen={bubbleId === seat.id}
          onToggleBubble={toggleBubble}
          onCloseBubble={closeBubble}
          boundsRef={boundsRef}
        />
      ))}
    </ul>
  );
}
