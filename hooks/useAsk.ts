'use client';
// Asks the council: POSTs the question to /api/ask and feeds the streamed events into the
// Temple's reducer (lib/temple/askState.ts). Only one question runs at a time; asking again,
// resetting, restoring or unmounting aborts the one in flight.
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { ASK_ERROR_CODES, ASK_ROUTE, JSON_HEADERS, SSE_EVENTS } from '@config/api';
import { ASK_CLIENT_ERROR_TEXT, ASK_ERROR_TEXT } from '@config/ui_text';
import type { AskEventPayloads, PublicOracleOutcome } from '@/lib/ask/contract';
import { createSSEParser } from '@/lib/ask/sse';
import {
  askReducer,
  initialAskState,
  type AskAction,
  type TempleErrorCode,
} from '@/lib/temple/askState';
import type { Prophecy } from '@/lib/temple/history';
import type { Tally, ZotVerdict } from '@/lib/zot/types';

export interface CompletedAsk {
  question: string;
  tally: Tally;
  zot: ZotVerdict;
  outcomes: PublicOracleOutcome[];
}

interface UseAskOptions {
  onVerdict?: (ask: CompletedAsk) => void; // Called once per question that gets a verdict
}

// The JSON error the route returns before the stream starts (400 / 429).
async function readErrorResponse(
  res: Response,
): Promise<{ code: TempleErrorCode; message: string }> {
  const body: unknown = await res.json().catch(() => null);
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
  if (
    typeof error?.message === 'string' &&
    (ASK_ERROR_CODES as readonly unknown[]).includes(error.code)
  ) {
    return { code: error.code as TempleErrorCode, message: error.message };
  }
  return { code: 'internal', message: ASK_ERROR_TEXT.internal };
}

type Payload<K extends keyof typeof SSE_EVENTS> = AskEventPayloads[(typeof SSE_EVENTS)[K]];

// Maps one SSE event to a reducer action. The payloads come from our own route, so they are
// trusted to match the contract in lib/ask/contract.ts.
function toAction(event: string, data: unknown): AskAction | null {
  switch (event) {
    case SSE_EVENTS.oracleStart:
      return { type: 'start', oracleIds: (data as Payload<'oracleStart'>).oracleIds };
    case SSE_EVENTS.oracleResult:
    case SSE_EVENTS.oracleError:
      return { type: 'outcome', outcome: data as PublicOracleOutcome };
    case SSE_EVENTS.zotResult: {
      const { tally, zot } = data as Payload<'zotResult'>;
      return { type: 'verdict', tally, zot };
    }
    case SSE_EVENTS.error: {
      const { code, message } = data as Payload<'error'>;
      return { type: 'fail', code, message };
    }
    default:
      return null; // `done`, and anything unknown
  }
}

export function useAsk(seatIds: readonly string[], options: UseAskOptions = {}) {
  const [state, dispatch] = useReducer(askReducer, seatIds, initialAskState);
  const controllerRef = useRef<AbortController | null>(null);
  const onVerdictRef = useRef(options.onVerdict);
  useEffect(() => {
    onVerdictRef.current = options.onVerdict;
  });
  useEffect(() => () => controllerRef.current?.abort(), []);

  const ask = useCallback(
    async (question: string) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const live = () => !controller.signal.aborted;
      dispatch({ type: 'ask', question, seatIds });

      const outcomes: PublicOracleOutcome[] = [];
      const parse = createSSEParser((event, data) => {
        const action = toAction(event, data);
        if (!action || !live()) return;
        if (action.type === 'outcome') outcomes.push(action.outcome);
        dispatch(action);
        if (action.type === 'verdict') {
          onVerdictRef.current?.({ question, tally: action.tally, zot: action.zot, outcomes });
        }
      });

      try {
        const res = await fetch(ASK_ROUTE, {
          method: 'POST',
          headers: JSON_HEADERS,
          body: JSON.stringify({ question }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const error = await readErrorResponse(res);
          if (live()) dispatch({ type: 'fail', ...error });
          return;
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parse(value);
        }
        if (live()) dispatch({ type: 'ended', message: ASK_CLIENT_ERROR_TEXT.incomplete });
      } catch {
        if (live()) {
          dispatch({ type: 'fail', code: 'network', message: ASK_CLIENT_ERROR_TEXT.network });
        }
      }
    },
    [seatIds],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    dispatch({ type: 'reset', seatIds });
  }, [seatIds]);

  const restore = useCallback(
    (prophecy: Prophecy) => {
      controllerRef.current?.abort();
      dispatch({ type: 'restore', prophecy, seatIds });
    },
    [seatIds],
  );

  return { state, ask, reset, restore };
}
