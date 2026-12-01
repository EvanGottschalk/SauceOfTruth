# 1 - The Council

**Status:** Built (Phase 1) and verified live on 2026-11-29 with Claude, ChatGPT, Grok and DeepSeek. Gemini and Perplexity have no keys yet, so the Anthropic **backup** answers for them (see "Backups").

**Update (2026-11-30):** **Copilot** is now the seventh oracle.
- It's answered through Azure OpenAI (`gpt-5.4`), using `AZURE_OPENAI_API_KEY` and `AZURE_OPENAI_BASE_URL`.
- The new optional `baseURLEnv` config field reads a per-account base URL from env. When it's unset, the seat counts as `not_configured` and the backup answers.
- Text below that says "six wizards" or "Copilot is switched off" predates this. Setup is in `Features/7 - The Sauce, Copilot & Header.md`.

## What It Is

The Council is the group of AI models Zot consults for every question. Each model appears in the Temple as a wizard labeled with its provider name: **Gemini, Claude, ChatGPT, Grok, DeepSeek and Perplexity**. Copilot has a seat in config but is switched off, because Microsoft offers no public API.

## How It Works for Users

1. The user asks a question.
2. All six wizards receive it **at the same time**, independently. None of them sees the others' answers.
3. Each wizard answers in at most two short sentences and states:
   - a **stance**: `yes` or `no` for yes/no questions, `mixed` when the honest answer depends, or `open` when the question isn't yes/no;
   - a self-reported **confidence** from 0 to 1.
4. As each wizard finishes, the Temple UI lights it up (Phase 4). A wizard that is too slow, errors, refuses or replies in the wrong format is shown as silent ("meditating"), and **it is left out of the count**. One failing wizard never blocks the others.

**Why:** each answer is independent and in the same structured format, so Zot (Feature 2) can count the stances in plain code. That's where the "democratic" yes:no count comes from.

## Technical Description

### Files
| File | Role |
|---|---|
| `config/oracles.ts` | `ORACLES` (one entry per wizard: provider, model ID, base URL, API-key env var, JSON mode, timeout, token cap, enabled), `COUNCIL_SYSTEM_PROMPT`, answer length/trim settings, retry count, question tags, `PROVIDER_PROTOCOL` constants |
| `lib/oracles/types.ts` | `Stance`, `OracleReply`, `OracleResult`, `OracleFailure` (and `OracleFailureReason`), `OracleOutcome`, the `OracleCaller` function type, `OracleRefusalError` |
| `lib/oracles/schema.ts` | `ORACLE_REPLY_JSON_SCHEMA` (sent to providers that enforce schemas), `OracleReplySchema` (zod) and `parseOracleReply()` |
| `lib/oracles/providers/anthropic.ts` | Claude through `@anthropic-ai/sdk`. Uses structured output (`output_config.format`), the effort level from config, and **server-side refusal fallback** (`fallbacks: 'default'`), so a safety-classifier decline is retried on a fallback model inside the same call. |
| `lib/oracles/providers/gemini.ts` | Gemini through `@google/genai`. Uses `responseMimeType: application/json` and `responseJsonSchema`. |
| `lib/oracles/providers/openaiCompatible.ts` | ChatGPT, Grok, DeepSeek and Perplexity through the `openai` SDK with a per-provider `baseURL`. `response_format` follows `jsonMode`. |
| `lib/oracles/council.ts` | `askOracle()` (one oracle: key check, timeout, retry, parse) and `askCouncil()` (all enabled oracles in parallel, with an `onOutcome` callback as each one finishes) |
| `scripts/council.ts` | Dev CLI (`yarn council`) |
| `tests/unit/oracles/*.test.ts` | Parser and council tests (mocked callers) |

