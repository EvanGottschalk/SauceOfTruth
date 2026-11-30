// Per-IP rate limit and global daily cap, backed by Upstash Redis (REST) in production or an
// in-memory store in local dev. Server-side only.
import { createHash } from 'node:crypto';
import {
  CLIENT_IP_HEADERS,
  DAILY_CAP_TTL_SECONDS,
  DAILY_QUESTION_CAP,
  IP_HASH_LENGTH,
  MEMORY_STORE_SWEEP_SIZE,
  RATE_LIMIT_FAIL_OPEN,
  RATE_LIMIT_KEYS,
  RATE_LIMIT_PER_IP,
  RATE_LIMIT_STORE_ENV,
  RATE_LIMIT_STORE_TIMEOUT_MS,
  UNKNOWN_CLIENT_IP,
  UPSTASH_PROTOCOL,
} from '@config/limits';
import { describeError } from '@/lib/zot/text';

// A counter that resets when its key expires.
export interface CounterStore {
  kind: 'memory' | 'upstash';
  increment(key: string, ttlSeconds: number): Promise<number>;
}

export function createMemoryStore(now: () => number = Date.now): CounterStore {
  const counters = new Map<string, { count: number; expiresAt: number }>();
  return {
    kind: 'memory',
    async increment(key, ttlSeconds) {
      const t = now();
      if (counters.size > MEMORY_STORE_SWEEP_SIZE) {
        for (const [k, v] of counters) if (v.expiresAt <= t) counters.delete(k);
      }
      const entry = counters.get(key);
      if (!entry || entry.expiresAt <= t) {
        counters.set(key, { count: 1, expiresAt: t + ttlSeconds * 1000 });
        return 1;
      }
      entry.count++;
      return entry.count;
    },
  };
}

export function createUpstashStore(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): CounterStore {
  const endpoint = url.replace(/\/+$/, '') + UPSTASH_PROTOCOL.pipelinePath;
  return {
    kind: 'upstash',
    async increment(key, ttlSeconds) {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([
          [UPSTASH_PROTOCOL.increment, key],
          [UPSTASH_PROTOCOL.expire, key, String(ttlSeconds), UPSTASH_PROTOCOL.expireOnlyIfNone],
        ]),
        signal: AbortSignal.timeout(RATE_LIMIT_STORE_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Upstash HTTP ${response.status}`);
      const results = (await response.json()) as { result?: unknown; error?: string }[];
      const count = results[0]?.result;
      if (typeof count !== 'number') {
        throw new Error(`Upstash: ${results[0]?.error ?? 'unexpected response'}`);
      }
      return count;
    },
  };
}

// One store per server process, so the in-memory counters survive between requests in dev.
let defaultStore: CounterStore | undefined;

export function getDefaultStore(env: Record<string, string | undefined> = process.env) {
  if (!defaultStore) {
    const url = env[RATE_LIMIT_STORE_ENV.url];
    const token = env[RATE_LIMIT_STORE_ENV.token];
    defaultStore = url && token ? createUpstashStore(url, token) : createMemoryStore();
  }
  return defaultStore;
}

export function clientIp(headers: Headers): string {
  for (const name of CLIENT_IP_HEADERS) {
    const first = headers.get(name)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return UNKNOWN_CLIENT_IP;
}

export function hashIp(ip: string): string {
  return createHash('sha256').update(ip).digest('hex').slice(0, IP_HASH_LENGTH);
}

export type LimitResult =
  | { ok: true; warning?: string }
  | { ok: false; code: 'rate_limited'; retryAfterSeconds: number }
  | { ok: false; code: 'daily_cap' };

// Counts this question against the client's window, then against today's global total.
// A client already over its limit isn't counted toward the daily total.
export async function checkLimits(
  ipHash: string,
  options: { store?: CounterStore; now?: () => number } = {},
): Promise<LimitResult> {
  const store = options.store ?? getDefaultStore();
  const t = (options.now ?? Date.now)();
  const windowMs = RATE_LIMIT_PER_IP.windowSeconds * 1000;
  const windowIndex = Math.floor(t / windowMs);

  try {
    const used = await store.increment(
      `${RATE_LIMIT_KEYS.ip}:${ipHash}:${windowIndex}`,
      RATE_LIMIT_PER_IP.windowSeconds,
    );
    if (used > RATE_LIMIT_PER_IP.maxRequests) {
      const msLeft = (windowIndex + 1) * windowMs - t;
      return {
        ok: false,
        code: 'rate_limited',
        retryAfterSeconds: Math.max(1, Math.ceil(msLeft / 1000)),
      };
    }

    const day = new Date(t).toISOString().slice(0, 10); // UTC date, YYYY-MM-DD
    const today = await store.increment(`${RATE_LIMIT_KEYS.day}:${day}`, DAILY_CAP_TTL_SECONDS);
    if (today > DAILY_QUESTION_CAP) return { ok: false, code: 'daily_cap' };

    return { ok: true };
  } catch (err) {
    const warning = `rate-limit store (${store.kind}) unavailable: ${describeError(err)}`;
    if (RATE_LIMIT_FAIL_OPEN) return { ok: true, warning };
    return { ok: false, code: 'rate_limited', retryAfterSeconds: RATE_LIMIT_PER_IP.windowSeconds };
  }
}
