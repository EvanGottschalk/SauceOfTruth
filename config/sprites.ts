// The Temple's pixel art: original sprites drawn as character grids. They're rendered as SVG
// rectangles in the page (components/ui/PixelSprite.tsx) and in the generated icons and
// link-preview image (lib/sprites/svg.ts).
//
// How to read a grid: each string is one row of pixels and each character is one pixel.
// '.' is transparent. Every other character is looked up in the sprite's palette.
// Palette colors are plain hex, so the same art works in browsers and in image generation.
import { SAUCE_SHADES, type SauceShade } from './sauce';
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
const WOOD_DARK = '#5a3d22';
const GEM_CORE = '#ffffff';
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

// ── Council wizards ──────────────────────────────────────────────────────────────────────
// Canvas: 15 × 21. The body sits 3 pixels down, leaving headroom above the hat.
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

// A wizard holding its staff at rest.
export const WIZARD_POSE: FigurePose = {
  gem: { rows: STAFF_GEM, dx: STAFF_X, dy: BODY_TOP },
  staff: [
    { rows: STAFF_POLE, dx: STAFF_X, dy: BODY_TOP + GEM_ROWS },
    { rows: HAND, dx: HAND_X, dy: BODY_TOP + 11 },
  ],
};

export const WIZARD_BODY_LAYER: SpriteLayer = { rows: WIZARD_BODY, dy: BODY_TOP };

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

// A council wizard at rest, as one layer list (the link-preview image).
export const WIZARD_STILL_LAYERS: readonly SpriteLayer[] = [
  WIZARD_BODY_LAYER,
  ...WIZARD_POSE.staff,
  WIZARD_POSE.gem,
];

// ── The cauldron of sauce (the centerpiece) ──────────────────────────────────────────────
// Canvas: 32 × 32. Top to bottom: room for steam, the cauldron's mouth full of sauce, its iron
// belly, legs, and the fire on its logs. The fire is drawn first, so the belly hides its middle
// and the flames lick up around the sides.
export const CAULDRON_SIZE = { width: 32, height: 32 } as const;
const STEAM_ROOM = 6; // Empty rows above the rim where steam rises
const SURFACE_Y = STEAM_ROOM + 4; // The row the bubbles sit on
const FIRE_Y = 24;
const LOGS_Y = 30;

export const CAULDRON_POT_LAYER: SpriteLayer = {
  dy: STEAM_ROOM,
  rows: [
    // The mouth: the rim's back edge, the sauce, and the rim's front lip
    '.....DDDDDDDDDDDDDDDDDDDDDD.....',
    '...DDrrrrrrrrrrrrrrrrrrrrrrDD...',
    '..DrrDkkkkkkkkkkkkkkkkkkkkDrrD..',
    '.DrrDkLLLLLLLLLLLLLLLLLLLLkDrrD.',
    '.DrrDLLLLLLLLLLLLLLLLLLLLLLDrrD.',
    '.DRrrDDLLLLLLLLLLLLLLLLLLDDrrxD.',
    '.DRRRRRDDDDDDDDDDDDDDDDDDRRRRxD.',
    '.DRRRRRRRRRRRRRRRRRRRRRRRRRRRxD.',
    '..DDDDDDDDDDDDDDDDDDDDDDDDDDDD..',
    // The iron belly, with a brass band and the fire's glow underneath
    '..DIIIIIIIIIIIIIIIIIIIIIIIxxxD..',
    '.DIiIIIIIIIIIIIIIIIIIIIIIIIxxxD.',
    'DhhghhhhhhhhhhhgghhhhhhhhhhhghhD',
    'DIiIIIIIIIIIIIIIIIIIIIIIIIIIxxxD',
    'DIiiIIIIIIIIIIIIIIIIIIIIIIIIxxxD',
    'DIiiIIIIIIIIIIIIIIIIIIIIIIIIxxxD',
    '.DIiiIIIIIIIIIIIIIIIIIIIIIIxxxD.',
    '.DIiIIIIIIIIIIIIIIIIIIIIIIIxxxD.',
    '..DIiIIIIIIIIIIIIIIIIIIIIIxxxD..',
    '...DxxeeeeeeeeeeeeeeeeeeeexxD...',
    '.....DeeeeeeeeeeeeeeeeeeeeD.....',
    '........DDDDDDDDDDDDDDDD........',
    // Legs
    '.....DxxD..............DxxD.....',
    '.....DxxD..............DxxD.....',
    '....DDDDDD............DDDDDD....',
  ],
};

export const CAULDRON_LOGS_LAYER: SpriteLayer = {
  dy: LOGS_Y,
  rows: ['...nnNnnnnnNnnnnnnNnnnnnNnnnn...', '..DDDDDDDDDDDDDDDDDDDDDDDDDDDD..'],
};

