import { describe, expect, it } from 'vitest';
import { wizardPalette } from '@config/sprites';
import type { PublicOracleOutcome } from '@/lib/ask/contract';
import { soundsForTransition } from '@/lib/temple/askSounds';
import { askReducer, initialAskState, type AskAction, type AskState } from '@/lib/temple/askState';
import { spriteRuns, spriteSvg } from '@/lib/sprites/svg';

describe('sprites', () => {
  it('merges same-color pixels in a row into one run and skips transparent ones', () => {
    const runs = spriteRuns(
      { rows: ['.AAB', 'B..A'], dx: 1, dy: 2 },
      { A: '#111111', B: '#222222' },
    );
    expect(runs).toEqual([
      { x: 2, y: 2, length: 2, color: '#111111' },
      { x: 4, y: 2, length: 1, color: '#222222' },
      { x: 1, y: 3, length: 1, color: '#222222' },
      { x: 4, y: 3, length: 1, color: '#111111' },
    ]);
  });

  it('builds a scaled standalone SVG', () => {
    const svg = spriteSvg(2, 1, { A: '#123456' }, [{ rows: ['AA'] }], 4);
    expect(svg).toContain('width="8" height="4"');
    expect(svg).toContain('viewBox="0 0 2 1"');
    expect(svg).toContain('<rect x="0" y="0" width="2" height="1" fill="#123456"/>');
  });

  it('shades robes with a real hex color (so image generation can draw it)', () => {
    expect(wizardPalette('#ff8040').r).toBe('#994d26');
  });
});

describe('soundsForTransition', () => {
  const SEATS = ['a', 'b'];
  const yes: PublicOracleOutcome = {
    oracleId: 'a',
    ok: true,
    stance: 'yes',
    answer: 'Yes.',
    confidence: 1,
    latencyMs: 1,
  };
  const silent: PublicOracleOutcome = { oracleId: 'b', ok: false, reason: 'error', latencyMs: 1 };
  const step = (s: AskState, a: AskAction) => askReducer(s, a);
  const idle = initialAskState(SEATS);
  const asking = step(idle, { type: 'ask', question: 'Q?', seatIds: SEATS });

  it('plays the ask sound when the council convenes', () => {
    expect(soundsForTransition(idle, asking)).toEqual(['ask']);
  });

  it('plays each kind of wizard sound once, however many wizards finish together', () => {
    const both = step(step(asking, { type: 'outcome', outcome: yes }), {
      type: 'outcome',
      outcome: silent,
    });
    expect(soundsForTransition(asking, both).sort()).toEqual(['answered', 'silent']);
  });

  it('plays the verdict fanfare, or the error phrase', () => {
    const verdict = step(asking, {
      type: 'verdict',
      tally: { kind: 'binary', yes: 1, no: 0, mixed: 0, failed: 0 },
      zot: { verdict: 'V', summary: 'S', reasoning: 'R' },
    });
    expect(soundsForTransition(asking, verdict)).toEqual(['verdict']);
    const failed = step(asking, { type: 'fail', code: 'internal', message: 'M' });
    expect(soundsForTransition(asking, failed)).toEqual(['error']);
  });

  it('stays quiet for reopened prophecies and for no change', () => {
    const restored = step(idle, {
      type: 'restore',
      seatIds: SEATS,
      prophecy: {
        id: 'p',
        question: 'Q?',
        askedAt: 1,
        tally: { kind: 'binary', yes: 1, no: 0, mixed: 0, failed: 0 },
        zot: { verdict: 'V', summary: 'S', reasoning: 'R' },
        outcomes: [yes],
      },
    });
    expect(soundsForTransition(idle, restored)).toEqual([]);
    expect(soundsForTransition(asking, asking)).toEqual([]);
  });
});
