// Runs the Council: asks every enabled oracle in parallel, with per-oracle timeouts,
// validation, one retry on malformed output, and backup models (ORACLE_BACKUP_ORDER) tried in
// order when an oracle fails. Server-side only (reads API keys from env).
import {
  COUNCIL_SYSTEM_PROMPT,
  ORACLE_BACKUP_ORDER,
  ORACLE_BACKUPS,
  ORACLE_INVALID_OUTPUT_RETRIES,
  ORACLES,
  QUESTION_TAG_CLOSE,
  QUESTION_TAG_NAME,
  QUESTION_TAG_OPEN,
  type OracleBackupConfig,
  type OracleBackupName,
  type OracleConfig,
} from '@config/oracles';
import { removeUnsafeChars, stripPromptTags } from '@/lib/text/sanitize';
import type { UsageMeter } from '@/lib/usage/meter';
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
  type OracleReply,
} from './types';

// Takes the model settings only, so it works for oracles and backups alike. `meter` (optional)
// receives each call's token usage.
export type CallerFactory = (
  config: OracleBackupConfig,
  apiKey: string,
  meter?: UsageMeter,
) => OracleCaller;

export const defaultCallerFactory: CallerFactory = (config, apiKey, meter) => {
  switch (config.provider) {
    case 'anthropic':
      return createAnthropicCaller(config, apiKey, meter);
    case 'gemini':
      return createGeminiCaller(config, apiKey, meter);
    case 'openai-compatible':
      return createOpenAICompatibleCaller(config, apiKey, meter);
  }
};

export interface CouncilDeps {
  createCaller?: CallerFactory; // Swap in mocks for tests
  env?: Record<string, string | undefined>; // Defaults to process.env
  now?: () => number;
}

// Wrap the question in tags so models treat it as data. Any form of the tag the user typed
// (any case or spacing) is removed so the question can't "break out" of the tags.
export function buildUserMessage(question: string): string {
  const safe = stripPromptTags(removeUnsafeChars(question), [QUESTION_TAG_NAME]).trim();
  return `${QUESTION_TAG_OPEN}\n${safe}\n${QUESTION_TAG_CLOSE}`;
}

export function enabledOracles(oracles: readonly OracleConfig[] = ORACLES): OracleConfig[] {
  return oracles.filter((o) => o.enabled);
}

function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

type AttemptResult =
  { ok: true; reply: OracleReply } | { ok: false; reason: OracleFailureReason; detail: string };

// One model: key check, per-attempt timeout, call, parse, retry on invalid output.
async function attemptModel(
  config: OracleBackupConfig,
  user: string,
  signal: AbortSignal | undefined,
  deps: CouncilDeps,
  meter: UsageMeter | undefined,
): Promise<AttemptResult> {
  const env = deps.env ?? process.env;
  const apiKey = env[config.apiKeyEnv];
  // A per-account base URL (Azure) comes from env and takes the place of `baseURL`.
  const baseURL = config.baseURLEnv ? env[config.baseURLEnv] : config.baseURL;
  if (!apiKey || !config.model || (config.baseURLEnv && !baseURL)) {
    return {
      ok: false,
      reason: 'not_configured',
      detail: !apiKey
        ? `${config.apiKeyEnv} is not set`
        : !config.model
          ? 'no model configured'
          : `${config.baseURLEnv} is not set`,
    };
  }

  const resolved = baseURL === config.baseURL ? config : { ...config, baseURL };
  const caller = (deps.createCaller ?? defaultCallerFactory)(resolved, apiKey, meter);
  let lastParseError = '';

  for (let attempt = 0; attempt <= ORACLE_INVALID_OUTPUT_RETRIES; attempt++) {
    if (signal?.aborted)
      return { ok: false, reason: 'timeout', detail: 'council deadline reached' };

    const timeout = AbortSignal.timeout(config.timeoutMs);
    const attemptSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

    let text: string;
    try {
      text = await caller({ system: COUNCIL_SYSTEM_PROMPT, user, signal: attemptSignal });
    } catch (err) {
      if (attemptSignal.aborted) {
        return { ok: false, reason: 'timeout', detail: describeError(attemptSignal.reason) };
      }
      if (err instanceof OracleRefusalError) {
        return { ok: false, reason: 'refused', detail: err.message };
      }
      return { ok: false, reason: 'error', detail: describeError(err) };
    }

    const parsed = parseOracleReply(text);
    if (parsed.ok) return { ok: true, reply: parsed.reply };
    lastParseError = parsed.error;
  }

  return { ok: false, reason: 'invalid_output', detail: lastParseError };
}

// Backups to try for an oracle, in order. Skips any backup that is the same model as the oracle,
// since asking the model that just failed again would not help.
export function backupsFor(
  config: OracleBackupConfig,
  order: readonly OracleBackupName[] = ORACLE_BACKUP_ORDER,
): { name: string; config: OracleBackupConfig }[] {
  return order
    .map((name) => ({ name, config: ORACLE_BACKUPS[name] as OracleBackupConfig }))
    .filter((b) => !(b.config.provider === config.provider && b.config.model === config.model));
}

export interface AskOracleOptions {
  signal?: AbortSignal;
  // Backups tried after the oracle fails, in order. Defaults to ORACLE_BACKUP_ORDER from config;
  // pass [] to disable backups.
  backups?: readonly { name: string; config: OracleBackupConfig }[];
  meter?: UsageMeter; // Receives the token usage of every call, backups included
  deps?: CouncilDeps;
}

export async function askOracle(
  config: OracleConfig,
  question: string,
  options: AskOracleOptions = {},
): Promise<OracleOutcome> {
  const { deps = {}, signal, meter } = options;
  const now = deps.now ?? Date.now;
  const start = now();
  const user = buildUserMessage(question);

  const primary = await attemptModel(config, user, signal, deps, meter);
  if (primary.ok) {
    return { oracleId: config.id, ok: true, latencyMs: now() - start, ...primary.reply };
  }

  const backupNotes: string[] = [];
  for (const backup of options.backups ?? backupsFor(config)) {
    if (signal?.aborted) break;
    const result = await attemptModel(backup.config, user, signal, deps, meter);
    if (result.ok) {
      return {
        oracleId: config.id,
        ok: true,
        latencyMs: now() - start,
        backup: backup.name,
        ...result.reply,
      };
    }
    backupNotes.push(`backup ${backup.name}: ${result.reason} (${result.detail})`);
  }

  // Every backup failed too: report the oracle's own failure, with the backups' in the detail.
  const failure: OracleFailure = {
    oracleId: config.id,
    ok: false,
    reason: primary.reason,
    latencyMs: now() - start,
  };
  const detail = [primary.detail, ...backupNotes].filter(Boolean).join('; ');
  return detail ? { ...failure, detail } : failure;
}

export interface AskCouncilOptions {
  oracles?: readonly OracleConfig[]; // Defaults to every enabled oracle in config
  signal?: AbortSignal; // Abort everything (overall deadline or client disconnect)
  onOutcome?: (outcome: OracleOutcome) => void; // Called as each oracle finishes, for streaming
  backupOrder?: readonly OracleBackupName[]; // Defaults to ORACLE_BACKUP_ORDER; [] disables backups
  meter?: UsageMeter; // Receives the token usage of every call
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
        backups: backupsFor(config, options.backupOrder),
        meter: options.meter,
        deps: options.deps,
      });
      options.onOutcome?.(outcome);
      return outcome;
    }),
  );
}
