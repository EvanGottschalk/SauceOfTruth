// Claude oracle (Anthropic Messages API).
import Anthropic from '@anthropic-ai/sdk';
import { PROVIDER_PROTOCOL, type OracleBackupConfig } from '@config/oracles';
import type { UsageMeter } from '@/lib/usage/meter';
import { ORACLE_REPLY_JSON_SCHEMA } from '../schema';
import { OracleRefusalError, type OracleCaller } from '../types';

export function createAnthropicCaller(
  config: OracleBackupConfig,
  apiKey: string,
  meter?: UsageMeter,
): OracleCaller {
  // Retries are handled by the council (with its own timeouts), not the SDK.
  const client = new Anthropic({ apiKey, maxRetries: 0 });

  return async ({ system, user, signal }) => {
    const response = await client.beta.messages.create(
      {
        model: config.model,
        max_tokens: config.maxOutputTokens,
        betas: [PROVIDER_PROTOCOL.anthropicFallbackBeta],
        fallbacks: PROVIDER_PROTOCOL.anthropicFallbackMode,
        system,
        messages: [{ role: 'user', content: user }],
        output_config: {
          ...(config.effort ? { effort: config.effort } : {}),
          ...(config.jsonMode === 'json_schema'
            ? { format: { type: 'json_schema' as const, schema: ORACLE_REPLY_JSON_SCHEMA } }
            : {}),
        },
      },
      { signal },
    );

    // Recorded before the refusal check: a refused call is still billed.
    meter?.record(response.model ?? config.model, {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    });
    if (response.stop_reason === 'refusal') throw new OracleRefusalError();

    return response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');
  };
}
