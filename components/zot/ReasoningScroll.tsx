// "Zot's Reasoning": how the council differed and how Zot weighed it. Starts collapsed.
import { SECTION_TEXT } from '@config/ui_text';
import { Collapsible } from '@/components/ui/Collapsible';
import type { ZotVerdict } from '@/lib/zot/types';

interface ReasoningScrollProps {
  zot: ZotVerdict;
  open: boolean;
  onToggle: () => void;
}

export function ReasoningScroll({ zot, open, onToggle }: ReasoningScrollProps) {
  return (
    <Collapsible
      open={open}
      onToggle={onToggle}
      title={
        <span className="font-display text-xs leading-relaxed text-temple-gold">
          {SECTION_TEXT.reasoning}
        </span>
      }
    >
      <div className="flex flex-col gap-2 pt-1 pb-2 pl-6">
        <h4 className="text-sm text-temple-text-dim">{SECTION_TEXT.summaryHeading}</h4>
        <p className="whitespace-pre-line">{zot.summary}</p>
        <h4 className="mt-2 text-sm text-temple-text-dim">{SECTION_TEXT.reasoningHeading}</h4>
        <p className="whitespace-pre-line">{zot.reasoning}</p>
      </div>
    </Collapsible>
  );
}
