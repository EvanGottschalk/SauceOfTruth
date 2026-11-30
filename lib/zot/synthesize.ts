// Zot writes the verdict around the (already computed) count, then the certainty guardrail
// checks it. Banned phrase → re-ask once → templated fallback.
import { z } from 'zod';
import {
  ZOT_COUNT_TEXT,
  ZOT_GUARDRAIL_NOTE,
  ZOT_GUARDRAIL_RETRIES,
  ZOT_PROMPT_TAGS,
  ZOT_TEXT_LIMITS,
  ZOT_VERDICT_STEP,
  ZOT_VERDICT_SYSTEM_PROMPT,
} from '@config/zot';
import type { OracleResult } from '@/lib/oracles/types';
import { fallbackVerdict } from './fallback';
import { findBannedPhraseInVerdict } from './guardrail';
import { callZotJson, type Validated, type ZotCaller } from './llm';
import { clip, wrapInTag } from './text';
import type { Tally, ZotVerdict } from './types';

export const VERDICT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string' },
    summary: { type: 'string' },
    reasoning: { type: 'string' },
  },
  required: ['verdict', 'summary', 'reasoning'],
  additionalProperties: false,
};

const text = (max: number, name: string) =>
  z
    .string()
    .transform((s) => clip(s, max))
    .refine((s) => s.length > 0, `${name} is empty`);

const VerdictSchema = z.object({
  verdict: text(ZOT_TEXT_LIMITS.verdict, 'verdict'),
  summary: text(ZOT_TEXT_LIMITS.summary, 'summary'),
  reasoning: text(ZOT_TEXT_LIMITS.reasoning, 'reasoning'),
});

export function validateVerdict(raw: unknown): Validated<ZotVerdict> {
  const parsed = VerdictSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  return { ok: true, value: parsed.data };
}

export function describeCount(tally: Tally): string {
  return tally.kind === 'binary'
    ? ZOT_COUNT_TEXT.binary(tally)
    : ZOT_COUNT_TEXT.open({ ...tally, groups: tally.groups.length });
}

export function buildVerdictMessage(
  question: string,
  results: readonly OracleResult[],
  tally: Tally,
): string {
  const groupOf = new Map<string, string>();
  if (tally.kind === 'open') {
    for (const g of tally.groups) for (const id of g.oracleIds) groupOf.set(id, g.label);
  }
  const answers = results.map((r) => ({
    id: r.oracleId,
    ...(tally.kind === 'open' ? { group: groupOf.get(r.oracleId) } : { stance: r.stance }),
    answer: r.answer,
    confidence: r.confidence,
  }));
  return [
    wrapInTag(ZOT_PROMPT_TAGS.question, question),
    wrapInTag(ZOT_PROMPT_TAGS.answers, JSON.stringify(answers, null, 2)),
    wrapInTag(ZOT_PROMPT_TAGS.count, describeCount(tally)),
  ].join('\n\n');
}

export interface SynthesisResult {
  zot: ZotVerdict;
  fallbackReason?: string; // Set when the templated fallback was used. Server-side only.
}

export async function synthesize(
  question: string,
  results: readonly OracleResult[],
  tally: Tally,
  caller: ZotCaller | undefined,
  signal?: AbortSignal,
): Promise<SynthesisResult> {
  if (!caller) return { zot: fallbackVerdict(tally), fallbackReason: 'Zot is not configured' };

  const baseUser = buildVerdictMessage(question, results, tally);
  let user = baseUser;
  let banned = '';

  for (let attempt = 0; attempt <= ZOT_GUARDRAIL_RETRIES; attempt++) {
    const result = await callZotJson(
      caller,
      {
        system: ZOT_VERDICT_SYSTEM_PROMPT,
        user,
        schema: VERDICT_JSON_SCHEMA,
        step: ZOT_VERDICT_STEP,
      },
      validateVerdict,
      signal,
    );
    if (!result.ok)
      return { zot: fallbackVerdict(tally), fallbackReason: `verdict: ${result.error}` };

    const phrase = findBannedPhraseInVerdict(result.value);
    if (!phrase) return { zot: result.value };
    banned = phrase;
    user = `${baseUser}\n\n${ZOT_GUARDRAIL_NOTE(phrase)}`;
  }

  return {
    zot: fallbackVerdict(tally),
    fallbackReason: `guardrail: kept using "${banned}"`,
  };
}
