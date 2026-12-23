# 7 - The Sauce, Copilot & Header

**Status:** Built on 2026-11-30 (`Plans/2 - The Cauldron, Copilot & Header.md`).
- Verified by 125 unit tests and 18 Playwright runs (9 tests × desktop and mobile).
- Screenshots were checked for every sauce color, the link preview and the 404 page.

## What It Is
Three changes to the Temple:
1. **The Sauce of Truth replaces Zot.** A cauldron of bubbling sauce sits on a fire at the center of the council. The sauce itself speaks the verdict. It has no face or mouth; it's magic. Its color shows the council's answer at a glance.
2. **Copilot is the seventh wizard** on the council.
3. **A new top-right corner:** a sound icon, **Sign Up** and **Log In**.

## How It Works for Users

### The cauldron
- **Animation:**
  - The fire cycles through three frames.
  - Glints shimmer on the sauce.
  - Three bubbles rise, swell and pop out of step.
  - Wisps of steam drift up and fade.
  - The motion is choppy on purpose, like an old sprite sheet.
  - Under `prefers-reduced-motion`, it all holds still on one frame.
- **Moods:**
  | When | The sauce |
  |---|---|
  | Waiting for a question | Simmers gently, in molten gold |
  | The council convenes | Comes to a rolling boil (bubbles pop more than twice as fast), and its glow brightens |
  | It speaks its verdict | Turns the answer's color, with a stronger glow |
  | Something goes wrong | Rattles (a short shake) and stays gold |
- **Colors:**
  - The sauce eases into a new color over about 1.4s.
  - It returns to gold for the next question.
  - A reopened Past Prophecy shows that answer's color.
  | Council | Color |
  |---|---|
  | No answer yet, or an error | Molten gold |
  | Leans yes | Green: pale, then green, then brilliant as the majority grows |
  | Leans no | Red: pale, then red, then blazing as the majority grows |
  | Unclear (close to even, mostly "it depends", or an open question without a clear favorite) | Orange |
- **The dialogue box** names the speaker **The Sauce**. Every line Zot used to say is now the Sauce's: the verdict, "the council is silent", and the errors. The collapsed section is now **The Sauce's Reasoning**.
- **Screen readers** hear the cauldron described with its color, for example "The Sauce of Truth glows brilliant green as it speaks."
- **About the Temple** explains what the colors mean.
- **Elsewhere:** the cauldron of golden sauce is also on the 404 and error pages, the app icons and the link-preview image. In the link preview, the seventh wizard stands behind the cauldron.
- **Icon backgrounds (updated 2026-12-05):** the browser-tab icon is the cauldron alone on a transparent background. The installed-app icons (192 and 512px) and the Apple icon keep the dark cave background, because iOS fills transparent areas with black. Each is set by `background` in `APP_ICONS` and `APPLE_ICON_BACKGROUND` (`config/site_metadata.ts`).

### Copilot
- A purple wizard labeled **Copilot** joins the arc. On mobile the council is three per row, with Copilot centered on the last row.
- Microsoft has no public Copilot chat API, so Copilot's seat is answered through **Azure OpenAI**, Microsoft's hosting of the models behind Copilot.
- Until its Azure keys are set, the backup model (Claude) answers in Copilot's seat, like any other seat without a key. Visitors see no difference.

### The top-right corner
- **Placement (updated 2026-12-01):** pinned to the top-right corner of the **page itself**, not of the centered content column.
  - It scrolls away with the page; it isn't fixed to the screen.
  - The title and the rest of the page moved up into the space the corner row used to take.
  - On narrow screens (below `lg` since 2026-12-22, when the logo was added; below `md` before that), the centered title is pushed down just enough to clear it.
