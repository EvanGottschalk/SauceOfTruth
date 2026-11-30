// Placeholder pixel-art sprites for the Temple, drawn as character grids and rendered as SVG
// rectangles by components/ui/PixelSprite.tsx. All original art. Phase 5 may replace these.
//
// How to read a grid: each string is one row of pixels and each character is one pixel.
// '.' is transparent. Every other character is looked up in the sprite's palette.
import { THEME_COLORS } from './ui_config';

export type SpritePalette = Readonly<Record<string, string>>;

export interface SpriteLayer {
  rows: readonly string[];
  dx?: number; // Offset from the sprite's left edge, in pixels
  dy?: number; // Offset from the sprite's top edge, in pixels
}

export const TRANSPARENT_PIXEL = '.';

// Shared pixel colors.
const OUTLINE = '#05040a';
const SKIN = '#e2b48c';
const EYES = '#1a1020';
const BEARD = '#e8e2d4';
const WOOD = '#7a5532';
const GEM_CORE = '#ffffff';
const ZOT_ROBE = '#4b2a7a'; // Zot's deep violet robe
const ROBE_SHADE_MIX = 60; // % of the robe color kept in its shadow pixels (the rest is black)

const shade = (color: string) => `color-mix(in srgb, ${color} ${ROBE_SHADE_MIX}%, #000)`;

// ── Wizards and Zot ──────────────────────────────────────────────────────────────────────
// Canvas: 15 × 21. The body sits 3 pixels down, leaving room above for Zot's raised staff.
export const FIGURE_SIZE = { width: 15, height: 21 } as const;
const BODY_TOP = 3;

const WIZARD_BODY = [
  '......DD......',
  '.....DHHD.....',
  '.....DHHHD....',
  '....DHHHHD....',
  '....DHHHHHD...',
  '...DhhhhhhhD..',
  '.DDDDDDDDDDDD.',
  '...DSSSSSSD...',
  '...DSESSESD...',
  '...DSSSSSSD...',
  '..DRBBBBBBRD..',
  '.DRRBBBBBBRRD.',
  '.DRRRBBBBRRRD.',
  '.DRrRRBBRRrRD.',
  '.DRrRRRRRRrRD.',
  '.DRrRRRRRRrRD.',
  '.DRRRRRRRRRRD.',
  '.DDDDDDDDDDDD.',
] as const;

// Zot: the same build, with stars on his hat and robe, sideburns and a longer beard.
const ZOT_BODY = [
  '......DD......',
  '.....DHHD.....',
  '.....DH*HD....',
  '....DHHHHD....',
  '....DHHH*HD...',
  '...DhhhhhhhD..',
  '.DDDDDDDDDDDD.',
  '...DSSSSSSD...',
  '...DSESSESD...',
  '...DBSSSSBD...',
  '..DRBBBBBBRD..',
  '.DRRBBBBBBRRD.',
  '.DR*RBBBBR*RD.',
  '.DRrRRBBRRrRD.',
  '.DRrR*BBRRrRD.',
  '.DRrRRRR*RrRD.',
  '.DRRRRRRRRRRD.',
  '.DDDDDDDDDDDD.',
] as const;

const STAFF = ['.G.', 'GgG', '.G.', ...Array.from({ length: 15 }, () => '.W.')] as const;
const HAND = ['S'] as const;
const STAFF_X = 11;
const HAND_X = 12;

// Staff held at rest (wizards, and Zot while idle or pondering).
export const FIGURE_LAYERS_STAFF_DOWN: readonly SpriteLayer[] = [
  { rows: STAFF, dx: STAFF_X, dy: BODY_TOP },
  { rows: HAND, dx: HAND_X, dy: BODY_TOP + 11 },
];

// Staff raised (Zot while he speaks).
export const FIGURE_LAYERS_STAFF_UP: readonly SpriteLayer[] = [
  { rows: STAFF, dx: STAFF_X, dy: 0 },
  { rows: HAND, dx: HAND_X, dy: 8 },
];

export const WIZARD_BODY_LAYER: SpriteLayer = { rows: WIZARD_BODY, dy: BODY_TOP };
export const ZOT_BODY_LAYER: SpriteLayer = { rows: ZOT_BODY, dy: BODY_TOP };

// A council wizard wears its provider's color (config/oracles.ts), and its staff gem glows in it.
export const wizardPalette = (color: string): SpritePalette => ({
  D: OUTLINE,
  H: color,
  h: THEME_COLORS.gold,
  S: SKIN,
  E: EYES,
  B: BEARD,
  R: color,
  r: shade(color),
  W: WOOD,
  G: color,
  g: GEM_CORE,
});

export const ZOT_PALETTE: SpritePalette = {
  ...wizardPalette(ZOT_ROBE),
  '*': THEME_COLORS.gold,
  G: THEME_COLORS.torchGlow,
};

// ── The altar Zot stands behind ──────────────────────────────────────────────────────────
export const ALTAR_SIZE = { width: 20, height: 7 } as const;
export const ALTAR_LAYERS: readonly SpriteLayer[] = [
  {
    rows: [
      'DDDDDDDDDDDDDDDDDDDD',
      'DggggggggggggggggggD',
      'DLLLLLLLLLLLLLLLLLLD',
      '.DssssssssssssssssD.',
      '.DssssLLssssLLssssD.',
      '.DssssssssssssssssD.',
      '.DDDDDDDDDDDDDDDDDD.',
    ],
  },
];
export const ALTAR_PALETTE: SpritePalette = {
  D: OUTLINE,
  g: THEME_COLORS.gold,
  L: THEME_COLORS.stoneLight,
  s: THEME_COLORS.stone,
};

// ── Wall torches (the flame layer flickers) ─────────────────────────────────────────────
export const TORCH_SIZE = { width: 5, height: 13 } as const;
export const TORCH_FLAME_LAYER: SpriteLayer = {
  rows: ['..Y..', '.YOY.', '.OYO.', 'OOYOO', '.OOO.'],
};
export const TORCH_STICK_LAYER: SpriteLayer = {
  rows: ['DwwwD', ...Array.from({ length: 7 }, () => '.DwD.')],
  dy: 5,
};
export const TORCH_PALETTE: SpritePalette = {
  D: OUTLINE,
  w: WOOD,
  Y: THEME_COLORS.torchGlow,
  O: THEME_COLORS.torch,
};
