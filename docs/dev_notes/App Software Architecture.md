# App Software Architecture

**Status:** Phase 0 (Scaffold) is complete. Phase 1 (The Council) is built and verified live, with Gemini and Perplexity answered by the Anthropic backup until their keys are added. Phase 2 (Zot), Phase 3 (the `/api/ask` route), Phase 4 (the Temple UI) and Phase 5 (art, sound and polish) are built and verified. Phase 6's hardening is done; deployment is pending (see `Plans/1 - Initial Development Plan.md`). Update this doc as each phase lands.

**Package manager: Yarn 1** (`packageManager` in `package.json`). Yarn 1 doesn't install peer dependencies, so add them explicitly when a package needs one (for example `vite` for Vitest).

## Built So Far (Plan 3, Phase 2 — Privy Login)
The full description is in `Features/9 - Accounts & Payments.md`. Summary:
- **Browser:** `components/account/AccountProvider.tsx` (in `app/layout.tsx`, which passes it `PRIVY_APP_ID` read on the server): `PrivyProvider` plus the account state read by `hooks/useAccount.ts`. `components/account/AccountDrawer.tsx`: the Account drawer. `TempleCorner` shows Sign Up / Log In or the questions pill. `AccountNotice` is gone.
- **Server:** `lib/auth/privy.ts` (`@privy-io/node`: verify the access token locally, read the Privy profile), `lib/accounts/` (`syncUser`, `getAccount`, `findUserIdByDid`; `contract.ts` is the `GET /api/me` shape; `client.ts` is the browser fetch), `app/api/me/route.ts`.
- **Database:** new `wallets` table (migration `drizzle/0001_wallets.sql`).
- **Config:** `config/accounts.ts` (Privy env names, login methods, embedded wallets, linkable wallets, appearance, `/api/me` route and errors), `ACCOUNT_TEXT` / `ME_ERROR_TEXT` in `config/ui_text.ts`, `PRIVY_CSP` in `config/security.ts`, `WALLET_CHAIN_TYPES` in `config/database.ts`.
- **Tests:** `tests/unit/accounts/accounts.test.ts`; the corner e2e test now opens Privy's modal.

## Built So Far (Plan 3, Phase 1 — Database and Question Allowances)
The full description is in `Features/9 - Accounts & Payments.md`; the plan is `Plans/3 - User Accounts & Payments.md`. Summary:
- **Database:** Neon Postgres through Drizzle ORM (`drizzle-orm`, `@neondatabase/serverless`). `lib/db/client.ts` (`getDb()`, the `Db` type), `lib/db/schema.ts` (six tables: `users`, `subscriptions`, `questions`, `credit_ledger`, `payments`, `crypto_quotes`), migrations in `drizzle/`, `drizzle.config.ts`. Scripts: `db:generate`, `db:migrate`, `db:studio`. Env: `DATABASE_URL`.
- **`lib/credits/`:** the two buckets (plan questions, then credits): `getBalance`, `takeQuestion`, `giveBackQuestion`, `grantCredits`, `grantSignupCredits`, `startPlanPeriod`, `changePlan`. Each runs in one transaction and locks the row it changes.
- **Config:** `config/database.ts`, `config/pricing.ts`, `config/accounts.ts`, and tokens/chains added to `config/payments.ts`.
- **Tests:** against PGlite (in-memory Postgres, dev dependency) with the real migration applied: `tests/helpers/testDb.ts`, `tests/unit/credits/credits.test.ts`.
- Nothing calls `lib/credits/` yet: `/api/ask` is unchanged until Phase 3.

## Built So Far (Phase 6 — Hardening)
The full description, including the launch checklist, is in `Features/6 - Hardening & Launch.md`. Summary:
- **Cost:** `config/costs.ts` (prices, budget) and `lib/usage/meter.ts`. Every provider adapter and Zot's caller report token usage to a per-question meter, which is threaded through `askCouncil` → `askOracle` → the `CallerFactory` third argument, and through `judge` → `createZotCaller`. `runAsk` logs `usage` and writes a `cost_alert` line when a question goes over budget.
- **Security:**
  - `config/security.ts`: the unsafe-character pattern, body cap, and headers/CSP, applied by `next.config.ts` `headers()`;
  - `lib/text/sanitize.ts`: `removeUnsafeChars`, `stripPromptTags`;
  - `lib/ask/guard.ts`: content type, same-origin and body checks, run first in the route;
  - new error codes `too_large` (413) and `forbidden` (403).
