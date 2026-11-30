// Small text helpers shared by Zot's prompt building and output parsing.
import { ORACLE_ANSWER_TRIM_SUFFIX } from '@config/oracles';

// Trim, then cut to `max` characters with the configured suffix.
export function clip(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return t.slice(0, max - ORACLE_ANSWER_TRIM_SUFFIX.length).trimEnd() + ORACLE_ANSWER_TRIM_SUFFIX;
}

// Wrap untrusted data in <tag>…</tag>, first removing any closing tag inside it so the data
// can't "break out" of the tags (prompt-injection hardening).
export function wrapInTag(tag: string, content: string): string {
  const close = `</${tag}>`;
  return `<${tag}>\n${content.split(close).join('').trim()}\n${close}`;
}

export function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}
