import { ORACLES } from '@config/oracles';
import { Temple } from '@/components/temple/Temple';
import type { Seat } from '@/lib/temple/seats';

// The Temple, the only V1 page. A Server Component: it picks the seated oracles' public fields
// (id, name, color) so the rest of config/oracles.ts never reaches the browser.
export default function TemplePage() {
  const seats: Seat[] = ORACLES.filter((o) => o.enabled).map(({ id, displayName, color }) => ({
    id,
    displayName,
    color,
  }));
  return <Temple seats={seats} />;
}
