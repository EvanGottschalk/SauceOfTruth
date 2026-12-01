// The Sauce of Truth: the bubbling sauce in the cauldron at the center of the council.
// Its color shows the council's answer (lib/temple/sauce.ts picks the shade). Rendered by
// components/sauce/Cauldron.tsx; the art is in config/sprites.ts.

// One shade of sauce: the five pixel colors the liquid is drawn with.
export interface SauceShade {
  deep: string; // The far edge of the liquid, in the cauldron's shadow
  surface: string; // The main liquid color (also the glow around the cauldron)
  shine: string; // Glints that shimmer on the surface
  bubble: string; // Bubble walls
  foam: string; // Bubble highlights and pops
}

export type SauceStrength = 'slight' | 'strong' | 'overwhelming';

// All colors are #rrggbb. "yes" goes deeper and brighter green, "no" deeper and brighter red,
// as the council's majority grows.
export const SAUCE_SHADES: {
  gold: SauceShade; // Default: molten gold (no answer yet, or an error)
  unclear: SauceShade; // Orange: the council has no clear answer
  yes: Record<SauceStrength, SauceShade>;
  no: Record<SauceStrength, SauceShade>;
} = {
  gold: {
    deep: '#9c6d10',
    surface: '#f0b429',
    shine: '#ffe08a',
    bubble: '#f7c948',
    foam: '#fff4c2',
  },
  unclear: {
    deep: '#a34a0c',
    surface: '#f07f1e',
    shine: '#ffb866',
    bubble: '#f59a3c',
    foam: '#ffe1bd',
  },
  yes: {
    slight: {
      deep: '#4f7a3a',
      surface: '#8cc46a',
      shine: '#c4e8a8',
      bubble: '#a3d483',
      foam: '#e8f7da',
    },
    strong: {
      deep: '#2f7a2e',
      surface: '#4fc244',
      shine: '#9be88a',
      bubble: '#6fd45f',
      foam: '#dcf7d4',
    },
    overwhelming: {
      deep: '#0e6b1c',
      surface: '#1fd84a',
      shine: '#7dff95',
      bubble: '#45ec68',
      foam: '#d8ffe0',
    },
  },
  no: {
    slight: {
      deep: '#7a3a36',
      surface: '#c46a62',
      shine: '#e8a8a0',
      bubble: '#d4857c',
      foam: '#f7dcd8',
    },
    strong: {
      deep: '#7a1f1c',
      surface: '#d63a32',
      shine: '#f08a80',
      bubble: '#e45a50',
      foam: '#fbd4cf',
    },
    overwhelming: {
      deep: '#6b0a0e',
      surface: '#ef1d24',
      shine: '#ff7a7a',
      bubble: '#ff4a4a',
      foam: '#ffd8d8',
    },
  },
};

// How strongly the council leans: (yes − no) ÷ wizards who answered, from −1 to 1.
// A lean closer to zero than `unclearBelow` turns the sauce orange; otherwise its size picks
// the strength. Open questions count the most popular answer as "yes" and never turn red.
export const SAUCE_LEAN_THRESHOLDS = {
  unclearBelow: 0.2,
  strongFrom: 0.5,
  overwhelmingFrom: 0.85,
} as const;

// Animation timings. Everything holds still under prefers-reduced-motion (globals.css).
export const SAUCE_MOTION = {
  fireMs: 480, // One cycle of the fire's three frames
  shimmerMs: 1_000, // One cycle of the surface glints
  bubbleMs: 2_600, // One bubble's grow-and-pop cycle while simmering
  boilMs: 1_100, // The same cycle while the council convenes (a rolling boil)
  bubbleDelaysMs: [0, 950, 1_750], // Offsets, so the bubbles don't pop in unison
  steamMs: 2_800, // One wisp of steam rising and fading
  steamDelaysMs: [0, 1_300, 700],
  colorChangeMs: 1_400, // How long the sauce takes to change color
} as const;

// Pixel sizes for the cauldron's CSS effects.
export const SAUCE_EFFECTS = {
  glowPx: 10, // Glow around the cauldron, in the sauce's color
  speakingGlowPx: 18, // Stronger glow while the sauce speaks its verdict
  steamRisePx: 5, // How far a wisp of steam rises (in art pixels)
} as const;