- **Shapes:** the sound button is a circle, and Sign Up and Log In are pills.
- Left to right: the **sound icon**, **Sign Up**, then **Log In**.
- **Sound icon:**
  - A pixel speaker with sound waves. While sound is off (the default), a red slash is drawn through it.
  - Hovering shows "Sound is on" or "Sound is off". Screen readers hear "Sound" and whether it's pressed.
  - The choice is remembered in this browser, as before.
  - The old "Sound: On / Off" text button is gone.
- **Sign Up / Log In:** accounts don't exist yet, so each opens a small "coming soon" notice. It says that anyone may still ask and that Past Prophecies stay in the browser. Escape, Close or a click outside closes it.
- **Past Prophecies (updated 2026-12-05):** moved into the corner, on its own row beneath Log In, flush with the right edge. It shows **only while logged in**.
  - Accounts don't exist yet, so `hooks/useAccount.ts` always reports logged out, and the button is hidden for everyone. Questions are still saved in the browser; there's just no way to open them until sign-in exists.
  - While logged in on narrow screens, the centered title is pushed down further (`pt-28` instead of `pt-12`) to clear the corner's second row.

### Learn More (added 2026-12-05)
- A small round **"?"** button sits just right of the tagline. It's smaller than the sound button (28px vs 44px).
- Hovering shows **"Learn More"**, which is also its name for screen readers. Clicking it opens **About the Temple**.
- It replaces the old rectangular **About** button, which is gone.
- (2026-12-22) About closes with a pixel **"X"** in its top-right corner instead of the word "Close". See `DIALOG_CLOSE_ICON` and `Features/5`.

### The page title's styling (added 2026-12-22)
- Everything about the title "The Sauce of Truth" is set in `PAGE_TITLE` (`config/ui_config.ts`):
  - **Space:** above it, per screen size, plus extra while logged in below lg; below it, before the tagline.
  - **Text:** font size per screen size, font (`'display'` or `'body'`), color, line height, letter spacing, weight, text shadow and uppercase.
- The page itself (`<main>`) has no top padding. `spaceAbovePx` is the whole distance from the top of the page to the title, so lowering it moves the title and everything below it up.
- The defaults reproduce the earlier look exactly: 64 / 72 / 32px above at base / md / lg, 18 / 24px text, gold, Press Start 2P.
- Below lg the title sits beneath the logo and the corner buttons, so going much lower than the defaults there makes them overlap.

### The logo (added 2026-12-22)
- The logo is the golden cauldron from the browser-tab icon (`CAULDRON_ICON`), drawn as crisp pixels by `components/temple/SiteLogo.tsx`.
- **Top-left corner:** `SiteLogoLink` pins it to the page's top-left corner as a link to `HOME_PATH`. Its accessible name and hover text are `TEMPLE_TEXT.logoLabel` ("Home"). It's 40px wide on phones and 48px from 640px up, 12px / 16px from the edges, the same as the right corner's offsets.
- **About:** a logo sits on each side of the About title.
  - On phones, the title is one size smaller (`text-xs`) and the gaps are narrower (`SITE_LOGO.about.gapPx`), so it fits on one line from 360px up. Below 360px it may wrap rather than run under the X.
  - The space kept clear for the X now accounts for the title's own padding (`DIALOG_PADDING_PX`). Before, it reserved 22px more than it needed.
- All sizes and gaps are in `SITE_LOGO` (`config/ui_config.ts`). Multiples of 32px keep every pixel the same size.
- **Header layout:**
  - **Below 1024px (lg):** the title is centered below the logo and corner buttons, as on phones. Below that width the logo, title and buttons can't fit on one line.
  - **From lg up:** the title is left-aligned between them. It's shifted right by `LOGO_CLEARANCE_PX` until xl (1280px), where the centered column clears the logo anyway.

