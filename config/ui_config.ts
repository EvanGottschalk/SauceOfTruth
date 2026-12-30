// Visual theme for the Temple UI.
// Every color is exposed to CSS as a custom property by app/layout.tsx (via THEME_CSS_VARIABLES),
// and mapped to Tailwind color utilities in app/globals.css (e.g. `bg-temple-bg`, `text-temple-text`).
// To add a color: add it to THEME_COLORS, then add a matching `--color-*` line in globals.css @theme.
import { SAUCE_EFFECTS, SAUCE_MOTION } from './sauce';

export const THEME_COLORS = {
  bg: '#0b0a12', // Deep cave darkness behind everything (page background)
  caveWall: '#1a1626', // Upper cave wall behind the council (scene background)
  floor: '#141120', // Temple floor at the bottom of the scene
  stone: '#1d1a2b', // Temple stone surfaces (panels, dialogue box fill)
  stoneLight: '#2c2840', // Raised stone (borders, hover states)
  torch: '#f4a340', // Torch flame orange (primary accent, buttons)
  torchGlow: '#ffcf70', // Bright flame highlight (focus rings, glows)
  gold: '#e8c15a', // Inscription gold (headings, dialogue frame trim)
  text: '#efe6d2', // Parchment white (body text)
  textDim: '#a79f8f', // Faded parchment (secondary text)
  yes: '#5fbf6a', // Consensus meter: "Yes" / most popular answer
  no: '#d0574e', // Consensus meter: "No" / alternative answers
  mixed: '#c9a64a', // Consensus meter: mixed answers (yes/no questions only)
  divided: '#8a7fc0', // Consensus meter: tied answer groups (a divided council)
} as const;

// Next.js's on-screen dev indicator (the "N" badge, bottom-left, `next dev` only), read by
// next.config.ts. Off: on phone-sized screens its "Cache disabled" badge covered the dialogue
// box's buttons. Compile and runtime errors still show when it's off.
export const SHOW_NEXT_DEV_INDICATOR = false;

// Motion timings. Every animation is switched off under `prefers-reduced-motion` (globals.css).
export const MOTION = {
  flickerMs: 1_400, // One torch flicker cycle
  ponderMs: 1_100, // One "pondering" bob of a waiting wizard
  shakeMs: 500, // The cauldron rattling on an error (plays twice)
  caretMs: 900, // Typewriter caret blink
  typewriterCharMs: 22, // Delay per character when the Sauce's verdict types out
  twinkleMs: 2_400, // One twinkle cycle of a staff gem
  seatStaggerMs: 170, // Animation offset between neighboring wizards
  // A sage's head bob (on hover, click, keyboard focus, and passively: SAGE_PASSIVE_BOB): the
  // head drops for the first half, then comes back up. Plays once each time.
  sageNodMs: 400,
} as const;

// Passive head bobs: each sage bobs on its own, at random. After each bob (or on page load), a
// sage waits a random time between minDelayMs and maxDelayMs before its next one, picked
// separately every time, so the sages never bob in step or on a fixed rhythm.
export const SAGE_PASSIVE_BOB = {
  enabled: true, // false: sages only bob on hover, click or keyboard focus
  minDelayMs: 6_000, // Shortest wait between one sage's passive bobs
  maxDelayMs: 12_000, // Longest wait between one sage's passive bobs
  // After a user makes any sage bob (hover, click or keyboard focus), all the sages skip passive
  // bobs for this long, so the user's bob isn't mixed in with random ones. 0: no pause.
  pauseAfterUserBobMs: 2_000,
} as const;

// Pixel sizes used by the CSS effects in globals.css.
export const EFFECT_SIZES = {
  frameBorderPx: 4, // Outer stone border of framed panels (dialogue box, answer panel)
  frameTrimPx: 2, // Gold inner trim of framed panels
  glowPx: 6, // Glow radius around a wizard that has spoken
  ponderLiftPx: 3, // How far a pondering wizard bobs up
  shakePx: 3, // How far the cauldron rattles on an error
  // How far a sage's head drops in its head bob, in the sprite's own pixels (not screen pixels),
  // so it stays pixel-aligned at every size. Which rows are the head: `headRows` in WIZARD_ART.
  sageNodDropPixels: 1,
} as const;

// Space between a dialog's gold trim and its content (components/ui/Drawer.tsx).
export const DIALOG_PADDING_PX = 20;

