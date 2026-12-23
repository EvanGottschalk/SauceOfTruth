'use client';
// A sage's head bob. `nod()` plays it once (hover, click, keyboard focus); it also plays on its
// own at random times (SAGE_PASSIVE_BOB in config/ui_config.ts). `nodding` is true while it
// plays: Wizard.tsx then adds a class that runs the frame swap in globals.css.
import { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION, REDUCED_MOTION_QUERY, SAGE_PASSIVE_BOB } from '@config/ui_config';

const randomDelayMs = () =>
  SAGE_PASSIVE_BOB.minDelayMs +
  Math.random() * Math.max(0, SAGE_PASSIVE_BOB.maxDelayMs - SAGE_PASSIVE_BOB.minDelayMs);

export function useSageNod(): { nodding: boolean; nod: () => void } {
  const [nodding, setNodding] = useState(false);
  const endTimer = useRef<number | undefined>(undefined);

  const nod = useCallback(() => {
    if (endTimer.current !== undefined) return; // Already bobbing: let it finish
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return; // Holds still
    setNodding(true);
    endTimer.current = window.setTimeout(() => {
      endTimer.current = undefined;
      setNodding(false);
    }, MOTION.sageNodMs);
  }, []);

  useEffect(() => {
    const timers = endTimer;
    return () => window.clearTimeout(timers.current);
  }, []);

  // Passive bobs, each after its own random wait
  useEffect(() => {
    if (!SAGE_PASSIVE_BOB.enabled) return;
    let next: number;
    const schedule = () => {
      next = window.setTimeout(() => {
        nod();
        schedule();
      }, randomDelayMs());
    };
    schedule();
    return () => window.clearTimeout(next);
  }, [nod]);

  return { nodding, nod };
}
