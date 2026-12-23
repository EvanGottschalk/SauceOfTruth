'use client';
// A dialog built on the native <dialog> element, which gives focus trapping, Escape to close and
// a backdrop for free. Clicking the backdrop closes it too. 'side' slides in from the right
// (Past Prophecies); 'center' is a modal in the middle of the screen (About the Temple).
// The dialog is a flex column that never scrolls; only its inner column does. (The inner column
// once copied the dialog's max-height, overflowed it by the border width and caused a second
// scrollbar.)
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  placement?: 'side' | 'center';
  children: ReactNode;
}

const PLACEMENT_CLASSES = {
  side: 'inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-sm',
  center: 'm-auto max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-xl',
} as const;

export function Drawer({
  open,
  onClose,
  title,
  closeLabel,
  placement = 'side',
  children,
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
      {/* Only this inner column scrolls; the dialog itself never does, so there's one scrollbar. */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-sm leading-relaxed text-temple-gold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 shrink-0 px-2 text-temple-text-dim hover:text-temple-torch-glow"
          >
            {closeLabel}
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
