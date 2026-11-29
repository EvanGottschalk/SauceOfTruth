import { describe, expect, it } from 'vitest';
import { ORACLE_ANSWER_MAX_CHARS, ORACLE_ANSWER_TRIM_SUFFIX } from '@config/oracles';
import { parseOracleReply } from '@/lib/oracles/schema';

const valid = { stance: 'yes', answer: 'Probably, in moderation.', confidence: 0.7 };

describe('parseOracleReply', () => {
  it('accepts a clean JSON reply', () => {
    const result = parseOracleReply(JSON.stringify(valid));
    expect(result).toEqual({ ok: true, reply: valid });
  });

  it('accepts JSON inside ```json fences and surrounding prose', () => {
    const text = `Here you go:\n\`\`\`json\n${JSON.stringify(valid)}\n\`\`\`\nHope that helps.`;
    expect(parseOracleReply(text).ok).toBe(true);
  });

  it('normalizes stance casing and whitespace', () => {
    const result = parseOracleReply(JSON.stringify({ ...valid, stance: ' Open ' }));
    expect(result.ok && result.reply.stance).toBe('open');
  });

  it('clamps confidence into 0–1', () => {
    const high = parseOracleReply(JSON.stringify({ ...valid, confidence: 3 }));
    const low = parseOracleReply(JSON.stringify({ ...valid, confidence: -1 }));
    expect(high.ok && high.reply.confidence).toBe(1);
    expect(low.ok && low.reply.confidence).toBe(0);
  });

  it('strips citation markers like [1]', () => {
    const result = parseOracleReply(JSON.stringify({ ...valid, answer: 'Yes, it is [1][2].' }));
    expect(result.ok && result.reply.answer).toBe('Yes, it is.');
  });

  it('trims overly long answers instead of rejecting them', () => {
    const result = parseOracleReply(JSON.stringify({ ...valid, answer: 'a'.repeat(5000) }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.reply.answer.length).toBe(ORACLE_ANSWER_MAX_CHARS);
      expect(result.reply.answer.endsWith(ORACLE_ANSWER_TRIM_SUFFIX)).toBe(true);
    }
  });

  it.each([
    ['not JSON at all', 'I think yes.'],
    ['an unknown stance', JSON.stringify({ ...valid, stance: 'maybe' })],
    ['a missing field', JSON.stringify({ stance: 'yes', answer: 'Yes.' })],
    ['an empty answer', JSON.stringify({ ...valid, answer: '   ' })],
    ['a string confidence', JSON.stringify({ ...valid, confidence: 'high' })],
  ])('rejects %s', (_label, text) => {
    expect(parseOracleReply(text).ok).toBe(false);
  });
});
