# 1 - The Council

**Status:** Built (Phase 1). Unit-tested with mocked providers. **Live verification is pending:** the six provider API keys need to be in `.env.local` (see "Verifying" below).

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

**Failure reasons:** `timeout`, `error`, `invalid_output`, `refused`, `not_configured`. `OracleFailure.detail` holds diagnostics for server logs only, and the `/api/ask` route (Phase 3) must strip it before anything reaches the browser.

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

**Model IDs needing confirmation:**
- `gpt-5.4-mini` (ChatGPT) and `grok-4-1-fast-non-reasoning` (Grok) come from sources I couldn't confirm against the providers' own current docs.
- `gemini-3.8-flash`, `claude-sonnet-5-5`, `deepseek-v4-flash` and `sonar` come from the providers' own docs.

Run `yarn council --models` once the keys are in, and update `config/oracles.ts` if anything is "NOT FOUND".
