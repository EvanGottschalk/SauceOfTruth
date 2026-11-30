// Open questions only: Zot sorts the council's answers into groups of equivalent answers.
// The code then checks the groups and does the counting (tallyGroups in tally.ts).
import { z } from 'zod';
import {
  ZOT_GROUPING_STEP,
  ZOT_GROUPING_SYSTEM_PROMPT,
  ZOT_PROMPT_TAGS,
  ZOT_TEXT_LIMITS,
} from '@config/zot';
import type { OracleResult } from '@/lib/oracles/types';
import { callZotJson, type Validated, type ZotCaller } from './llm';
import { clip, wrapInTag } from './text';
import type { AnswerGroup } from './types';

export const GROUPING_JSON_SCHEMA = {
  type: 'object',
  properties: {
    groups: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          oracleIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['label', 'oracleIds'],
        additionalProperties: false,
      },
    },
  },
  required: ['groups'],
  additionalProperties: false,
};

const GroupingSchema = z.object({
  groups: z.array(
    z.object({
      label: z
        .string()
        .transform((l) => clip(l, ZOT_TEXT_LIMITS.groupLabel))
        .refine((l) => l.length > 0, 'a group label is empty'),
      oracleIds: z.array(z.string()),
    }),
  ),
});

// Every answering oracle must be in exactly one group, with no unknown ids and no empty groups.
// Returns a description of the first problem found, or null when the groups are valid.
export function findGroupingProblem(
  groups: readonly AnswerGroup[],
  expectedIds: readonly string[],
): string | null {
  const expected = new Set(expectedIds);
  const seen = new Set<string>();
  for (const group of groups) {
    if (group.oracleIds.length === 0) return `group "${group.label}" has no ids`;
    for (const id of group.oracleIds) {
      if (!expected.has(id)) return `unknown id "${id}"`;
      if (seen.has(id)) return `id "${id}" is in more than one group`;
      seen.add(id);
    }
  }
  const missing = expectedIds.filter((id) => !seen.has(id));
  if (missing.length > 0) return `missing ids: ${missing.join(', ')}`;
  return null;
}

export function validateGrouping(
  raw: unknown,
  expectedIds: readonly string[],
): Validated<AnswerGroup[]> {
  const parsed = GroupingSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  const problem = findGroupingProblem(parsed.data.groups, expectedIds);
  if (problem) return { ok: false, error: problem };
  return { ok: true, value: parsed.data.groups };
}

export function buildGroupingMessage(question: string, results: readonly OracleResult[]): string {
  const answers = results.map((r) => ({ id: r.oracleId, answer: r.answer }));
  return [
    wrapInTag(ZOT_PROMPT_TAGS.question, question),
    wrapInTag(ZOT_PROMPT_TAGS.answers, JSON.stringify(answers, null, 2)),
  ].join('\n\n');
}

export function groupAnswers(
  question: string,
  results: readonly OracleResult[],
  caller: ZotCaller,
  signal?: AbortSignal,
): Promise<Validated<AnswerGroup[]>> {
  const ids = results.map((r) => r.oracleId);
  return callZotJson(
    caller,
    {
      system: ZOT_GROUPING_SYSTEM_PROMPT,
      user: buildGroupingMessage(question, results),
      schema: GROUPING_JSON_SCHEMA,
      step: ZOT_GROUPING_STEP,
    },
    (raw) => validateGrouping(raw, ids),
    signal,
  );
}

// Used when grouping fails: every answer is its own group. With more than one answer this
// shows as a divided council, which is the honest result when we couldn't compare answers.
export function fallbackGroups(results: readonly OracleResult[]): AnswerGroup[] {
  return results.map((r) => ({
    label: clip(r.answer, ZOT_TEXT_LIMITS.groupLabel),
    oracleIds: [r.oracleId],
  }));
}
