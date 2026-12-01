// What color the sauce turns for the council's answer. Pure, so it's unit-tested.
// Shades and thresholds are in config/sauce.ts.
import {
  SAUCE_LEAN_THRESHOLDS,
  SAUCE_SHADES,
  type SauceShade,
  type SauceStrength,
} from '@config/sauce';
import type { Tally } from '@/lib/zot/types';
import type { AskState } from './askState';

export type SauceLook =
  | { tone: 'gold' } // No answer yet (the default: molten gold)
  | { tone: 'unclear' } // The council has no clear answer (orange)
  | { tone: 'yes' | 'no'; strength: SauceStrength };

export const GOLDEN_SAUCE: SauceLook = { tone: 'gold' };

// (yes − no) ÷ wizards who answered, from −1 (all no) to 1 (all yes). Mixed answers count in
// the total, so they soften the lean. Open questions: the most popular answer is "yes" and
// every other answer is "no", as on the consensus meter.
export function councilLean(tally: Tally): number {
  const answered =
    tally.kind === 'binary' ? tally.yes + tally.no + tally.mixed : tally.yes + tally.no;
  return answered === 0 ? 0 : (tally.yes - tally.no) / answered;
}

function strengthOf(lean: number): SauceStrength {
  const size = Math.abs(lean);
  if (size >= SAUCE_LEAN_THRESHOLDS.overwhelmingFrom) return 'overwhelming';
  if (size >= SAUCE_LEAN_THRESHOLDS.strongFrom) return 'strong';
  return 'slight';
}

export function sauceLook(tally: Tally | null): SauceLook {
  if (!tally) return GOLDEN_SAUCE;
  const lean = councilLean(tally);
  if (Math.abs(lean) < SAUCE_LEAN_THRESHOLDS.unclearBelow) return { tone: 'unclear' };
  if (tally.kind === 'open') {
    // A tie, or a most popular answer that most of the council didn't give, is unclear.
    // "Alternatives" isn't a "no", so an open question never turns the sauce red.
    if (tally.tied || tally.yesLabel === null || lean < 0) return { tone: 'unclear' };
  }
  return { tone: lean > 0 ? 'yes' : 'no', strength: strengthOf(lean) };
}

// The sauce keeps its answer's color while the answer is shown, and is gold otherwise.
export function sauceLookOf(state: AskState): SauceLook {
  return state.phase === 'answered' && state.result ? sauceLook(state.result.tally) : GOLDEN_SAUCE;
}

export function sauceShade(look: SauceLook): SauceShade {
  switch (look.tone) {
    case 'gold':
      return SAUCE_SHADES.gold;
    case 'unclear':
      return SAUCE_SHADES.unclear;
    case 'yes':
    case 'no':
      return SAUCE_SHADES[look.tone][look.strength];
  }
}
