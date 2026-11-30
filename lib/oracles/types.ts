// Shared types for the Council (the LLM oracles Zot consults).

export const STANCES = ['yes', 'no', 'mixed', 'open'] as const;
export type Stance = (typeof STANCES)[number]; // 'open' = the question isn't yes/no

export interface OracleReply {
  stance: Stance;
  answer: string;
  confidence: number; // 0–1, self-reported
}

export interface OracleResult extends OracleReply {
  oracleId: string;
  ok: true;
  latencyMs: number;
  // Set when a backup (config/oracles.ts ORACLE_BACKUPS) answered because this oracle failed.
  // Server-side diagnostics only, like OracleFailure.detail. Never send to the browser.
  backup?: string;
}

export type OracleFailureReason =
  | 'timeout' // no reply within the oracle's timeout (or the council deadline)
  | 'error' // provider/network/API error
  | 'invalid_output' // replied, but not in the required JSON shape (after retries)
  | 'refused' // the provider declined to answer
  | 'not_configured'; // no API key or model configured

export interface OracleFailure {
  oracleId: string;
  ok: false;
  reason: OracleFailureReason;
  latencyMs: number;
  detail?: string; // Server-side diagnostics only. Never send to the browser.
}

export type OracleOutcome = OracleResult | OracleFailure;

// One request to a provider. Returns the model's raw text; parsing happens in schema.ts.
export interface OracleCallArgs {
  system: string;
  user: string;
  signal: AbortSignal;
}
export type OracleCaller = (args: OracleCallArgs) => Promise<string>;

// Thrown by a caller when the provider explicitly refuses to answer.
export class OracleRefusalError extends Error {
  constructor(message = 'The provider declined to answer.') {
    super(message);
    this.name = 'OracleRefusalError';
  }
}
