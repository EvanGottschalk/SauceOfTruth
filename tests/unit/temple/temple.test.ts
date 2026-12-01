import { describe, expect, it } from 'vitest';
import { METER_TEXT } from '@config/ui_text';
import type { PublicOracleOutcome } from '@/lib/ask/contract';
import {
  askReducer,
  councilProgress,
  initialAskState,
  isJudging,
  seatOutcomes,
  sauceMood,
  type AskAction,
  type AskState,
} from '@/lib/temple/askState';
import { addProphecy, parseProphecies, type Prophecy } from '@/lib/temple/history';
import { describeTally } from '@/lib/temple/meter';
import { arcPositions } from '@/lib/temple/seats';
import type { Tally, ZotVerdict } from '@/lib/zot/types';

const SEATS = ['gemini', 'claude', 'grok'] as const;
const ZOT: ZotVerdict = {
  verdict: 'It leans yes.',
  summary: 'Most agreed.',
  reasoning: 'Two of three.',
};
const TALLY: Tally = { kind: 'binary', yes: 2, no: 0, mixed: 0, failed: 1 };
const YES: PublicOracleOutcome = {
  oracleId: 'gemini',
  ok: true,
  stance: 'yes',
  answer: 'Yes.',
  confidence: 0.9,
  latencyMs: 800,
};
const SILENT: PublicOracleOutcome = {
  oracleId: 'grok',
  ok: false,
  reason: 'timeout',
  latencyMs: 9,
};

const run = (...actions: AskAction[]): AskState =>
  actions.reduce(askReducer, initialAskState(SEATS));

describe('askReducer', () => {
  it('walks idle → convening → answered as events arrive', () => {
    let s = run({ type: 'ask', question: 'Q?', seatIds: SEATS });
    expect(s.phase).toBe('convening');
    expect(sauceMood(s)).toBe('pondering');
    expect(councilProgress(s)).toEqual({ spoken: 0, total: 3 });

    const events: AskAction[] = [
      { type: 'start', oracleIds: [...SEATS] },
      { type: 'outcome', outcome: YES },
      { type: 'outcome', outcome: { ...YES, oracleId: 'claude' } },
    ];
    s = events.reduce(askReducer, s);
    expect(councilProgress(s)).toEqual({ spoken: 2, total: 3 });
    expect(isJudging(s)).toBe(false);

    s = askReducer(s, { type: 'outcome', outcome: SILENT });
    expect(s.seats.grok).toEqual({ kind: 'silent', outcome: SILENT });
    expect(isJudging(s)).toBe(true); // Everyone has spoken; the Sauce is up

    s = askReducer(s, { type: 'verdict', tally: TALLY, zot: ZOT });
    expect(s.phase).toBe('answered');
    expect(sauceMood(s)).toBe('speaking');
    expect(seatOutcomes(s).map((o) => o.oracleId)).toEqual(['gemini', 'claude', 'grok']);

    // The stream's closing `done` doesn't disturb the answer.
    expect(askReducer(s, { type: 'ended', message: 'cut short' })).toBe(s);
  });

  it('marks seats that the server did not ask as idle', () => {
    const s = run(
      { type: 'ask', question: 'Q?', seatIds: SEATS },
      { type: 'start', oracleIds: ['gemini', 'claude'] },
    );
    expect(s.seats.grok).toEqual({ kind: 'idle' });
    expect(councilProgress(s).total).toBe(2);
  });

  it('ignores outcomes for oracles that have no seat', () => {
    const s = run({ type: 'ask', question: 'Q?', seatIds: SEATS });
    expect(askReducer(s, { type: 'outcome', outcome: { ...YES, oracleId: 'copilot' } })).toBe(s);
  });

  it('turns a stream that ends without a verdict into an error', () => {
    const s = run(
      { type: 'ask', question: 'Q?', seatIds: SEATS },
      { type: 'ended', message: 'Cut.' },
    );
    expect(s.phase).toBe('error');
    expect(s.error).toEqual({ code: 'incomplete', message: 'Cut.' });
    expect(sauceMood(s)).toBe('troubled');
  });

  it('keeps a server error and ignores what comes after it', () => {
    const s = run(
      { type: 'ask', question: 'Q?', seatIds: SEATS },
      { type: 'fail', code: 'no_quorum', message: 'Silent.' },
      { type: 'verdict', tally: TALLY, zot: ZOT },
    );
    expect(s.error).toEqual({ code: 'no_quorum', message: 'Silent.' });
    expect(s.result).toBeNull();
  });

  it('restores a saved prophecy without the typewriter, and resets cleanly', () => {
    const prophecy: Prophecy = {
      id: 'p1',
      question: 'Saved?',
      askedAt: 1,
      tally: TALLY,
      zot: ZOT,
      outcomes: [YES, SILENT],
    };
    const s = run({ type: 'restore', prophecy, seatIds: SEATS });
    expect(s).toMatchObject({ phase: 'answered', question: 'Saved?', restored: true });
    expect(s.seats.claude).toEqual({ kind: 'idle' }); // Not in the saved outcomes
    expect(askReducer(s, { type: 'reset', seatIds: SEATS })).toEqual(initialAskState(SEATS));
  });
});