// Three frames of fire, shown one after another.
export const CAULDRON_FIRE_FRAMES: readonly SpriteLayer[] = [
  [
    '.Y..........................Y...',
    '.OY........................YO...',
    'YOEY.O..................O.YEOY..',
    'OEEOYOY..Y...Y...Y...Y.YOYOEEO..',
    '.OEEOOOYYOY.YOY.YOY.YOYOOOEEO...',
    '..OEEEOOOYOOYEYOOEYOYOOOEEEO....',
  ],
  [
    '..Y........................Y....',
    '.YO.........................YO..',
    '.OEOY..................Y.OYEO...',
    'YOEEOO.Y...Y...Y...Y..YOOOEEOY..',
    '.OEEOOYOYYOY.YOYYOY.YOYOOEEEO...',
    '..OEEEOOOYOEYOOYEOOYOYOOEEEO....',
  ],
  [
    'Y............................Y..',
    'OY..........................YO..',
    'OEO.Y..................Y...OEO..',
    '.OEEOOY..Y...Y...Y...Y..YOOEEO..',
    '..OEEOOYOYYOYYOY.YOYOYOYOOEEO...',
    '..OEEEOOYOOYOEYOOYEOYOOOEEEO....',
  ],
].map((rows) => ({ rows, dy: FIRE_Y }));

// Two frames of glints moving on the sauce's surface.
export const CAULDRON_SHIMMER_FRAMES: readonly SpriteLayer[] = [
  { rows: ['ll.........ll'], dx: 9, dy: SURFACE_Y },
  { rows: ['ll.....ll'], dx: 12, dy: SURFACE_Y + 1 },
];

// Each bubble has three frames: it rises, swells, then pops.
const BUBBLE_X = [8, 15, 21];
const BUBBLE_SMALL = ['.l'];
const BUBBLE_BIG = ['.bb.', 'bwLb', '.bb.'];
const BUBBLE_POP = ['w..w', '.ww.'];
export const CAULDRON_BUBBLES: readonly (readonly SpriteLayer[])[] = BUBBLE_X.map((dx) => [
  { rows: BUBBLE_SMALL, dx, dy: SURFACE_Y },
  { rows: BUBBLE_BIG, dx, dy: SURFACE_Y - BUBBLE_BIG.length + 1 },
  { rows: BUBBLE_POP, dx, dy: SURFACE_Y - BUBBLE_POP.length },
]);

// Wisps of steam that rise from the sauce and fade.
export const CAULDRON_STEAM: readonly SpriteLayer[] = [
  { rows: ['.s', 's.', 's.', '.s'], dx: 10, dy: 1 },
  { rows: ['s.', '.s', '.s', 's.'], dx: 16, dy: 0 },
  { rows: ['.s', 's.', 's.', '.s'], dx: 21, dy: 1 },
];

// The cauldron's colors. The sauce's five colors come from its current shade (config/sauce.ts).
export const cauldronPalette = (sauce: SauceShade): SpritePalette => ({
  D: OUTLINE,
  r: '#4a4458', // Rim
  R: '#6a6380', // Rim, lit
  I: '#2d2a3a', // Iron
  i: '#4a4560', // Iron, lit
  x: '#1b1824', // Iron, in shadow
  e: '#5a2e1c', // Iron, warmed by the fire beneath
  h: '#5c4a2a', // Brass band
  g: THEME_COLORS.gold, // Brass rivets
  n: WOOD_DARK,
  N: WOOD,
  Y: THEME_COLORS.torchGlow,
  O: THEME_COLORS.torch,
  E: '#c2410c', // Deep red embers in the flames
  s: '#d8d2e6', // Steam
  k: sauce.deep,
  L: sauce.surface,
  l: sauce.shine,
  b: sauce.bubble,
  w: sauce.foam,
});

// The cauldron of golden sauce holding still, as one layer list (icons, link preview, the
// 404 and error pages).
export const CAULDRON_STILL_LAYERS: readonly SpriteLayer[] = [
  CAULDRON_FIRE_FRAMES[0]!,
  CAULDRON_LOGS_LAYER,
  CAULDRON_POT_LAYER,
  CAULDRON_SHIMMER_FRAMES[0]!,
  CAULDRON_BUBBLES[1]![1]!,
];
export const GOLDEN_CAULDRON_PALETTE = cauldronPalette(SAUCE_SHADES.gold);

// The cauldron without its steam room, for square app icons.
export const CAULDRON_ICON = {
  width: CAULDRON_SIZE.width,
  height: CAULDRON_SIZE.height - STEAM_ROOM + 1,
  layers: CAULDRON_STILL_LAYERS.map((l) => ({ ...l, dy: (l.dy ?? 0) - STEAM_ROOM + 1 })),
} as const;

// ── The sound toggle's icon (header) ─────────────────────────────────────────────────────
// A speaker with sound waves. While sound is off, a slash is drawn across it.
// 'T' uses the button's text color (currentColor), so it turns gold on hover like the text.
export const SPEAKER_SIZE = { width: 12, height: 10 } as const;
export const SPEAKER_LAYER: SpriteLayer = {
  rows: [
    '....T.......',
    '...TT...T...',
    'TTTTT....T..',
    'TTTTT..T..T.',
    'TTTTT...T.T.',
    'TTTTT...T.T.',
    'TTTTT..T..T.',
    'TTTTT....T..',
    '...TT...T...',
    '....T.......',
  ],
};
export const SPEAKER_SLASH_LAYER: SpriteLayer = {
  rows: [
    '..........XX',
    '.........XX.',
    '........XX..',
    '.......XX...',
    '......XX....',
    '....XX......',
    '...XX.......',
    '..XX........',
    '.XX.........',
    'XX..........',
  ],
};
export const SPEAKER_PALETTE: SpritePalette = {
  T: 'currentColor',
  X: THEME_COLORS.no,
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
