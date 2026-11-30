// Small text helpers shared by Zot's prompt building and output parsing.
import { ORACLE_ANSWER_TRIM_SUFFIX } from '@config/oracles';
import { ZOT_PROMPT_TAGS } from '@config/zot';
import { removeUnsafeChars, stripPromptTags } from '@/lib/text/sanitize';

const ALL_ZOT_TAGS = Object.values(ZOT_PROMPT_TAGS);

// Remove unsafe characters, trim, then cut to `max` characters with the configured suffix.
export function clip(text: string, max: number): string {
  const t = removeUnsafeChars(text).trim();
  if (t.length <= max) return t;
  return t.slice(0, max - ORACLE_ANSWER_TRIM_SUFFIX.length).trimEnd() + ORACLE_ANSWER_TRIM_SUFFIX;
}

// Wrap untrusted data in <tag>…</tag>. Every form of Zot's prompt tags inside it (opening or
// closing, any case or spacing) is removed first, so the data can't close its own tag or fake
// another section such as the count (prompt-injection hardening).
export function wrapInTag(tag: string, content: string): string {
  const safe = stripPromptTags(removeUnsafeChars(content), ALL_ZOT_TAGS).trim();
  return `<${tag}>\n${safe}\n</${tag}>`;
}

export function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}