describe('describeTally', () => {
  it('shows Yes : No, with mixed and silent notes', () => {
    const view = describeTally({ kind: 'binary', yes: 0, no: 4, mixed: 1, failed: 1 });
    expect(view.headline).toBe(METER_TEXT.binaryHeadline(0, 4));
    expect(view.segments.map((s) => s.tone)).toEqual(['mixed', 'no']); // Zero counts dropped
    expect(view.notes).toEqual([METER_TEXT.mixedNote(1), METER_TEXT.silentNote(1)]);
  });

  it('shows the most popular answer against the alternatives', () => {
    const view = describeTally({
      kind: 'open',
      yesLabel: 'Mount Everest',
      yes: 5,
      no: 1,
      failed: 0,
      tied: false,
      groups: [
        { label: 'Mount Everest', oracleIds: ['a', 'b', 'c', 'd', 'e'] },
        { label: 'Mauna Kea', oracleIds: ['f'] },
      ],
    });
    expect(view.headline).toBe(METER_TEXT.openHeadline('Mount Everest', 5, 1));
    expect(view.segments.map((s) => [s.label, s.count])).toEqual([
      ['Mount Everest', 5],
      [METER_TEXT.alternatives, 1],
    ]);
    expect(view.notes).toEqual([METER_TEXT.alternativesNote(1)]);
  });

  it('shows a divided council when the top groups tie', () => {
    const view = describeTally({
      kind: 'open',
      yesLabel: null,
      yes: 2,
      no: 4,
      failed: 0,
      tied: true,
      groups: [
        { label: 'Python', oracleIds: ['a', 'b'] },
        { label: 'JavaScript', oracleIds: ['c', 'd'] },
        { label: 'Scratch', oracleIds: ['e', 'f'] },
      ],
    });
    expect(view.headline).toBe(METER_TEXT.dividedHeadline(3, 2));
    expect(view.segments.every((s) => s.tone === 'divided')).toBe(true);
    expect(view.segments).toHaveLength(3);
  });
});

describe('history', () => {
  const entry = (id: string): Prophecy => ({
    id,
    question: `Q${id}?`,
    askedAt: 1,
    tally: TALLY,
    zot: ZOT,
    outcomes: [YES],
  });

  it('round-trips saved prophecies and drops anything malformed', () => {
    const raw = JSON.stringify([entry('a'), { id: 'broken' }, 'junk']);
    expect(parseProphecies(raw)).toEqual([entry('a')]);
    expect(parseProphecies('{not json')).toEqual([]);
    expect(parseProphecies(null)).toEqual([]);
  });

  it('adds newest first and caps the list', () => {
    const list = addProphecy([entry('a'), entry('b')], entry('c'), 2);
    expect(list.map((p) => p.id)).toEqual(['c', 'a']);
  });
});

describe('arcPositions', () => {
  it('spreads seats evenly from left to right over the top of the arc', () => {
    const arc = {
      centerXPct: 50,
      centerYPct: 100,
      radiusXPct: 40,
      radiusYPct: 80,
      startDeg: 180,
      endDeg: 0,
    };
    const [left, top, right] = arcPositions(3, arc);
    expect(left!.xPct).toBeCloseTo(10);
    expect(left!.yPct).toBeCloseTo(100);
    expect(top!.xPct).toBeCloseTo(50);
    expect(top!.yPct).toBeCloseTo(20);
    expect(right!.xPct).toBeCloseTo(90);
  });
});
