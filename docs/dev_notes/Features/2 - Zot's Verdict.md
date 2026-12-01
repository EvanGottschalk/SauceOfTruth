# 2 - Zot's Verdict

**Status:** Built (Phase 2), unit-tested, and verified live on 2026-11-29. Zot isn't wired to the web page yet: the `/api/ask` route comes in Phase 3 and the Temple UI in Phase 4.

**Update (2026-11-30):** users now meet the judge as **the Sauce of Truth**, the bubbling sauce in the cauldron (`Features/7`).
- Both prompts' persona and the fallback and no-quorum lines say "the Sauce".
- The code keeps the name Zot (`lib/zot/`, `config/zot.ts`, `ZotVerdict`, the `zot_result` event). Everything below still applies.

## What It Is

Zot is the wise wizard at the center of the Temple. After the Council (Feature 1) answers, Zot:
1. **Counts** the council's answers. The counting is always done by plain code, never by an AI.
2. For questions that aren't yes/no, **sorts** the answers into groups of answers that mean the same thing, so they can be counted.
3. **Speaks the verdict:** 1–3 hedged sentences, a short summary of how the answers differed, and a longer reasoning section (shown collapsed in the UI).

Zot **never claims certainty**. Even a unanimous council gets "a strong leaning", never "definitely true".

## How It Works for Users

- **Yes/no questions** (for example "Is coffee good for you?"): the meter shows **Yes : No**. Wizards whose honest answer is "it depends" are shown separately as **mixed**. Silent wizards (timed out or failed) don't count.
- **Open questions** (for example "What is the tallest mountain?"): Zot groups equivalent answers. The **most popular answer counts as "Yes"**, and **all the other answers together count as "No"** (shown as "<most popular answer> : Alternatives").
- **Ties:** if two or more answers tie for most popular, there is no "Yes" answer. The council is shown as **divided**, and Zot says so.
- **Too few answers:** if fewer than 3 wizards answer (`MIN_QUORUM`), Zot declines to judge and says the council is silent.
- **Example (live run):** "What is the tallest mountain on Earth?" → "Mount Everest" 5 : Alternatives 1 → *"Hear me, seeker: the council leans strongly toward Mount Everest, with five of six voices naming it as the tallest mountain on Earth. One voice spoke instead for Mauna Kea, should one measure from its base beneath the sea."*

## Technical Description

### Files
| File | Role |
|---|---|
| `config/zot.ts` | Zot's model (`claude-opus-5-5`), API-key env var, per-step effort/token/timeout settings, retries, `MIN_QUORUM`, `OPEN_QUESTION_THRESHOLD`, text limits, `BANNED_CERTAINTY_PHRASES`, both system prompts, prompt tags, retry notes, the count description, fallback templates and the no-quorum message |
| `lib/zot/types.ts` | `AnswerGroup`, `BinaryTally`, `OpenTally`, `Tally`, `ZotVerdict`, `JudgeResult` |
| `lib/zot/tally.ts` | Pure counting: `isOpenQuestion()`, `tally()` (yes/no), `tallyGroups()` (open) |
| `lib/zot/group.ts` | The grouping step: JSON schema, zod validation, `findGroupingProblem()`, `groupAnswers()`, `fallbackGroups()` |
| `lib/zot/synthesize.ts` | The verdict step: prompt building (`buildVerdictMessage`), JSON schema, zod validation, the guardrail loop |
| `lib/zot/guardrail.ts` | `findBannedPhrase()`, `findBannedPhraseInVerdict()` |
| `lib/zot/fallback.ts` | `fallbackVerdict(tally)`: templated, count-only verdicts |
| `lib/zot/llm.ts` | `createZotCaller()` (Anthropic SDK) and `callZotJson()` (timeout, parse, validate, retry with a note) |
| `lib/zot/judge.ts` | `judge(question, outcomes)`: the whole pipeline |
| `lib/zot/text.ts` | `clip()`, `wrapInTag()`, `describeError()` |
| `tests/fixtures/zot.ts` | Saved councils: yes/no, open, tied open, no quorum |
| `tests/unit/zot/*.test.ts` | Tally, grouping, guardrail, synthesis and judge tests (mocked Zot) |
| `scripts/zot.ts` | Dev CLI (`yarn zot`) |

