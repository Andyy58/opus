// A tiny observable value. Shared state (language, theme, bloom, sound, transport) is a handful of these,
// so features subscribe instead of polling or importing each other (ARCHITECTURE.md § Signals).

export type Listener<T> = (value: T, previous: T) => void;

export interface Signal<T> {
  get(): T;
  set(value: T): void;
  /** Returns a function that removes the listener. */
  subscribe(listener: Listener<T>): () => void;
}

export function signal<T>(initial: T, equals: (a: T, b: T) => boolean = Object.is): Signal<T> {
  let value = initial;
  const listeners = new Set<Listener<T>>();

  return {
    get: () => value,
    set(next) {
      // Equal sets are dropped so subscribers can do real work (repaint, swap text) without guarding.
      if (equals(value, next)) return;
      const previous = value;
      value = next;
      // Copy first: a listener may unsubscribe itself (or others) while we iterate.
      for (const listener of [...listeners]) listener(next, previous);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
