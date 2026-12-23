'use client';
// A sage's speech bubble: who it is and what its AI model is known for (SAGE_INTRO_TEXT).
// It opens above the sage if it fits, else below it, else beside it (on the side toward the
// middle of the scene), and is kept inside the scene (`boundsRef`). Its tail points at the sage.
// Once the sage has answered or stayed silent, the bubble also offers that sage's entry in
// "The Council's Words".
// Closes with its "X", Escape (focus returns to the sage), or a click anywhere outside the sage.
// Position is set directly on the element before paint, so it never flashes in the wrong spot.
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import {
  BUBBLE_TAIL_LAYER,
  BUBBLE_TAIL_OVERLAP_ROWS,
  BUBBLE_TAIL_PALETTE,
  BUBBLE_TAIL_SIDE_LAYER,
  BUBBLE_TAIL_SIDE_SIZE,
  BUBBLE_TAIL_SIZE,
  CLOSE_X_LAYER,
  CLOSE_X_PALETTE,
  CLOSE_X_SIZE,
} from '@config/sprites';
import { EFFECT_SIZES, SAGE_BUBBLE } from '@config/ui_config';
import { SAGE_BUBBLE_TEXT, SAGE_INTRO_FALLBACK, SAGE_INTRO_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelSprite } from '@/components/ui/PixelSprite';

// Where the bubble sits relative to the sage
type Side = 'above' | 'below' | 'left' | 'right';

// One tail pixel is one trim width, so the tail's border and trim match the bubble's frame.
const TAIL_PIXEL_PX = EFFECT_SIZES.frameTrimPx;
const TAIL_BASE_PX = BUBBLE_TAIL_SIZE.width * TAIL_PIXEL_PX; // Across the tail, where it meets the bubble
const TAIL_OVERLAP_PX = BUBBLE_TAIL_OVERLAP_ROWS * TAIL_PIXEL_PX;
const TAIL_OUTSIDE_PX = (BUBBLE_TAIL_SIZE.height - BUBBLE_TAIL_OVERLAP_ROWS) * TAIL_PIXEL_PX;
// The tail is positioned from the bubble's padding box, inside the border; only its trim row
// overlaps that box, the rest covers the border.
const TAIL_INSIDE_PX = TAIL_OVERLAP_PX - EFFECT_SIZES.frameBorderPx;
// The tail stays clear of the bubble's corners
const TAIL_MIN_OFFSET_PX = EFFECT_SIZES.frameBorderPx + TAIL_BASE_PX / 2 + TAIL_PIXEL_PX;

const { closeIcon } = SAGE_BUBBLE;

const BUBBLE_STYLE = {
  '--tail-base': `${TAIL_BASE_PX}px`,
  '--tail-overlap': `${TAIL_INSIDE_PX}px`,
  zIndex: SAGE_BUBBLE.zIndex,
  padding: SAGE_BUBBLE.paddingPx + EFFECT_SIZES.frameTrimPx,
  // Room for the X beside the name
  paddingRight: closeIcon.insetPx + closeIcon.sizePx + closeIcon.hitPaddingPx,
} as CSSProperties;

const TEXT_STYLE: CSSProperties = {
  color: SAGE_BUBBLE.textColor,
  fontSize: SAGE_BUBBLE.fontSizePx,
  lineHeight: SAGE_BUBBLE.lineHeight,
};

const CLOSE_STYLE: CSSProperties = {
  top: closeIcon.insetPx - closeIcon.hitPaddingPx,
  right: closeIcon.insetPx - closeIcon.hitPaddingPx,
  padding: closeIcon.hitPaddingPx,
};

// The tail for a bubble above or below the sage, pointing down (flipped up when below)
const TAIL_CLASSES =
  'pointer-events-none absolute hidden w-(--tail-base) left-[calc(var(--tail-at)-var(--tail-base)/2)] ' +
  'group-data-[side=above]:block group-data-[side=above]:top-[calc(100%-var(--tail-overlap))] ' +
  'group-data-[side=below]:block group-data-[side=below]:bottom-[calc(100%-var(--tail-overlap))] group-data-[side=below]:-scale-y-100';
// The tail for a bubble beside the sage, pointing right (flipped left when the bubble is right)
const SIDE_TAIL_CLASSES =
  'pointer-events-none absolute hidden top-[calc(var(--tail-at)-var(--tail-base)/2)] ' +
  'group-data-[side=left]:block group-data-[side=left]:left-[calc(100%-var(--tail-overlap))] ' +
  'group-data-[side=right]:block group-data-[side=right]:right-[calc(100%-var(--tail-overlap))] group-data-[side=right]:-scale-x-100';