- **Outage drill:** `scripts/outage.ts`, run with `yarn outage`.

## Built So Far (Phase 5 — Art, Sound & Polish)
The full description is in `Features/5 - Art, Sound & Polish.md`. Summary:
- **Generated metadata files** (static, built at build time):
  - `app/icon.tsx`: `/icon/small`, `/icon/pwa` and `/icon/large`;
  - `app/apple-icon.tsx`, `app/opengraph-image.tsx`;
  - `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts`.
- **Pages:** `app/not-found.tsx`, `app/error.tsx` and `app/global-error.tsx`, built on `components/temple/TempleNotice.tsx`.
- **`lib/sprites/`:** `svg.ts` (sprite → runs → standalone SVG) and `images.tsx` (`ImageResponse` content).
- **Sound:** `config/sound.ts`, `lib/temple/audio.ts` (Web Audio), `lib/temple/askSounds.ts` (pure) and `hooks/useSound.ts`.
- **Shared store:** `lib/temple/localStore.ts`, the localStorage store for `useSyncExternalStore` that history and sound share.
- **About:** `components/temple/AboutTemple.tsx`, plus About and Sound buttons in `TempleHeader`.

## Built So Far (Phase 4 — The Temple UI)
The full description is in `Features/4 - The Temple.md`. Summary:
- `app/page.tsx`: a Server Component that maps the enabled oracles to client-safe `Seat`s (id, name, color), so the rest of `config/oracles.ts` never ships to the browser. It renders `components/temple/Temple.tsx`, the client root.
- `components/`:
  - `temple/`: `Temple`, `TempleHeader`, `TempleScene`, `Torch`, `AnswerPanel`, `PastProphecies`;
  - `council/`: `Wizard`, `CouncilCircle`, `CouncilWords`;
  - `zot/`: `Zot` (with the altar), `DialogueBox`, `Typewriter`, `ConsensusMeter`, `ReasoningScroll`;
  - `ui/`: `PixelSprite`, `Collapsible`, `PixelButton`, `Drawer`.
- `hooks/`: `useAsk` (POST, then SSE → reducer), `useHistory` (localStorage via `useSyncExternalStore`), `useReducedMotion`.
- `lib/temple/`: pure, unit-tested logic: `askState.ts` (reducer and selectors), `meter.ts`, `history.ts`, `seats.ts`.
- `config/`: `sprites.ts` (new: the pixel art as character grids), plus additions to `ui_config.ts` (motion, effect sizes, scene layout, history settings, DOM ids) and `ui_text.ts` (all the UI copy).

## Built So Far (Phase 3 — The Ask Route)
The full description is in `Features/3 - The Ask Route.md`. Summary:
- `app/api/ask/route.ts`: a thin HTTP layer.
- `lib/ask/`:
  - `run.ts`: council → Zot → events → log line;
  - `contract.ts`: validation, public payload types, the allowlist that strips server-only fields;
  - `rateLimit.ts`: per-IP limit plus daily cap. It uses Upstash REST, or an in-memory store in dev;
  - `sse.ts`: encoder plus incremental parser.
- `config/api.ts` (route, events, headers, error codes) and `config/limits.ts`.

## Built So Far (Phase 2 — Zot)
The full description is in `Features/2 - Zot's Verdict.md`. Summary:
- `config/zot.ts`:
  - model and step settings;
  - `MIN_QUORUM`, the open-question threshold, banned certainty phrases;
  - both prompts, the count description and the fallback templates.
- `lib/zot/`:
  - `tally.ts` (pure counting);
  - `group.ts` (open-question grouping plus validation);
  - `synthesize.ts` (verdict plus guardrail loop);
  - `guardrail.ts`, `fallback.ts`, `llm.ts` (Anthropic caller plus `callZotJson`), `text.ts`;
  - `judge.ts`, the entry point: `judge(question, outcomes) → JudgeResult`.
- `scripts/zot.ts`: `yarn zot --fixtures` and `yarn zot "<question>"`. The fixtures live in `tests/fixtures/zot.ts`.

