'use client';
// A sage's head bob. `nod()` plays it once when the user causes it (hover, click, keyboard
// focus); it also plays on its own at random times (SAGE_PASSIVE_BOB in config/ui_config.ts).
// After a user's bob on any sage, every sage's passive bobs pause for
// SAGE_PASSIVE_BOB.pauseAfterUserBobMs. `nodding` is true while it plays: Wizard.tsx then adds a
// class that runs the frame swap in globals.css.
import { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION, REDUCED_MOTION_QUERY, SAGE_PASSIVE_BOB } from '@config/ui_config';

const randomDelayMs = () =>
  SAGE_PASSIVE_BOB.minDelayMs +
  Math.random() * Math.max(0, SAGE_PASSIVE_BOB.maxDelayMs - SAGE_PASSIVE_BOB.minDelayMs);

// Shared by all the sages: a performance.now() time until which every passive bob is skipped.
let passivePausedUntil = 0;

export function useSageNod(): { nodding: boolean; nod: () => void } {
  const [nodding, setNodding] = useState(false);
  const endTimer = useRef<number | undefined>(undefined);

  const play = useCallback(() => {
    if (endTimer.current !== undefined) return; // Already bobbing: let it finish
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return; // Holds still
    setNodding(true);
    endTimer.current = window.setTimeout(() => {
      endTimer.current = undefined;
      setNodding(false);
    }, MOTION.sageNodMs);
  }, []);

  // A bob the user caused. It pauses every sage's passive bobs, even if this sage was already
  // bobbing.
  const nod = useCallback(() => {
    passivePausedUntil = performance.now() + SAGE_PASSIVE_BOB.pauseAfterUserBobMs;
    play();
  }, [play]);

  useEffect(() => {
    const timers = endTimer;
    return () => window.clearTimeout(timers.current);
  }, []);

  // Passive bobs, each after its own random wait. One that falls in a pause is skipped, and the
  // next random wait starts.
  useEffect(() => {
    if (!SAGE_PASSIVE_BOB.enabled) return;
    let next: number;
    const schedule = () => {
      next = window.setTimeout(() => {
        if (performance.now() >= passivePausedUntil) play();
        schedule();
      }, randomDelayMs());
    };
    schedule();
    return () => window.clearTimeout(next);
  }, [play]);

  return { nodding, nod };
}
