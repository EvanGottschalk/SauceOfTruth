// The certainty guardrail: Zot must never claim to be sure.
import { BANNED_CERTAINTY_PHRASES } from '@config/zot';
import type { ZotVerdict } from './types';

// Returns the first banned phrase found in the text (case-insensitive), or null.
export function findBannedPhrase(text: string): string | null {
  const lower = text.toLowerCase();
  return BANNED_CERTAINTY_PHRASES.find((p) => lower.includes(p.toLowerCase())) ?? null;
}

// Checks every part of the verdict the user can see (the reasoning too, since it can be expanded).
export function findBannedPhraseInVerdict(zot: ZotVerdict): string | null {
  return (
    findBannedPhrase(zot.verdict) ??
    findBannedPhrase(zot.summary) ??
    findBannedPhrase(zot.reasoning)
  );
}
