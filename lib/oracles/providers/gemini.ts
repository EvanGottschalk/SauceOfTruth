// Gemini oracle (Google Gen AI SDK).
import { GoogleGenAI } from '@google/genai';
import { PROVIDER_PROTOCOL, type OracleBackupConfig } from '@config/oracles';
import type { UsageMeter } from '@/lib/usage/meter';
import { ORACLE_REPLY_JSON_SCHEMA } from '../schema';
import type { OracleCaller } from '../types';

export function createGeminiCaller(
  config: OracleBackupConfig,
  apiKey: string,
  meter?: UsageMeter,
): OracleCaller {
  const ai = new GoogleGenAI({ apiKey });

  return async ({ system, user, signal }) => {
    const response = await ai.models.generateContent({
      model: config.model,
      contents: user,
      config: {
        systemInstruction: system,
        maxOutputTokens: config.maxOutputTokens,
        abortSignal: signal,
        ...(config.jsonMode !== 'prompt'
          ? { responseMimeType: PROVIDER_PROTOCOL.geminiJsonMimeType }
          : {}),
        ...(config.jsonMode === 'json_schema'
          ? { responseJsonSchema: ORACLE_REPLY_JSON_SCHEMA }
          : {}),
      },
    });
    const usage = response.usageMetadata;
    if (usage) {
      meter?.record(response.modelVersion ?? config.model, {
        inputTokens: usage.promptTokenCount ?? 0,
        // Gemini reports thinking tokens separately; both are billed as output
        outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
      });
    }
    // `text` is undefined when the reply was blocked or empty. The parser reports that as invalid output.
    return response.text ?? '';
  };
}
