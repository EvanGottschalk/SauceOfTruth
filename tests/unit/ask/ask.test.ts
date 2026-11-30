import { describe, expect, it, vi } from 'vitest';
import { SSE_EVENTS } from '@config/api';
import { DAILY_QUESTION_CAP, QUESTION_LIMITS, RATE_LIMIT_PER_IP } from '@config/limits';
import { ASK_ERROR_TEXT } from '@config/ui_text';
import { parseAskRequest, toPublicOutcome, type AskEventName } from '@/lib/ask/contract';
import {
  checkLimits,
  clientIp,
  createMemoryStore,
  createUpstashStore,
  hashIp,
  type CounterStore,
} from '@/lib/ask/rateLimit';
import { runAsk, type RunAskDeps } from '@/lib/ask/run';
import { createSSEParser, encodeSSE } from '@/lib/ask/sse';
import type { OracleOutcome } from '@/lib/oracles/types';
import type { JudgeResult } from '@/lib/zot/types';

describe('parseAskRequest', () => {
  it('accepts and trims a valid question', () => {
    expect(parseAskRequest({ question: '  Is water wet?  ' })).toEqual({
      ok: true,
      question: 'Is water wet?',
    });
  });

  it.each([
    [undefined, ASK_ERROR_TEXT.invalidBody],
    [{ question: 42 }, ASK_ERROR_TEXT.invalidBody],
    [{ question: '   ' }, ASK_ERROR_TEXT.empty],
    [{ question: 'a' }, ASK_ERROR_TEXT.tooShort(QUESTION_LIMITS.minChars)],
    [
      { question: 'a'.repeat(QUESTION_LIMITS.maxChars + 1) },
      ASK_ERROR_TEXT.tooLong(QUESTION_LIMITS.maxChars),
    ],
  ])('rejects %j', (body, message) => {
    expect(parseAskRequest(body)).toEqual({ ok: false, message });
  });
});

describe('toPublicOutcome', () => {
  it('strips the server-only backup and detail fields', () => {
    const result: OracleOutcome = {
      oracleId: 'gemini',
      ok: true,
      stance: 'yes',
      answer: 'Yes.',
      confidence: 0.9,
      latencyMs: 5,
      backup: 'anthropic',
    };
    const failure: OracleOutcome = {
      oracleId: 'grok',
      ok: false,
      reason: 'error',
      latencyMs: 5,
      detail: 'secret stack trace',
    };
    expect(toPublicOutcome(result)).not.toHaveProperty('backup');
    expect(toPublicOutcome(failure)).toEqual({
      oracleId: 'grok',
      ok: false,
      reason: 'error',
      latencyMs: 5,
    });
  });
});

describe('SSE', () => {
  it('parses encoded events, however the chunks are split', () => {
    const wire = encodeSSE('a', { n: 1 }) + encodeSSE('b', { text: 'x\ny' });
    const seen: [string, unknown][] = [];
    const feed = createSSEParser((event, data) => seen.push([event, data]));
    for (const ch of wire) feed(ch); // one character at a time
    expect(seen).toEqual([
      ['a', { n: 1 }],
      ['b', { text: 'x\ny' }],
    ]);
  });
});

describe('rate limiting', () => {
  it('reads the client IP from x-forwarded-for, then x-real-ip', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }))).toBe('1.2.3.4');
    expect(clientIp(new Headers({ 'x-real-ip': '5.6.7.8' }))).toBe('5.6.7.8');
    expect(hashIp('1.2.3.4')).not.toContain('1.2.3.4');
  });

  it(`allows ${RATE_LIMIT_PER_IP.maxRequests} questions per window, then asks the client to wait`, async () => {
    const t = 1_000_000_000_000;
    const store = createMemoryStore(() => t);
    for (let i = 0; i < RATE_LIMIT_PER_IP.maxRequests; i++) {
      expect(await checkLimits('ip', { store, now: () => t })).toEqual({ ok: true });
    }
    const blocked = await checkLimits('ip', { store, now: () => t });
    expect(blocked).toMatchObject({ ok: false, code: 'rate_limited' });
    expect(
      blocked.ok === false && blocked.code === 'rate_limited' && blocked.retryAfterSeconds,
    ).toBeGreaterThan(0);
    expect(await checkLimits('other-ip', { store, now: () => t })).toEqual({ ok: true });
  });

  it('opens a fresh window once the old one has passed', async () => {
    let t = 1_000_000_000_000;
    const store = createMemoryStore(() => t);
    for (let i = 0; i <= RATE_LIMIT_PER_IP.maxRequests; i++)
      await checkLimits('ip', { store, now: () => t });
    t += RATE_LIMIT_PER_IP.windowSeconds * 1000;
    expect(await checkLimits('ip', { store, now: () => t })).toEqual({ ok: true });
  });

  it('enforces the global daily cap', async () => {
    const t = 1_000_000_000_000;
    const store = createMemoryStore(() => t);
    for (let i = 0; i < DAILY_QUESTION_CAP; i++) {
      expect((await checkLimits(`ip${i}`, { store, now: () => t })).ok).toBe(true);
    }
    expect(await checkLimits('one-more', { store, now: () => t })).toEqual({
      ok: false,
      code: 'daily_cap',
    });
  });

  it('lets questions through, with a warning, when the store is down', async () => {
    const broken: CounterStore = {
      kind: 'upstash',
      increment: () => Promise.reject(new Error('ECONNREFUSED')),
    };
    const result = await checkLimits('ip', { store: broken });
    expect(result).toMatchObject({ ok: true });
    expect(result.ok && result.warning).toContain('ECONNREFUSED');
  });

  it('talks to Upstash with one pipelined INCR + EXPIRE NX request', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json([{ result: 3 }, { result: 0 }]),
    );
    const store = createUpstashStore('https://example.upstash.io/', 'tok', fetchMock);
    expect(await store.increment('k', 60)).toBe(3);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://example.upstash.io/pipeline');
    expect(JSON.parse(init!.body as string)).toEqual([
      ['INCR', 'k'],
      ['EXPIRE', 'k', '60', 'NX'],
    ]);
  });
});

