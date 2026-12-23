'use client';
// A dialog built on the native <dialog> element, which gives focus trapping, Escape to close and
// a backdrop for free. Clicking the backdrop closes it too. 'side' slides in from the right
// (Past Prophecies); 'center' is a modal in the middle of the screen (About the Temple).
// The dialog is a flex column that never scrolls; only its inner column does. (The inner column
// once copied the dialog's max-height, overflowed it by the border width and caused a second
// scrollbar.) The inner column sits just inside the gold trim, so its scrollbar can't cover the
// trim's right edge.
// closeStyle 'text' shows the close label as a word; 'icon' shows a pixel "X" pinned to the
// top-right corner (size and spacing in DIALOG_CLOSE_ICON), with the label as its accessible name.
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { CLOSE_X_LAYER, CLOSE_X_PALETTE, CLOSE_X_SIZE } from '@config/sprites';
import { DIALOG_CLOSE_ICON, DIALOG_PADDING_PX, EFFECT_SIZES } from '@config/ui_config';
import { PixelSprite } from '@/components/ui/PixelSprite';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  closeStyle?: 'text' | 'icon';
  placement?: 'side' | 'center';
  children: ReactNode;
}

const PLACEMENT_CLASSES = {
  side: 'inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-sm',
  center: 'm-auto max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-xl',
} as const;

const { sizePx, topPx, rightPx, hitPaddingPx, titleGapPx } = DIALOG_CLOSE_ICON;

// The button's padding is the hit area, so pull it out by that much to keep the X itself at
// topPx / rightPx from the edges.
const CLOSE_ICON_BUTTON_STYLE: CSSProperties = {
  top: topPx - hitPaddingPx,
  right: rightPx - hitPaddingPx,
  padding: hitPaddingPx,
};
const CLOSE_ICON_STYLE: CSSProperties = { width: sizePx, height: sizePx };
const COLUMN_STYLE: CSSProperties = { padding: DIALOG_PADDING_PX };
// Keeps a long title (or a narrow phone) from running under the X. The title's right edge is
// already the trim plus the column's padding in from the edge, so only the rest is added.
const TITLE_BESIDE_ICON_STYLE: CSSProperties = {
  paddingRight: Math.max(
    0,
    sizePx + rightPx + titleGapPx - DIALOG_PADDING_PX - EFFECT_SIZES.frameTrimPx,
  ),
};

export function Drawer({
  open,
  onClose,
  title,
  closeLabel,
  closeStyle = 'text',
  placement = 'side',
  children,
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const iconClose = closeStyle === 'icon';

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // A click on the backdrop
      }}
      className={`pixel-frame fixed overflow-hidden bg-temple-stone p-0 text-temple-text backdrop:bg-temple-bg/70 open:flex open:flex-col ${PLACEMENT_CLASSES[placement]}`}
    >
      {iconClose && (
        // First in the DOM, so it gets focus when the dialog opens, as the "Close" word did
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          title={closeLabel}
          style={CLOSE_ICON_BUTTON_STYLE}
          className="absolute z-10 text-temple-text-dim hover:text-temple-torch-glow"
        >
          <PixelSprite
            width={CLOSE_X_SIZE.width}
            height={CLOSE_X_SIZE.height}
            palette={CLOSE_X_PALETTE}
            layers={[CLOSE_X_LAYER]}
            className="block"
            style={CLOSE_ICON_STYLE}
          />
        </button>
      )}
      {/* Only this inner column scrolls; the dialog itself never does, so there's one scrollbar. */}
      <div
        style={COLUMN_STYLE}
        className="m-(--temple-frame-trim) flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="font-display text-sm leading-relaxed text-temple-gold"
            style={iconClose ? TITLE_BESIDE_ICON_STYLE : undefined}
          >
            {title}
          </h2>
          {!iconClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 shrink-0 px-2 text-temple-text-dim hover:text-temple-torch-glow"
            >
              {closeLabel}
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
