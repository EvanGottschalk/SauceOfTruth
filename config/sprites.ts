// The Temple's pixel art: original sprites drawn as character grids. They're rendered as SVG
// rectangles in the page (components/ui/PixelSprite.tsx) and in the generated icons and
// link-preview image (lib/sprites/svg.ts).
//
// How to read a grid: each string is one row of pixels and each character is one pixel.
// '.' is transparent. Every other character is looked up in the sprite's palette.
// Palette colors are plain hex, so the same art works in browsers and in image generation.
import { THEME_COLORS } from './ui_config';

export type SpritePalette = Readonly<Record<string, string>>;

export interface SpriteLayer {
  rows: readonly string[];
  dx?: number; // Offset from the sprite's left edge, in pixels
  dy?: number; // Offset from the sprite's top edge, in pixels
}

export const TRANSPARENT_PIXEL = '.';

// Built-in size of a sprite on the page, in screen pixels per art pixel. CSS classes normally set
// the real size; this only applies if they're missing, so a sprite can never stretch to fill
// its container.
export const SPRITE_FALLBACK_SCALE = 4;

// Shared pixel colors.
const OUTLINE = '#05040a';
const SKIN = '#e2b48c';
const EYES = '#1a1020';
const BEARD = '#e8e2d4';
const WOOD = '#7a5532';
const GEM_CORE = '#ffffff';
const ZOT_ROBE = '#4b2a7a'; // Zot's deep violet robe
const ROBE_SHADE_KEEP = 0.6; // Share of the robe color kept in its shadow pixels (the rest is black)

// Darkens a #rrggbb color toward black (robe shadows).
function shade(hex: string, keep = ROBE_SHADE_KEEP): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((n >> shift) & 0xff) * keep)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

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

// The staff is split so its gem can twinkle on its own.
const STAFF_GEM = ['.G.', 'GgG', '.G.'] as const;
const STAFF_POLE = Array.from({ length: 15 }, () => '.W.');
const HAND = ['S'] as const;
const STAFF_X = 11;
const HAND_X = 12;
const GEM_ROWS = STAFF_GEM.length;

export interface FigurePose {
  gem: SpriteLayer; // Animated separately (twinkle)
  staff: readonly SpriteLayer[]; // Pole and hand
}

// Staff at rest (wizards, and Zot while idle or listening) and raised (Zot while he speaks).
export const FIGURE_POSES: Record<'down' | 'up', FigurePose> = {
  down: {
    gem: { rows: STAFF_GEM, dx: STAFF_X, dy: BODY_TOP },
    staff: [
      { rows: STAFF_POLE, dx: STAFF_X, dy: BODY_TOP + GEM_ROWS },
      { rows: HAND, dx: HAND_X, dy: BODY_TOP + 11 },
    ],
  },
  up: {
    gem: { rows: STAFF_GEM, dx: STAFF_X, dy: 0 },
    staff: [
      { rows: STAFF_POLE, dx: STAFF_X, dy: GEM_ROWS },
      { rows: HAND, dx: HAND_X, dy: 8 },
    ],
  },
};

export const WIZARD_BODY_LAYER: SpriteLayer = { rows: WIZARD_BODY, dy: BODY_TOP };
export const ZOT_BODY_LAYER: SpriteLayer = { rows: ZOT_BODY, dy: BODY_TOP };

// A council wizard wears its provider's color (config/oracles.ts), and its staff gem glows in it.
// `color` must be #rrggbb.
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

// Zot with his staff at rest, as one layer list (icons and the link-preview image).
export const ZOT_STILL_LAYERS: readonly SpriteLayer[] = [
  ZOT_BODY_LAYER,
  ...FIGURE_POSES.down.staff,
  FIGURE_POSES.down.gem,
];

// Zot's head and hat only (app icons, where the full figure would be too small to read).
const PORTRAIT_ROWS = 11; // Down to the top of his beard and shoulders
export const ZOT_PORTRAIT = {
  width: 14,
  height: PORTRAIT_ROWS,
  layers: [{ rows: ZOT_BODY.slice(0, PORTRAIT_ROWS) }] as readonly SpriteLayer[],
} as const;

// A council wizard at rest, as one layer list (the link-preview image).
export const WIZARD_STILL_LAYERS: readonly SpriteLayer[] = [
  WIZARD_BODY_LAYER,
  ...FIGURE_POSES.down.staff,
  FIGURE_POSES.down.gem,
];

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

// ── Stone pillars at the edges of the temple (desktop) ──────────────────────────────────
const PILLAR_SHAFT_ROWS = 36;
const PILLAR_JOINT_EVERY = 9; // A mortar line every N rows of the shaft
export const PILLAR_SIZE = { width: 10, height: 43 } as const;
export const PILLAR_LAYERS: readonly SpriteLayer[] = [
  {
    rows: [
      'DDDDDDDDDD',
      'DLLLLLLLLD',
      'DggggggggD',
      '.DLLLLLLD.',
      ...Array.from({ length: PILLAR_SHAFT_ROWS }, (_, i) =>
        i % PILLAR_JOINT_EVERY === PILLAR_JOINT_EVERY - 1 ? '.DddddddD.' : '.DLsssssD.',
      ),
      '.DLLLLLLD.',
      'DggggggggD',
      'DDDDDDDDDD',
    ],
  },
];
export const PILLAR_PALETTE: SpritePalette = {
  D: OUTLINE,
  L: THEME_COLORS.stoneLight,
  s: THEME_COLORS.stone,
  d: THEME_COLORS.floor,
  g: THEME_COLORS.gold,
};
