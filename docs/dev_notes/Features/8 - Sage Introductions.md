# 8 - Sage Introductions

**Status:** Built on 2026-12-23.

## What it is
Each of the seven sages (the wizards around the cauldron) can introduce itself. Clicking a sage opens a pixel-art speech bubble coming from that sage. The bubble is headed "Sage of DeepSeek", "Sage of ChatGPT" and so on. In it, the sage explains who it is, as a personification of its AI model, and what that model is known for. The text is plain and technically accurate, not fanciful: it says who makes the model and what it's known for (e.g. "Its models match the performance of other leading models on many benchmarks at a fraction of the cost"). Hovering over a sage shows the pointer (hand) cursor.

## Why
The Sauce asks seven different AI models at once. The introductions help users see what makes each model different, such as Perplexity searching the web, DeepSeek being open-weight and low-cost, or Copilot living inside Microsoft's apps. That makes the council's answers easier to interpret.

## How it works for users
- **Opening:** click (or tap, or press Enter/Space on) any sage, at any time: before asking, while the council ponders, or after it answers.
- **Switching:** only one bubble is open at a time. Clicking another sage switches to its bubble.
- **Closing:** click the same sage again, click the bubble's "X", press Escape (focus returns to the sage), or click anywhere outside the sage and its bubble.
- **After the sage has answered or stayed silent:** the bubble also shows a "Read Grok's words" button. It opens that sage's entry in "The Council's Words", which is what clicking a sage used to do directly.
- **Placement:** the bubble opens above the sage if it fits. Otherwise it opens below the sage, and otherwise beside it, toward the middle of the scene. It always stays inside the scene, and its tail always points at the sage.
  - On desktop the scene is short, so the bubbles of the side sages usually open beside them, and the back row's (Grok, ChatGPT, DeepSeek) open below.
  - On phones they open above or below.
  - An open bubble sits in front of every sage, so it can cover some of them until it's closed.

## Head bob (added 2026-12-23)
A sage bobs its head once (its head drops one sprite pixel, then comes back up) when:
- the mouse moves over it (moving away and back plays it again),
- it's clicked or tapped,
- it gets keyboard focus,
- and passively, on its own: each sage waits a random time, then bobs, then picks a new random wait. Every sage keeps its own timer, so they never bob in step.

A bob that starts while one is already playing is skipped. After the user makes any sage bob (hover, click or keyboard focus), all the sages skip passive bobs for a short pause (3 seconds), so the user's bob isn't mixed in with random ones. A passive bob that falls in the pause is skipped, and that sage's next random wait starts. Each new user bob restarts the pause. It's all off under "reduce motion".
- **Config:**
  - `MOTION.sageNodMs`: the length of the whole bob.
  - `SAGE_PASSIVE_BOB` in `config/ui_config.ts`: `enabled` turns passive bobs on or off, and `minDelayMs` / `maxDelayMs` set the shortest and longest random wait between one sage's passive bobs. `pauseAfterUserBobMs` is the pause after a user's bob (0 turns it off).
  - `EFFECT_SIZES.sageNodDropPixels`: how far the head drops, in the sprite's own pixels, so it stays crisp at every size.
  - `headRows` in each `WIZARD_ART` version (`config/sprites.ts`): which body rows are the head. If you add or remove hat or face rows, change it to match.
- **How:**
  - `wizardHeadAndTorso()` splits the body into two layers. `Wizard.tsx` draws the torso, then the head twice: at rest (class `sage-head`) and lowered by `sageNodDropPixels` (class `sage-head-down`, hidden by default), then the staff.
  - `components/council/useSageNod.ts` decides when to bob: `nod()` (called on pointer enter, click and keyboard focus) and the passive timer. It adds the class `sage-nodding` to the sage for `MOTION.sageNodMs`, and does nothing under "reduce motion".
  - In `globals.css`, `.sage-nodding` runs `sage-nod-lowered-frame` and `sage-nod-rest-frame`, which swap the two frames' `visibility`: lowered for the first half, at rest for the second, like sprite frames.
  - **Why frames and not a CSS transform (2026-12-23):** Chrome draws a transformed layer separately and can place it a fraction of a physical pixel off, which blurred the lowered head under Windows display scaling. A drawn frame stays on the sprite's pixel grid. Together with sprite snapping (`SNAP_SPRITES_TO_SCREEN_PIXELS`, see `Features/7`), the eyes and every other row keep their exact size in both frames.
  - A unit test checks that the head and torso always rejoin into the exact body.

## Config
| What | Where |
|---|---|
| What each sage says (keyed by oracle id) | `SAGE_INTRO_TEXT` in `config/ui_text.ts`. A sage without an entry says `SAGE_INTRO_FALLBACK`. |
| The bubble's heading ("Sage of …"), the "X" label and the "Read …'s words" button | `SAGE_BUBBLE_TEXT` in `config/ui_text.ts` |
| Bubble width, edge margin, gap to the sage, padding, name and text color, font size, line height, stacking, the X's size and spacing | `SAGE_BUBBLE` in `config/ui_config.ts` |
| The tail's pixel art (pointing down; the side version is generated by transposing it) | `BUBBLE_TAIL_*` in `config/sprites.ts` |

## Technical description
| File | Role |
|---|---|
| `components/council/SageBubble.tsx` | The bubble. On open (and whenever the scene resizes or the "Read …'s words" button appears), it measures the scene, the sage's sprite and the sage's button. It then sets its own width, `left`, `top`, `data-side` (`above`, `below`, `left` or `right`) and `--tail-at` directly on the element in a layout effect, before paint, so it never flashes in the wrong place. It listens for Escape and for pointer-downs outside the sage's list item. |
| `components/council/Wizard.tsx` | The sage's button now always works and toggles its bubble (`aria-expanded`, `aria-controls`). The bubble renders inside the sage's `<li>`, so keyboard focus moves from the sage straight into its bubble. While the bubble is open, the `<li>` takes `SAGE_BUBBLE.zIndex`, so the bubble is in front of every sage. |
| `components/council/CouncilCircle.tsx` | Holds which sage's bubble is open (one at a time). |
| `components/temple/TempleScene.tsx` | Passes a ref to the scene `<section>`, which is the area the bubble stays inside. |

- **Positioning details:**
  - The bubble is absolutely positioned. On desktop its offset parent is the sage's `<li>`; on phones it's the scene, since the `<li>`s are static in the grid there. Both cases are handled by converting screen coordinates to the offset parent's padding box (`clientLeft`/`clientTop`).
  - One tail pixel equals the frame's trim width (`EFFECT_SIZES.frameTrimPx`), so the tail's stone border and gold trim line up with the bubble's `pixel-frame`.
  - The tail's first three rows overlap the bubble's trim and border, which opens the bubble into the tail.
  - The down-pointing tail is flipped with `-scale-y-100` for `below`. The side tail is flipped with `-scale-x-100` for `right`.
- **Accessibility:**
  - The bubble is a `role="group"` labelled with the sage's name.
  - The sage's accessible name ("Grok the wizard, has spoken") is unchanged.

## Tests
- **Unit** (`tests/unit/temple/sauce.test.ts`): every seated oracle has an introduction that names itself.
- **End to end** (`tests/e2e/temple.spec.ts`):
  - The new test "each sage introduces itself in a speech bubble that stays inside the scene" checks the text, `aria-expanded`, that there's no "Read …'s words" button before answering, that the bubble stays within the scene, and that Escape returns focus. It also covers closing by clicking the sage again, by the X, and by clicking outside.
  - The main ask test now opens Grok's bubble and uses "Read Grok's words" to reach The Council's Words.
