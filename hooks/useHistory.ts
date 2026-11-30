'use client';
// "Past Prophecies": the question history, kept in this browser's localStorage only.
import { useSyncExternalStore } from 'react';
import { HISTORY_CONFIG } from '@config/ui_config';
import { addProphecy, NO_PROPHECIES, parseProphecies, type Prophecy } from '@/lib/temple/history';
import { createLocalStore } from '@/lib/temple/localStore';

const store = createLocalStore(HISTORY_CONFIG.storageKey, parseProphecies, NO_PROPHECIES);

export function useHistory() {
  const prophecies = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  return {
    prophecies,
    add: (entry: Omit<Prophecy, 'id' | 'askedAt'>) =>
      store.setRaw(
        JSON.stringify(
          addProphecy(
            store.getSnapshot(),
            { ...entry, id: crypto.randomUUID(), askedAt: Date.now() },
            HISTORY_CONFIG.maxEntries,
          ),
        ),
      ),
    clear: () => store.setRaw(null),
  };
}