## Built So Far (Phase 1 — The Council)
The full description is in `Features/1 - The Council.md`. Summary:
- `config/oracles.ts`: the seven oracles (Copilot through Azure OpenAI since 2026-11-30), each provider's model ID, `COUNCIL_SYSTEM_PROMPT` and protocol constants.
- `config/sauce.ts`: the Sauce's colors, color thresholds and animation timings (`Features/7`). The judge is still `config/zot.ts` / `lib/zot/` in code; users meet it as the Sauce.
- `lib/oracles/`: `types.ts`, `schema.ts` (zod reply schema and tolerant parser), `providers/` (`anthropic.ts`, `gemini.ts`, `openaiCompatible.ts`) and `council.ts` (`askOracle`, `askCouncil`).
- **Backups:** when an oracle fails, `ORACLE_BACKUPS` and `ORACLE_BACKUP_ORDER` (currently `['anthropic']`) are tried in order. The answer keeps the original oracle's id, so this is backend-only.
- `scripts/council.ts`: `yarn council "<question>"` and `yarn council --models`.
- SDKs: `@anthropic-ai/sdk` 1.x, `@google/genai` 3.x, `openai` 7.x. All of them run with `maxRetries: 0`, because the council owns retries and timeouts.

## Built So Far (Phase 0)

| File | Purpose |
|---|---|
| `package.json` | Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `format:check`, `test` (Vitest), `test:watch`, `test:e2e` (Playwright) |
| `next.config.ts` | `cacheComponents` + `partialPrefetching` (Next 16 defaults), plus Tailwind through the `@tailwindcss/turbopack` loader. There's no PostCSS config. |
| `tsconfig.json` | Strict mode plus `noUncheckedIndexedAccess`. Aliases `@/*` (repo root) and `@config/*` (`config/`). Excludes `config/EXAMPLE - *.ts`. |
| `eslint.config.mjs` | Flat config, `eslint-config-next` (core-web-vitals + typescript). Run it with `npm run lint`, since `next lint` no longer exists. |
| `.prettierrc.json` / `.prettierignore` | Single quotes, trailing commas, 100-column lines. `docs/` and the example configs are left alone. |
| `vitest.config.ts` | Unit tests in `tests/unit/**/*.test.ts`, using the same aliases as tsconfig |
| `playwright.config.ts` | E2E tests in `tests/e2e/`, run on the desktop Chrome and Pixel 7 projects. It starts `next dev` on **port 3100** and shuts it down after the run. |
| `.env.example` | Placeholders for all six provider keys plus the Upstash credentials. `.gitignore` ignores `.env*` except this file. |
| `app/layout.tsx` | Root layout. Applies the fonts and `THEME_CSS_VARIABLES` to `<html>`, and builds `metadata`/`viewport` from `config/site_metadata.ts`. |
| `app/globals.css` | Tailwind import plus an `@theme inline` block that maps the CSS variables to utilities. Since Phase 4 it also holds the cave background, the pixel frames, the glows and the keyframe animations. Colors, timings and sizes come from config variables; only gradient geometry is written in the CSS. |
| `app/page.tsx` | The Temple page (since Phase 4; see above). |
| `AGENTS.md` | Generated by `next dev`. It tells coding agents to read `node_modules/next/dist/docs/`, because Next 16 differs from older training data. Keep it committed, or `next dev` re-creates it. |

**How theme values reach CSS:** `config/ui_config.ts` (`THEME_COLORS` → `THEME_CSS_VARIABLES`) → inline `style` on `<html>` in `app/layout.tsx` → `@theme inline` in `globals.css` → Tailwind classes like `bg-temple-bg`, `text-temple-gold`, `font-display`. To add a color, add it to both objects in `ui_config.ts` and add one `--color-*` line in `globals.css`.

**Fonts:** `config/fonts.ts` calls `next/font/google` for Press Start 2P (`font-display`, headings only) and Pixelify Sans (`font-body`). next/font requires literal options at the call site, so the loader calls live in config.

**Next 16 notes for future work:** Cache Components is on, so don't add a `runtime` export to any route (Node.js is the only runtime). POST route handlers are never cached. Request APIs (`headers()`, `cookies()`, `params`) are async only.

## Stack
- **Next.js 16.4 (App Router, Turbopack)** with TypeScript strict mode, deployed on **Vercel**
- **Tailwind CSS 4.3**, with theme values sourced from `config/ui_config.ts`
- **zod** for runtime validation
- Provider SDKs: `@anthropic-ai/sdk`, `@google/genai`, `openai` (also used for xAI, DeepSeek and Perplexity through `baseURL`)
- Rate limiting: Upstash Redis over REST (in-memory in dev)
- Database: Neon Postgres with Drizzle ORM (Plan 3); PGlite in unit tests
- Accounts: Privy (`@privy-io/react-auth` in the browser, `@privy-io/node` on the server)
- Tests: Vitest (unit), Playwright (end-to-end)