### Detailed sprites (added 2026-12-05)
- **Why:** the original wizards were flat and small next to the cauldron, so the two art styles clashed. Their pixels were also drawn smaller on screen than the cauldron's.
- **The detailed wizard** is redrawn in the cauldron's style, on a 20 × 28 canvas (was 15 × 21):
  - the same dark outline, with 3–4 tones per material, lit from the upper left like the cauldron;
  - a hat with a gold band and a wide brim that shades the face;
  - brows, eyes and a nose; a shaded mustache and beard down to a gold belt;
  - a robe with folds and a hem warmed by the fire's light, plus boots;
  - a fist gripping a two-tone staff topped by an outlined gem.
  - It's still one sprite tinted per provider. The light, base, shadow and deep-shadow robe tones are all computed from the provider's color, so a new wizard still needs only a color.
- **Matched pixels:** the detailed wizards and the cauldron share one pixel size: 4 screen px per art pixel on phones and mid-width screens, 5 from 1024px up.
  - Cauldron: 128px wide (160px on large screens). The classic cauldron is 144px (208px).
  - Wizards: 80px wide (100px on large screens). The classic wizards are 48px (64px).
  - **Snapped to physical pixels (2026-12-23):** these sizes are in CSS px. With Windows display scaling or browser zoom, 4 or 5 CSS px isn't a whole number of physical pixels (at 125%, 5 CSS px is 6.25), so rows rendered 6 or 7 pixels tall and a sage's eyes changed shape when its head bobbed. Every sprite with `widths` now has its width rounded so one art pixel is a whole number of physical pixels (at 125%, 5 CSS px becomes 4.8, exactly 6 physical pixels).
    - Switch: `SNAP_SPRITES_TO_SCREEN_PIXELS` in `config/sprites.ts`.
    - How: `components/ui/DevicePixelRatio.tsx` (in `app/layout.tsx`) copies `window.devicePixelRatio` into `--device-pixel-ratio` on `<html>` and updates it on zoom or a screen change. The `.pixel-snap` rule in `globals.css` rounds the width with CSS `round()`. Browsers without `round()` keep the unsnapped size.
    - Sprites can be up to about half an art pixel per pixel larger or smaller than the configured size (at 150%, 5 CSS px becomes 5.33). At 100% nothing changes.
- **The detailed cauldron** is the same art as the classic one, drawn smaller to match.
- **Scene:** the detailed wizards are taller, so the desktop scene is 16 : 9 (was 16 : 8), and the arc sits lower so the back row's hats stay inside it. Wizards nearer the front of the arc overlap those behind.
- **Link preview:** draws whichever versions are switched on. The detailed ones share a 6px pixel size.
- **Toggle:** `SPRITE_VERSIONS` in `config/ui_config.ts`. Classic restores the original art, sizes and scene exactly; the scene layout follows the wizards' setting.
  - `wizards`: `'classic'`, `'detailed'` or `'shaded'` (see below). **Currently `'shaded'`.**
  - `cauldron`: `'classic'` or `'detailed'`. **Currently `'detailed'`.**
  - Pixels match only with the detailed cauldron and the detailed or shaded wizards.

### Shaded wizards (added 2026-12-07; the current choice)
- **Why:** the detailed wizards matched the cauldron's style but lost the originals' cute look.
- **What:** the classic wizard pixel for pixel: the same 15 × 21 canvas, silhouette, dot eyes, beard, staff and one-pixel hand. A unit test checks the shape and outline match the classic one exactly. Since 2026-12-22 the hat is one pixel taller and comes to a single-pixel point. The body starts one row higher (`SHADED_BODY_TOP = BODY_TOP - SHADED_HAT_EXTRA_ROWS`), so the extra row uses the headroom and the wizard still fits its 21-row canvas. The test now compares everything below the classic hat's top row.
- **Only the colors change, to the cauldron's treatment:**
  - hat and robe go from lit on the left to shadow on the right, with darker folds;
  - the hat band, face and beard are shaded the same way, and the gem is lit at its top-left;
  - the hem is warmed by the fire's light.
- **Size:** drawn at the cauldron's pixel size: 60px wide on phones and mid-width screens, 75px from 1024px (classic: 48 / 64px).
- **Scene:** 16 : 8 like classic, with the arc slightly lower (`radiusYPct` 58 instead of 64) so the back row fits.

