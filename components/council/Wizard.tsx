'use client';
// One council wizard: its sprite in its provider's color, a status badge and its name.
// Choosing it opens its speech bubble (SageBubble), where it says who it is. Once it has spoken
// (or stayed silent), the bubble also links to its entry in "The Council's Words".
import { useId, useRef, type CSSProperties, type RefObject } from 'react';
import { WIZARD_ART, wizardHeadAndTorso } from '@config/sprites';
import {
  DEFAULT_SAGE_SETTINGS,
  EFFECT_SIZES,
  SAGE_BUBBLE,
  SAGES,
  SPRITE_VERSIONS,
  type SageSettings,
} from '@config/ui_config';
import { WIZARD_TEXT } from '@config/ui_text';
import { PixelSprite } from '@/components/ui/PixelSprite';
import type { SeatStatus } from '@/lib/temple/askState';
import type { Seat, SeatPosition } from '@/lib/temple/seats';
import { SageBubble } from './SageBubble';
import { useSageNod } from './useSageNod';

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
  onSelect: (oracleId: string) => void; // Opens its entry in "The Council's Words"
  bubbleOpen: boolean;
  onToggleBubble: (oracleId: string) => void;
  onCloseBubble: () => void;
  boundsRef: RefObject<HTMLElement | null>; // The scene, which the bubble stays inside
}

const ART = WIZARD_ART[SPRITE_VERSIONS.wizards]; // Classic, detailed or shaded (config/ui_config.ts)
// The head is drawn twice: at rest, and lowered (hidden). While the sage bobs (useSageNod),
// globals.css swaps the two frames. Swapping drawn frames, rather than moving
// the head with a CSS transform, keeps it on the same pixel grid as the rest of the sprite.
const { head: HEAD, torso: TORSO } = wizardHeadAndTorso(ART);
const HEAD_LAYER = { ...HEAD, className: 'sage-head' };
const HEAD_DOWN_LAYER = {
  ...HEAD,
  dy: (HEAD.dy ?? 0) + EFFECT_SIZES.sageNodDropPixels,
  className: 'sage-head-down',
};

export function Wizard({
  seat,
  status,
  position,
  delayMs,
  onSelect,
  bubbleOpen,
  onToggleBubble,
  onCloseBubble,
  boundsRef,
}: WizardProps) {
  const kind = status.kind;
  const bubbleId = useId();
  const sageRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const spriteRef = useRef<HTMLSpanElement>(null);
  const { nodding, nod } = useSageNod(); // Head bob: hover, click, keyboard focus and passive
  const sage: SageSettings =
    (SAGES as Record<string, SageSettings>)[seat.id] ?? DEFAULT_SAGE_SETTINGS;
  const style = {
    // The arc's position, then this sage's own offset from config/ui_config.ts (SAGES)
    '--seat-x': `calc(${position.xPct}% + ${sage.xOffsetPx}px)`,
    '--seat-y': `calc(${position.yPct}% + ${sage.yOffsetPx}px)`,
    '--seat-color': seat.color,
    '--seat-delay': `${delayMs}ms`,
    // Wizards nearer the front of the arc overlap those behind; an open bubble is above them all
    zIndex: bubbleOpen ? SAGE_BUBBLE.zIndex : Math.round(position.yPct),
  } as CSSProperties;
  return (
    <li
      ref={sageRef}
      className="flex w-1/3 justify-center md:pointer-events-auto md:absolute md:w-auto md:top-(--seat-y) md:left-(--seat-x) md:-translate-x-1/2 md:-translate-y-full"
      style={style}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          nod();
          onToggleBubble(seat.id);
        }}
        onPointerEnter={nod}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) nod(); // Keyboard focus, not a click
        }}
        aria-label={WIZARD_TEXT.label(seat.displayName, WIZARD_TEXT.status[kind])}
        aria-expanded={bubbleOpen}
        aria-controls={bubbleOpen ? bubbleId : undefined}
        data-status={kind}
        className={`sage ${nodding ? 'sage-nodding' : ''} flex min-h-11 min-w-11 cursor-pointer flex-col items-center gap-1 p-1`}
      >
        <span aria-hidden="true" className={`h-4 font-display text-xs ${BADGE_CLASSES[kind]}`}>
          {WIZARD_TEXT.badge[kind]}
        </span>
        <span ref={spriteRef} className="flex">
          <PixelSprite
            width={ART.size.width}
            height={ART.size.height}
            palette={ART.palette(seat.color)}
            layers={[
              TORSO,
              HEAD_LAYER,
              HEAD_DOWN_LAYER,
              ...ART.pose.staff,
              { ...ART.pose.gem, className: kind === 'silent' ? '' : 'anim-twinkle' },
            ]}
            widths={ART.widths}
            className={SPRITE_CLASSES[kind]}
          />
        </span>
        <span
          aria-hidden="true"
          className={`text-sm ${kind === 'silent' ? 'text-temple-text-dim' : 'text-temple-text'}`}
        >
          {seat.displayName}
        </span>
      </button>
      {bubbleOpen && (
        <SageBubble
          id={bubbleId}
          oracleId={seat.id}
          name={seat.displayName}
          canReadWords={kind === 'answered' || kind === 'silent'}
          boundsRef={boundsRef}
          spriteRef={spriteRef}
          sageRef={sageRef}
          buttonRef={buttonRef}
          onClose={onCloseBubble}
          onReadWords={() => {
            onCloseBubble();
            onSelect(seat.id);
          }}
        />
      )}
    </li>
  );
}
