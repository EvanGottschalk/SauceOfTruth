'use client';
// True when the user's OS asks for reduced motion. False during the server render.
import { useSyncExternalStore } from 'react';
import { REDUCED_MOTION_QUERY } from '@config/ui_config';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}
