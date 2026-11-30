'use client';
// The sound on/off choice (off by default, remembered in localStorage), and the hook that plays
// effects as the Temple's state changes.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { SOUND_CONFIG } from '@config/sound';
import type { AskState } from '@/lib/temple/askState';
import { soundsForTransition } from '@/lib/temple/askSounds';
import { playSound } from '@/lib/temple/audio';
import { createLocalStore } from '@/lib/temple/localStore';

const store = createLocalStore(
  SOUND_CONFIG.storageKey,
  (raw) => raw === SOUND_CONFIG.storedOnValue,
  false,
);

export function useSoundSetting() {
  const enabled = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return {
    enabled,
    toggle: () => {
      store.setRaw(enabled ? null : SOUND_CONFIG.storedOnValue);
      if (!enabled) playSound(SOUND_CONFIG.confirmSound); // So the visitor hears it's on
    },
  };
}

// Plays the effects for each change of `state` (see lib/temple/askSounds.ts) while sound is on.
export function useAskSounds(state: AskState, enabled: boolean) {
  const previous = useRef(state);
  useEffect(() => {
    const prev = previous.current;
    previous.current = state;
    if (!enabled) return;
    for (const sound of soundsForTransition(prev, state)) playSound(sound);
  }, [state, enabled]);
}
