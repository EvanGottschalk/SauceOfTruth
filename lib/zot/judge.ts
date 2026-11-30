// Zot's whole judgment for one question: quorum check → count (with grouping for open
// questions) → verdict. Server-side only (reads the API key from env).
import { MIN_QUORUM, ZOT_API_KEY_ENV, ZOT_NO_QUORUM_MESSAGE } from '@config/zot';
import type { OracleOutcome, OracleResult } from '@/lib/oracles/types';
import type { UsageMeter } from '@/lib/usage/meter';
import { fallbackGroups, groupAnswers } from './group';
import { createZotCaller, type ZotCaller } from './llm';
import { synthesize } from './synthesize';
import { isOpenQuestion, tally, tallyGroups } from './tally';
import type { JudgeResult, Tally } from './types';

export interface JudgeDeps {
  createCaller?: (apiKey: string, meter?: UsageMeter) => ZotCaller; // Swap in a mock for tests
  env?: Record<string, string | undefined>; // Defaults to process.env
}

export async function judge(
  question: string,
  outcomes: readonly OracleOutcome[],
  options: { signal?: AbortSignal; meter?: UsageMeter; deps?: JudgeDeps } = {},
): Promise<JudgeResult> {
  const { signal, meter, deps = {} } = options;
  const results = outcomes.filter((o): o is OracleResult => o.ok);
  const failed = outcomes.length - results.length;

  if (results.length < MIN_QUORUM) {
    return {
      ok: false,
      code: 'no_quorum',
      answered: results.length,
      needed: MIN_QUORUM,
      message: ZOT_NO_QUORUM_MESSAGE(results.length, outcomes.length),
    };
  }

  const diagnostics: string[] = [];
  const apiKey = (deps.env ?? process.env)[ZOT_API_KEY_ENV];
  const caller = apiKey ? (deps.createCaller ?? createZotCaller)(apiKey, meter) : undefined;
  if (!caller) diagnostics.push(`${ZOT_API_KEY_ENV} is not set; using templated fallbacks`);

  let count: Tally;
  if (isOpenQuestion(results)) {
    const grouping = caller
      ? await groupAnswers(question, results, caller, signal)
      : ({ ok: false, error: 'Zot is not configured' } as const);
    if (!grouping.ok) diagnostics.push(`grouping fallback: ${grouping.error}`);
    count = tallyGroups(grouping.ok ? grouping.value : fallbackGroups(results), failed);
  } else {
    count = tally(outcomes);
  }

  const { zot, fallbackReason } = await synthesize(question, results, count, caller, signal);
  if (fallbackReason) diagnostics.push(`verdict fallback: ${fallbackReason}`);

  return { ok: true, tally: count, zot, ...(diagnostics.length > 0 ? { diagnostics } : {}) };
}
