// One question, start to finish: ask the council (streaming each outcome), have Zot judge,
// stream the verdict, then write one structured log line. Server-side only.
// The route handler (app/api/ask/route.ts) handles HTTP; this file knows nothing about HTTP.
import { ASK_LOG_EVENT, SSE_EVENTS } from '@config/api';
import { COST_ALERT_LOG_EVENT, COST_BUDGET_PER_QUESTION_USD } from '@config/costs';
import { COUNCIL_DEADLINE_MS, shouldLogQuestionText } from '@config/limits';
import { ASK_ERROR_TEXT } from '@config/ui_text';
import { askCouncil, enabledOracles } from '@/lib/oracles/council';
import type { OracleOutcome } from '@/lib/oracles/types';
import { createUsageMeter, summarizeUsage } from '@/lib/usage/meter';
import { judge } from '@/lib/zot/judge';
import { describeError } from '@/lib/zot/text';
import { toPublicOutcome, type SendAskEvent } from './contract';

export interface RunAskDeps {
  askCouncil?: typeof askCouncil; // Swap in mocks for tests
  judge?: typeof judge;
  log?: (line: Record<string, unknown>) => void; // Defaults to one JSON line on stdout
  alert?: (line: Record<string, unknown>) => void; // Over-budget alert; defaults to stderr
  budgetUsd?: number; // Defaults to COST_BUDGET_PER_QUESTION_USD
  now?: () => number;
  nodeEnv?: string; // Defaults to process.env.NODE_ENV
}

export interface RunAskOptions {
  signal?: AbortSignal; // Aborts when the client disconnects
  ipHash?: string; // For the log line only
  warnings?: string[]; // Extra server-side notes for the log line (e.g. rate-limit store down)
  deps?: RunAskDeps;
}

type RunStatus = 'verdict' | 'no_quorum' | 'client_gone' | 'error';

export async function runAsk(
  question: string,
  send: SendAskEvent,
  options: RunAskOptions = {},
): Promise<RunStatus> {
  const { signal, deps = {} } = options;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? ((line) => console.log(JSON.stringify(line)));
  const alert = deps.alert ?? ((line) => console.warn(JSON.stringify(line)));
  const budgetUsd = deps.budgetUsd ?? COST_BUDGET_PER_QUESTION_USD;
  const meter = createUsageMeter();
  const start = now();

  const oracles = enabledOracles();
  const deadline = AbortSignal.timeout(COUNCIL_DEADLINE_MS);
  const councilSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;

  let status: RunStatus = 'error';
  let outcomes: OracleOutcome[] = [];
  let diagnostics: string[] | undefined;
  let error: string | undefined;

  try {
    send(SSE_EVENTS.oracleStart, { oracleIds: oracles.map((o) => o.id) });

    outcomes = await (deps.askCouncil ?? askCouncil)(question, {
      oracles,
      signal: councilSignal,
      meter,
      onOutcome: (o) => {
        const pub = toPublicOutcome(o);
        if (pub.ok) send(SSE_EVENTS.oracleResult, pub);
        else send(SSE_EVENTS.oracleError, pub);
      },
    });

    if (signal?.aborted) {
      status = 'client_gone'; // Nobody is listening, so don't spend a call on Zot
    } else {
      const result = await (deps.judge ?? judge)(question, outcomes, { signal, meter });
      if (result.ok) {
        send(SSE_EVENTS.zotResult, { tally: result.tally, zot: result.zot });
        diagnostics = result.diagnostics;
        status = 'verdict';
      } else {
        send(SSE_EVENTS.error, { code: 'no_quorum', message: result.message });
        status = 'no_quorum';
      }
    }
  } catch (err) {
    error = describeError(err);
    status = 'error';
    send(SSE_EVENTS.error, { code: 'internal', message: ASK_ERROR_TEXT.internal });
  } finally {
    send(SSE_EVENTS.done, {});
    const usage = summarizeUsage(meter.entries());
    if (usage.costUsd > budgetUsd) {
      alert({
        event: COST_ALERT_LOG_EVENT,
        costUsd: usage.costUsd,
        budgetUsd,
        client: options.ipHash,
        byModel: usage.byModel,
      });
    }
    log({
      event: ASK_LOG_EVENT,
      status,
      durationMs: now() - start,
      client: options.ipHash,
      questionChars: question.length,
      ...(shouldLogQuestionText(deps.nodeEnv ?? process.env.NODE_ENV) ? { question } : {}),
      answered: outcomes.filter((o) => o.ok).length,
      asked: oracles.length,
      // Server-only fields that were stripped from the stream:
      failures: outcomes.flatMap((o) =>
        o.ok ? [] : [{ oracle: o.oracleId, reason: o.reason, detail: o.detail }],
      ),
      backups: outcomes.flatMap((o) =>
        o.ok && o.backup ? [{ oracle: o.oracleId, backup: o.backup }] : [],
      ),
      usage, // Tokens per model and the estimated cost in USD (config/costs.ts)
      ...(diagnostics ? { diagnostics } : {}),
      ...(options.warnings?.length ? { warnings: options.warnings } : {}),
      ...(error ? { error } : {}),
    });
  }
  return status;
}
