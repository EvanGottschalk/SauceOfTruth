// Templated verdicts built from the count alone. Used when Zot can't give a usable verdict.
import { ZOT_FALLBACK_REASONING, ZOT_FALLBACK_SUMMARY, ZOT_FALLBACK_VERDICT } from '@config/zot';
import type { Tally, ZotVerdict } from './types';

function fallbackVerdictLine(tally: Tally): string {
  const t = ZOT_FALLBACK_VERDICT;
  if (tally.kind === 'open') {
    const total = tally.yes + tally.no;
    if (tally.tied || tally.yesLabel === null) return t.openTied(tally.groups.length);
    if (tally.no === 0) return t.openUnited(tally.yesLabel, tally.yes, total);
    return t.openLeans(tally.yesLabel, tally.yes, total);
  }
  const total = tally.yes + tally.no + tally.mixed;
  if (tally.yes === 0 && tally.no === 0) return t.allMixed(tally.mixed);
  if (tally.yes > tally.no) return t.leansYes(tally.yes, tally.no, total);
  if (tally.no > tally.yes) return t.leansNo(tally.yes, tally.no, total);
  return t.even(tally.yes, tally.no);
}

export function fallbackVerdict(tally: Tally): ZotVerdict {
  return {
    verdict: fallbackVerdictLine(tally),
    summary: ZOT_FALLBACK_SUMMARY,
    reasoning: ZOT_FALLBACK_REASONING,
  };
}
