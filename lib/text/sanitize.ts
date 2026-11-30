// Cleaning untrusted text: questions from visitors and text written by models.
import { UNSAFE_TEXT_PATTERN } from '@config/security';

// Removes control characters and Unicode direction overrides (see UNSAFE_TEXT_PATTERN).
export function removeUnsafeChars(text: string): string {
  return text.replace(UNSAFE_TEXT_PATTERN, '');
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Removes every opening or closing form of the given prompt tags from untrusted text, in any
// letter case and with any spacing or attributes (`</ANSWERS>`, `< /answers >`, `<count x>`), so
// the text can't close its own tags or fake ours (prompt-injection hardening).
export function stripPromptTags(text: string, tags: readonly string[]): string {
  if (tags.length === 0) return text;
  const names = tags.map(escapeRegExp).join('|');
  return text.replace(new RegExp(`<\\s*/?\\s*(?:${names})(?:\\s[^>]*)?\\s*/?\\s*>`, 'gi'), '');
}
