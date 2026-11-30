// The council: a semicircle around Zot on desktop, a 3 + 3 grid on mobile.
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
}

export function CouncilCircle({ seats, statuses, onSelect }: CouncilCircleProps) {
  const positions = arcPositions(seats.length, SCENE_LAYOUT.councilArc);
  return (
    <ul
      aria-label={WIZARD_TEXT.councilLabel}
      className="grid w-full grid-cols-3 gap-x-2 gap-y-3 md:absolute md:inset-0 md:block"
    >
      {seats.map((seat, i) => (
        <Wizard
          key={seat.id}
          seat={seat}
          status={statuses[seat.id] ?? IDLE}
          position={positions[i]!}
          delayMs={i * MOTION.seatStaggerMs}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
}
