// The Temple's state for one question, driven by /api/ask events. A pure reducer, so it's
// unit-tested; hooks/useAsk.ts feeds it from the network.
import type {
  AskErrorCode,
  PublicOracleFailure,
  PublicOracleOutcome,
  PublicOracleResult,
} from '@/lib/ask/contract';
import type { Tally, ZotVerdict } from '@/lib/zot/types';
import type { Prophecy } from './history';

// Errors raised in the browser, on top of the server's codes.
export type TempleErrorCode = AskErrorCode | 'network' | 'incomplete';

export type SeatStatus =
  | { kind: 'idle' } // No question yet, or this oracle wasn't asked
  | { kind: 'pondering' }
  | { kind: 'answered'; outcome: PublicOracleResult }
  | { kind: 'silent'; outcome: PublicOracleFailure };

export type AskPhase = 'idle' | 'convening' | 'answered' | 'error';

export interface AskState {
  phase: AskPhase;
  question: string;
  seats: Record<string, SeatStatus>;
  result: { tally: Tally; zot: ZotVerdict } | null;
  error: { code: TempleErrorCode; message: string } | null;
  restored: boolean; // Reopened from Past Prophecies: shown at once, without the typewriter
}

export type AskAction =
  | { type: 'ask'; question: string; seatIds: readonly string[] }
  | { type: 'start'; oracleIds: readonly string[] }
  | { type: 'outcome'; outcome: PublicOracleOutcome }
  | { type: 'verdict'; tally: Tally; zot: ZotVerdict }
  | { type: 'fail'; code: TempleErrorCode; message: string }
  | { type: 'ended'; message: string } // The stream closed; `message` is used if no verdict came
  | { type: 'reset'; seatIds: readonly string[] }
  | { type: 'restore'; prophecy: Prophecy; seatIds: readonly string[] };

const allSeats = (seatIds: readonly string[], status: SeatStatus) =>
  Object.fromEntries(seatIds.map((id) => [id, status]));

export function initialAskState(seatIds: readonly string[]): AskState {
  return {
    phase: 'idle',
    question: '',
    seats: allSeats(seatIds, { kind: 'idle' }),
    result: null,
    error: null,
    restored: false,
  };
}

const seatFor = (outcome: PublicOracleOutcome): SeatStatus =>
  outcome.ok ? { kind: 'answered', outcome } : { kind: 'silent', outcome };

export function askReducer(state: AskState, action: AskAction): AskState {
  switch (action.type) {
    case 'ask':
      return {
        ...initialAskState(action.seatIds),
        phase: 'convening',
        question: action.question,
        seats: allSeats(action.seatIds, { kind: 'pondering' }),
      };
    case 'reset':
      return initialAskState(action.seatIds);
    case 'restore': {
      const seats = allSeats(action.seatIds, { kind: 'idle' });
      for (const o of action.prophecy.outcomes) {
        if (o.oracleId in seats) seats[o.oracleId] = seatFor(o);
      }
      return {
        phase: 'answered',
        question: action.prophecy.question,
        seats,
        result: { tally: action.prophecy.tally, zot: action.prophecy.zot },
        error: null,
        restored: true,
      };
    }
  }

  // Stream events only matter while the council is convening (late events are ignored).
  if (state.phase !== 'convening') return state;
  switch (action.type) {
    case 'start': {
      const asked = new Set(action.oracleIds);
      const seats = Object.fromEntries(
        Object.entries(state.seats).map(([id, s]) => [id, asked.has(id) ? s : { kind: 'idle' }]),
      ) as AskState['seats'];
      return { ...state, seats };
    }
    case 'outcome':
      if (!(action.outcome.oracleId in state.seats)) return state; // Not a seat in this scene
      return {
        ...state,
        seats: { ...state.seats, [action.outcome.oracleId]: seatFor(action.outcome) },
      };
    case 'verdict':
      return { ...state, phase: 'answered', result: { tally: action.tally, zot: action.zot } };
    case 'fail':
      return { ...state, phase: 'error', error: { code: action.code, message: action.message } };
    case 'ended':
      return { ...state, phase: 'error', error: { code: 'incomplete', message: action.message } };
  }
}

// ── Selectors ────────────────────────────────────────────────────────────────────────────

export function councilProgress(state: AskState): { spoken: number; total: number } {
  const seats = Object.values(state.seats).filter((s) => s.kind !== 'idle');
  return {
    spoken: seats.filter((s) => s.kind === 'answered' || s.kind === 'silent').length,
    total: seats.length,
  };
}

// Every asked oracle has finished, and the Sauce is now judging.
export function isJudging(state: AskState): boolean {
  const { spoken, total } = councilProgress(state);
  return state.phase === 'convening' && total > 0 && spoken === total;
}

// What the Sauce is doing: simmering, boiling while the council speaks, speaking its verdict,
// or sputtering after an error.
export type SauceMood = 'idle' | 'pondering' | 'speaking' | 'troubled';

export function sauceMood(state: AskState): SauceMood {
  if (state.phase === 'convening') return 'pondering';
  if (state.phase === 'answered') return 'speaking';
  if (state.phase === 'error') return 'troubled';
  return 'idle';
}

// The outcomes in seat order (for "The Council's Words" and for saving a prophecy).
export function seatOutcomes(state: AskState): PublicOracleOutcome[] {
  return Object.values(state.seats).flatMap((s) =>
    s.kind === 'answered' || s.kind === 'silent' ? [s.outcome] : [],
  );
}
