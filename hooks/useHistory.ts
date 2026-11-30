'use client';
// "Past Prophecies": the question history, kept in this browser's localStorage only.
// Read through useSyncExternalStore, so it stays in sync across components and browser tabs,
// and the server render (which has no localStorage) always sees an empty history.
import { useSyncExternalStore } from 'react';
import { HISTORY_CONFIG } from '@config/ui_config';
import { addProphecy, NO_PROPHECIES, parseProphecies, type Prophecy } from '@/lib/temple/history';

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: readonly Prophecy[] = NO_PROPHECIES;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(HISTORY_CONFIG.storageKey);
  } catch {
    return null; // Storage blocked (e.g. some private-browsing modes)
  }
}

// Returns the same array until the stored text changes, as useSyncExternalStore requires.
function getSnapshot(): readonly Prophecy[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseProphecies(raw);
  }
  return cached;
}

const getServerSnapshot = () => NO_PROPHECIES;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === HISTORY_CONFIG.storageKey || e.key === null) onChange(); // Other tabs
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function write(list: readonly Prophecy[] | null) {
  try {
    if (list) window.localStorage.setItem(HISTORY_CONFIG.storageKey, JSON.stringify(list));
    else window.localStorage.removeItem(HISTORY_CONFIG.storageKey);
  } catch {
    // Full or blocked storage: the history just isn't saved
  }
  for (const listener of listeners) listener();
}

export function useHistory() {
  const prophecies = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    prophecies,
    add: (entry: Omit<Prophecy, 'id' | 'askedAt'>) =>
      write(
        addProphecy(
          getSnapshot(),
          { ...entry, id: crypto.randomUUID(), askedAt: Date.now() },
          HISTORY_CONFIG.maxEntries,
        ),
      ),
    clear: () => write(null),
  };
}
