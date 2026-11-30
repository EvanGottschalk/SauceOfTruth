// "Past Prophecies": pure helpers for the saved question history. The browser store that uses
// them (localStorage) is hooks/useHistory.ts.
import type { PublicOracleOutcome } from '@/lib/ask/contract';
import type { Tally, ZotVerdict } from '@/lib/zot/types';

export interface Prophecy {
  id: string;
  question: string;
  askedAt: number; // Epoch ms
  tally: Tally;
  zot: ZotVerdict;
  outcomes: PublicOracleOutcome[];
}

export const NO_PROPHECIES: readonly Prophecy[] = Object.freeze([]);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

// Saved data can be stale or hand-edited, so each entry is checked before it's used.
export function isProphecy(v: unknown): v is Prophecy {
  if (!isObject(v) || !isObject(v.tally) || !isObject(v.zot)) return false;
  return (
    typeof v.id === 'string' &&
    typeof v.question === 'string' &&
    typeof v.askedAt === 'number' &&
    (v.tally.kind === 'binary' || v.tally.kind === 'open') &&
    typeof v.zot.verdict === 'string' &&
    typeof v.zot.summary === 'string' &&
    typeof v.zot.reasoning === 'string' &&
    Array.isArray(v.outcomes) &&
    v.outcomes.every((o) => isObject(o) && typeof o.oracleId === 'string')
  );
}

// Unreadable data gives an empty history rather than an error.
export function parseProphecies(raw: string | null): readonly Prophecy[] {
  if (!raw) return NO_PROPHECIES;
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isProphecy) : NO_PROPHECIES;
  } catch {
    return NO_PROPHECIES;
  }
}

// Newest first, capped at `max`.
export function addProphecy(list: readonly Prophecy[], entry: Prophecy, max: number): Prophecy[] {
  return [entry, ...list.filter((p) => p.id !== entry.id)].slice(0, max);
}
