// The Temple's pixel art: original sprites drawn as character grids. They're rendered as SVG
// rectangles in the page (components/ui/PixelSprite.tsx) and in the generated icons and
// link-preview image (lib/sprites/svg.ts).
//
// How to read a grid: each string is one row of pixels and each character is one pixel.
// '.' is transparent. Every other character is looked up in the sprite's palette.
// Palette colors are plain hex, so the same art works in browsers and in image generation.
import { SAUCE_SHADES, type SauceShade } from './sauce';
import { THEME_COLORS, type CauldronVersion, type WizardVersion } from './ui_config';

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

// Snap sprites to whole screen pixels. With Windows display scaling (125%, 150%...) or browser
// zoom, 4 or 5 CSS px is not a whole number of physical pixels, so rows rounded unevenly (6 or 7
// pixels tall) and a moving part (a sage's head bob) changed shape. When on, each sprite's width
// is rounded so one art pixel covers a whole number of physical pixels (at 125%, 5 CSS px
// becomes 4.8). Needs a browser with CSS round(); older browsers keep the unsnapped size.
export const SNAP_SPRITES_TO_SCREEN_PIXELS = true;
// The CSS custom property on <html> holding window.devicePixelRatio (set by DevicePixelRatio.tsx).
export const DEVICE_PIXEL_RATIO_VARIABLE = '--device-pixel-ratio';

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

// ── Council wizards, classic ─────────────────────────────────────────────────────────────
// Canvas: 15 × 21. The body sits 3 pixels down, leaving headroom above the hat.
const FIGURE_SIZE = { width: 15, height: 21 } as const;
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
const WIZARD_POSE: FigurePose = {
  gem: { rows: STAFF_GEM, dx: STAFF_X, dy: BODY_TOP },
  staff: [
    { rows: STAFF_POLE, dx: STAFF_X, dy: BODY_TOP + GEM_ROWS },
    { rows: HAND, dx: HAND_X, dy: BODY_TOP + 11 },
  ],
};

const WIZARD_BODY_LAYER: SpriteLayer = { rows: WIZARD_BODY, dy: BODY_TOP };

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

// ── Council wizards, detailed (added 2026-12-05) ─────────────────────────────────────────
// Drawn to match the cauldron: the same dark outline, 3–4 tones per material, light from the
// upper left (shadow on the right), and a warm glow on the hem from the fire. Canvas: 20 × 28;
// the figure fills the left 16 columns and the staff stands at its right.
const DETAILED_FIGURE_SIZE = { width: 20, height: 28 } as const;

const DETAILED_WIZARD_BODY = [
  // The hat, its gold band and brim
  '...DD...........',
  '...D1DD.........',
  '...D112D........',
  '....D122D.......',
  '....D1223D......',
  '....D12233D.....',
  '...D122233D.....',
  '...D1222333D....',
  '..DyYYYYYYYYzD..',
  'D11222222233334D',
  '.DDDDttttttDDDD.',
  // Face: brows, eyes and nose in the brim's shadow
  '....DBBttBBD....',
  '....DSeSSeSD....',
  '....DsSttSSD....',
  // Mustache and beard over the robe, down to the belt
  '..DD1wBBBBbbDD..',
  '.D11wBBBBBBb33D.',
  'D112wBBBBBBb33D.',
  'D1122wBBBBb2334D',
  'D11222wBBb22334D',
  'D112222wb222334D',
  'DyyYYYYYYYYYYzzD',
  // The robe's skirt, with folds, a firelit hem and boots
  'D11222232222334D',
  'D11222232223334D',
  'D11222232223334D',
  'D12222232222334D',
  'DooooooooooOOOOD',
  '.DDDDDDDDDDDDDD.',
  '..DKKKD..DKKKD..',
] as const;

const DETAILED_STAFF_X = 16;
const DETAILED_GEM = ['.DD.', 'DgGD', 'DGGD', 'DGkD', '.DD.'] as const;

const DETAILED_WIZARD_POSE: FigurePose = {
  gem: { rows: DETAILED_GEM, dx: DETAILED_STAFF_X - 1 },
  staff: [
    {
      rows: Array.from({ length: DETAILED_FIGURE_SIZE.height - DETAILED_GEM.length }, () => 'Nn'),
      dx: DETAILED_STAFF_X,
      dy: DETAILED_GEM.length,
    },
    // The fist gripping the staff, against the robe's right edge
    { rows: ['DDDD', 'SSsD', 'tttD', 'DDDD'], dx: DETAILED_STAFF_X - 1, dy: 14 },
  ],
};