### Pipeline (`judge`)
1. **Quorum.** If fewer than `MIN_QUORUM` (3) oracles answered, return `{ ok: false, code: 'no_quorum', answered, needed, message }`. Zot isn't called.
2. **Question type.** The question is **open** if more than `OPEN_QUESTION_THRESHOLD` (half) of the answering oracles gave stance `open`. Otherwise it's **yes/no**. At exactly half it counts as yes/no, because stances can always be counted.
3. **Count.**
   - **Yes/no:** `tally()` counts yes, no, mixed and failed. An `open` stance in a yes/no question counts as **mixed**, because it didn't pick a side.
   - **Open:** `groupAnswers()` asks Zot to group the answers. The code then checks that every answering oracle is in exactly one group, with no unknown ids and no empty groups. On a problem, Zot is re-asked once with the problem described. `tallyGroups()` then sorts the groups (largest first, a stable sort) and sets:
     - `yes` = size of the largest group;
     - `no` = everyone else who answered;
     - `tied` = whether the top two groups are the same size;
     - `yesLabel` = the largest group's label, or `null` when tied.
   - **Grouping fallback:** if grouping fails (Zot unreachable, or invalid twice), every answer becomes its own group. With more than one answer that shows as a divided council, which is the honest result when answers couldn't be compared.
4. **Verdict.** `synthesize()` sends Zot the question, every answer (with its stance, or its group for open questions, plus its confidence) and a plain-text description of the count (`ZOT_COUNT_TEXT`). Zot is told the count is final.
5. **Guardrail.** The verdict, summary and reasoning are checked against `BANNED_CERTAINTY_PHRASES` (case-insensitive substring match). If a phrase is found, Zot is re-asked once (`ZOT_GUARDRAIL_RETRIES`) and told which phrase. If it happens again, the templated fallback is used.
6. **Result:** `{ ok: true, tally, zot, diagnostics? }`.
   - `diagnostics` lists any fallbacks used and why. It's **server-side only**, and the `/api/ask` route (Phase 3) must strip it.
   - Zot never changes the count: `tally` comes only from code.

### Zot's model calls
- Claude `claude-opus-5-5` through `@anthropic-ai/sdk`, with:
  - structured output (`output_config.format` with a JSON schema);
  - adaptive thinking;
  - effort `low` for both steps, to keep Zot quick;
  - the server-side **refusal fallback** beta (`fallbacks: 'default'`), the same as the Claude oracle.
- It uses the same `ANTHROPIC_API_KEY` as the Claude oracle, so no new env value is needed.
- `callZotJson()` gives each attempt its own timeout (30s per step), combined with any outer signal.
  - Invalid JSON or invalid content is retried once (`ZOT_INVALID_OUTPUT_RETRIES`), with a note saying what was wrong.
  - Provider errors, refusals and timeouts are not retried. They go straight to the fallback.
- **No key:** `judge()` still works. It uses fallback groups and the templated verdict, and records a diagnostic.

### Fallback verdicts
These are built only from the count (`ZOT_FALLBACK_VERDICT` in config): leans yes, leans no, even, all mixed, open united, open leaning, and open tied. A unit test checks that **no fallback ever contains a banned phrase**.

### Prompt-injection hardening
The question and the oracles' answers are both untrusted. Each is wrapped in tags (`<question>`, `<answers>`, `<count>`), and `wrapInTag()` first removes any closing tag inside the data so it can't break out. Both system prompts tell Zot to treat tagged content only as data.

## Verifying (dev CLI)

```bash
yarn zot --fixtures                   # run the real Zot on the saved fixture councils
yarn zot "What is the capital of Australia?"   # ask the live council, then have Zot judge it
```
It prints the count, the groups (open questions), the verdict, summary and reasoning, the time taken and any diagnostics. It exits with code 1 if any fallback was used.

**Live run (2026-11-29):**
- All four fixtures gave correct, hedged results:
  - yes/no leaning no: 0 : 4, with 1 mixed and 1 silent;
  - open: Everest 5 : 1;
  - open tied three ways: divided;
  - no quorum: silent.
- None triggered a fallback. Zot took about 5–9s per question on top of the council.
- A live question ("What is the capital of Australia?") was unanimous: "Canberra" 6 : 0, still hedged ("even a united council may err").

## Known Limits / Next Steps
- **Latency:** Zot adds about 5–9s after the council, since open questions make two sequential Opus calls. If that feels slow in the UI, options are a smaller model for grouping, or no thinking for grouping.
- **Backed-up seats** (Feature 1 → Backups) look like normal votes to Zot. Until Gemini and Perplexity have keys, Claude's view is over-weighted.
- The `/api/ask` route (Phase 3) will run `askCouncil` → `judge`, stream the results, and strip `detail`, `backup` and `diagnostics`.