// The "X" close button in the top-right corner of a dialog (About the Temple).
// Spacing is measured from the dialog's inner edge, just inside its stone border, to the X itself.
export const DIALOG_CLOSE_ICON = {
  sizePx: 12, // Width and height of the X
  topPx: 16, // Space between the top edge and the X
  rightPx: 24, // Space between the right edge and the X
  hitPaddingPx: 10, // Invisible clickable area around the X, so it's easy to tap
  titleGapPx: 12, // Minimum space between the title and the X
} as const;

// The site logo: the golden cauldron of the browser-tab icon (CAULDRON_ICON in config/sprites.ts).
// The art is 32 pixels wide, so multiples of 32 keep every pixel the same size.
export const SITE_LOGO = {
  // Pinned to the top-left corner of the page, linking home (components/temple/SiteLogo.tsx)
  corner: {
    sizePx: { base: 30, sm: 38 }, // Width on phones, then from 640px up
    offsetPx: { base: 8, sm: 12 }, // Space from the top and left edges (matches the right corner)
    titleGapPx: 16, // Space kept between the logo and the title on mid-width screens
  },
  // On both sides of the title of About the Temple
  about: {
    sizePx: 32,
    gapPx: { base: 6, sm: 12 }, // Space between the title text and each logo: phones, then 640px up
  },
} as const;

// The page title at the top ("The Sauce of Truth"), in components/temple/TempleHeader.tsx.
// Screen sizes: base = phones, sm = 640px+, md = 768px+, lg = 1024px+.
export const PAGE_TITLE = {
  // Space from the top of the page to the title. Everything below the title moves with it.
  // Below lg the title sits beneath the logo and the corner buttons, so values much smaller than
  // the default there let them overlap. From lg up the title sits beside them, so it can go
  // right up to the top.
  spaceAbovePx: { base: 64, md: 72, lg: 14 },
  // Extra space above while logged in, below lg only: the corner gains a second row of buttons
  // (Past Prophecies) there.
  loggedInExtraSpacePx: 64,
  spaceBelowPx: 4, // Space between the title and the tagline
  fontSizePx: { base: 18, sm: 24 },
  font: 'display', // 'display' (chunky 8-bit, Press Start 2P) or 'body' (readable, Pixelify Sans)
  color: THEME_COLORS.gold, // Any CSS color, e.g. THEME_COLORS.torch or '#ffffff'
  lineHeight: 1.625, // A multiple of the font size
  letterSpacingPx: 0, // Extra space between letters (negative tightens them)
  fontWeight: 400, // Press Start 2P has only 400; Pixelify Sans has 400 to 700
  textShadow: 'none', // Any CSS text-shadow, e.g. '0 0 8px #f4a340' for a torchlit glow
  uppercase: false, // Show the title in capital letters
} as const satisfies {
  spaceAbovePx: { base: number; md: number; lg: number };
  loggedInExtraSpacePx: number;
  spaceBelowPx: number;
  fontSizePx: { base: number; sm: number };
  font: 'display' | 'body';
  color: string;
  lineHeight: number;
  letterSpacingPx: number;
  fontWeight: number;
  textShadow: string;
  uppercase: boolean;
};

// The dialogue box below the scene, where the question is asked (components/zot/DialogueBox.tsx).
export const DIALOGUE_BOX = {
  // Space between the box's last row (the "Ask the Council" button, or whatever replaces it once
  // the council answers) and the box's bottom edge. Measured from just inside the stone border,
  // so the gold line sits within this space. Phones, then from 768px up.
  spaceBelowPx: { base: 16, md: 18 },
} as const satisfies {
  spaceBelowPx: { base: number; md: number };
};

// Empty space at the very bottom of the page, below its last element (the dialogue box, or the
// answer panel once there's an answer), in components/temple/Temple.tsx. 0 = the page ends right
// at the bottom gold line, so it doesn't scroll when everything fits. Phones, then from 768px up.
export const PAGE_BOTTOM_SPACE_PX = { base: 0, md: 0 } as const satisfies {
  base: number;
  md: number;
};

