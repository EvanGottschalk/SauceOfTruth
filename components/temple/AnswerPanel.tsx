// Below the dialogue box: the consensus meter and the two collapsed sections. "The Council's
// Words" appears as soon as the first wizard speaks; the meter and reasoning wait for Zot.
import { TEMPLE_TEXT } from '@config/ui_text';
import { CouncilWords } from '@/components/council/CouncilWords';
import { ConsensusMeter } from '@/components/zot/ConsensusMeter';
import { ReasoningScroll } from '@/components/zot/ReasoningScroll';
import type { AskState } from '@/lib/temple/askState';
import type { Seat } from '@/lib/temple/seats';

interface AnswerPanelProps {
  seats: readonly Seat[];
  state: AskState;
  reasoningOpen: boolean;
  onToggleReasoning: () => void;
  councilOpen: boolean;
  onToggleCouncil: () => void;
  openEntries: ReadonlySet<string>;
  onToggleEntry: (oracleId: string) => void;
}

export function AnswerPanel({
  seats,
  state,
  reasoningOpen,
  onToggleReasoning,
  councilOpen,
  onToggleCouncil,
  openEntries,
  onToggleEntry,
}: AnswerPanelProps) {
  const { result } = state;
  return (
    <section
      aria-label={TEMPLE_TEXT.answerPanelLabel}
      className="pixel-frame flex flex-col gap-3 bg-temple-stone p-4 md:mt-4 md:p-6"
    >
      {result && <ConsensusMeter tally={result.tally} />}
      {result && (
        <ReasoningScroll zot={result.zot} open={reasoningOpen} onToggle={onToggleReasoning} />
      )}
      <CouncilWords
        seats={seats}
        statuses={state.seats}
        tally={result?.tally ?? null}
        open={councilOpen}
        onToggle={onToggleCouncil}
        openEntries={openEntries}
        onToggleEntry={onToggleEntry}
      />
    </section>
  );
}