### Optional scenery (added 2026-12-01)
- The wall torches and the stone pillars can each be switched on or off with `SCENE_DECOR` in `config/ui_config.ts`. **Both are off.**
- Turning the torches off also removes the two pools of torchlight they cast on the cave wall. The CSS variable `--cave-torchlight` drops to 0% through the scene's `data-torches` attribute.

## Technical Description

### Files
| File | Role |
|---|---|
| `config/sauce.ts` | `SAUCE_SHADES` (gold, unclear, and yes/no × slight/strong/overwhelming; each is five colors: deep, surface, shine, bubble, foam), `SAUCE_LEAN_THRESHOLDS`, `SAUCE_MOTION`, `SAUCE_EFFECTS` |
| `config/sprites.ts` | The cauldron is a 32 × 32 canvas: `CAULDRON_POT_LAYER`, `CAULDRON_LOGS_LAYER`, 3 `CAULDRON_FIRE_FRAMES`, 2 `CAULDRON_SHIMMER_FRAMES`, 3 `CAULDRON_BUBBLES` × 3 frames, `CAULDRON_STEAM`. `cauldronPalette(shade)` maps the sauce's pixels to the shade. Also `CAULDRON_STILL_LAYERS` / `CAULDRON_ICON` (images) and `SPEAKER_*` (the sound icon). Zot's sprites and the altar are removed. Since 2026-12-05: `WIZARD_ART` (classic, detailed and, since 2026-12-07, shaded: size, body, pose, palette and on-screen `widths`), `wizardStillLayers(art)`, `CAULDRON_WIDTHS`, and the shared `DETAILED_PIXEL_SCALE`. |
| `config/ui_config.ts` (sprites) | `SPRITE_VERSIONS` (the toggle; types `WizardVersion` and `CauldronVersion`), and `SCENE_LAYOUT`, chosen by the wizards' version |
| `components/ui/PixelSprite.tsx` | New `widths` prop: sets the sprite's width on phones, from `md` and from `lg`, through CSS variables |
| `config/site_metadata.ts` (sprites) | `OG_IMAGE.wizardScales` and `OG_IMAGE.cauldronScales`: the link preview's pixel sizes for each version |
| `lib/temple/sauce.ts` | `councilLean(tally)`, `sauceLook(tally)` → `{tone, strength}`, `sauceLookOf(state)`, `sauceShade(look)`. Pure and unit-tested. |
| `lib/temple/askState.ts` | `sauceMood(state)` (was `zotMood`) |
| `components/sauce/Cauldron.tsx` | Builds the layer list once, giving each frame its animation class and delay. Sets `--sauce-color` and `--sauce-glow-radius`, and has `data-mood` / `data-tone` for CSS and tests. |
| `components/ui/PixelSprite.tsx` | Layers can now carry a `style` (the per-bubble animation delays) |
| `app/globals.css` | Frame-swap keyframes (`frame-N-of-3/2`, `bubble-*`, `steam-rise`, all with `steps(1)`), `.sauce-glow`, `.sauce-aura`, the rolling boil (`[data-mood='pondering']` shortens `--sauce-bubble-duration`), and the color transition on the cauldron's pixels. Non-first frames are hidden when motion is reduced. |
| `components/temple/TempleHeader.tsx` | `TempleCorner`: absolutely positioned against the page. Row 1 is the group labeled "Sound and account" (`role="group"`); row 2 is Past Prophecies, while logged in. `TempleHeader`: the title, and the tagline with the "?" Learn More button. |
| `hooks/useAccount.ts` | `useAccount()` → `{ loggedIn }`. Always logged out until accounts are built; the real session goes here. |
| `components/ui/PixelButton.tsx` | New `shape` prop: `'square'` (default), `'pill'`, `'circle'` or `'circleSmall'` (the "?") |
| `config/ui_config.ts` | `SCENE_DECOR` (`torches`, `pillars`), used by `components/temple/TempleScene.tsx` |
| `components/temple/AccountNotice.tsx` | The Sign Up / Log In "coming soon" modal (the centered `Drawer`) |
| `config/ui_text.ts` | `SAUCE_TEXT` (color names, mood descriptions), `ACCOUNT_TEXT`, new `TEMPLE_TEXT` keys, `ABOUT_TEXT.sauceColors`; every "Zot" in the copy is now the Sauce |
| `config/zot.ts` | The judge's persona in both prompts, and the fallback and no-quorum lines, are now the Sauce |
| `config/oracles.ts` | Copilot enabled. The new `baseURLEnv` field reads a per-account base URL from env. |
| `lib/oracles/council.ts` | Resolves `baseURLEnv`. A missing URL counts as `not_configured`, so backups answer. |
| `config/costs.ts` | Price for `gpt-5.4` (Copilot's model) |
| `lib/sprites/images.tsx`, `app/icon.tsx`, `app/apple-icon.tsx` | `CauldronIcon` (was `PortraitIcon`), and a `TempleCard` with the cauldron |
| `tests/unit/temple/sauce.test.ts` | Colors and thresholds, the art staying on its canvas, every pixel being in the palette (cauldron and all three wizard versions), the detailed and shaded wizards sharing the cauldron's pixel size, the shaded wizard keeping the classic shape pixel for pixel below its taller hat tip, the seven seats, and every seated model being priced |
| `tests/e2e/temple.spec.ts` | The sauce goes from gold to red on a "no" verdict; the corner's order, position and coming-soon notices; Past Prophecies hidden while logged out; the "?" (round, smaller than the sound button, right of the tagline) opens About; seven wizards including Copilot |

### How the color is chosen
- **Lean** = (yes − no) ÷ wizards who answered. Mixed answers count in the total, which softens the lean.
  | Lean | Result |
  |---|---|
  | Less than 0.2 either way | Unclear (orange) |
  | 0.2 to under 0.5 | Slight |
  | 0.5 to under 0.85 | Strong |
  | 0.85 and up | Overwhelming |
- **Examples with seven wizards:** 4–3 is orange; 5–2 is pale green; 6–1 is green; 7–0 is brilliant green.
- **Open questions:** the most popular answer counts as yes. A tie, a favorite that's less than half, or a lean under 0.2 is orange. It never turns red, because "alternatives" aren't a "no".
- **Silent wizards** don't count.

### Copilot setup (needed before Copilot answers as itself)
1. In Azure AI Foundry (https://ai.azure.com/), create an Azure OpenAI resource.
2. Deploy **gpt-5.4** with the deployment name **`gpt-5.4`**. The name must match `model` in `config/oracles.ts`.
3. Set these in `.env.local` (and in Vercel):
   - `AZURE_OPENAI_API_KEY`: the resource's key.
   - `AZURE_OPENAI_BASE_URL`: the v1 endpoint, `https://YOUR-RESOURCE-NAME.openai.azure.com/openai/v1/`.
4. Run `yarn council --models` and ask a test question. The server log should show no backup for `copilot`.

### Kept on purpose
- **The judge keeps its name in code:** `lib/zot/`, `config/zot.ts`, `ZotVerdict`, and the SSE event `zot_result`. Renaming them would change the API contract and break saved Past Prophecies, for no visible gain.
- **The `components/zot/` folder** (the dialogue box, meter, reasoning and typewriter) keeps its name. Moving files would need shell commands.
- **The sound effects are unchanged.** The verdict fanfare now plays for the Sauce.

## Verifying
```bash
yarn test && yarn test:e2e
yarn dev   # ask a question; the sauce boils, then turns green / red / orange
```
- Open `/opengraph-image`, `/icon/large` and `/no-such-chamber` to see the cauldron in the generated images and on the 404 page.
- Turn on your OS's "reduce motion" setting: the cauldron should hold still.