const SIDE_TAIL_STYLE: CSSProperties = {
  width: BUBBLE_TAIL_SIDE_SIZE.width * TAIL_PIXEL_PX,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

interface SageBubbleProps {
  id: string;
  oracleId: string;
  name: string;
  canReadWords: boolean; // The sage has answered or stayed silent, so it has an entry
  boundsRef: RefObject<HTMLElement | null>; // The scene: the bubble stays inside it
  spriteRef: RefObject<HTMLElement | null>; // The tail points at the sprite
  sageRef: RefObject<HTMLElement | null>; // The sage's list item: clicks inside it don't close
  buttonRef: RefObject<HTMLButtonElement | null>; // Focus returns here on Escape
  onClose: () => void;
  onReadWords: () => void;
}

export function SageBubble({
  id,
  oracleId,
  name,
  canReadWords,
  boundsRef,
  spriteRef,
  sageRef,
  buttonRef,
  onClose,
  onReadWords,
}: SageBubbleProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      const bounds = boundsRef.current;
      const sprite = spriteRef.current;
      const button = buttonRef.current;
      const parent = el?.offsetParent;
      if (!el || !bounds || !sprite || !button || !parent) return;
      const b = bounds.getBoundingClientRect();
      const s = sprite.getBoundingClientRect();
      const under = button.getBoundingClientRect().bottom; // Below the sage's name
      const m = SAGE_BUBBLE.edgeMarginPx;
      const reach = SAGE_BUBBLE.gapPx + TAIL_OUTSIDE_PX; // From the sage to the bubble's edge
      const centerX = s.left + s.width / 2;
      const centerY = s.top + s.height / 2;

      // Sets the width, then returns the height it gives
      const sizeTo = (width: number) => {
        el.style.width = `${width}px`;
        return el.offsetHeight;
      };

      // Above or below: centered on the sage, kept inside the scene
      let width = Math.min(SAGE_BUBBLE.maxWidthPx, b.width - 2 * m);
      let height = sizeTo(width);
      let left = clamp(centerX - width / 2, b.left + m, b.right - m - width);
      let top = s.top - reach - height;
      let side: Side = 'above';
      if (top < b.top + m) {
        top = under + reach;
        side = 'below';
      }
      if (side === 'below' && top + height > b.bottom - m) {
        // Beside: toward the middle of the scene, centered on the sage's height
        side = centerX < b.left + b.width / 2 ? 'right' : 'left';
        const room =
          side === 'right' ? b.right - m - (s.right + reach) : s.left - reach - (b.left + m);
        width = Math.min(SAGE_BUBBLE.maxWidthPx, room);
        height = sizeTo(width);
        left = side === 'right' ? s.right + reach : s.left - reach - width;
        top = clamp(centerY - height / 2, b.top + m, b.bottom - m - height);
      }

      // Absolute positions count from inside the parent's border
      const p = parent.getBoundingClientRect();
      el.style.left = `${left - p.left - parent.clientLeft}px`;
      el.style.top = `${top - p.top - parent.clientTop}px`;
      el.dataset.side = side;
      // Where the tail meets the bubble, from the padding box's edge like the tail's own position
      const along = side === 'above' || side === 'below';
      const tailAt = along
        ? clamp(centerX - left, TAIL_MIN_OFFSET_PX, width - TAIL_MIN_OFFSET_PX)
        : clamp(centerY - top, TAIL_MIN_OFFSET_PX, height - TAIL_MIN_OFFSET_PX);
      el.style.setProperty('--tail-at', `${tailAt - EFFECT_SIZES.frameBorderPx}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    if (boundsRef.current) observer.observe(boundsRef.current);
    return () => observer.disconnect();
  }, [boundsRef, spriteRef, buttonRef, canReadWords]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      onClose();
      buttonRef.current?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!sageRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose, sageRef, buttonRef]);

  return (
    <div
      ref={ref}
      id={id}
      role="group"
      aria-label={SAGE_BUBBLE_TEXT.title(name)}
      data-testid="sage-bubble"
      data-side="above"
      style={BUBBLE_STYLE}
      className="group pixel-frame absolute flex flex-col gap-2 bg-temple-stone text-left"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={SAGE_BUBBLE_TEXT.close}
        title={SAGE_BUBBLE_TEXT.close}
        style={CLOSE_STYLE}
        className="absolute cursor-pointer text-temple-text-dim hover:text-temple-torch-glow"
      >
        <PixelSprite
          width={CLOSE_X_SIZE.width}
          height={CLOSE_X_SIZE.height}
          palette={CLOSE_X_PALETTE}
          layers={[CLOSE_X_LAYER]}
          className="block"
          style={{ width: closeIcon.sizePx, height: closeIcon.sizePx }}
        />
      </button>
      <p className="font-display text-xs" style={{ color: SAGE_BUBBLE.nameColor }}>
        {SAGE_BUBBLE_TEXT.title(name)}
      </p>
      <p style={TEXT_STYLE}>{SAGE_INTRO_TEXT[oracleId] ?? SAGE_INTRO_FALLBACK(name)}</p>
      {canReadWords && (
        <div>
          <PixelButton variant="quiet" className="cursor-pointer" onClick={onReadWords}>
            {SAGE_BUBBLE_TEXT.readWords(name)}
          </PixelButton>
        </div>
      )}
      <PixelSprite
        width={BUBBLE_TAIL_SIZE.width}
        height={BUBBLE_TAIL_SIZE.height}
        palette={BUBBLE_TAIL_PALETTE}
        layers={[BUBBLE_TAIL_LAYER]}
        className={TAIL_CLASSES}
      />
      <PixelSprite
        width={BUBBLE_TAIL_SIDE_SIZE.width}
        height={BUBBLE_TAIL_SIDE_SIZE.height}
        palette={BUBBLE_TAIL_PALETTE}
        layers={[BUBBLE_TAIL_SIDE_LAYER]}
        className={SIDE_TAIL_CLASSES}
        style={SIDE_TAIL_STYLE}
      />
    </div>
  );
}
