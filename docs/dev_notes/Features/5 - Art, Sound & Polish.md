# 5 - Art, Sound & Polish

> **Update (2026-11-30):** see `Features/7 - The Sauce, Copilot & Header.md`.
> - Zot's sprites (portrait, raised-staff pose, altar) and the magic circle are gone. The cauldron of golden sauce now appears in the icons, the link preview and the 404/error pages (`CauldronIcon` replaces `PortraitIcon`).
> - The sound toggle is a speaker icon (slashed when off), not "Sound: On/Off".

**Status:** Built (Phase 5) on 2026-11-30.
- Verified by 98 unit tests and 14 Playwright runs (7 tests × desktop and mobile).
- The generated images and the new pages were checked against a production build (`next build` + `next start`).

## What It Is
The finishing layer on the Temple:
- livelier pixel art and idle animation;
- optional chiptune sound effects;
- an "About the Temple" modal with a disclaimer;
- everything a site needs around the page: favicon and app icons, a link-preview image, a PWA manifest, robots.txt, sitemap.xml, and themed 404 and error pages.

## How It Works for Users
- **The temple feels alive:**
  - Staff gems twinkle.
  - Wizards bob out of step while they ponder.
  - A rune circle at Zot's feet glows and pulses while the council convenes.
  - Stone pillars frame the scene on desktop.
  - All motion stops under `prefers-reduced-motion`.
- **Sound** is **off by default**. The header button reads "Sound: Off" / "Sound: On".
  - The choice is remembered in this browser.
  - Turning sound on plays a chime, so you know it works.
  - The effects:
    | Moment | Sound |
    |---|---|
    | The question is sent | A rising call |
    | A wizard speaks | A bright two-note chime |
    | A wizard stays silent | A soft low thud |
    | Zot gives his verdict | A short fanfare |
    | Something goes wrong | A falling minor phrase |
  - When several wizards finish at once, each kind of sound plays only once. Reopened Past Prophecies are silent.
- **About the Temple** (header button) is a centered modal that explains:
  - what the Temple is, and which AI models sit on the council;
  - how the count works: yes/no, open questions, ties, silent wizards, and the quorum;
  - *(The "word of caution" and "what happens to your questions" sections were removed on 2026-12-29. The old privacy text was no longer accurate: question text is now stored (Plan 3, D16). The Privacy Policy in Plan 3, Phase 6 will cover it.)*
  - Escape, the Close button or a click outside closes it.
- **Link previews** (shared on social apps and chats) show Zot at his altar between the six wizards, under the title and tagline.
- **Icons:** Zot's portrait appears as the browser-tab icon, the home-screen icon and the installed-app icon.
- **404:** "You have wandered off the path", with a button back to the Temple.
- **Errors:** if the page itself crashes, "The torches have gone out", with **Relight the torches** (retry) and **Return to the Temple**.

## Technical Description

