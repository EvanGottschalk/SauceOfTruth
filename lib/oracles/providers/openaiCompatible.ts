// Oracles that speak the OpenAI Chat Completions API: OpenAI (ChatGPT), xAI (Grok),
// DeepSeek, Perplexity and Azure OpenAI (Copilot). Only the base URL, key, and JSON mode differ.
import OpenAI from 'openai';
import { PROVIDER_PROTOCOL, type OracleBackupConfig } from '@config/oracles';
import type { UsageMeter } from '@/lib/usage/meter';
import { ORACLE_REPLY_JSON_SCHEMA } from '../schema';
import { OracleRefusalError, type OracleCaller } from '../types';

function responseFormat(config: OracleBackupConfig) {
  switch (config.jsonMode) {
    case 'json_schema':
      return {
        type: 'json_schema' as const,
        json_schema: {
          name: PROVIDER_PROTOCOL.openaiSchemaName,
          strict: true,
          schema: ORACLE_REPLY_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      };
    case 'json_object':
      return { type: 'json_object' as const };
    case 'prompt':
      return undefined;
  }
}

export function createOpenAICompatibleCaller(
  config: OracleBackupConfig,
  apiKey: string,
  meter?: UsageMeter,
): OracleCaller {
  // Retries are handled by the council (with its own timeouts), not the SDK.
  const client = new OpenAI({ apiKey, baseURL: config.baseURL, maxRetries: 0 });
  const tokenLimitParam = config.tokenLimitParam ?? 'max_tokens';
  const format = responseFormat(config);

  return async ({ system, user, signal }) => {
    const completion = await client.chat.completions.create(
      {
        model: config.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        [tokenLimitParam]: config.maxOutputTokens,
        ...(format ? { response_format: format } : {}),
      },
      { signal },
    );

    if (completion.usage) {
      meter?.record(completion.model || config.model, {
        inputTokens: completion.usage.prompt_tokens,
        outputTokens: completion.usage.completion_tokens, // Includes reasoning tokens
      });
    }
    const message = completion.choices[0]?.message;
    if (message?.refusal) throw new OracleRefusalError(message.refusal);
    return message?.content ?? '';
  };
}
