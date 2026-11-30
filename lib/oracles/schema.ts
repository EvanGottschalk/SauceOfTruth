// The JSON shape every oracle must reply with, and the tolerant parser that validates it.
import { z } from 'zod';
import {
  ORACLE_ANSWER_MAX_CHARS,
  ORACLE_ANSWER_STRIP_PATTERN,
  ORACLE_ANSWER_TRIM_SUFFIX,
} from '@config/oracles';
import { removeUnsafeChars } from '@/lib/text/sanitize';
import { STANCES, type OracleReply } from './types';

// JSON Schema sent to providers that enforce one (jsonMode 'json_schema').
// Kept to the subset every provider accepts: no numeric bounds or string lengths. Those are
// enforced by OracleReplySchema below instead.
export const ORACLE_REPLY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    stance: { type: 'string', enum: [...STANCES] },
    answer: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: ['stance', 'answer', 'confidence'],
  additionalProperties: false,
} as const;

function trimAnswer(answer: string): string {
  const cleaned = removeUnsafeChars(answer).replace(ORACLE_ANSWER_STRIP_PATTERN, '').trim();
  if (cleaned.length <= ORACLE_ANSWER_MAX_CHARS) return cleaned;
  return (
    cleaned.slice(0, ORACLE_ANSWER_MAX_CHARS - ORACLE_ANSWER_TRIM_SUFFIX.length).trimEnd() +
    ORACLE_ANSWER_TRIM_SUFFIX
  );
}

export const OracleReplySchema = z.object({
  stance: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
    z.enum(STANCES),
  ),
  answer: z
    .string()
    .transform(trimAnswer)
    .refine((a) => a.length > 0, 'answer is empty'),
  confidence: z
    .number()
    .refine(Number.isFinite, 'confidence must be finite')
    .transform((c) => Math.min(1, Math.max(0, c))),
});

export type ParseResult = { ok: true; reply: OracleReply } | { ok: false; error: string };

// Extract the JSON object from a model's raw text. Tolerates ```json fences and prose around it.
export function extractJsonObject(text: string): unknown {
  const unfenced = text.replace(/```(?:json)?/gi, '');
  const start = unfenced.indexOf('{');
  const end = unfenced.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('no JSON object found');
  return JSON.parse(unfenced.slice(start, end + 1));
}

export function parseOracleReply(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = extractJsonObject(text);
  } catch (err) {
    return { ok: false, error: `unparseable JSON: ${(err as Error).message}` };
  }
  const parsed = OracleReplySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  return { ok: true, reply: parsed.data };
}
