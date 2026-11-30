// A section that starts collapsed: a toggle button (aria-expanded / aria-controls) and the
// region it shows or hides. Controlled by the parent, so a wizard click elsewhere can open it.
import { useId, type ReactNode } from 'react';
import { COLLAPSIBLE_ICONS } from '@config/ui_text';

interface CollapsibleProps {
  title: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  buttonId?: string; // Lets a parent focus or scroll to this toggle
  className?: string;
  buttonClassName?: string;
}

export function Collapsible({
  title,
  open,
  onToggle,
  children,
  buttonId,
  className = '',
  buttonClassName = '',
}: CollapsibleProps) {
  const generatedId = useId();
  const toggleId = buttonId ?? `${generatedId}-toggle`;
  const panelId = `${generatedId}-panel`;
  return (
    <div className={className}>
      <button
        type="button"
        id={toggleId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`flex min-h-11 w-full items-center gap-2 text-left hover:text-temple-torch-glow ${buttonClassName}`}
      >
        <span aria-hidden="true" className="w-4 shrink-0 text-temple-gold">
          {open ? COLLAPSIBLE_ICONS.open : COLLAPSIBLE_ICONS.closed}
        </span>
        <span className="min-w-0 flex-1">{title}</span>
      </button>
      <div id={panelId} role="region" aria-labelledby={toggleId} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