describe('runAsk', () => {
  const answer: OracleOutcome = {
    oracleId: 'claude',
    ok: true,
    stance: 'yes',
    answer: 'Yes.',
    confidence: 0.8,
    latencyMs: 1,
    backup: 'anthropic',
  };
  const failure: OracleOutcome = {
    oracleId: 'grok',
    ok: false,
    reason: 'timeout',
    latencyMs: 1,
    detail: 'slow',
  };
  const verdict: JudgeResult = {
    ok: true,
    tally: { kind: 'binary', yes: 1, no: 0, mixed: 0, failed: 1 },
    zot: { verdict: 'Leans yes.', summary: 'One spoke.', reasoning: 'Thin.' },
    diagnostics: ['test'],
  };

  function harness(judgeResult: JudgeResult | Error, extra: Partial<RunAskDeps> = {}) {
    const events: [AskEventName, unknown][] = [];
    const logs: Record<string, unknown>[] = [];
    const deps: RunAskDeps = {
      askCouncil: async (_q, opts) => {
        for (const o of [answer, failure]) opts?.onOutcome?.(o);
        return [answer, failure];
      },
      judge: async () => {
        if (judgeResult instanceof Error) throw judgeResult;
        return judgeResult;
      },
      log: (line) => logs.push(line),
      ...extra,
    };
    return {
      events,
      logs,
      deps,
      send: ((e, d) => events.push([e, d])) as Parameters<typeof runAsk>[1],
    };
  }

  it('streams start → each oracle → verdict → done, with server-only fields stripped', async () => {
    const h = harness(verdict);
    expect(await runAsk('Q?', h.send, { deps: h.deps })).toBe('verdict');
    expect(h.events.map(([e]) => e)).toEqual([
      SSE_EVENTS.oracleStart,
      SSE_EVENTS.oracleResult,
      SSE_EVENTS.oracleError,
      SSE_EVENTS.zotResult,
      SSE_EVENTS.done,
    ]);
    const wire = JSON.stringify(h.events);
    expect(wire).not.toContain('anthropic');
    expect(wire).not.toContain('slow');
    expect(wire).not.toContain('diagnostics');
    expect(h.logs[0]).toMatchObject({ status: 'verdict', diagnostics: ['test'] });
  });

  it('sends a no_quorum error event when Zot declines to judge', async () => {
    const h = harness({ ok: false, code: 'no_quorum', answered: 1, needed: 3, message: 'Silent.' });
    await runAsk('Q?', h.send, { deps: h.deps });
    expect(h.events.slice(-2)).toEqual([
      [SSE_EVENTS.error, { code: 'no_quorum', message: 'Silent.' }],
      [SSE_EVENTS.done, {}],
    ]);
  });

  it('sends a generic internal error (never the real one) and still finishes', async () => {
    const h = harness(new Error('db password is hunter2'));
    expect(await runAsk('Q?', h.send, { deps: h.deps })).toBe('error');
    expect(h.events.slice(-2)).toEqual([
      [SSE_EVENTS.error, { code: 'internal', message: ASK_ERROR_TEXT.internal }],
      [SSE_EVENTS.done, {}],
    ]);
    expect(h.logs[0]).toMatchObject({ error: expect.stringContaining('hunter2') });
  });

  it('skips Zot when the client has gone away', async () => {
    const judgeSpy = vi.fn();
    const h = harness(verdict, { judge: judgeSpy });
    const controller = new AbortController();
    controller.abort();
    expect(await runAsk('Q?', h.send, { signal: controller.signal, deps: h.deps })).toBe(
      'client_gone',
    );
    expect(judgeSpy).not.toHaveBeenCalled();
  });

  it('keeps the question text out of production logs', async () => {
    const h = harness(verdict, { nodeEnv: 'production' });
    await runAsk('A private question?', h.send, { deps: h.deps });
    expect(h.logs[0]).not.toHaveProperty('question');
    expect(h.logs[0]).toMatchObject({ questionChars: 'A private question?'.length });
  });
});
