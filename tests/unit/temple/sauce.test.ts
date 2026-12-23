import { describe, expect, it } from 'vitest';
import { MODEL_PRICES } from '@config/costs';
import { ORACLES } from '@config/oracles';
import { SAUCE_SHADES } from '@config/sauce';
import {
  CAULDRON_BUBBLES,
  CAULDRON_FIRE_FRAMES,
  CAULDRON_ICON,
  CAULDRON_LOGS_LAYER,
  CAULDRON_POT_LAYER,
  CAULDRON_SHIMMER_FRAMES,
  CAULDRON_SIZE,
  CAULDRON_STEAM,
  CAULDRON_WIDTHS,
  WIZARD_ART,
  wizardHeadAndTorso,
  wizardStillLayers,
  SPEAKER_LAYER,
  SPEAKER_SIZE,
  SPEAKER_SLASH_LAYER,
  GOLDEN_CAULDRON_PALETTE,
  type SpriteLayer,
  type WizardArt,
} from '@config/sprites';
import { SAGE_INTRO_TEXT, SAUCE_TEXT } from '@config/ui_text';
import { priceFor } from '@/lib/usage/meter';
import { initialAskState, askReducer } from '@/lib/temple/askState';
import { GOLDEN_SAUCE, councilLean, sauceLook, sauceLookOf, sauceShade } from '@/lib/temple/sauce';
import type { Tally } from '@/lib/zot/types';

const binary = (yes: number, no: number, mixed = 0, failed = 0): Tally => ({
  kind: 'binary',
  yes,
  no,
  mixed,
  failed,
});

const open = (yes: number, no: number, tied = false): Tally => ({
  kind: 'open',
  yesLabel: tied ? null : 'Mount Everest',
  yes,
  no,
  failed: 0,
  tied,
  groups: [],
});

describe('sauceLook', () => {
  it('is molten gold before there is an answer', () => {
    expect(sauceLook(null)).toEqual({ tone: 'gold' });
    expect(sauceShade(GOLDEN_SAUCE)).toBe(SAUCE_SHADES.gold);
  });

  it('turns more intensely green as more of the council says yes', () => {
    expect(sauceLook(binary(5, 2))).toEqual({ tone: 'yes', strength: 'slight' }); // lean 3/7
    expect(sauceLook(binary(6, 1))).toEqual({ tone: 'yes', strength: 'strong' }); // lean 5/7
    expect(sauceLook(binary(7, 0))).toEqual({ tone: 'yes', strength: 'overwhelming' });
    expect(sauceShade({ tone: 'yes', strength: 'overwhelming' })).toBe(
      SAUCE_SHADES.yes.overwhelming,
    );
  });

  it('turns more intensely red as more of the council says no', () => {
    expect(sauceLook(binary(2, 5))).toEqual({ tone: 'no', strength: 'slight' });
    expect(sauceLook(binary(0, 6, 0, 1))).toEqual({ tone: 'no', strength: 'overwhelming' });
  });

  it('turns orange when the answer is unclear', () => {
    expect(sauceLook(binary(4, 3))).toEqual({ tone: 'unclear' }); // lean 1/7
    expect(sauceLook(binary(3, 3, 1))).toEqual({ tone: 'unclear' });
    expect(sauceLook(binary(1, 0, 6))).toEqual({ tone: 'unclear' }); // Mostly "it depends"
    expect(sauceLook(binary(0, 0, 0, 7))).toEqual({ tone: 'unclear' });
  });

  it('counts mixed answers in the total, softening the lean', () => {
    expect(councilLean(binary(4, 0, 3))).toBeCloseTo(4 / 7);
  });

  it('turns open questions green for a clear favorite, and never red', () => {
    expect(sauceLook(open(7, 0))).toEqual({ tone: 'yes', strength: 'overwhelming' });
    expect(sauceLook(open(5, 2))).toEqual({ tone: 'yes', strength: 'slight' });
    expect(sauceLook(open(4, 3))).toEqual({ tone: 'unclear' });
    expect(sauceLook(open(2, 5))).toEqual({ tone: 'unclear' }); // A plurality, not a majority
    expect(sauceLook(open(2, 4, true))).toEqual({ tone: 'unclear' });
  });

  it('keeps its color only while an answer is shown', () => {
    const asking = askReducer(initialAskState(['a']), {
      type: 'ask',
      question: 'Q?',
      seatIds: ['a'],
    });
    expect(sauceLookOf(asking)).toEqual(GOLDEN_SAUCE);
    const answered = askReducer(asking, {
      type: 'verdict',
      tally: binary(7, 0),
      zot: { verdict: 'v', summary: 's', reasoning: 'r' },
    });
    expect(sauceLookOf(answered)).toEqual({ tone: 'yes', strength: 'overwhelming' });
  });

  it('names its color for screen readers', () => {
    expect(SAUCE_TEXT.colorName({ tone: 'gold' })).toBe('molten gold');
    expect(SAUCE_TEXT.colorName({ tone: 'no', strength: 'strong' })).toBe('red');
  });
});