## High-Level Diagram

```
Browser (Temple UI)
   │  POST /api/ask { question }          ◄── SSE stream of events
   ▼
app/api/ask/route.ts
   ├─ validate + rate-limit
   ├─ council.ask(question)  ──► parallel ──► [Gemini] [Claude] [ChatGPT] [Grok] [DeepSeek] [Perplexity]
   │      each result streamed as oracle_result / oracle_error
   ├─ judge(question, outcomes)                                   (lib/zot/judge.ts)
   │   ├─ fewer than MIN_QUORUM answers? → no_quorum (Zot not called)
   │   ├─ yes/no question? ── tally(outcomes)                     (pure code)
   │   │  open question?   ── groupAnswers(results) ──► Claude Opus (structured output: groups)
   │   │                      └─ tallyGroups(groups)              (pure code: largest group = "Yes", rest = "No", ties = split)
   │   └─ synthesize(question, results, tally)  ──► Claude Opus (structured output)
   │          └─ certainty guardrail → retry once → templated fallback
   └─ stream zot_result, done
```
Microsoft has no public Copilot chat API, so since 2026-11-30 Copilot's seat is answered through Azure OpenAI (`AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_BASE_URL`; the URL is read through the oracle's `baseURLEnv`). Without those keys, the backup answers in its seat.

## Planned Directory Layout

```
/app
  layout.tsx, page.tsx            # Temple page (the only V1 route)
  api/ask/route.ts                # SSE endpoint
  not-found.tsx, error.tsx, loading.tsx, robots.ts, sitemap.ts, manifest.ts
/components
  temple/                         # TempleScene, Altar, Torch, ...
  council/                        # Wizard, CouncilCircle, CouncilWords (collapsible)
  zot/                            # Zot sprite, DialogueBox, ReasoningScroll (collapsible), VerdictMeter
  ui/                             # Collapsible, PixelButton, Modal, Drawer
/lib
  oracles/
    types.ts                      # Oracle interface, OracleResult, Stance
    anthropic.ts, gemini.ts, openaiCompatible.ts   # openaiCompatible serves OpenAI, xAI, DeepSeek, Perplexity
    council.ts                    # runs enabled oracles in parallel with timeouts
  zot/
    tally.ts                      # pure tallies: tally() for yes/no, tallyGroups() for open questions
    group.ts                      # open questions: group equivalent answers (structured output + validation)
    synthesize.ts                 # Zot prompt + structured output
    guardrail.ts                  # banned-certainty-phrase check
  sse.ts                          # SSE encoding helpers (server) + parser hook (client)
  rateLimit.ts
  schemas.ts                      # zod schemas shared by server and client
/hooks
  useAsk.ts                       # client: POST + consume SSE → reducer state
  useHistory.ts                   # localStorage "Past Prophecies"
/config                           # ALL literal values (see below)
/public                           # sprites, backgrounds, fonts, sounds
/scripts
  council.ts                      # dev CLI: ask every oracle and print the results
/tests
```

## Config Files (Config Paradigm)

