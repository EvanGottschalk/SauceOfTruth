// A tiny localStorage-backed store for useSyncExternalStore. The snapshot stays the same object
// until the stored text changes, it updates across browser tabs, and the server render always
// sees `serverValue`. Storage that is blocked or full is treated as empty.

export interface LocalStore<T> {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  setRaw: (raw: string | null) => void; // null removes the key
}

export function createLocalStore<T>(
  key: string,
  parse: (raw: string | null) => T,
  serverValue: T,
): LocalStore<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined; // undefined = not read yet
  let cached = serverValue;

  const readRaw = () => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  return {
    subscribe(onChange) {
      listeners.add(onChange);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key || e.key === null) onChange(); // Another tab changed it
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot() {
      const raw = readRaw();
      if (raw !== cachedRaw) {
        cachedRaw = raw;
        cached = parse(raw);
      }
      return cached;
    },
    getServerSnapshot: () => serverValue,
    setRaw(raw) {
      try {
        if (raw === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, raw);
      } catch {
        // Not saved; the snapshot keeps the old value
      }
      for (const listener of listeners) listener();
    },
  };
}
