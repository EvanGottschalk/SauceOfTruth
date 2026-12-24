# 4 - The Temple (the UI)

> **Update (2026-11-30):** see `Features/7 - The Sauce, Copilot & Header.md`.
> - Zot and his altar are replaced by the cauldron of sauce (`components/sauce/Cauldron.tsx`). `zotMood` is now `sauceMood`, and the verdict's test id is `sauce-verdict`.
> - The council has seven wizards.
> - The header's text Sound button is replaced by a sound icon, plus Sign Up and Log In in the top-right corner.
> - Torches and pillars can be switched on or off (`SCENE_DECOR`). Both are off since 2026-12-01.
> - Since 2026-12-05, the wizards are redrawn in a detailed style that matches the cauldron, with a toggle back to the classic art (`SPRITE_VERSIONS`). `SCENE_LAYOUT` now depends on that toggle: the detailed scene is 16 : 9 with a lower arc. Since 2026-12-07, the default is the `'shaded'` wizards: the classic art pixel for pixel, shaded in the cauldron's style (16 : 8 scene, slightly lower arc).
> - Since 2026-12-05, the Past Prophecies button sits in the corner below Log In and shows only while logged in. Accounts don't exist yet, so it's hidden for everyone. The About button is replaced by a small round "?" (Learn More) beside the tagline.

**Status:** Built (Phase 4) on 2026-11-30. Verified by:
- unit tests for its logic;
- 8 Playwright runs (4 tests, each on desktop Chrome and a Pixel 7) against a mocked `/api/ask`;
- one live question in the browser: "Is a tomato a fruit?" got Yes 6 : No 0 and a hedged verdict, in about 7s.

Phase 5 added refined art, sound, the About modal, the header's About and Sound buttons, and the 404/error pages. See `Features/5 - Art, Sound & Polish.md`.

## What It Is

The single page of V1. The visitor stands in a torch-lit cave temple. Zot waits at a stone altar, and the six council wizards stand around him, each robed in its provider's color and labeled with the provider's name. The visitor types a question into an RPG-style dialogue box. The wizards ponder and light up one by one as their answers arrive, and then Zot raises his staff and speaks his verdict, which types out on screen.

## How It Works for Users

1. **Ask:** the visitor types into the dialogue box ("Speak thy question, traveler…") and presses **Ask the Council** or Enter. Shift+Enter adds a new line.
   - A counter shows the characters used out of 300.
   - A question under 3 characters is caught before anything is sent.
2. **The council convenes:**
   - Every wizard bobs and shows "…".
   - The dialogue box reads "The council convenes… N of 6 wizards have spoken."
   - Zot bobs too, listening.
3. **Each wizard reacts the moment its answer arrives:**
   - When it answers, it glows in its color and shows ✓.
   - When it is silent (timed out or failed), it dims to grey and shows "z".
4. **Zot judges:** once every wizard has spoken, the line changes to "Zot weighs the council's words…".
5. **Zot speaks:** he raises his staff, his verdict types out in the dialogue box, and **Ask another** appears.
6. **Below the dialogue box:**
   - **The Council's Count (the consensus meter):**
     - "Yes 4 : No 1" for yes/no questions, with mixed answers shown as their own segment;
     - "“Mount Everest” 5 : Alternatives 1" for open questions;
     - "The council is divided: 3 answers tied at 2 each" when the top answers tie.
     - Notes say how many gave mixed answers, how many alternative answers were combined, and how many stayed silent.
   - **▸ Zot's Reasoning** (collapsed): how the council differed and how Zot weighed it.
   - **▸ The Council's Words** (collapsed): one collapsed entry per wizard, for example "Grok: Mixed", "Claude: “Mount Everest” (most popular)" or "Perplexity: Silent". Opening an entry shows:
     - for a wizard that answered: its words, its confidence and how long it took;
     - for a silent wizard: why it was silent.
     - This section appears as soon as the first wizard speaks.
7. **Clicking a wizard** (once it has spoken) opens The Council's Words at that wizard's entry. The page scrolls there and moves focus to it.
8. **Errors:**
   - Zot shakes his head and explains, in the temple's voice: too many questions, the daily cap, too few wizards answering, a network failure, or a cut-off stream.
   - **Try again** re-asks the same question.
   - **Change question** returns to the input with the question still filled in.
9. **Past Prophecies:**
   - Every answered question is saved **in this browser only** (localStorage), newest first, up to 20.
   - The header button shows the count. It opens a side drawer listing each question, its count and when it was asked.
   - Choosing an entry reopens that answer at once, without the typewriter, marked "From your Past Prophecies".
   - **Forget all** clears the history.

