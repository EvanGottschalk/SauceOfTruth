# App UI Architecture

**Status:** Built (Phases 4–5, 2026-11-30). See `Features/4 - The Temple.md` and `Features/5 - Art, Sound & Polish.md` for exactly what exists, including the About modal, the sound toggle and the 404/error pages. The art is the original pixel art in `config/sprites.ts`. Differences from the plan below: the wizard sprites are placeholder pixel art from `config/sprites.ts`; the UI states live in `lib/temple/askState.ts` (reducer), which `hooks/useAsk.ts` drives; and "The Council's Words" appears as soon as the first wizard speaks.

**Update (2026-11-30, `Features/7`):**
- Zot is gone from the UI. The center of the scene is a **cauldron of bubbling sauce on a fire**. The sauce speaks every line below that says "Zot" ("The Sauce" in the dialogue box). Its color shows the answer: gold, green, red or orange.
- The council has **seven** wizards (Copilot added). On mobile they sit three per row, with the last row centered.
- The header's top-right corner holds a **sound icon** (slashed when off), then **Sign Up** and **Log In** while logged out (both open Privy's login modal), or, while logged in, one pill with the **questions left** that opens the **Account drawer** (a side drawer: who's signed in, questions, wallets with Copy buttons, Link a wallet, Log Out), with Past Prophecies beneath it (Plan 3, Phase 2; `Features/9`). About is beside the title.

**Look and feel:** an old-school top-down adventure game. You stand in a hidden temple deep in a remote cave, lit by torches, where wise wizards gather. All art is original pixel art. We use no existing game's assets, characters or logos.

## Screen Map

V1 is a **single page**, the Temple. Everything else is an overlay on top of it.

```
                    ┌────────────────────────────┐
                    │        THE TEMPLE (/)      │
                    │  Header · Scene · Dialogue │
                    └──┬─────────┬─────────┬─────┘
          header icon  │         │         │  header icon
                       ▼         │         ▼
          ┌──────────────────┐   │   ┌──────────────────────┐
          │ About the Temple │   │   │ Past Prophecies      │
          │ (modal)          │   │   │ (drawer, localStorage)│
          └──────────────────┘   │   └──────────┬───────────┘
                                 │              │ select → reloads that Q&A
                                 ▼              ▼   into the Dialogue box
                    ┌────────────────────────────┐
                    │ Answer panel (in-page)     │
                    │ ├ Zot's verdict            │
                    │ ├ Consensus meter          │
                    │ ├ ▸ Zot's Reasoning (collapsed)
                    │ └ ▸ The Council's Words (collapsed)
                    │      └ ▸ one entry per wizard (collapsed)
                    └────────────────────────────┘
  Clicking a wizard sprite in the scene → expands that wizard's entry in "The Council's Words".
  Other routes: 404 page and error page → both link back to the Temple.
```

## Temple Page Layout

| Region | Contents |
|---|---|
| **Header** | "The Sauce of Truth" title, About icon, Past Prophecies icon, sound toggle (muted by default) |
| **Scene** | Cave temple background, flickering torches, **Zot** at the central altar, the **council of six wizards** in a semicircle around Zot, each labeled with its provider name only (Gemini, Claude, ChatGPT, Grok, DeepSeek, Perplexity) |
| **Dialogue box** | RPG-style framed box at the bottom. When idle it holds the question input ("Speak thy question, traveler…") and an Ask button. After asking, it shows Zot's verdict with a typewriter effect. |
| **Answer panel** | Below the dialogue box. Shows the **consensus meter**, the collapsible Reasoning section and the collapsible Council's Words section, plus an "Ask another" button. The meter reads "Yes : No" for yes/no questions (mixed answers are marked separately). For open questions it reads "<most popular answer> : Alternatives", where the alternatives are every other answer group combined. If the top groups tie, the meter shows a split council. In "The Council's Words", each wizard's entry shows its stance (yes/no questions) or the group it was placed in (open questions). |

## UI States

| State | Scene | Dialogue box |
|---|---|---|
| `idle` | Wizards idle, torches flicker | Question input |
| `convening` | Each wizard shows a "pondering" animation | "The council convenes…" |
| `oracle_answered` (per wizard) | That wizard glows in its color and gets a ✓ | — |
| `oracle_silent` (per wizard) | That wizard dims ("meditating") | — |
| `zot_speaking` | Zot raises his staff | Typewriter verdict |
| `answered` | Settled | Verdict, with the answer panel visible |
| `error` | Zot shakes his head | Error copy from `config/ui_text.ts` and a retry button |

These states come from the client reducer in `hooks/useAsk.ts`, which consumes the SSE events described in `App Software Architecture.md`.

## Responsive Behavior
- **Desktop / tablet landscape:** the full scene with the semicircle council, and the dialogue box overlapping the bottom of the scene.
- **Mobile portrait:** a shorter scene with Zot centered and the wizards in a compact grid of 3+3, and the dialogue box below the scene, full width. Touch targets are at least 44px.
- The pixel art scales by whole-number factors (`image-rendering: pixelated`) so sprites stay crisp.

## Accessibility
- Every interactive element can be reached with the keyboard and has a visible focus ring.
- Collapsibles use `<button aria-expanded>` and `aria-controls`.
- Zot's verdict goes into an `aria-live="polite"` region, and the full text is available immediately to screen readers, without waiting for the typewriter effect.
- `prefers-reduced-motion` turns off flicker, typewriter and idle animations.
- Body text uses a readable pixel-style font. The heavy display pixel font is only used for headings.
