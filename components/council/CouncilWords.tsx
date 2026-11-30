// "The Council's Words": one collapsed entry per wizard, with its stance (yes/no questions) or
// the answer group Zot placed it in (open questions), its words, confidence and speed.
import { DOM_IDS } from '@config/ui_config';
import { COUNCIL_WORDS_TEXT, SECTION_TEXT } from '@config/ui_text';
import { Collapsible } from '@/components/ui/Collapsible';
import type { AskState, SeatStatus } from '@/lib/temple/askState';
import type { Seat } from '@/lib/temple/seats';
import type { Tally } from '@/lib/zot/types';

const IDLE: SeatStatus = { kind: 'idle' };

interface CouncilWordsProps {
  seats: readonly Seat[];
  statuses: AskState['seats'];
  tally: Tally | null; // null until Zot has counted
  open: boolean;
  onToggle: () => void;
  openEntries: ReadonlySet<string>;
  onToggleEntry: (oracleId: string) => void;
}

// Open questions: which group each oracle landed in, and whether it's the most popular one.
function groupLookup(tally: Tally | null) {
  const map = new Map<string, { label: string; top: boolean }>();
  if (tally?.kind !== 'open') return map;
  tally.groups.forEach((g, i) => {
    for (const id of g.oracleIds) map.set(id, { label: g.label, top: i === 0 && !tally.tied });
  });
  return map;
}

function position(status: SeatStatus, group: { label: string; top: boolean } | undefined) {
  if (status.kind === 'silent') return COUNCIL_WORDS_TEXT.silent;
  if (status.kind !== 'answered') return COUNCIL_WORDS_TEXT.notAskedShort;
  if (group) {
    const label = COUNCIL_WORDS_TEXT.group(group.label);
    return group.top ? `${label} ${COUNCIL_WORDS_TEXT.mostPopular}` : label;
  }
  return COUNCIL_WORDS_TEXT.stance[status.outcome.stance];
}

function EntryBody({ status }: { status: SeatStatus }) {
  if (status.kind === 'answered') {
    const { answer, confidence, latencyMs } = status.outcome;
    return (
      <>
        <p>{answer}</p>
        <p className="text-sm text-temple-text-dim">
          {COUNCIL_WORDS_TEXT.confidence(confidence)}
          {COUNCIL_WORDS_TEXT.detailSeparator}
          {COUNCIL_WORDS_TEXT.latency(latencyMs)}
        </p>
      </>
    );
  }
  if (status.kind === 'silent') {
    return (
      <p className="text-temple-text-dim">{COUNCIL_WORDS_TEXT.failure[status.outcome.reason]}</p>
    );
  }
  return <p className="text-temple-text-dim">{COUNCIL_WORDS_TEXT.notAsked}</p>;
}

export function CouncilWords({
  seats,
  statuses,
  tally,
  open,
  onToggle,
  openEntries,
  onToggleEntry,
}: CouncilWordsProps) {
  const groups = groupLookup(tally);
  return (
    <Collapsible
      open={open}
      onToggle={onToggle}
      title={
        <span className="font-display text-xs leading-relaxed text-temple-gold">
          {SECTION_TEXT.councilWords}
        </span>
      }
    >
      <ul className="flex flex-col pt-1 pb-2 pl-6">
        {seats.map((seat) => {
          const status = statuses[seat.id] ?? IDLE;
          if (status.kind === 'pondering') return null; // Appears once it has spoken
          return (
            <li key={seat.id}>
              <Collapsible
                buttonId={DOM_IDS.councilEntry(seat.id)}
                open={openEntries.has(seat.id)}
                onToggle={() => onToggleEntry(seat.id)}
                title={
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block size-3 shrink-0"
                      style={{ backgroundColor: seat.color }}
                    />
                    {COUNCIL_WORDS_TEXT.entryTitle(
                      seat.displayName,
                      position(status, groups.get(seat.id)),
                    )}
                  </span>
                }
              >
                <div className="flex flex-col gap-1 pb-3 pl-6">
                  <EntryBody status={status} />
                </div>
              </Collapsible>
            </li>
          );
        })}
      </ul>
    </Collapsible>
  );
}
