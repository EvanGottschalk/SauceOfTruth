// Runs the Council: asks every enabled oracle in parallel, with per-oracle timeouts,
// validation, and one retry on malformed output. Server-side only (reads API keys from env).
import {
  COUNCIL_SYSTEM_PROMPT,
  ORACLE_INVALID_OUTPUT_RETRIES,
  ORACLES,
  QUESTION_TAG_CLOSE,
  QUESTION_TAG_OPEN,
  type OracleConfig,
} from '@config/oracles';
import { createAnthropicCaller } from './providers/anthropic';
import { createGeminiCaller } from './providers/gemini';
import { createOpenAICompatibleCaller } from './providers/openaiCompatible';
import { parseOracleReply } from './schema';
import {
  OracleRefusalError,
  type OracleCaller,
  type OracleFailure,
  type OracleFailureReason,
  type OracleOutcome,
} from './types';

export type CallerFactory = (config: OracleConfig, apiKey: string) => OracleCaller;

export const defaultCallerFactory: CallerFactory = (config, apiKey) => {
  switch (config.provider) {
    case 'anthropic':
      return createAnthropicCaller(config, apiKey);
    case 'gemini':
      return createGeminiCaller(config, apiKey);
    case 'openai-compatible':
      return createOpenAICompatibleCaller(config, apiKey);
  }
};

export interface CouncilDeps {
  createCaller?: CallerFactory; // Swap in mocks for tests
  env?: Record<string, string | undefined>; // Defaults to process.env
  now?: () => number;
}

// Wrap the question in tags so models treat it as data. Any closing tag the user typed is
// removed so the question can't "break out" of the tags.
export function buildUserMessage(question: string): string {
  const safe = question.split(QUESTION_TAG_CLOSE).join('').trim();
  return `${QUESTION_TAG_OPEN}\n${safe}\n${QUESTION_TAG_CLOSE}`;
}

export function enabledOracles(oracles: readonly OracleConfig[] = ORACLES): OracleConfig[] {
  return oracles.filter((o) => o.enabled);
}

function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

export async function askOracle(
  config: OracleConfig,
  question: string,
  options: { signal?: AbortSignal; deps?: CouncilDeps } = {},
): Promise<OracleOutcome> {
  const { deps = {}, signal } = options;
  const now = deps.now ?? Date.now;
  const env = deps.env ?? process.env;
  const start = now();

  const fail = (reason: OracleFailureReason, detail?: string): OracleFailure => ({
    oracleId: config.id,
    ok: false,
    reason,
    latencyMs: now() - start,
    ...(detail ? { detail } : {}),
  });

  const apiKey = env[config.apiKeyEnv];
  if (!apiKey || !config.model) {
    return fail(
      'not_configured',
      !apiKey ? `${config.apiKeyEnv} is not set` : 'no model configured',
    );
  }

  const caller = (deps.createCaller ?? defaultCallerFactory)(config, apiKey);
  const user = buildUserMessage(question);
  let lastParseError = '';

  for (let attempt = 0; attempt <= ORACLE_INVALID_OUTPUT_RETRIES; attempt++) {
    if (signal?.aborted) return fail('timeout', 'council deadline reached');

    const timeout = AbortSignal.timeout(config.timeoutMs);
    const attemptSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

    let text: string;
    try {
      text = await caller({ system: COUNCIL_SYSTEM_PROMPT, user, signal: attemptSignal });
    } catch (err) {
      if (attemptSignal.aborted) return fail('timeout', describeError(attemptSignal.reason));
      if (err instanceof OracleRefusalError) return fail('refused', err.message);
      return fail('error', describeError(err));
    }

    const parsed = parseOracleReply(text);
    if (parsed.ok) {
      return { oracleId: config.id, ok: true, latencyMs: now() - start, ...parsed.reply };
    }
    lastParseError = parsed.error;
  }

  return fail('invalid_output', lastParseError);
}

export interface AskCouncilOptions {
  oracles?: readonly OracleConfig[]; // Defaults to every enabled oracle in config
  signal?: AbortSignal; // Abort everything (overall deadline or client disconnect)
  onOutcome?: (outcome: OracleOutcome) => void; // Called as each oracle finishes, for streaming
  deps?: CouncilDeps;
}

export async function askCouncil(
  question: string,
  options: AskCouncilOptions = {},
): Promise<OracleOutcome[]> {
  const oracles = enabledOracles(options.oracles);
  return Promise.all(
    oracles.map(async (config) => {
      const outcome = await askOracle(config, question, {
        signal: options.signal,
        deps: options.deps,
      });
      options.onOutcome?.(outcome);
      return outcome;
    }),
  );
}
