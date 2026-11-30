# 6 - Hardening & Launch

**Status:** Hardening built and verified on 2026-11-30. **Deployment has not happened yet.** It needs the owner's go-ahead and the items in the launch checklist below.

Verified by:
- 111 unit tests and 14 Playwright runs;
- `yarn outage` (4/4 live scenarios);
- a production-build check (`next build` + `next start`): headers, request checks, and a live question with no console errors;
- `yarn audit` (0 known vulnerabilities in production dependencies).

## What It Is
What makes the Temple safe to put on the public internet:
- a cost meter with a budget alert on every question;
- a drill that proves the Temple degrades gracefully when providers go down;
- a security pass;
- the launch checklist.

## Cost per Question

### What a question costs
Live runs on 2026-11-30 cost **about $0.02–0.025 per question**: 6 council answers (with backups) plus Zot.

| Part | Approximate share |
|---|---|
| Zot (Claude Opus 5.5, with thinking) | The largest part |
| Council (six mid-tier models) | Fractions of a cent each |

With the daily cap of 500 questions, a typical full day costs about **$10–15**.

### How it's measured
- Every provider adapter, and Zot's caller, reports each call's token usage to a per-question meter (`lib/usage/meter.ts`). Backups and retries are included.
- `runAsk` adds a `usage` block to the question's log line: calls, input and output tokens, cost by model, and any models without a price.

### Prices
- They're in `config/costs.ts`, in USD per million tokens, looked up on 2026-11-30.
- Where sources disagreed, the **higher** price is used:
  - Grok: $2/$6 rather than $1.25/$2.50;
  - DeepSeek: peak rates;
  - Gemini: the standard rate from 2027-01-01, not the intro rate.
- Perplexity's per-request search fee is included.
- **Re-check the prices** against each provider's pricing page now and then.

### The alert
- If a question's estimated cost goes over **`COST_BUDGET_PER_QUESTION_USD` ($0.25, about 10× normal)**, a separate `{"event":"cost_alert", …}` line is written to stderr.
- To get notified, point a Vercel log alert or log drain at `cost_alert`.

### Limits of the estimate
- Calls cut off by a timeout or abort report no usage, so the estimate can be slightly low.
- The daily cap (`DAILY_QUESTION_CAP`, 500) is still the hard spending limit.

## Outage Behavior (`yarn outage`)
The drill asks the **live** council one question per scenario, making chosen models fail. It costs a few cents. The expected results are computed from which keys are set in `.env.local`, so the drill stays correct as keys are added.

| Scenario (2026-11-30) | Result |
|---|---|
| Grok down, backups on | ✅ 6/6 answered (a backup took Grok's seat), verdict |
| Grok + DeepSeek down, backups off | ✅ 2/6 answered (Gemini and Perplexity have no keys yet), honest "no quorum" |
| Anthropic down: Claude, the backup and Zot | ✅ 3/6 answered (exactly the quorum); Zot's templated hedge spoke |
| Four providers down, backups off | ✅ no quorum, and Zot was never called |

## Security Pass

| Area | Finding → change |
|---|---|
| **Prompt injection** (question → oracles) | Already wrapped in `<question>` tags, but only an exact `</question>` was stripped. **Now every form is stripped**: any case, spacing or attributes (`lib/text/sanitize.ts` `stripPromptTags`). |
| **Prompt injection** (answers → Zot) | Answers could have closed `</answers>` in another letter case, or faked a `<count>` section. **`wrapInTag` now strips every form of all of Zot's tags** from the question and the answers. The prompts already told Zot that tagged content is data. |
| **Invisible or deceptive characters** | Control characters and Unicode direction overrides (which can make text display differently from what it says) are now removed from questions, oracle answers and all of Zot's text (`UNSAFE_TEXT_PATTERN`). |
| **Rendering** | No `dangerouslySetInnerHTML` anywhere. All model text is rendered as React text, so it's escaped. Lengths are capped: answers 600 characters, and Zot's fields per `ZOT_TEXT_LIMITS`. |
| **Request body** | Capped at 4 KB (`MAX_REQUEST_BODY_BYTES`) → **413 `too_large`**. Must be `application/json` → otherwise 400. |
| **Other websites spending our budget** | A browser POST from another origin → **403 `forbidden`**. Requiring JSON also forces a CORS preflight, which this API never grants. Requests without `Origin` (curl, servers) still go through rate limits. |
| **HTTP headers** | Every response now carries a Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, a Referrer-Policy, a Permissions-Policy and HSTS (`config/security.ts`, applied in `next.config.ts`). The CSP allows only same-origin scripts, styles, fonts and connections, plus inline. `next dev` gets eval and websockets on top. |
| **Secrets** | API keys are read only in server code. The page receives only seat ids, names, colors and the quorum (`app/page.tsx`). Logs carry hashed IPs and no question text in production. |
| **Dependencies** | `yarn audit`: 0 known vulnerabilities in production dependencies. |
| **Client IP for rate limits** | The first `x-forwarded-for` entry is used, then `x-real-ip`. **Vercel sets these itself**, so clients can't spoof them there. Behind a different proxy, this would need revisiting. |

## Function Duration on Vercel
The route doesn't set `maxDuration`. A worst case works out to:
- the council's 45s deadline;
- Zot's grouping: 30s × 2 attempts;
- Zot's verdict: up to 3 × 30s;

which is about **195s**. Vercel's default for new projects (Fluid compute) is 300s, which covers this. Confirm the project's setting on the Vercel dashboard after linking. A normal question takes about 7s.

## Files
| File | Role |
|---|---|
| `config/costs.ts` | Model prices, the per-question budget, the alert event name |
| `lib/usage/meter.ts` | `createUsageMeter`, `priceFor` (also matches dated model IDs), `summarizeUsage` |
| `config/security.ts` | `UNSAFE_TEXT_PATTERN`, body cap, required content type, `securityHeaders()` / `contentSecurityPolicy()` |
| `lib/text/sanitize.ts` | `removeUnsafeChars`, `stripPromptTags` |
| `lib/ask/guard.ts` | `hasJsonContentType`, `isSameOrigin`, `readJsonBody` |
| `next.config.ts` | `headers()` → security headers on every path |
| `scripts/outage.ts` | `yarn outage` |
| Changed | Provider adapters and `lib/zot/llm.ts` report usage. `council.ts`, `judge.ts` and `run.ts` pass the meter. The route runs the guards. `config/api.ts` adds `too_large` and `forbidden`. |
| `tests/unit/hardening.test.ts` | Meter, cost alert, sanitizing, tag stripping, guards, CSP |

## Launch Checklist (for the owner)
1. **Production domain** → set `SITE_URL` in `config/site_metadata.ts`. Link previews, robots.txt and the sitemap use it.
2. **Upstash Redis** → create a database and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel. Without them, every server instance counts rate limits separately.
3. **Vercel environment variables:**
   - `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`, `DEEPSEEK_API_KEY`;
   - `GOOGLE_GEMINI_API_KEY` and `PERPLEXITY_API_KEY` when you have them;
   - the two Upstash values.
   - All of them are listed in `.env.example`.
4. **Deploy a preview** (`vercel`) → ask a question there, check the logs for the `ask` line and its `usage`, and try `/opengraph-image`.
5. **Set up a log alert** on `cost_alert` (and optionally on `"status":"error"`).
6. **Promote to production** (`vercel --prod`), then point the domain at it.
7. **Afterwards:**
   - re-check the model prices from time to time;
   - re-run `yarn council --models` when providers retire models;
   - re-run `yarn outage` after changing the council.