// Which version of each sprite to draw (config/sprites.ts).
// Wizards:
//  - 'classic': the original art and size
//  - 'detailed' (added 2026-12-05): redrawn larger, in the cauldron's style
//  - 'shaded' (added 2026-12-07): the original art pixel for pixel, shaded in the cauldron's
//    style and drawn at the cauldron's pixel size
// Cauldron:
//  - 'classic': the original size
//  - 'detailed': the same art, slightly smaller, so its pixels match the 'detailed' and
//    'shaded' wizards
export type WizardVersion = 'classic' | 'detailed' | 'shaded';
export type CauldronVersion = 'classic' | 'detailed';
export const SPRITE_VERSIONS: { wizards: WizardVersion; cauldron: CauldronVersion } = {
  wizards: 'shaded',
  cauldron: 'detailed',
};

// Desktop scene geometry (md breakpoint and up), for each version of the wizards. Taller
// wizards get a taller scene or a lower arc, keeping the back row's hats inside the scene.
// On mobile the council is a grid of three across instead, with the last row centered.
//  - aspectRatio: width / height of the desktop scene
//  - centerpieceBottomPct: where the cauldron's base sits, from the top of the scene
//  - floorLinePct: where the back wall meets the floor, from the top (pillars stand on it)
//  - councilArc: wizards are spaced evenly from startDeg to endDeg (180 = far left, 0 = far
//    right) on an ellipse around the cauldron. Positions mark each wizard's feet.
const COUNCIL_ARC = { centerXPct: 50, centerYPct: 90, radiusXPct: 42, startDeg: 165, endDeg: 15 };
const SCENE_LAYOUTS = {
  classic: {
    aspectRatio: '16 / 8',
    centerpieceBottomPct: 84,
    floorLinePct: 72,
    councilArc: { ...COUNCIL_ARC, radiusYPct: 64 },
  },
  detailed: {
    aspectRatio: '16 / 9',
    centerpieceBottomPct: 84,
    floorLinePct: 72,
    councilArc: { ...COUNCIL_ARC, radiusYPct: 50 },
  },
  shaded: {
    aspectRatio: '16 / 7',
    centerpieceBottomPct: 80,
    floorLinePct: 100,
    councilArc: { ...COUNCIL_ARC, radiusYPct: 58 },
  },
} as const satisfies Record<WizardVersion, unknown>;
export const SCENE_LAYOUT = SCENE_LAYOUTS[SPRITE_VERSIONS.wizards];

// Settings for each sage, keyed by its oracle id (config/oracles.ts), in seat order from left to
// right. Used by components/council/Wizard.tsx.
//  - xOffsetPx / yOffsetPx: nudges the sage by this many pixels, after the council arc above has
//    placed it. Positive x moves right, positive y moves down. Desktop scene only (768px and up);
//    on phones the sages sit in a grid.
export interface SageSettings {
  xOffsetPx: number;
  yOffsetPx: number;
}
export const SAGES = {
  gemini: { xOffsetPx: 0, yOffsetPx: 0 },
  claude: { xOffsetPx: 12, yOffsetPx: 0 },
  chatgpt: { xOffsetPx: 4, yOffsetPx: 0 },
  grok: { xOffsetPx: 0, yOffsetPx: 0 },
  deepseek: { xOffsetPx: -4, yOffsetPx: 0 },
  perplexity: { xOffsetPx: -12, yOffsetPx: 0 },
  copilot: { xOffsetPx: 0, yOffsetPx: 0 },
} as const satisfies Record<string, SageSettings>;
// The speech bubble a sage shows when it's clicked (components/council/SageBubble.tsx). What
// each sage says is SAGE_INTRO_TEXT in config/ui_text.ts. The bubble opens above the sage if it
// fits, else below it, else beside it (toward the middle of the scene), and stays inside the
// scene.
export const SAGE_BUBBLE = {
  maxWidthPx: 320, // Narrower on small screens, to fit the scene
  edgeMarginPx: 8, // Minimum space between the bubble and the scene's edges
  gapPx: 2, // Space between the tip of the bubble's tail and the sage
  paddingPx: 14, // Space between the bubble's gold trim and its text
  nameColor: THEME_COLORS.gold, // The sage's name at the top of the bubble
  textColor: THEME_COLORS.text,
  fontSizePx: 16, // The sage's words (the name uses the small display font)
  lineHeight: 1.35,
  zIndex: 200, // Keeps the open bubble in front of every sage
  closeIcon: {
    sizePx: 8, // Width and height of the bubble's "X"
    insetPx: 10, // Space from the bubble's top and right edges to the X
    hitPaddingPx: 8, // Invisible clickable area around the X, so it's easy to tap
  },
} as const;

