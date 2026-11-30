import { describe, expect, it } from 'vitest';
import type { OracleResult } from '@/lib/oracles/types';
import { isOpenQuestion, tally, tallyGroups } from '@/lib/zot/tally';
import { OPEN_FIXTURE, YES_NO_FIXTURE } from '../../fixtures/zot';

const results = (stances: OracleResult['stance'][]): OracleResult[] =>
  stances.map((stance, i) => ({
    oracleId: `o${i}`,
    ok: true,
    stance,
    answer: 'a',
    confidence: 0.5,
    latencyMs: 1,
  }));

describe('tally (yes/no questions)', () => {
  it('counts each stance, and failures separately', () => {
    expect(tally(YES_NO_FIXTURE.outcomes)).toEqual({
      kind: 'binary',
      yes: 0,
      no: 4,
      mixed: 1,
      failed: 1,
    });
  });

  it('counts an "open" stance as mixed, since it picked no side', () => {
    expect(tally(results(['yes', 'open', 'no']))).toMatchObject({ yes: 1, no: 1, mixed: 1 });
  });
});

describe('isOpenQuestion', () => {
  it('is true when most answers are "open"', () => {
    expect(isOpenQuestion(results(['open', 'open', 'yes']))).toBe(true);
  });

  it('is false at exactly half, so the stances can be counted', () => {
    expect(isOpenQuestion(results(['open', 'open', 'yes', 'no']))).toBe(false);
  });

  it('is false with no answers', () => {
    expect(isOpenQuestion([])).toBe(false);
  });

  it('classifies the fixtures', () => {
    const ok = (f: typeof OPEN_FIXTURE) => f.outcomes.filter((o): o is OracleResult => o.ok);
    expect(isOpenQuestion(ok(OPEN_FIXTURE))).toBe(true);
    expect(isOpenQuestion(ok(YES_NO_FIXTURE))).toBe(false);
  });
});

describe('tallyGroups (open questions)', () => {
  it('counts the largest group as "Yes" and every other group as "No"', () => {
    const t = tallyGroups(
      [
        { label: 'Mauna Kea', oracleIds: ['grok'] },
        { label: 'Mount Everest', oracleIds: ['a', 'b', 'c', 'd'] },
        { label: 'K2', oracleIds: ['e'] },
      ],
      1,
    );
    expect(t).toMatchObject({ yesLabel: 'Mount Everest', yes: 4, no: 2, failed: 1, tied: false });
    expect(t.groups.map((g) => g.label)).toEqual(['Mount Everest', 'Mauna Kea', 'K2']);
  });

  it('detects a tie for the largest group, with no "Yes" label', () => {
    const t = tallyGroups(
      [
        { label: 'Python', oracleIds: ['a', 'b'] },
        { label: 'JavaScript', oracleIds: ['c', 'd'] },
        { label: 'Scratch', oracleIds: ['e'] },
      ],
      0,
    );
    expect(t).toMatchObject({ yesLabel: null, tied: true, yes: 2, no: 3 });
  });

  it('a single group is unanimous, not tied', () => {
    expect(tallyGroups([{ label: 'X', oracleIds: ['a', 'b', 'c'] }], 0)).toMatchObject({
      yesLabel: 'X',
      yes: 3,
      no: 0,
      tied: false,
    });
  });
});