### Request flow for one oracle (`askOracle`)
1. If its API key env var or model is missing, the outcome is `not_configured`, with no network call.
2. Wrap the question in `<question>…</question>`, first removing any closing tag the user typed so the question can't break out of the tags (prompt-injection hardening).
3. Call the provider with `COUNCIL_SYSTEM_PROMPT`. Each attempt gets its own `AbortSignal.timeout(timeoutMs)`, combined with the council-wide signal (deadline or client disconnect).
4. Parse the reply. `parseOracleReply` tolerates ```json fences and surrounding prose, lowercases the stance, clamps confidence into 0–1, strips citation markers like `[1]` (Perplexity), and trims answers longer than `ORACLE_ANSWER_MAX_CHARS`.
5. On invalid output, retry up to `ORACLE_INVALID_OUTPUT_RETRIES` (1) times, then return `invalid_output`. Provider errors and refusals are **not** retried, because a retry wouldn't help in time.

6. **Backups.** If the oracle still fails for any reason (including `not_configured`), the council asks each backup in `ORACLE_BACKUP_ORDER` in turn, using the same question and prompt, until one answers. Each backup goes through steps 1–5 itself. See "Backups" below.

**Failure reasons:** `timeout`, `error`, `invalid_output`, `refused`, `not_configured`. `OracleFailure.detail` holds diagnostics for server logs only, and the `/api/ask` route (Phase 3) must strip it before anything reaches the browser.

### Backups (backend only)
A patch that keeps the council full when a provider is down or has no API key yet. It also lets us test with fewer keys.

- **Config** (`config/oracles.ts`):
  - `ORACLE_BACKUPS` defines each backup model (the same settings as an oracle, minus id, name, color and enabled).
  - `ORACLE_BACKUP_ORDER` is the list tried in order. It currently holds one item: `['anthropic']` (Claude Sonnet 5.5, `ANTHROPIC_API_KEY`).
  - To add a backup, define it in `ORACLE_BACKUPS` and add its name to the order.
- **Order:** backups are tried one at a time. If the first fails, the next one is tried, and so on. The first backup to answer wins.
- **Skips:**
  - A backup with the same provider and model as the failing oracle is skipped. For example, Claude never backs up Claude.
  - Backups are skipped once the council-wide signal has aborted (deadline or client disconnect).
- **Result:**
  - A backup's answer is reported under the **original oracle's id**, so the UI is unchanged and still shows, for example, "Gemini".
  - `OracleResult.backup` holds the backup's name. It's server-side diagnostics only, like `OracleFailure.detail`, and the `/api/ask` route (Phase 3) must strip it.
  - If every backup also fails, the outcome is the oracle's **own** failure reason, and the backups' failures are added to `detail`.
- **Latency:** `latencyMs` covers the oracle's attempt plus any backup attempts.
- **Caveat — independence:** a backed-up seat is really a second Claude vote, so the count double-counts Claude for that seat. This is fine for testing, but it should be revisited before launch, for example by giving each missing provider its own key or by having Zot discount backed-up seats.

### JSON modes (`jsonMode` in config)
| Mode | Meaning | Used by |
|---|---|---|
| `json_schema` | The provider enforces our exact schema | Gemini, Claude, ChatGPT, Grok, Perplexity |
| `json_object` | The provider guarantees valid JSON, and our zod schema enforces its shape | DeepSeek |
| `prompt` | JSON is requested only in the prompt | (Copilot placeholder) |

In every mode, zod validation is the final check.

### SDK retries
All SDK clients are created with `maxRetries: 0`. Retries belong to the council, so they respect our per-oracle timeouts and the overall deadline.

## Verifying (dev CLI)

```bash
yarn council --models                   # check each configured model ID against the provider's live model list
yarn council "Is coffee good for you?"  # ask every enabled oracle and print stance, confidence, latency, answer
```
The CLI reads keys from `.env.local`. It exits with code 1 if any oracle fails.

**Live verification (2026-11-29):**
- Confirmed against the live model lists: Claude `claude-sonnet-5-5`, ChatGPT `gpt-5.4-mini`, Grok `grok-4.20-0309-non-reasoning` (replacing `grok-4-1-fast-non-reasoning`, which didn't exist) and DeepSeek `deepseek-flash` (replacing `deepseek-v4-flash`, which didn't exist).
- A live question got 6/6 answers in 3.0s, with Gemini and Perplexity answered by the Anthropic backup.
- Still unverified: Gemini `gemini-3.8-flash` and Perplexity `sonar`, because there are no keys for them yet. Run `yarn council --models` once those keys are added.
