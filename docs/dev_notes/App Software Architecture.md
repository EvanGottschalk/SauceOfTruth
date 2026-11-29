# App Software Architecture

**Status:** Planned (see `Plans/1 - Initial Development Plan.md`). Nothing is built yet. Update this doc as each phase lands.

## Stack
- **Next.js (App Router)** with TypeScript strict mode, deployed on **Vercel**
- **Tailwind CSS**, with theme values sourced from `config/ui_config.ts`
- **zod** for runtime validation
- Provider SDKs: `@anthropic-ai/sdk`, `@google/genai`, `openai` (also used for xAI, DeepSeek and Perplexity through `baseURL`)
- Rate limiting: Upstash Redis or Vercel KV (to be decided in Phase 3)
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
   ├─ yes/no question? ── tally(results)                         (pure code)
   │  open question?   ── zot.group(results) ──► Claude (structured output: groups)
   │                      └─ tallyGroups(groups)                  (pure code: largest group = "Yes", rest = "No", ties = split)
   ├─ zot.synthesize(question, results, tally)  ──► Claude (structured output)
   │      └─ certainty guardrail → retry once → templated fallback
   └─ stream zot_result, done
```
Copilot isn't in V1 because Microsoft has no public API. It stays in `config/oracles.ts` with `enabled: false`.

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
| `config/ui_config.ts` | Colors, sizes, fonts, animation timings, breakpoints, z-indexes |
| `config/ui_text.ts` | All user-facing copy (placeholders, labels, Zot's fallback lines, error messages) |
| `config/oracles.ts` | Per-oracle settings: id, display name (the provider name), color, provider, mid-tier model ID, base URL, env var name, timeout, max tokens, `enabled` |
| `config/zot.ts` | Zot model ID, effort, Zot system prompt, council system prompt, grouping prompt, `MIN_QUORUM`, overall deadline, banned certainty phrases, fallback templates |
| `config/limits.ts` | Question max length, per-IP rate limit, global daily cap |
| `config/site_metadata.ts` | Title, description, OG image, robots, sitemap, PWA manifest, 404/error copy |
| `config/external_links.ts` | Any outbound links |

## Core Types (planned)

```ts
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
| `error` | `{ code: 'rate_limited' \| 'invalid_input' \| 'no_quorum' \| 'internal', message }` |
| `done` | `{}` |

## Key Rules
- API keys are read only on the server, from env vars named in `config/oracles.ts`.
- All counting is pure code. For open questions Zot only sorts answers into groups, and the code validates those groups (every answering oracle in exactly one group) before counting. Zot never changes the count.
- V1 has no auth. Anyone can ask, limited per IP and by a global daily cap (`config/limits.ts`).
- All LLM output is validated with zod and rendered as plain text, never as HTML.
- The question is passed to prompts as delimited data, never as instructions.
