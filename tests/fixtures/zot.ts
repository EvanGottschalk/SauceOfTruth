// Saved council outcomes for Zot: used by unit tests (with a mocked Zot) and by
// `yarn zot --fixtures` (with the real Zot).
import type { OracleOutcome, Stance } from '@/lib/oracles/types';

export interface ZotFixture {
  name: string;
  question: string;
  outcomes: OracleOutcome[];
}

const ok = (oracleId: string, stance: Stance, answer: string, confidence = 0.8): OracleOutcome => ({
  oracleId,
  ok: true,
  stance,
  answer,
  confidence,
  latencyMs: 1_000,
});

const silent = (oracleId: string): OracleOutcome => ({
  oracleId,
  ok: false,
  reason: 'timeout',
  latencyMs: 20_000,
});

export const YES_NO_FIXTURE: ZotFixture = {
  name: 'yes/no (leans no)',
  question: 'Is it safe to eat raw cookie dough?',
  outcomes: [
    ok('gemini', 'no', 'Not entirely: raw flour and eggs can carry E. coli.', 0.85),
    ok('claude', 'no', 'Generally no; raw flour and eggs risk foodborne illness.'),
    ok('chatgpt', 'no', 'It is not recommended; raw flour and eggs can make you sick.', 0.85),
    ok('grok', 'mixed', 'Heat-treated, egg-free dough is fine; regular dough is risky.', 0.7),
    ok('deepseek', 'no', 'No, raw dough can contain harmful bacteria.'),
    silent('perplexity'),
  ],
};

export const OPEN_FIXTURE: ZotFixture = {
  name: 'open (clear favorite)',
  question: 'What is the tallest mountain on Earth?',
  outcomes: [
    ok('gemini', 'open', 'Mount Everest, at about 8,849 meters above sea level.', 0.95),
    ok('claude', 'open', 'Mount Everest, above sea level; Mauna Kea is taller base to peak.', 0.9),
    ok('chatgpt', 'open', 'Mount Everest, about 8,849 m (29,032 ft) above sea level.', 0.95),
    ok('grok', 'open', 'Mauna Kea, if measured from its base on the ocean floor.', 0.6),
    ok('deepseek', 'open', 'Mount Everest in the Himalayas.', 0.95),
    ok('perplexity', 'open', 'Mount Everest, at 8,848.86 meters.', 0.95),
  ],
};

export const TIED_FIXTURE: ZotFixture = {
  name: 'open (tied)',
  question: 'What is the best programming language for beginners?',
  outcomes: [
    ok('gemini', 'open', 'Python, thanks to its simple, readable syntax.', 0.7),
    ok('claude', 'open', 'Python is usually the best first language.', 0.7),
    ok('chatgpt', 'open', 'JavaScript, because you can build in the browser right away.', 0.6),
    ok('grok', 'open', 'JavaScript, since it runs everywhere and gives instant results.', 0.6),
    ok('deepseek', 'open', 'Scratch, for absolute beginners, before a text language.', 0.5),
    ok('perplexity', 'open', 'Scratch is a gentle visual start for complete beginners.', 0.5),
  ],
};

export const NO_QUORUM_FIXTURE: ZotFixture = {
  name: 'no quorum',
  question: 'Will it rain tomorrow?',
  outcomes: [
    ok('claude', 'mixed', 'It depends on where you are; check a local forecast.', 0.4),
    silent('gemini'),
    silent('chatgpt'),
    silent('grok'),
    silent('deepseek'),
    silent('perplexity'),
  ],
};

export const ZOT_FIXTURES: readonly ZotFixture[] = [
  YES_NO_FIXTURE,
  OPEN_FIXTURE,
  TIED_FIXTURE,
  NO_QUORUM_FIXTURE,
];
