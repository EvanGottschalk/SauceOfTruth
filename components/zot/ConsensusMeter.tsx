// The consensus meter: "Yes : No" for yes/no questions, "<most popular answer> : Alternatives"
// for open ones, and every tied group side by side when the council is divided.
import { METER_TEXT } from '@config/ui_text';
import { describeTally, type MeterTone } from '@/lib/temple/meter';
import type { Tally } from '@/lib/zot/types';

const TONE_CLASSES: Record<MeterTone, string> = {
  yes: 'bg-temple-yes',
  no: 'bg-temple-no',
  mixed: 'bg-temple-mixed',
  divided: 'bg-temple-divided',
};

// Alternate brightness so neighboring tied groups stay distinguishable.
const shadeFor = (tone: MeterTone, i: number) => (tone === 'divided' && i % 2 ? 'opacity-70' : '');

export function ConsensusMeter({ tally }: { tally: Tally }) {
  const view = describeTally(tally);
  return (
    <div className="flex flex-col gap-2" data-testid="consensus-meter">
      <h3 className="font-display text-xs leading-relaxed text-temple-gold">
        {METER_TEXT.heading}
      </h3>
      <p className="text-xl">{view.headline}</p>
      <div
        aria-hidden="true"
        className="flex h-6 w-full gap-1 border-2 border-temple-stone-light bg-temple-bg p-0.5"
      >
        {view.segments.map((s, i) => (
          <div
            key={s.key}
            className={`${TONE_CLASSES[s.tone]} ${shadeFor(s.tone, i)}`}
            style={{ flexGrow: s.count }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {view.segments.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block size-3 ${TONE_CLASSES[s.tone]} ${shadeFor(s.tone, i)}`}
            />
            {METER_TEXT.legendItem(s.label, s.count)}
          </li>
        ))}
      </ul>
      {view.notes.length > 0 && (
        <p className="text-sm text-temple-text-dim">{view.notes.join(METER_TEXT.noteSeparator)}</p>
      )}
    </div>
  );
}