describe('sauce shades', () => {
  it('uses #rrggbb colors everywhere', () => {
    const shades = [
      SAUCE_SHADES.gold,
      SAUCE_SHADES.unclear,
      ...Object.values(SAUCE_SHADES.yes),
      ...Object.values(SAUCE_SHADES.no),
    ];
    for (const shade of shades) {
      for (const color of Object.values(shade)) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('cauldron art', () => {
  // Every pixel must land on the canvas, and every character must have a color.
  const fits = (layer: SpriteLayer, width: number, height: number) => {
    const dx = layer.dx ?? 0;
    const dy = layer.dy ?? 0;
    expect(dy).toBeGreaterThanOrEqual(0);
    expect(dy + layer.rows.length).toBeLessThanOrEqual(height);
    for (const row of layer.rows) expect(dx + row.length).toBeLessThanOrEqual(width);
  };

  it('keeps every layer on the canvas, with every pixel in the palette', () => {
    const layers = [
      CAULDRON_POT_LAYER,
      CAULDRON_LOGS_LAYER,
      ...CAULDRON_FIRE_FRAMES,
      ...CAULDRON_SHIMMER_FRAMES,
      ...CAULDRON_BUBBLES.flat(),
      ...CAULDRON_STEAM,
    ];
    for (const layer of layers) {
      fits(layer, CAULDRON_SIZE.width, CAULDRON_SIZE.height);
      for (const ch of layer.rows.join('').replaceAll('.', '')) {
        expect(GOLDEN_CAULDRON_PALETTE[ch], `pixel "${ch}"`).toBeDefined();
      }
    }
    for (const layer of CAULDRON_ICON.layers) {
      fits(layer, CAULDRON_ICON.width, CAULDRON_ICON.height);
    }
    for (const layer of [SPEAKER_LAYER, SPEAKER_SLASH_LAYER]) {
      fits(layer, SPEAKER_SIZE.width, SPEAKER_SIZE.height);
    }
  });

  it('draws the pot with full-width rows', () => {
    for (const row of CAULDRON_POT_LAYER.rows) expect(row).toHaveLength(CAULDRON_SIZE.width);
  });
});

describe('wizard art', () => {
  const fits = (layer: SpriteLayer, width: number, height: number) => {
    expect(layer.dy ?? 0).toBeGreaterThanOrEqual(0);
    expect((layer.dy ?? 0) + layer.rows.length).toBeLessThanOrEqual(height);
    for (const row of layer.rows) expect((layer.dx ?? 0) + row.length).toBeLessThanOrEqual(width);
  };

  for (const version of ['classic', 'detailed', 'shaded'] as const) {
    it(`${version}: keeps every layer on the canvas, with every pixel in the palette`, () => {
      const art = WIZARD_ART[version];
      const palette = art.palette('#5b8def');
      for (const layer of wizardStillLayers(art)) {
        fits(layer, art.size.width, art.size.height);
        for (const ch of layer.rows.join('').replaceAll('.', '')) {
          expect(palette[ch], `pixel "${ch}"`).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    });
  }

  it('splits every wizard into a head (which bobs) and a torso that rejoin exactly', () => {
    for (const art of Object.values(WIZARD_ART)) {
      const { head, torso } = wizardHeadAndTorso(art);
      expect(art.headRows).toBeGreaterThan(0);
      expect(art.headRows).toBeLessThan(art.body.rows.length);
      expect([...head.rows, ...torso.rows]).toEqual(art.body.rows);
      expect(torso.dy).toBe((head.dy ?? 0) + head.rows.length);
    }
  });

  it('detailed: the body rows are all one width', () => {
    const rows = WIZARD_ART.detailed.body.rows;
    for (const row of rows) expect(row).toHaveLength(rows[0]!.length);
  });

  it('detailed and shaded: draw the wizards and the cauldron with pixels of the same size', () => {
    const cauldron = CAULDRON_WIDTHS.detailed;
    for (const wizard of [WIZARD_ART.detailed, WIZARD_ART.shaded]) {
      for (const screen of ['base', 'md', 'lg'] as const) {
        expect(wizard.widths[screen] / wizard.size.width).toBe(
          cauldron[screen] / CAULDRON_SIZE.width,
        );
      }
    }
  });

  it('shaded: keeps the classic wizard pixel for pixel below its taller, pointed hat tip', () => {
    const [classic, shaded] = [WIZARD_ART.classic, WIZARD_ART.shaded];
    expect(shaded.size).toEqual(classic.size);
    // Draws every layer onto one canvas, keeping only empty, outline and filled pixels
    const outlineCanvas = (art: WizardArt) => {
      const grid = Array.from({ length: art.size.height }, () =>
        Array.from({ length: art.size.width }, () => '.'),
      );
      for (const layer of wizardStillLayers(art)) {
        layer.rows.forEach((row, y) => {
          [...row].forEach((ch, x) => {
            if (ch === '.') return;
            grid[(layer.dy ?? 0) + y]![(layer.dx ?? 0) + x] = ch === 'D' ? 'D' : '#';
          });
        });
      }
      return grid.map((row) => row.join(''));
    };
    // The classic hat's top row is where the shaded hat's tip changes; everything below matches
    const classicHatTop = classic.body.dy ?? 0;
    expect(outlineCanvas(shaded).slice(classicHatTop + 1)).toEqual(
      outlineCanvas(classic).slice(classicHatTop + 1),
    );
  });
});

describe('the council', () => {
  it('seats seven wizards, Copilot among them', () => {
    const seated = ORACLES.filter((o) => o.enabled);
    expect(seated).toHaveLength(7);
    expect(seated.map((o) => o.id)).toContain('copilot');
  });

  it('gives every seated sage its own introduction, naming itself', () => {
    for (const o of ORACLES.filter((x) => x.enabled)) {
      expect(SAGE_INTRO_TEXT[o.id], o.id).toContain(o.displayName);
    }
  });

  it('has a price for every seated model, so the cost alert counts them all', () => {
    for (const o of ORACLES.filter((x) => x.enabled)) {
      expect(priceFor(o.model, MODEL_PRICES), o.model).not.toBeNull();
    }
    expect(priceFor('gpt-5.4-mini-2026-03-17')).toBe(MODEL_PRICES['gpt-5.4-mini']);
    expect(priceFor('gpt-5.4-2026-03-05')).toBe(MODEL_PRICES['gpt-5.4']);
  });
});
