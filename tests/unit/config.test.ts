import { describe, expect, it } from 'vitest';
import { THEME_COLORS, THEME_CSS_VARIABLES } from '@config/ui_config';

describe('ui_config', () => {
  it('exposes every theme color as a CSS variable', () => {
    const exposed = new Set<string>(Object.values(THEME_CSS_VARIABLES));
    for (const color of Object.values(THEME_COLORS)) {
      expect(exposed.has(color)).toBe(true);
    }
  });

  it('uses valid hex colors', () => {
    for (const color of Object.values(THEME_COLORS)) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
