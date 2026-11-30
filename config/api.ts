// The /api/ask contract: route path, SSE event names, headers and HTTP statuses.
// Shared by the route handler (server) and the Temple UI's client hook (Phase 4).

export const ASK_ROUTE = '/api/ask';

// Server-Sent Event names, in the order they're sent:
//   oracle_start → (oracle_result | oracle_error) × N → (zot_result | error) → done
export const SSE_EVENTS = {
  oracleStart: 'oracle_start',
  oracleResult: 'oracle_result',
  oracleError: 'oracle_error',
  zotResult: 'zot_result',
  error: 'error',
  done: 'done',
} as const;

export const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no', // Stops proxies from buffering the stream
} as const;

export const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' } as const;

// Sent with 429 responses: seconds until the client may ask again.
export const RETRY_AFTER_HEADER = 'Retry-After';

// Error codes. invalid_input, too_large, forbidden, rate_limited and daily_cap are returned as
// plain JSON before the stream starts. no_quorum and internal arrive as an `error` event inside the stream.
export const ASK_ERROR_CODES = [
  'invalid_input',
  'too_large',
  'forbidden',
  'rate_limited',
  'daily_cap',
  'no_quorum',
  'internal',
] as const;

export const ASK_ERROR_STATUS = {
  invalid_input: 400,
  too_large: 413, // Body over MAX_REQUEST_BODY_BYTES (config/security.ts)
  forbidden: 403, // Sent from another website
  rate_limited: 429,
  daily_cap: 429,
  internal: 500,
} as const;

// Name of the structured server log line written once per question.
export const ASK_LOG_EVENT = 'ask';