### Layout
- **Desktop (`md`, 768px and up):**
  - The scene is a 16 : 8 panel. The wizards stand in a semicircle around Zot and the altar, and there are torches on both walls.
  - The dialogue box overlaps the bottom of the scene.
- **Mobile:** a taller scene with Zot centered at the top and the wizards in a 3 + 3 grid below him. The dialogue box sits below the scene at full width.
- All touch targets are at least 44px high (`min-h-11`).

### Accessibility
- Everything works by keyboard, and every focusable element shows a torch-glow focus ring.
- Collapsibles are `<button aria-expanded aria-controls>`, and each controls a labeled `region`.
- Zot's lines go to an `aria-live="polite"` region **in full, at once**. The typewriter text itself is `aria-hidden`.
- **Wizards:**
  - Each wizard's button has its own accessible name, e.g. "Grok the wizard, has spoken", which differs from its entry title ("Grok: Mixed").
  - The council is a labeled list.
  - Zot is a `role="img"` that describes his mood.
- `prefers-reduced-motion` turns off the torch flicker, the pondering bob, Zot's head shake, the caret blink and the typewriter. The verdict then appears whole.
- The Past Prophecies drawer is a native `<dialog>`. That gives it a focus trap, Escape to close, and a backdrop that closes it on click.

## Technical Description

