import { ORACLES } from '@config/oracles';
import { MIN_QUORUM } from '@config/zot';
import { Temple } from '@/components/temple/Temple';
import type { Seat } from '@/lib/temple/seats';

// The Temple, the only V1 page. A Server Component: it passes only the public values the page
// needs (each seated oracle's id, name and color, and the quorum), so the rest of
// config/oracles.ts and config/zot.ts, including prompts and model IDs, never reaches the browser.
export default function TemplePage() {
  const seats: Seat[] = ORACLES.filter((o) => o.enabled).map(({ id, displayName, color }) => ({
    id,
    displayName,
    color,
  }));
  return <Temple seats={seats} minQuorum={MIN_QUORUM} />;
}