// A sage missing from SAGES (e.g. a new oracle) gets these
export const DEFAULT_SAGE_SETTINGS: SageSettings = { xOffsetPx: 0, yOffsetPx: 0 };

// Optional scenery in the temple scene. Set to true to show it.
//  - torches: the two wall torches, and the pools of torchlight they cast on the cave wall
//  - pillars: the stone pillars at the scene's left and right edges (desktop only)
export const SCENE_DECOR = {
  torches: false,
  pillars: false,
} as const satisfies Record<string, boolean>;

// Matches the user's OS-level "reduce motion" setting (hooks/useReducedMotion.ts).
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// "Past Prophecies": questions and verdicts saved in this browser's localStorage only.
export const HISTORY_CONFIG = {
  storageKey: 'sot:prophecies:v1', // Bump the version if the saved shape changes
  maxEntries: 20, // Oldest entries are dropped past this
  dateFormat: { dateStyle: 'medium', timeStyle: 'short' }, // Intl.DateTimeFormat options
} as const satisfies {
  storageKey: string;
  maxEntries: number;
  dateFormat: Intl.DateTimeFormatOptions;
};

// DOM ids the Temple uses to jump between elements (a wizard click opens and focuses its entry).
export const DOM_IDS = {
  councilEntry: (oracleId: string) => `council-entry-${oracleId}`,
} as const;

// CSS custom properties applied to <html> in app/layout.tsx. Keys must match the var() names in globals.css.
export const THEME_CSS_VARIABLES = {
  '--temple-bg': THEME_COLORS.bg,
  '--temple-cave-wall': THEME_COLORS.caveWall,
  '--temple-floor': THEME_COLORS.floor,
  '--temple-stone': THEME_COLORS.stone,
  '--temple-stone-light': THEME_COLORS.stoneLight,
  '--temple-torch': THEME_COLORS.torch,
  '--temple-torch-glow': THEME_COLORS.torchGlow,
  '--temple-gold': THEME_COLORS.gold,
  '--temple-text': THEME_COLORS.text,
  '--temple-text-dim': THEME_COLORS.textDim,
  '--temple-yes': THEME_COLORS.yes,
  '--temple-no': THEME_COLORS.no,
  '--temple-mixed': THEME_COLORS.mixed,
  '--temple-divided': THEME_COLORS.divided,
  '--temple-flicker-duration': `${MOTION.flickerMs}ms`,
  '--temple-ponder-duration': `${MOTION.ponderMs}ms`,
  '--temple-shake-duration': `${MOTION.shakeMs}ms`,
  '--temple-caret-duration': `${MOTION.caretMs}ms`,
  '--temple-twinkle-duration': `${MOTION.twinkleMs}ms`,
  '--sauce-fire-duration': `${SAUCE_MOTION.fireMs}ms`,
  '--sauce-shimmer-duration': `${SAUCE_MOTION.shimmerMs}ms`,
  '--sauce-bubble-duration': `${SAUCE_MOTION.bubbleMs}ms`,
  '--sauce-boil-duration': `${SAUCE_MOTION.boilMs}ms`,
  '--sauce-steam-duration': `${SAUCE_MOTION.steamMs}ms`,
  '--sauce-color-duration': `${SAUCE_MOTION.colorChangeMs}ms`,
  '--sauce-steam-rise': `${SAUCE_EFFECTS.steamRisePx}px`,
  '--temple-frame-border': `${EFFECT_SIZES.frameBorderPx}px`,
  '--temple-frame-trim': `${EFFECT_SIZES.frameTrimPx}px`,
  '--temple-glow-radius': `${EFFECT_SIZES.glowPx}px`,
  '--temple-ponder-lift': `${EFFECT_SIZES.ponderLiftPx}px`,
  '--temple-shake-distance': `${EFFECT_SIZES.shakePx}px`,
  '--sage-nod-duration': `${MOTION.sageNodMs}ms`,
  '--temple-scene-aspect': SCENE_LAYOUT.aspectRatio,
  '--temple-centerpiece-y': `${SCENE_LAYOUT.centerpieceBottomPct}%`,
  '--temple-floor-top': `${SCENE_LAYOUT.floorLinePct}%`,
  '--temple-floor-bottom': `${100 - SCENE_LAYOUT.floorLinePct}%`,
} as const;