// Mixes two #rrggbb colors: t = 0 gives `a`, t = 1 gives `b`.
function mix(a: string, b: string, t: number): string {
  const [na, nb] = [Number.parseInt(a.slice(1), 16), Number.parseInt(b.slice(1), 16)];
  const channel = (shift: number) =>
    Math.round(((na >> shift) & 0xff) * (1 - t) + ((nb >> shift) & 0xff) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

// How each robe tone is made from the provider's color.
const DETAILED_ROBE = {
  highlightTowardWhite: 0.3,
  shadowKeep: 0.6,
  deepShadowKeep: 0.38,
  hemTowardFire: 0.45, // The hem catches the fire's light
  hemShadowTowardFire: 0.3,
} as const;

const detailedWizardPalette = (color: string): SpritePalette => ({
  D: OUTLINE,
  '1': mix(color, '#ffffff', DETAILED_ROBE.highlightTowardWhite),
  '2': color,
  '3': shade(color, DETAILED_ROBE.shadowKeep),
  '4': shade(color, DETAILED_ROBE.deepShadowKeep),
  o: mix(color, THEME_COLORS.torchGlow, DETAILED_ROBE.hemTowardFire),
  O: mix(
    shade(color, DETAILED_ROBE.shadowKeep),
    THEME_COLORS.torch,
    DETAILED_ROBE.hemShadowTowardFire,
  ),
  y: '#f6dc8c', // Gold, lit
  Y: THEME_COLORS.gold,
  z: '#9c7a2c', // Gold, in shadow
  s: '#f0c9a2', // Skin, lit
  S: SKIN,
  t: '#b98762', // Skin, in shadow
  e: EYES,
  w: '#fbf7ee', // Beard, lit
  B: BEARD,
  b: '#b3aa98', // Beard, in shadow
  K: '#2a2030', // Boots
  N: '#9a6e44', // Staff, lit
  n: WOOD_DARK,
  G: color,
  g: GEM_CORE,
  k: shade(color, DETAILED_ROBE.shadowKeep),
});

// ── Council wizards, shaded (added 2026-12-07) ───────────────────────────────────────────
// The classic wizard, pixel for pixel: the same 15 × 21 canvas, silhouette, face, staff and
// hand, so it keeps its charm, except that its hat is one pixel taller and comes to a point.
// The body starts one row higher than the classic one (SHADED_BODY_TOP) so the extra hat row
// uses the headroom, and everything below the hat stays exactly where the classic wizard's
// is, lined up with the staff and hand. Otherwise only the colors change, to the cauldron's
// treatment: robe and hat go from lit (left) to shadow (right), the hat band and face are
// shaded the same way, the beard has a lit edge and a shadow, the robe folds are darker, and
// the hem is warmed by the fire. It uses the detailed palette (detailedWizardPalette).
const SHADED_HAT_EXTRA_ROWS = 1; // Hat rows above the classic wizard's hat
const SHADED_BODY_TOP = BODY_TOP - SHADED_HAT_EXTRA_ROWS;
const SHADED_WIZARD_BODY = [
  '......D.......',
  '.....D1D......',
  '.....D12D.....',
  '.....D123D....',
  '....D1223D....',
  '....D12233D...',
  '...DyYYYYYzD..',
  '.DDDDDDDDDDDD.',
  '...DsSSSStD...',
  '...DseSSetD...',
  '...DsSSSStD...',
  '..D1wBBBBb3D..',
  '.D12wBBBBb23D.',
  '.D122wBBb223D.',
  '.D1322Bb2243D.',
  '.D1322222243D.',
  '.D1322222243D.',
  '.DooooooooOOD.',
  '.DDDDDDDDDDDD.',
] as const;

const SHADED_WIZARD_POSE: FigurePose = {
  gem: { rows: ['.j.', 'jgG', '.k.'], dx: STAFF_X, dy: BODY_TOP }, // Lit at the top-left
  staff: WIZARD_POSE.staff,
};

const shadedWizardPalette = (color: string): SpritePalette => ({
  ...detailedWizardPalette(color),
  j: mix(color, '#ffffff', DETAILED_ROBE.highlightTowardWhite), // Gem, lit
  W: WOOD, // The classic staff's pole
});

// ── Sprite versions (chosen in SPRITE_VERSIONS, config/ui_config.ts) ─────────────────────
// On-screen width of a sprite, in CSS px: on phones (base), from 768px (md) and from 1024px (lg).
export interface SpriteWidths {
  base: number;
  md: number;
  lg: number;
}

// Screen pixels per art pixel for the detailed sprites. The wizards and the cauldron share it,
// so their pixels are the same size.
const DETAILED_PIXEL_SCALE: SpriteWidths = { base: 4, md: 4, lg: 5 };
const scaledWidths = (artWidth: number): SpriteWidths => ({
  base: artWidth * DETAILED_PIXEL_SCALE.base,
  md: artWidth * DETAILED_PIXEL_SCALE.md,
  lg: artWidth * DETAILED_PIXEL_SCALE.lg,
});

export interface WizardArt {
  size: { width: number; height: number };
  body: SpriteLayer;
  pose: FigurePose;
  palette: (color: string) => SpritePalette; // `color` must be #rrggbb
  widths: SpriteWidths;
  // How many of the body's top rows are the head (hat and face), which bobs when the mouse moves
  // over the sage (EFFECT_SIZES.sageNodDropPixels and MOTION.sageNodMs in config/ui_config.ts).
  // If you add or remove hat or face rows, change this to match.
  headRows: number;
}

export const WIZARD_ART: Readonly<Record<WizardVersion, WizardArt>> = {
  classic: {
    size: FIGURE_SIZE,
    body: WIZARD_BODY_LAYER,
    pose: WIZARD_POSE,
    palette: wizardPalette,
    widths: { base: 48, md: 64, lg: 64 },
    headRows: 10, // Hat, brim and the three face rows
  },
  detailed: {
    size: DETAILED_FIGURE_SIZE,
    body: { rows: DETAILED_WIZARD_BODY },
    pose: DETAILED_WIZARD_POSE,
    palette: detailedWizardPalette,
    widths: scaledWidths(DETAILED_FIGURE_SIZE.width),
    headRows: 14, // Hat, band, brim and the three face rows
  },
  shaded: {
    size: FIGURE_SIZE,
    body: { rows: SHADED_WIZARD_BODY, dy: SHADED_BODY_TOP },
    pose: SHADED_WIZARD_POSE,
    palette: shadedWizardPalette,
    widths: scaledWidths(FIGURE_SIZE.width),
    headRows: 15, // Pointed hat, band, brim, the three face rows and the top four beard rows
  },
};

// A wizard's body split into its head (which bobs) and the rest, drawn as two layers.
export const wizardHeadAndTorso = (art: WizardArt): { head: SpriteLayer; torso: SpriteLayer } => {
  const top = art.body.dy ?? 0;
  return {
    head: { rows: art.body.rows.slice(0, art.headRows), dx: art.body.dx, dy: top },
    torso: { rows: art.body.rows.slice(art.headRows), dx: art.body.dx, dy: top + art.headRows },
  };
};

// A wizard at rest, as one layer list (the link-preview image).
export const wizardStillLayers = (art: WizardArt): readonly SpriteLayer[] => [
  art.body,
  ...art.pose.staff,
  art.pose.gem,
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
    '.....DDDDDDDDDDDDDDDDDDDDDD.....',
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

// The cauldron's on-screen width in each version. Both versions use the same art.
export const CAULDRON_WIDTHS: Readonly<Record<CauldronVersion, SpriteWidths>> = {
  classic: { base: 144, md: 208, lg: 208 },
  detailed: scaledWidths(CAULDRON_SIZE.width),
};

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

// ── A dialog's close "X" (About the Temple) ──────────────────────────────────────────────
// Two-pixel strokes. 'T' is currentColor, so it turns gold on hover like the text.
// Its size and spacing are in DIALOG_CLOSE_ICON (config/ui_config.ts).
export const CLOSE_X_SIZE = { width: 8, height: 8 } as const;
export const CLOSE_X_LAYER: SpriteLayer = {
  rows: [
    'TT....TT',
    'TTT..TTT',
    '.TTTTTT.',
    '..TTTT..',
    '..TTTT..',
    '.TTTTTT.',
    'TTT..TTT',
    'TT....TT',
  ],
};
export const CLOSE_X_PALETTE: SpritePalette = { T: 'currentColor' };

// ── A sage's speech bubble tail (components/council/SageBubble.tsx) ─────────────────────
// Drawn pointing down, for a bubble above the sage; flipped for a bubble below. One art pixel
// is the frame's trim width, so the stone border (B, 2 pixels) and gold trim (T, 1 pixel) line
// up with the bubble's own frame. Its top rows overlap the bubble's bottom trim and border,
// opening the bubble into the tail.
export const BUBBLE_TAIL_SIZE = { width: 12, height: 8 } as const;
export const BUBBLE_TAIL_OVERLAP_ROWS = 3; // Rows drawn over the bubble's trim (1) and border (2)
export const BUBBLE_TAIL_LAYER: SpriteLayer = {
  rows: [
    '..TFFFFFFT..',
    'BBTFFFFFFTBB',
    'BBTFFFFFFTBB',
    '.BBTFFFFTBB.',
    '..BBTFFTBB..',
    '...BBTTBB...',
    '....BBBB....',
    '.....BB.....',
  ],
};
// The same tail turned on its side, pointing right, for a bubble beside the sage (flipped to
// point left). Rows become columns, so its overlap rows are now its first columns.
export const BUBBLE_TAIL_SIDE_SIZE = {
  width: BUBBLE_TAIL_SIZE.height,
  height: BUBBLE_TAIL_SIZE.width,
} as const;
export const BUBBLE_TAIL_SIDE_LAYER: SpriteLayer = {
  rows: Array.from({ length: BUBBLE_TAIL_SIZE.width }, (_, x) =>
    BUBBLE_TAIL_LAYER.rows.map((row) => row[x]).join(''),
  ),
};
export const BUBBLE_TAIL_PALETTE: SpritePalette = {
  B: THEME_COLORS.stoneLight,
  T: THEME_COLORS.gold,
  F: THEME_COLORS.stone,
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
