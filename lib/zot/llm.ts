// Zot's connection to Claude, plus a helper that asks for JSON, validates it and retries.
import Anthropic from '@anthropic-ai/sdk';
import { PROVIDER_PROTOCOL } from '@config/oracles';
import {
  ZOT_INVALID_OUTPUT_NOTE,
  ZOT_INVALID_OUTPUT_RETRIES,
  ZOT_MODEL,
  type ZotStepConfig,
} from '@config/zot';
import { extractJsonObject } from '@/lib/oracles/schema';
import { OracleRefusalError } from '@/lib/oracles/types';
import type { UsageMeter } from '@/lib/usage/meter';
import { describeError } from './text';

export interface ZotRequest {
  system: string;
  user: string;
  schema: { [key: string]: unknown }; // JSON Schema the reply must follow (structured output)
  step: ZotStepConfig;
  signal: AbortSignal;
}

// Returns Zot's raw text. Tests swap in a mock.
export type ZotCaller = (request: ZotRequest) => Promise<string>;

// `meter` (optional) receives each call's token usage.
export function createZotCaller(apiKey: string, meter?: UsageMeter): ZotCaller {
  // Retries are handled by callZotJson (with its own timeouts), not the SDK.
  const client = new Anthropic({ apiKey, maxRetries: 0 });

  return async ({ system, user, schema, step, signal }) => {
    const response = await client.beta.messages.create(
      {
        model: ZOT_MODEL,
        max_tokens: step.maxOutputTokens,
        // If a safety classifier declines, the API re-runs the request on a fallback model.
        betas: [PROVIDER_PROTOCOL.anthropicFallbackBeta],
        fallbacks: PROVIDER_PROTOCOL.anthropicFallbackMode,
        thinking: { type: 'adaptive' },
        system,
        messages: [{ role: 'user', content: user }],
        output_config: { effort: step.effort, format: { type: 'json_schema', schema } },
      },
      { signal },
    );

    // Recorded before the refusal check: a refused call is still billed.
    meter?.record(response.model ?? ZOT_MODEL, {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens, // Includes thinking tokens
    });
    if (response.stop_reason === 'refusal') throw new OracleRefusalError();

    return response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');
  };
}

export type Validated<T> = { ok: true; value: T } | { ok: false; error: string };

// Ask Zot for JSON. `validate` checks the parsed object; on invalid output Zot is re-asked
// (up to ZOT_INVALID_OUTPUT_RETRIES times) with a note saying what was wrong.
// Provider errors, refusals and timeouts are not retried.
export async function callZotJson<T>(
  caller: ZotCaller,
  request: Omit<ZotRequest, 'signal'>,
  validate: (raw: unknown) => Validated<T>,
  signal?: AbortSignal,
): Promise<Validated<T>> {
  let user = request.user;
  let lastError = '';

  for (let attempt = 0; attempt <= ZOT_INVALID_OUTPUT_RETRIES; attempt++) {
    if (signal?.aborted) return { ok: false, error: 'deadline reached' };

    const timeout = AbortSignal.timeout(request.step.timeoutMs);
    const attemptSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

    let text: string;
    try {
      text = await caller({ ...request, user, signal: attemptSignal });
    } catch (err) {
      if (attemptSignal.aborted)
        return { ok: false, error: `timeout (${describeError(attemptSignal.reason)})` };
      if (err instanceof OracleRefusalError) return { ok: false, error: 'refused' };
      return { ok: false, error: describeError(err) };
    }

    let raw: unknown;
    try {
      raw = extractJsonObject(text);
    } catch (err) {
      lastError = `unparseable JSON (${describeError(err)})`;
      user = `${request.user}\n\n${ZOT_INVALID_OUTPUT_NOTE(lastError)}`;
      continue;
    }

    const result = validate(raw);
    if (result.ok) return result;
    lastError = result.error;
    user = `${request.user}\n\n${ZOT_INVALID_OUTPUT_NOTE(lastError)}`;
  }

  return { ok: false, error: `invalid output (${lastError})` };
}
