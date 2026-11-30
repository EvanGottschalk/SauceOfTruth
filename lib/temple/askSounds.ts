// Which sound effects a change in the Temple's state should play. Pure, so it's unit-tested.
import type { SoundName } from '@config/sound';
import type { AskState } from './askState';

// Each sound plays at most once per change, even when several wizards finish together.
export function soundsForTransition(prev: AskState, next: AskState): SoundName[] {
  if (prev === next || next.restored) return []; // Reopened prophecies are silent
  const sounds = new Set<SoundName>();
  if (next.phase === 'convening' && prev.phase !== 'convening') sounds.add('ask');
  for (const [id, seat] of Object.entries(next.seats)) {
    const before = prev.seats[id]?.kind;
    if (seat.kind === 'answered' && before !== 'answered') sounds.add('answered');
    if (seat.kind === 'silent' && before !== 'silent') sounds.add('silent');
  }
  if (next.phase === 'answered' && prev.phase !== 'answered') sounds.add('verdict');
  if (next.phase === 'error' && prev.phase !== 'error') sounds.add('error');
  return [...sounds];
}
