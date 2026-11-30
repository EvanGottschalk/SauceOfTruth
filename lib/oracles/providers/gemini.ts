// Gemini oracle (Google Gen AI SDK).
import { GoogleGenAI } from '@google/genai';
import { PROVIDER_PROTOCOL, type OracleBackupConfig } from '@config/oracles';
import { ORACLE_REPLY_JSON_SCHEMA } from '../schema';
import type { OracleCaller } from '../types';

export function createGeminiCaller(config: OracleBackupConfig, apiKey: string): OracleCaller {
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
    // `text` is undefined when the reply was blocked or empty. The parser reports that as invalid output.
    return response.text ?? '';
  };
}
