# 3 - The Ask Route (`POST /api/ask`)

**Status:** Built (Phase 3), unit-tested, and verified live with `curl` on 2026-11-29. The Temple UI (Phase 4) will be its first client.

## What It Is

The single server endpoint behind the Temple. The browser sends a question, and the server streams back the council's answers one at a time as they arrive, then Zot's verdict. API keys never leave the server.

## How It Works for Users
- Each wizard can light up the moment its own answer arrives, instead of everyone waiting for the slowest.
- **Question length:** 3–300 characters, after trimming spaces.
- **Limits:**
  - Each visitor can ask **5 questions per minute**. Past that, they're told how many seconds to wait.
  - The whole site accepts **500 questions per UTC day**, as a cost guard. Past that, everyone is told to return tomorrow.
  - All of these numbers are in `config/limits.ts`.
- **Errors:** messages are friendly and in the temple's voice (`ASK_ERROR_TEXT` in `config/ui_text.ts`). Internal error details are never shown.

## Technical Description

### Files
| File | Role |
|---|---|
| `app/api/ask/route.ts` | HTTP only: parse the body, validate, rate-limit, open the SSE stream, run the question, close the stream. Aborts the work if the client disconnects. |
| `lib/ask/run.ts` | `runAsk(question, send)`: council (streaming each outcome) → Zot → verdict or `no_quorum` → `done`, plus one structured log line. Has no HTTP code, so it's unit-testable. |
| `lib/ask/contract.ts` | `parseAskRequest()`, the public event payload types (`AskEventPayloads`), and `toPublicOutcome()`, which strips server-only fields with an **allowlist** |
| `lib/ask/rateLimit.ts` | `checkLimits()`, `clientIp()`, `hashIp()`, plus the in-memory and Upstash counter stores |
| `lib/ask/sse.ts` | `encodeSSE()` (server) and `createSSEParser()` (client, for Phase 4, and for tests) |
| `config/api.ts` | Route path, SSE event names, headers, error codes, HTTP statuses, log event name |
| `config/limits.ts` | Question length, per-IP limit, daily cap, council deadline, store settings, logging switch |
| `tests/unit/ask/ask.test.ts` | Validation, stripping, SSE round-trip, limits, Upstash request shape, `runAsk` event order and errors |

### Request → response
0. **Guards (added in Phase 6; see `Features/6 - Hardening & Launch.md`):**
   - a browser `Origin` from another site → **403** `forbidden`;
   - a content type other than JSON → **400** `invalid_input`;
   - a body over 4 KB → **413** `too_large`.
1. Body must be JSON `{ "question": string }`. Invalid → **400** `{ error: { code: 'invalid_input', message } }`. Control characters and direction overrides are removed from the question before validation.
2. Rate limits, keyed by a 16-character SHA-256 hash of the client IP (raw IPs are never stored). The IP is taken from the first entry of `x-forwarded-for`, then `x-real-ip`.
   - Over the per-IP limit → **429** `rate_limited`, with a `Retry-After` header and the seconds in the message.
   - Over the daily cap → **429** `daily_cap`.
   - A client who is already over its own limit isn't counted toward the daily total.
3. Otherwise → **200** `text/event-stream`, with events in this order:

| Event | Payload |
|---|---|
| `oracle_start` | `{ oracleIds }` (all enabled oracles, in config order) |
| `oracle_result` / `oracle_error` | One per oracle, **in the order they finish**. `backup` and `detail` are stripped. |
| `zot_result` | `{ tally, zot }` (`diagnostics` stripped) |
| `error` | `{ code: 'no_quorum' \| 'internal', message }`, instead of `zot_result` |
| `done` | `{}`, always last |

### Deadlines and aborts
- **Council deadline:** the whole council, backups included, must finish within `COUNCIL_DEADLINE_MS` (45s). Oracles still running then count as silent. Zot's steps use their own timeouts (`config/zot.ts`).
- **Client disconnect:** if the client disconnects (the request signal, or stream `cancel()`), the council is aborted, and **Zot isn't called**. That saves the most expensive call. The log status is `client_gone`.
- **`maxDuration`:** the route doesn't set one, so it uses Vercel's default. A worst case is about 195s, which fits Vercel's 300s Fluid-compute default. See `Features/6 - Hardening & Launch.md`.

### Rate-limit store
- **Upstash Redis** is used when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set (already in `.env.example`).
  - It's a fixed-window counter: one pipelined REST request runs `INCR`, then `EXPIRE … NX`.
  - There's no SDK dependency, just `fetch` with a 2s timeout.
- **In-memory** otherwise. That's fine for local dev, but **not for production**, because serverless instances don't share memory.
- **Store down:** with `RATE_LIMIT_FAIL_OPEN = true`, questions are let through and a warning goes in the log.

### Logging
One JSON line per question (`"event":"ask"`) with:
- status, duration, the hashed client id, the question's length;
- the question text itself **in dev only** (`LOG_QUESTION_TEXT_IN_PRODUCTION = false`);
- the answered/asked counts;
- each failure's reason and detail, and which oracles were answered by backups;
- `usage` (since Phase 6): model calls, tokens and the estimated cost, overall and per model;
- Zot's diagnostics, warnings, and the internal error, if any.

A question over the cost budget also writes a separate `cost_alert` line (Phase 6).

The browser never sees any of the server-only fields. A unit test checks that a thrown error's text never reaches the stream.

## Verifying

Start `yarn dev`, then:

```bash
curl -s -N -X POST localhost:3000/api/ask -H 'Content-Type: application/json' -d '{"question":"Is a tomato a fruit?"}'
curl -s -i -X POST localhost:3000/api/ask -H 'Content-Type: application/json' -d '{"question":"a"}'   # 400
```

**Live run (2026-11-29):**
- "Is a tomato a fruit?" streamed `oracle_start`, then 6 `oracle_result` events as they finished (0.8s to 2.7s), then `zot_result` (Yes 6 : No 0, hedged), then `done`. It took 7.1s in total.
- The stream had no `backup` or `detail` fields. The server log listed the two backed-up seats (Gemini and Perplexity).
- Invalid input and a non-JSON body both returned clean 400s.
- The per-IP 429 and daily cap are covered by unit tests, to avoid spending live calls on them.
