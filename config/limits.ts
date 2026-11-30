// Limits that protect the app and its API budget. Consumed by lib/ask/ (server-side only).

// The question box. Measured after trimming whitespace.
export const QUESTION_LIMITS = { minChars: 3, maxChars: 300 } as const;

// Per-IP rate limit (fixed window): at most `maxRequests` questions per `windowSeconds`.
export const RATE_LIMIT_PER_IP = { maxRequests: 5, windowSeconds: 60 } as const;

// Global cost guard: total questions accepted per UTC day, across all users.
export const DAILY_QUESTION_CAP = 500;

// How long a day's counter is kept in the store (seconds). Longer than a day, so it can't
// expire before the day ends.
export const DAILY_CAP_TTL_SECONDS = 172_800;

// The whole council (oracle attempts plus backups) must finish within this time. Oracles that
// haven't answered by then count as silent. Zot's own steps have their own timeouts (config/zot.ts).
export const COUNCIL_DEADLINE_MS = 45_000;

// Rate-limit store (Upstash Redis REST). Env var names; see .env.example.
// When either is unset, an in-memory store is used (fine for local dev, not for production,
// since serverless instances don't share memory).
export const RATE_LIMIT_STORE_ENV = {
  url: 'UPSTASH_REDIS_REST_URL',
  token: 'UPSTASH_REDIS_REST_TOKEN',
} as const;

// Key prefixes in the store. IPs are stored only as a short SHA-256 hash, never raw.
export const RATE_LIMIT_KEYS = { ip: 'sot:ip', day: 'sot:day' } as const;

// Length of the IP hash kept (hex characters). Also used to identify a client in server logs.
export const IP_HASH_LENGTH = 16;

// Request headers that carry the client's IP, checked in order (the first entry of
// x-forwarded-for is the client on Vercel). Used when none is present:
export const CLIENT_IP_HEADERS = ['x-forwarded-for', 'x-real-ip'] as const;
export const UNKNOWN_CLIENT_IP = 'unknown';

// Give up on the store after this long (ms).
export const RATE_LIMIT_STORE_TIMEOUT_MS = 2_000;

// If the store is unreachable: true lets questions through (and logs it), false rejects them.
export const RATE_LIMIT_FAIL_OPEN = true;

// The in-memory store sweeps out expired counters once it holds more than this many.
export const MEMORY_STORE_SWEEP_SIZE = 1_000;

// Upstash Redis REST protocol: one pipelined request runs INCR, then sets the key's expiry
// only if it has none yet (EXPIRE … NX), giving a fixed-window counter.
export const UPSTASH_PROTOCOL = {
  pipelinePath: '/pipeline',
  increment: 'INCR',
  expire: 'EXPIRE',
  expireOnlyIfNone: 'NX',
} as const;

// Server logs include the question text in development, but never in production unless
// LOG_QUESTION_TEXT_IN_PRODUCTION is true.
export const LOG_QUESTION_TEXT_IN_PRODUCTION = false;
export const shouldLogQuestionText = (nodeEnv: string | undefined) =>
  nodeEnv !== 'production' || LOG_QUESTION_TEXT_IN_PRODUCTION;
