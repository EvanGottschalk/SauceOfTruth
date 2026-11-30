// The /api/ask contract shared by server and client: request validation, the public event
// payloads, and the functions that strip server-only fields before anything is sent.
import { ASK_ERROR_CODES, SSE_EVENTS } from '@config/api';
import { QUESTION_LIMITS } from '@config/limits';
import { ASK_ERROR_TEXT } from '@config/ui_text';
import type { OracleFailure, OracleOutcome, OracleResult } from '@/lib/oracles/types';
import { removeUnsafeChars } from '@/lib/text/sanitize';
import type { Tally, ZotVerdict } from '@/lib/zot/types';

export type AskErrorCode = (typeof ASK_ERROR_CODES)[number];

// Public versions of the council's outcomes: no `backup` and no `detail` (server-only).
export type PublicOracleResult = Omit<OracleResult, 'backup'>;
export type PublicOracleFailure = Omit<OracleFailure, 'detail'>;
export type PublicOracleOutcome = PublicOracleResult | PublicOracleFailure;

export interface AskEventPayloads {
  [SSE_EVENTS.oracleStart]: { oracleIds: string[] };
  [SSE_EVENTS.oracleResult]: PublicOracleResult;
  [SSE_EVENTS.oracleError]: PublicOracleFailure;
  [SSE_EVENTS.zotResult]: { tally: Tally; zot: ZotVerdict };
  [SSE_EVENTS.error]: { code: AskErrorCode; message: string };
  [SSE_EVENTS.done]: Record<string, never>;
}
export type AskEventName = keyof AskEventPayloads;
export type SendAskEvent = <E extends AskEventName>(event: E, data: AskEventPayloads[E]) => void;

// Fields are copied one by one (an allowlist), so a new server-only field can't leak by accident.
export function toPublicOutcome(o: OracleOutcome): PublicOracleOutcome {
  if (o.ok) {
    return {
      oracleId: o.oracleId,
      ok: true,
      stance: o.stance,
      answer: o.answer,
      confidence: o.confidence,
      latencyMs: o.latencyMs,
    };
  }
  return { oracleId: o.oracleId, ok: false, reason: o.reason, latencyMs: o.latencyMs };
}

export type ParsedAskRequest = { ok: true; question: string } | { ok: false; message: string };

export function parseAskRequest(body: unknown): ParsedAskRequest {
  const raw =
    typeof body === 'object' && body !== null ? (body as { question?: unknown }).question : null;
  if (typeof raw !== 'string') return { ok: false, message: ASK_ERROR_TEXT.invalidBody };
  const question = removeUnsafeChars(raw).trim();
  if (question.length === 0) return { ok: false, message: ASK_ERROR_TEXT.empty };
  if (question.length < QUESTION_LIMITS.minChars) {
    return { ok: false, message: ASK_ERROR_TEXT.tooShort(QUESTION_LIMITS.minChars) };
  }
  if (question.length > QUESTION_LIMITS.maxChars) {
    return { ok: false, message: ASK_ERROR_TEXT.tooLong(QUESTION_LIMITS.maxChars) };
  }
  return { ok: true, question };
}
