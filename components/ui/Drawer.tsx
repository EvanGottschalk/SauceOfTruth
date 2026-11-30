'use client';
// A side drawer built on the native <dialog> element, which gives focus trapping, Escape to
// close and a backdrop for free. Clicking the backdrop closes it too.
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
}

export function Drawer({ open, onClose, title, closeLabel, children }: DrawerProps) {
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
      className="pixel-frame fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-sm bg-temple-stone p-0 text-temple-text backdrop:bg-temple-bg/70"
    >
      <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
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
