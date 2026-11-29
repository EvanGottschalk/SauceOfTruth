// Visual theme for the Temple UI.
// Every color is exposed to CSS as a custom property by app/layout.tsx (via THEME_CSS_VARIABLES),
// and mapped to Tailwind color utilities in app/globals.css (e.g. `bg-temple-bg`, `text-temple-text`).
// To add a color: add it to THEME_COLORS, then add a matching `--color-*` line in globals.css @theme.

export const THEME_COLORS = {
  bg: '#0b0a12', // Deep cave darkness behind everything (page background)
  stone: '#1d1a2b', // Temple stone surfaces (panels, dialogue box fill)
  stoneLight: '#2c2840', // Raised stone (borders, hover states)
  torch: '#f4a340', // Torch flame orange (primary accent, buttons)
  torchGlow: '#ffcf70', // Bright flame highlight (focus rings, glows)
  gold: '#e8c15a', // Inscription gold (headings)
  text: '#efe6d2', // Parchment white (body text)
  textDim: '#a79f8f', // Faded parchment (secondary text)
  yes: '#5fbf6a', // Consensus meter: "Yes" / most popular answer
  no: '#d0574e', // Consensus meter: "No" / alternative answers
  mixed: '#c9a64a', // Consensus meter: mixed answers (yes/no questions only)
} as const;

// CSS custom properties applied to <html> in app/layout.tsx. Keys must match the var() names in globals.css.
export const THEME_CSS_VARIABLES = {
  '--temple-bg': THEME_COLORS.bg,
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
} as const;