### Files
| File | Role |
|---|---|
| `app/page.tsx` | Server Component. Maps the enabled oracles to `Seat { id, displayName, color }` and renders `<Temple>`. The rest of `config/oracles.ts`, including prompts and model IDs, never reaches the browser. |
| `components/temple/Temple.tsx` | Client root. Wires `useAsk`, `useHistory` and `useReducedMotion`. Owns which sections and entries are open, and whether the drawer is open. Collapses everything on each new answer. |
| `components/temple/TempleHeader.tsx` | Title and tagline with the "?" Learn More button; the top-right corner (sound, Sign Up, Log In, and Past Prophecies while logged in). See Features/7. |
| `components/temple/TempleScene.tsx`, `Torch.tsx` | The cave panel, torches, Zot, the council. Since 2026-12-23 the cauldron is a button that opens "About the Sauce", like the "?" (accessible name and hover text `TEMPLE_TEXT.cauldronLabel`; the sauce's state is its `aria-describedby` description). On desktop the council `<ul>` covers the scene, so it has `pointer-events: none` and each wizard `<li>` turns them back on, which lets clicks reach the cauldron. The cauldron's wide glow (`.sauce-aura`) ignores clicks. |
| `components/temple/AnswerPanel.tsx` | Meter + Reasoning (after the verdict) + Council's Words (from the first answer) |
| `components/temple/PastProphecies.tsx` | The history drawer |
| `components/council/Wizard.tsx`, `CouncilCircle.tsx` | One wizard (badge, sprite, name, state classes); the arc on desktop and the grid on mobile. Since 2026-12-23, clicking a wizard opens its speech bubble (`SageBubble.tsx`; see `Features/8 - Sage Introductions.md`) instead of jumping straight to its words |
| `components/council/CouncilWords.tsx` | The per-wizard entries, with stance or group label |
| `components/zot/Zot.tsx` | Zot + altar sprites, with a mood per state |
| `components/zot/DialogueBox.tsx`, `Typewriter.tsx` | Input / progress / verdict / error, plus the aria-live region. The space between its last row (e.g. "Ask the Council") and its bottom edge is `DIALOGUE_BOX.spaceBelowPx` in `config/ui_config.ts` (added 2026-12-22) |
| `components/zot/ConsensusMeter.tsx`, `ReasoningScroll.tsx` | The meter and Zot's Reasoning |
| `components/ui/` | `PixelSprite` (grid → SVG), `Collapsible`, `PixelButton`, `Drawer` |
| `hooks/useAsk.ts` | POSTs to `ASK_ROUTE`, reads the stream with `createSSEParser`, and dispatches reducer actions. Reads pre-stream JSON errors (400/429). Aborts on a new ask, reset, restore or unmount. Calls `onVerdict` once per verdict. |
| `hooks/useHistory.ts` | localStorage store through `useSyncExternalStore`: the same snapshot until the stored text changes, sync across tabs, an empty history on the server |
| `hooks/useReducedMotion.ts` | `matchMedia(REDUCED_MOTION_QUERY)` through `useSyncExternalStore` |
| `lib/temple/askState.ts` | **The UI state machine** (pure): `askReducer`, `initialAskState`, and the selectors `councilProgress`, `isJudging`, `zotMood`, `seatOutcomes` |
| `lib/temple/meter.ts` | `describeTally(tally)` → headline, segments and notes |
| `lib/temple/history.ts` | `Prophecy` type, `parseProphecies` (validates every entry), `addProphecy` (newest first, capped) |
| `lib/temple/seats.ts` | `Seat` type, `arcPositions(count, arc)` |
| `config/sprites.ts` | Pixel art as character grids plus palettes (wizard, Zot, altar, torch) |
| `config/ui_config.ts` | Colors, `MOTION`, `EFFECT_SIZES`, `SCENE_LAYOUT`, `REDUCED_MOTION_QUERY`, `HISTORY_CONFIG`, `DOM_IDS`, and all of them as CSS variables |
| `config/ui_text.ts` | Every string the page shows |
| `app/globals.css` | Cave background, `.pixel-frame`, `.pixel-button`, glows, and keyframes guarded by `prefers-reduced-motion: no-preference` |
| `tests/unit/temple/temple.test.ts` | Reducer flow, unseated and un-asked oracles, cut-off streams, errors, restore/reset, meter (binary, open, divided), history parsing and capping, arc geometry |
| `tests/e2e/temple.spec.ts` | Page title; happy path (verdict, meter, collapsed sections, wizard click, saved and reopened prophecy, focus back on the input); 429 path; client-side short-question check |

### State machine (`lib/temple/askState.ts`)
- **Phases:** `idle` → `convening` → `answered` | `error`. **Restore** jumps straight to `answered` with `restored: true`, and **reset** returns to `idle`.
- **Per-seat status:** `idle` (no question yet, or not asked), `pondering`, `answered`, or `silent`.
- **Events:** stream events are ignored unless the phase is `convening`. That way a late `done` can't overwrite a verdict, and nothing can arrive after an error.
- **Errors:** a stream that closes without `zot_result` or `error` becomes the client error `incomplete`. A network failure becomes `network`. Both messages are in `ASK_CLIENT_ERROR_TEXT`.
- **Zot's mood** follows the phase: `idle`, `pondering` while convening, `speaking` once answered, `troubled` on an error.

### Sprites
Each sprite is a list of strings, one per row of pixels. A `.` is transparent, and every other character is looked up in a palette.
- `PixelSprite` merges each row's runs of the same color into single `<rect>`s, with `shape-rendering: crispEdges`, so the art stays sharp at any size.
- Each council wizard gets `wizardPalette(color)`: robe and hat in its provider's color, a darker robe shadow made with `color-mix`, and a staff gem in the same color.
- Zot has his own grid, with stars, sideburns and a longer beard. His staff is a separate layer, drawn lower at rest and 3px higher while he speaks.

### Config notes
- `HISTORY_CONFIG.storageKey` is `sot:prophecies:v1`. Bump the version if the saved shape changes. Old entries that fail validation are dropped quietly.
- The desktop arc is set by `SCENE_LAYOUT.councilArc`, an ellipse with start and end angles. `arcPositions` spaces any number of seats evenly along it, so adding Copilot later needs no layout change.
- Pointer cursor (added 2026-12-23): one rule in the base layer of `app/globals.css` gives every enabled `<button>`, `[role=button]`, `<summary>` and `<select>` the pointer cursor (Tailwind's reset gives buttons the arrow; links already have the pointer). New buttons get it automatically, so components don't add `cursor-pointer`. Disabled `PixelButton`s still show `not-allowed`. The backdrop behind a dialog closes it when clicked, but keeps the arrow.
- Page bottom space (added 2026-12-23): `PAGE_BOTTOM_SPACE_PX` in `config/ui_config.ts` is the bottom padding of `<main>` in `Temple.tsx` (it was hardcoded at 16px, or 24px from md up). It's 0, so the page ends at the dialogue box's bottom gold line and doesn't scroll when everything fits.
- Per-sage settings (added 2026-12-23): `SAGES` in `config/ui_config.ts` has one entry per sage, keyed by oracle id. `xOffsetPx` / `yOffsetPx` nudge that sage after the arc has placed it (positive = right / down). `Wizard.tsx` adds them inside `--seat-x` / `--seat-y` with `calc()`. They apply on the desktop scene only, not the mobile grid, and don't change the wizard's stacking order (`zIndex` still comes from the arc). A sage missing from `SAGES` falls back to `DEFAULT_SAGE_SETTINGS`.

## Verifying
```bash
yarn test          # unit tests, including tests/unit/temple
yarn test:e2e      # Playwright on desktop + Pixel 7 (starts its own server on :3100, mocked /api/ask)
yarn dev           # then ask a question at http://localhost:3000 (uses real API calls)
```

## Known Limits
- **Art and sound:** see `Features/5 - Art, Sound & Polish.md`.
- **History stays in one browser:** clearing site data erases it, and it never syncs between devices. That's by design for V1.