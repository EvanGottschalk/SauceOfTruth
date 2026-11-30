# 1 - Initial Development Plan

**Status:** In progress. Phases 0–3 ✅ done (2026-11-29). Phases 4 and 5 ✅ done (2026-11-30). Phase 6 hardening ✅ done (2026-11-30); the deployment is waiting on the owner (launch checklist in `Features/6 - Hardening & Launch.md`). In Phase 1, Gemini and Perplexity run on the Anthropic backup until their keys are added. Decisions are in §7 (settled 2026-11-28).
**Goal:** Ship V1 of The Sauce of Truth. A user asks a question in a pixel-art temple and the wizard Zot answers. Behind the scenes Zot polls a council of LLMs, counts how many back the most popular answer, and gives a short, hedged verdict. Each LLM's own answer and Zot's reasoning can be expanded, but both start collapsed.

Related docs: `App Full Description.md` (what the app does), `App Software Architecture.md` (how it's built), `App UI Architecture.md` (how the screens connect).

---

## 1. Core Decisions

| Area | Decision | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript (strict)**, app at the **repo root** | One codebase for the UI and the server routes that hold API keys. |
| Styling | **Tailwind CSS**, with every theme value taken from `config/ui_config.ts` | Builds responsive layouts quickly and keeps us inside the Config Paradigm. |
| Hosting | **Vercel** | Native Next.js support, streaming route handlers, and env var management. |
| LLM calls | **Server-side only**, in a single `POST /api/ask` route handler | API keys never reach the browser. |
| Streaming | **Server-Sent Events (SSE)** from `/api/ask` | Each wizard can light up as soon as its answer arrives. Zot speaks last. |
| Provider SDKs | `@anthropic-ai/sdk` (Claude), `@google/genai` (Gemini), `openai` SDK with a custom `baseURL` for OpenAI, xAI Grok, DeepSeek and Perplexity (all four expose OpenAI-compatible APIs) | Three SDKs cover six providers. |
| Council models | **Each provider's mid-tier model** (pinned in `config/oracles.ts`) | Lower cost and faster answers. Each one can be upgraded through config. |
| Validation | **zod** schemas for requests, each oracle's reply, the grouping step and Zot's output | LLM output is untrusted input. Anything malformed gets rejected, not rendered. |
| Zot's brain | Claude (`claude-opus-5-5`, set in config) with structured JSON output | Reliable structured output for grouping answers and writing the verdict. Swappable in config. |
| The count | **Computed in code** from each oracle's stance (yes/no questions) or from its assigned group (open questions) | Code does the counting, so the result is deterministic and auditable. |
| Access | **Anyone, no sign-in**, with a per-IP rate limit and a global daily cap | Lowest-friction launch, with API costs protected. |
| Persistence | **None in V1**. Question history is kept in `localStorage` only. | Avoids a database, accounts and privacy work until we need them. |
| Testing | **Vitest** for unit tests, **Playwright** for one end-to-end happy path | Provider adapters and the counting logic are the parts most likely to break. |

## 2. The Council (LLM providers)

The wizards are labeled by **provider name only** (no fantasy personas).

| Oracle | Provider API | Status for V1 |
|---|---|---|
| Gemini | Google Gemini API | ✅ Build |
| Claude | Anthropic API | ✅ Build |
| ChatGPT | OpenAI API | ✅ Build |
| Grok | xAI API (OpenAI-compatible) | ✅ Build |
| DeepSeek | DeepSeek API (OpenAI-compatible) | ✅ Build |
| Perplexity | Perplexity Sonar API (OpenAI-compatible) | ✅ Build |
| Copilot | None (Microsoft has no public Copilot API) | ❌ Not in V1. Kept as a config entry with `enabled: false`. |

All of each oracle's settings live in `config/oracles.ts`: model ID, display name, color, timeout and `enabled` flag. We'll check each provider's current mid-tier model IDs at implementation time and pin them there.

## 3. How a Question Flows

1. The user submits a question. The client sends `POST /api/ask` with `{ question }`.
2. The server validates the question (length cap, non-empty) and checks the rate limit and the daily cap.
3. The server asks every enabled oracle **in parallel**, using the same system prompt (from config). Each oracle returns JSON:
   `{ stance: "yes" | "no" | "mixed" | "open", answer: string, confidence: number }`
   An oracle uses `"open"` when the question can't be answered with yes or no, and then puts a short headline answer in `answer`.
4. As each oracle finishes, fails or times out, the server streams an SSE event, and the matching wizard in the UI reacts.
5. Once every oracle has finished or timed out (or the overall deadline hits), and at least `MIN_QUORUM` oracles answered, the question type is decided:
   - **Yes/no question** (most oracles gave yes, no or mixed): the code counts the stances. "Yes" = yes stances, "No" = no stances. Mixed answers are shown separately.
   - **Open question** (most oracles answered `open`): Zot runs a **grouping step**. It sorts the oracles' answers into groups of equivalent answers and returns `{ groups: [{ label, oracleIds }] }`. The code checks that every answering oracle sits in exactly one group. **The largest group counts as "Yes"**, meaning the council's most popular answer, labeled with that group's label. **All other groups together count as "No"**, the alternative answers.
   - **Tie** (two or more groups tie for the largest): there's no most popular answer. The meter shows the split, and Zot says the council is divided.
6. Zot gets the question, every answer and the count, and returns:
   `{ verdict: string (1–3 sentences), summary: string, reasoning: string }`
   Zot never changes the count.
7. A guardrail checks Zot's verdict against a configurable list of banned certainty phrases ("definitely true", "100%", and so on). If one appears, Zot is asked again once, then the server falls back to a templated hedge.
8. The server streams the `zot_result` event, then `done`.

## 4. Phases

Each phase ends with a working, testable state. When a phase introduces a major feature, I'll create its doc in `docs/dev_notes/Features/`.

### Phase 0 — Scaffold ✅ Done
Built on Next 16.4.6, React 19.3 and Tailwind 4.3. `config/oracles.ts`, `zot.ts` and `limits.ts` will be created in the phases that first use them (1, 2 and 3), so they won't sit empty in the meantime. Details are in `App Software Architecture.md` → "Built So Far".
- Create the Next.js + TypeScript + Tailwind app at the repo root. Set up ESLint, Prettier, and an `@config/*` path alias pointing to `config/`.
- Fill the empty `config/ui_config.ts`, `config/site_metadata.ts` and `config/external_links.ts`, and add the new config files listed in `App Software Architecture.md`. (The `altair_frontend1/` paths in the `EXAMPLE - *.ts` files are ignored. Those files only show the commenting style.)
- Create `.env.example` with one placeholder per provider key, plus the rate-limit store credentials.
- Set up Vitest and Playwright.
- **Done when:** `npm run dev` serves a placeholder temple page, and lint, typecheck and tests all pass.

### Phase 1 — The Council (oracle adapters) ✅ Done
Built as planned. The dev script is `yarn council`, and `yarn council --models` was added to check model IDs. The council system prompt lives in `config/oracles.ts`, not `config/zot.ts`.

Added along the way: **backups** (`ORACLE_BACKUP_ORDER`, currently `['anthropic']`), which answer for any oracle that fails. This lets the council run without Gemini and Perplexity keys. Verified live 2026-11-29: 6/6 answered, 2 of them through the backup. See `Features/1 - The Council.md`.
- Write an `Oracle` interface, plus one adapter per provider in `lib/oracles/`.
- Give each adapter its own timeout through `AbortController` and normalize errors into `{ ok: false, reason }`.
- Use one shared system prompt that forces short answers and the JSON stance format, and validate replies with zod.
- Add a dev script (`npm run council -- "Is coffee good for you?"`) that asks every oracle and prints the results.
- **Done when:** the script gets valid answers from all six providers, for both a yes/no question and an open question. Unit tests cover the parsing of malformed and timed-out replies.
- **Feature doc:** `Features/1 - The Council.md`

### Phase 2 — Zot (count, grouping, verdict) ✅ Done
Built as planned. Zot returned hedged verdicts for the yes/no, open, tied and no-quorum fixtures in a live run. A question is treated as open when more than half the answers have stance `open`, and in a yes/no question an `open` stance counts as mixed. The dev CLI is `yarn zot`. See `Features/2 - Zot's Verdict.md`.
- Write a pure `tally()` function for yes/no questions, with unit tests.
- Write the grouping step for open questions (`lib/zot/group.ts`): structured output, validation that every oracle is in exactly one group, a retry on invalid output, and a pure `tallyGroups()` that picks the most popular group and detects ties. Unit-test it.
- Write the Zot synthesizer: prompt from `config/zot.ts`, structured output, the certainty guardrail and the fallback.
- Add quorum handling. If too few oracles answer, Zot says the council is silent and declines to judge.
- **Done when:** Zot returns brief, hedged verdicts for a set of saved fixture questions (yes/no, open and tied), and the guardrail tests pass.
- **Feature doc:** `Features/2 - Zot's Verdict.md`

### Phase 3 — The `/api/ask` route ✅ Done
Built as planned and verified live with `curl`: events arrive in order, and validation errors return clean 400s. Changes from the plan:
- The rate-limit store is Upstash Redis over plain REST (no SDK), with an in-memory store for dev.
- The daily cap has its own error code, `daily_cap`.
- Pre-stream errors are JSON responses, not stream events.
- If the client disconnects, Zot is skipped.

This phase got its own feature doc, `Features/3 - The Ask Route.md`, so the Temple's doc becomes `Features/4`.
- Build the SSE route handler that streams `oracle_start`, `oracle_result`, `oracle_error`, `zot_result`, `error` and `done` events.
- Add input validation, a per-IP rate limit (Upstash Redis or Vercel KV), a global daily question cap as a cost guard, and structured server logs (with no question text in production logs unless we decide otherwise).
- **Done when:** `curl` against the route shows events arriving in the right order. Rate-limit and validation errors return clean responses.

### Phase 4 — The Temple UI ✅ Done
Built as planned. Verified with 8 Playwright runs (4 tests × desktop and mobile) and one live question in the browser. Changes from the plan:
- The placeholder sprites are **pixel art drawn as character grids** in `config/sprites.ts` and rendered as SVG, not plain CSS boxes. Phase 5 can keep, refine or replace them.
- "The Council's Words" appears as soon as the first wizard speaks, so wizards can be opened while Zot is still thinking.
- The Playwright tests mock `/api/ask` itself, with a saved council stream, rather than mocking the oracles inside the server.
- The About modal and the sound toggle in the header stay in Phase 5.
- Build the main scene: a cave temple background, Zot at the central altar, and six wizards arranged around Zot, each labeled with its provider name.
- Build the RPG dialogue box for the question input and Zot's answer (typewriter effect).
- Build the consensus meter: "Yes : No" for yes/no questions, and "<most popular answer> : Alternatives" for open questions. Also build the collapsible "Zot's Reasoning" section, the collapsible "The Council's Words" section (one entry per oracle, showing its stance or group) and the per-wizard states (idle, pondering, answered, silent/failed).
- Make it responsive: a semicircle council on desktop, a 3+3 grid on mobile.
- Accessibility: keyboard operable, `aria-expanded` on collapsibles, an `aria-live` region for Zot's answer, and a `prefers-reduced-motion` setting that turns off flicker and typewriter effects.
- Keep question history in `localStorage`, with a "Past Prophecies" drawer.
- **Done when:** the full question → answer loop works in the browser on desktop and mobile. The Playwright happy path passes, using mocked oracles.
- **Feature doc:** `Features/4 - The Temple.md`

### Phase 5 — Art, Sound & Polish ✅ Done
Built as planned; see `Features/5 - Art, Sound & Polish.md`. Changes from the plan:
- The art is the Phase 4 sprite set, refined rather than replaced: twinkling gems, pillars, a magic circle, wizards that move out of step. Every sprite is still an original character grid in `config/sprites.ts`, and the same grids draw the icons and the link-preview image.
- Sound effects are synthesized with the Web Audio API, so there are no audio files.
- The icons and the link-preview image are generated at build time with `next/og`.
- Replace the CSS placeholder sprites with **original** pixel art: Zot, six wizards, the temple background, torches and UI frames. We get the old-school adventure-game feel without using any existing game's assets, characters or logos.
- Add idle animations, torch flicker, and a "council convening" animation while waiting.
- Add optional sound effects, **muted by default**, with a toggle.
- Add site metadata, an OG image, a favicon/PWA manifest, and 404 and error pages.
- An "About the Temple" modal that explains how the count works and includes a disclaimer.

### Phase 6 — Hardening & Launch (hardening ✅ done; deployment waiting on the owner)
See `Features/6 - Hardening & Launch.md`. What was built:
- **Cost:** a per-question token meter, with prices in `config/costs.ts`, a $0.25 budget and a `cost_alert` log line. A question costs about $0.02–0.025.
- **Outages:** `yarn outage` passes 4/4 live scenarios.
- **Security:** prompt-tag stripping that holds in any letter case, removal of unsafe characters, request guards (body cap, JSON only, same origin), security headers and a CSP. `yarn audit` finds 0 vulnerabilities.

Still to do: deploy a Vercel preview, then production, using the launch checklist.
- Set a cost budget per question and an alert, and test provider-outage behavior (kill one or more providers and confirm graceful degradation).
- Do a security pass (prompt-injection handling in the Zot and grouping prompts, response sanitization, rendering without `dangerouslySetInnerHTML`).
- Deploy a Vercel preview, then production.
- **Done when:** production is live, and every doc in `docs/dev_notes` matches what was built.

## 5. Future Features (not V1)
Tracked in `docs/dev_notes/App Future Features To-do List.md`. That includes on-chain records, a crypto rewards system, Copilot on the council, shareable links, accounts, follow-up questions and accuracy weighting.

## 6. Environment Variables (to be added to `.env.example` in Phase 0)

`ANTHROPIC_API_KEY`, `GOOGLE_GEMINI_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`, `DEEPSEEK_API_KEY`, `PERPLEXITY_API_KEY`, plus rate-limit store credentials (for example `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).

## 7. Decisions (settled 2026-11-28)

| # | Question | Decision |
|---|---|---|
| Q1 | Copilot (no public API) | Left out of V1. Six wizards. Kept in config as `enabled: false`. |
| Q2 | Council model tier | Mid-tier model from each provider |
| Q3 | Questions that aren't yes/no | The most popular answer counts as "Yes". All alternative answers together count as "No". Grouping is done by Zot, counting by code, and a tie is shown as a split council. |
| Q4 | Wizard presentation | Provider name only |
| Q5 | Repo layout | Next.js app at the repo root. Ignore the `altair_frontend1/` references in the example configs. |
| Q6 | Web3 | Nothing in V1. On-chain records and a possible crypto rewards system are on `App Future Features To-do List.md`. |
| Q7 | Access | Anyone, no sign-in, with a per-IP rate limit and a global daily cap |

## 8. Risks

| Risk | Mitigation |
|---|---|
| **Cost:** every question makes about 6 council calls, plus 1–2 calls for Zot | Mid-tier models, output token caps, the rate limit and the global daily cap |
| **Latency:** we wait for the slowest oracle | Per-oracle timeouts, streaming results as they arrive, and Zot proceeds once quorum is reached and the deadline hits |
| **Oracles ignore the JSON format** | zod validation, one retry, then count that oracle as "failed" (it doesn't count toward the result) |
| **Grouping mistakes on open questions** (equivalent answers split apart, or different answers merged) | The grouping prompt tells Zot to group by meaning, and the code checks that every oracle sits in exactly one group. The groups are shown in "The Council's Words" so users can see them. Tested against fixture questions. |
| **Zot overstating certainty** | Prompt rules, plus the banned-phrase guardrail and fallback |
| **Trademark/IP:** retro adventure-game look, provider names | Original art only. Provider names are shown as plain text labels, with no provider logos unless their brand guidelines allow it. |
| **Prompt injection through the question** | Treat the question as data in every prompt, validate structured outputs, and never execute or render model HTML |
