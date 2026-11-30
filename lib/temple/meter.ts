// Turns Zot's tally into what the consensus meter shows. Pure, so it's unit-tested.
import { METER_TEXT } from '@config/ui_text';
import type { Tally } from '@/lib/zot/types';

export type MeterTone = 'yes' | 'no' | 'mixed' | 'divided';

export interface MeterSegment {
  key: string;
  tone: MeterTone;
  label: string;
  count: number;
}

export interface MeterView {
  headline: string;
  segments: MeterSegment[]; // Only segments with a count above zero
  notes: string[];
}

export function describeTally(tally: Tally): MeterView {
  const notes: string[] = [];
  let headline: string;
  let segments: MeterSegment[];

  if (tally.kind === 'binary') {
    headline = METER_TEXT.binaryHeadline(tally.yes, tally.no);
    segments = [
      { key: 'yes', tone: 'yes', label: METER_TEXT.yes, count: tally.yes },
      { key: 'mixed', tone: 'mixed', label: METER_TEXT.mixed, count: tally.mixed },
      { key: 'no', tone: 'no', label: METER_TEXT.no, count: tally.no },
    ];
    if (tally.mixed > 0) notes.push(METER_TEXT.mixedNote(tally.mixed));
  } else if (tally.tied || tally.yesLabel === null) {
    const tiedGroups = tally.groups.filter((g) => g.oracleIds.length === tally.yes).length;
    headline = METER_TEXT.dividedHeadline(tiedGroups, tally.yes);
    segments = tally.groups.map((g, i) => ({
      key: `group-${i}`,
      tone: 'divided',
      label: g.label,
      count: g.oracleIds.length,
    }));
  } else {
    headline = METER_TEXT.openHeadline(tally.yesLabel, tally.yes, tally.no);
    segments = [
      { key: 'yes', tone: 'yes', label: tally.yesLabel, count: tally.yes },
      { key: 'no', tone: 'no', label: METER_TEXT.alternatives, count: tally.no },
    ];
    const otherGroups = tally.groups.length - 1;
    if (otherGroups > 0) notes.push(METER_TEXT.alternativesNote(otherGroups));
  }

  if (tally.failed > 0) notes.push(METER_TEXT.silentNote(tally.failed));
  return { headline, segments: segments.filter((s) => s.count > 0), notes };
}
