// Pure counting. No LLM involved: these functions decide the numbers shown in the meter.
import { OPEN_QUESTION_THRESHOLD } from '@config/zot';
import type { OracleOutcome, OracleResult } from '@/lib/oracles/types';
import type { AnswerGroup, BinaryTally, OpenTally } from './types';

// True when more than OPEN_QUESTION_THRESHOLD of the answering oracles said the question
// isn't yes/no.
export function isOpenQuestion(results: readonly OracleResult[]): boolean {
  if (results.length === 0) return false;
  const open = results.filter((r) => r.stance === 'open').length;
  return open / results.length > OPEN_QUESTION_THRESHOLD;
}

export function tally(outcomes: readonly OracleOutcome[]): BinaryTally {
  const counts: BinaryTally = { kind: 'binary', yes: 0, no: 0, mixed: 0, failed: 0 };
  for (const o of outcomes) {
    if (!o.ok) counts.failed++;
    else if (o.stance === 'yes') counts.yes++;
    else if (o.stance === 'no') counts.no++;
    else counts.mixed++; // 'mixed' or 'open': answered without picking a side
  }
  return counts;
}

// Groups must already be validated (every answering oracle in exactly one group).
export function tallyGroups(groups: readonly AnswerGroup[], failed: number): OpenTally {
  // Largest first. Array.prototype.sort is stable, so equal groups keep Zot's order.
  const sorted = [...groups].sort((a, b) => b.oracleIds.length - a.oracleIds.length);
  const answered = sorted.reduce((n, g) => n + g.oracleIds.length, 0);
  const top = sorted[0];
  const yes = top?.oracleIds.length ?? 0;
  const tied = sorted.length > 1 && sorted[1]!.oracleIds.length === yes;
  return {
    kind: 'open',
    yesLabel: top && !tied ? top.label : null,
    yes,
    no: answered - yes,
    failed,
    groups: sorted,
    tied,
  };
}
