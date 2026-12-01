// One council wizard: its sprite in its provider's color, a status badge and its name.
// Once it has spoken (or stayed silent), choosing it opens its entry in "The Council's Words".
import type { CSSProperties } from 'react';
import { FIGURE_SIZE, WIZARD_BODY_LAYER, WIZARD_POSE, wizardPalette } from '@config/sprites';
import { WIZARD_TEXT } from '@config/ui_text';
import { PixelSprite } from '@/components/ui/PixelSprite';
import type { SeatStatus } from '@/lib/temple/askState';
import type { Seat, SeatPosition } from '@/lib/temple/seats';

const SPRITE_CLASSES: Record<SeatStatus['kind'], string> = {
  idle: '',
  pondering: 'anim-ponder',
  answered: 'wizard-glow',
  silent: 'opacity-40 grayscale',
};

const BADGE_CLASSES: Record<SeatStatus['kind'], string> = {
  idle: '',
  pondering: 'text-temple-text-dim',
  answered: 'text-(--seat-color)',
  silent: 'text-temple-text-dim',
};

interface WizardProps {
  seat: Seat;
  status: SeatStatus;
  position: SeatPosition; // Used on desktop only (the arc); mobile uses the grid
  delayMs: number; // Staggers this wizard's animations so the council doesn't move in lockstep
  onSelect: (oracleId: string) => void;
}

const POSE = WIZARD_POSE;

export function Wizard({ seat, status, position, delayMs, onSelect }: WizardProps) {
  const kind = status.kind;
  const style = {
    '--seat-x': `${position.xPct}%`,
    '--seat-y': `${position.yPct}%`,
    '--seat-color': seat.color,
    '--seat-delay': `${delayMs}ms`,
  } as CSSProperties;
  return (
    <li
      className="flex w-1/3 justify-center md:absolute md:w-auto md:top-(--seat-y) md:left-(--seat-x) md:-translate-x-1/2 md:-translate-y-full"
      style={style}
    >
      <button
        type="button"
        disabled={kind === 'idle' || kind === 'pondering'}
        onClick={() => onSelect(seat.id)}
        aria-label={WIZARD_TEXT.label(seat.displayName, WIZARD_TEXT.status[kind])}
        data-status={kind}
        className="flex min-h-11 min-w-11 flex-col items-center gap-1 p-1 disabled:cursor-default"
      >
        <span aria-hidden="true" className={`h-4 font-display text-xs ${BADGE_CLASSES[kind]}`}>
          {WIZARD_TEXT.badge[kind]}
        </span>
        <PixelSprite
          width={FIGURE_SIZE.width}
          height={FIGURE_SIZE.height}
          palette={wizardPalette(seat.color)}
          layers={[
            WIZARD_BODY_LAYER,
            ...POSE.staff,
            { ...POSE.gem, className: kind === 'silent' ? '' : 'anim-twinkle' },
          ]}
          className={`w-12 md:w-16 ${SPRITE_CLASSES[kind]}`}
        />
        <span
          aria-hidden="true"
          className={`text-sm ${kind === 'silent' ? 'text-temple-text-dim' : 'text-temple-text'}`}
        >
          {seat.displayName}
        </span>
      </button>
    </li>
  );
}