### Files
| File | Role |
|---|---|
| `config/sprites.ts` | The art. New in this phase: `FIGURE_POSES` (the gem is its own layer so it can twinkle), `ZOT_STILL_LAYERS` / `WIZARD_STILL_LAYERS`, `ZOT_PORTRAIT`, and the pillar sprite. Robe shadows are now computed as real hex colors (`shade()`), so the same art renders in image generation. |
| `lib/sprites/svg.ts` | `spriteRuns()` (shared with `PixelSprite`), `spriteSvg()` (a standalone SVG), and `svgDataUri()` |
| `lib/sprites/images.tsx` | `PortraitIcon` and `TempleCard`: JSX for `next/og` `ImageResponse`, with inline styles only and values from config |
| `app/icon.tsx` | Icons at 32, 192 and 512 px through `generateImageMetadata`, served at `/icon/small`, `/icon/pwa` and `/icon/large` |
| `app/apple-icon.tsx` | The 180 px Apple touch icon |
| `app/opengraph-image.tsx` | The 1200 × 630 link-preview card (X/Twitter falls back to it) |
| `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts` | The PWA manifest (`/manifest.webmanifest`), robots.txt (`/api/` disallowed) and sitemap.xml |
| `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx` | 404, segment error (`retry`), and root-layout error (own `<html>`, fonts and theme) |
| `components/temple/TempleNotice.tsx` | The shared panel with Zot that the 404 and error pages use |
| `components/temple/AboutTemple.tsx` | The About modal. The quorum is passed from `app/page.tsx`, so `config/zot.ts` stays server-side. |
| `components/ui/Drawer.tsx` | Now takes `placement: 'side' \| 'center'`. The dialog is a flex column that never scrolls; only its inner column does. (Fixed 2026-12-22: the inner column once copied the dialog's max-height and overflowed it by the border width, which gave About a second scrollbar.) The inner column sits just inside the gold trim, so its scrollbar can't cover the trim's right edge. `closeStyle: 'text' \| 'icon'`: About uses `'icon'`, a pixel "X" (`CLOSE_X_*` in `config/sprites.ts`) pinned to the top-right corner. Its size, its spacing from the top and right edges, its tap area and its gap from the title are set in `DIALOG_CLOSE_ICON` (`config/ui_config.ts`). The other dialogs still show the word. |
| `config/sound.ts` | `SOUND_EFFECTS` (notes: frequency, start, duration, waveform, gain) and `SOUND_CONFIG` (volume, fades, storage key, confirm sound) |
| `lib/temple/audio.ts` | `playSound(name)` with the Web Audio API. One lazy `AudioContext`; every note has a short fade in and out, so it doesn't click; errors are swallowed. |
| `lib/temple/askSounds.ts` | `soundsForTransition(prev, next)`: pure, deduplicated, silent for restores |
| `lib/temple/localStore.ts` | `createLocalStore()`: the localStorage + `useSyncExternalStore` store, now shared by history and sound |
| `hooks/useSound.ts` | `useSoundSetting()` (on/off) and `useAskSounds(state, enabled)` (plays effects when the state changes) |
| `config/site_metadata.ts` | `HOME_PATH`, `OG_IMAGE`, `APP_ICONS` (each with `background` on or off; the tab icon is transparent since 2026-12-05), `APPLE_ICON_SIZE`, `APPLE_ICON_BACKGROUND`, `ICON_FILL`, `MANIFEST`, `ROBOTS`, `NOT_FOUND_TEXT`, `ERROR_PAGE_TEXT` |
| `config/ui_config.ts` | New motion timings (`twinkleMs`, `pulseMs`, `seatStaggerMs`) and `SCENE_LAYOUT.floorLinePct` |
| `config/ui_text.ts` | Header button text and `ABOUT_TEXT` |
| `tests/unit/temple/polish.test.ts` | Sprite runs and SVG, hex robe shading, sound transitions |
| `tests/e2e/temple.spec.ts` | Plus: the About modal (opens, closes with Escape), sound off by default and remembered, the 404 page and its link back |

### Notes
- **No audio files and no new dependencies.** Every sound is synthesized from the notes in config.
- **The AudioContext** is created on the first sound. That always follows a click or key press, which browsers require before audio can play.
- **Generated images are static.** They're prerendered at build time, and the link-preview text uses `next/og`'s built-in font. The pixel font would need its font file bundled, which can wait.
- **`SITE_URL` is still `http://localhost:3000`** (a TODO in `config/site_metadata.ts`). The link-preview URL, robots.txt and sitemap.xml all use it, so set the real domain before launch (Phase 6).
- **The error pages** receive `error: unknown` and `retry()`, which is the Next 16 API, not the older `reset`.
- **Fallback sprite size (fixed 2026-11-30):** every `PixelSprite` carries a built-in `width` attribute of `SPRITE_FALLBACK_SCALE` (4) screen pixels per art pixel. CSS classes normally override it.
  - Without it, a sprite whose size classes were missing filled its whole container. A dev server still serving its pre-Phase-5 stylesheet drew the pillar sprite across the scene as large gold and gray rectangles.
  - If the scene ever looks wrong after an update, restart `yarn dev` and hard-refresh the browser.

## Verifying
```bash
yarn test && yarn test:e2e
yarn build && yarn start   # then open /opengraph-image, /icon/large, /apple-icon, /manifest.webmanifest, /robots.txt, /sitemap.xml, /anything-missing
```
To hear the sounds, turn **Sound: On** in the header and ask a question.