| File | Contents |
|---|---|
| `config/ui_config.ts` (built) | Colors, motion timings, effect sizes, desktop scene layout (the council's arc), the reduced-motion query, Past Prophecies settings, DOM ids, and the CSS variables that carry them all |
| `config/sprites.ts` (built) | The pixel art (wizards, Zot, altar, torches, pillars, Zot's portrait) as character grids with hex palettes. It's used by the page and by the generated images. |
| `config/sound.ts` (built) | Sound effects as note lists, plus volume, fades and the storage key for the on/off choice |
| `config/fonts.ts` | next/font loader calls for the display and body fonts (built) |
| `config/ui_text.ts` (built) | All user-facing copy: header, dialogue box, wizard statuses, meter, sections, Council's Words, Past Prophecies, and the server and client error messages. (Zot's fallback lines live in `config/zot.ts`.) |
| `config/oracles.ts` (built) | Per-oracle settings: id, display name (the provider name), color, provider, mid-tier model ID, base URL, env var name, JSON mode, timeout, max tokens, token-limit field, effort, `enabled`. Also the council system prompt, answer trimming, retries, question tags and provider protocol constants. |
| `config/zot.ts` (built) | Zot model ID, per-step effort/tokens/timeout, retries, `MIN_QUORUM`, open-question threshold, text limits, banned certainty phrases, both prompts, prompt tags, retry notes, count description, fallback templates, no-quorum message. (The overall council deadline belongs to Phase 3, in `config/limits.ts`.) |
| `config/limits.ts` (built) | Question length limits, per-IP rate limit, global daily cap, council deadline, rate-limit store settings, IP headers, question-logging switch |
| `config/costs.ts` (built) | Model prices (USD per million tokens, plus per-request fees), the per-question cost budget, the alert event name |
| `config/security.ts` (built) | Unsafe-character pattern, request body cap, required content type, security headers and CSP |
| `config/api.ts` (built) | `/api/ask` path, SSE event names, SSE and JSON headers, error codes, HTTP statuses, log event name |
| `config/site_metadata.ts` (built) | Title, description, URL, the link-preview image's layout, icon sizes, PWA manifest, robots, home path, and the 404/error page text |
| `config/external_links.ts` | Any outbound links |
| `config/payments.ts` (started) | Crypto payment settings for Plan 3: accepted tokens and chains (used by the schema), and `TREASURY_ADDRESSES`, the public addresses on Ethereum, Base and Solana mainnet that receive crypto top-ups. |
| `config/database.ts` (built) | `DATABASE_URL` env name, local env file, schema and migration paths, pool settings, and the fixed column values (subscription statuses and which ones are usable, credit reasons, question outcomes, payment kinds/methods/statuses, numeric precisions) |
| `config/pricing.ts` (built) | The three plans (`PLANS`: name, price in cents, questions per month, Stripe price env name), `TOP_UP`, crypto quote lifetime |
| `config/accounts.ts` (started) | `SIGNUP_GRANT_CREDITS`. Phase 2 adds the Privy login settings. |

## Core Types
Built in `lib/oracles/types.ts` and `lib/zot/types.ts`. Simplified here. The binary `mixed` count also includes `open` stances, and `JudgeResult` wraps `{ tally, zot }` or a `no_quorum` result.

```ts
// Built in lib/oracles/types.ts (Phase 1). OracleFailure also carries a server-only `detail`,
// and its reasons are 'timeout' | 'error' | 'invalid_output' | 'refused' | 'not_configured'.
// OracleResult also has a server-only `backup?: string` (which backup answered).
type Stance = 'yes' | 'no' | 'mixed' | 'open';   // 'open' = question isn't yes/no

interface OracleResult {
  oracleId: string;
  ok: true;
  stance: Stance;
  answer: string;       // short; for 'open', a headline answer
  confidence: number;   // 0–1, self-reported
  latencyMs: number;
}
interface OracleFailure { oracleId: string; ok: false; reason: 'timeout' | 'error' | 'invalid_output'; latencyMs: number; }

// Open questions only: output of the grouping step
interface AnswerGroup { label: string; oracleIds: string[]; }

type Tally =
  | { kind: 'binary'; yes: number; no: number; mixed: number; failed: number }
  | { kind: 'open';                       // the largest group counts as "Yes", every other group counts as "No"
      yesLabel: string | null;            // null when tied
      yes: number; no: number; failed: number;
      groups: AnswerGroup[];              // sorted by size, largest first
      tied: boolean };

interface ZotVerdict {
  verdict: string;      // 1–3 sentences, never absolute
  summary: string;      // how the council's answers differed
  reasoning: string;    // shown collapsed
}
```

## SSE Event Contract (`/api/ask`)

| Event | Payload |
|---|---|
| `oracle_start` | `{ oracleIds: string[] }` |
| `oracle_result` | `OracleResult` |
| `oracle_error` | `OracleFailure` |
| `zot_result` | `{ tally: Tally, zot: ZotVerdict }` |
| `error` | `{ code: 'no_quorum' \| 'internal', message }` |
| `done` | `{}` (always last) |

`invalid_input` (400), `rate_limited` (429, with `Retry-After`) and `daily_cap` (429) are **not** stream events. They're plain JSON responses, `{ error: { code, message } }`, sent before the stream starts.

## Key Rules
- API keys are read only on the server, from env vars named in `config/oracles.ts`.
- All counting is pure code. For open questions Zot only sorts answers into groups, and the code validates those groups (every answering oracle in exactly one group) before counting. Zot never changes the count.
- V1 has no auth. Anyone can ask, limited per IP and by a global daily cap (`config/limits.ts`). Plan 3 adds accounts; until its Phase 3 lands, `/api/ask` still works this way.
- Every change to a user's question balance goes through `lib/credits/`, inside one transaction that locks the row first.
- All LLM output is validated with zod and rendered as plain text, never as HTML.
- The question is passed to prompts as delimited data, never as instructions.
