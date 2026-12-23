// One council wizard: its sprite in its provider's color, a status badge and its name.
// Once it has spoken (or stayed silent), choosing it opens its entry in "The Council's Words".
import type { CSSProperties } from 'react';
import { WIZARD_ART } from '@config/sprites';
import {
  DEFAULT_SAGE_SETTINGS,
  SAGES,
  SPRITE_VERSIONS,
  type SageSettings,
} from '@config/ui_config';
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

const ART = WIZARD_ART[SPRITE_VERSIONS.wizards]; // Classic, detailed or shaded (config/ui_config.ts)

export function Wizard({ seat, status, position, delayMs, onSelect }: WizardProps) {
  const kind = status.kind;
  const sage: SageSettings =
    (SAGES as Record<string, SageSettings>)[seat.id] ?? DEFAULT_SAGE_SETTINGS;
  const style = {
    // The arc's position, then this sage's own offset from config/ui_config.ts (SAGES)
    '--seat-x': `calc(${position.xPct}% + ${sage.xOffsetPx}px)`,
    '--seat-y': `calc(${position.yPct}% + ${sage.yOffsetPx}px)`,
    '--seat-color': seat.color,
    '--seat-delay': `${delayMs}ms`,
    zIndex: Math.round(position.yPct), // Wizards nearer the front of the arc overlap those behind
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
          width={ART.size.width}
          height={ART.size.height}
          palette={ART.palette(seat.color)}
          layers={[
            ART.body,
            ...ART.pose.staff,
            { ...ART.pose.gem, className: kind === 'silent' ? '' : 'anim-twinkle' },
          ]}
          widths={ART.widths}
          className={SPRITE_CLASSES[kind]}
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
