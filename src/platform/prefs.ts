// Visitor preferences that survive a reload. The only module allowed to touch localStorage (eslint enforces it),
// so storage failures (private mode, disabled storage, quota) are handled in one place and never break the page.

export interface Prefs {
  lang: string;
  theme: string;
  /** The bottom bar's lid: 'shut' or 'open'. */
  lid: string;
  /** Sound: 'on' or 'off'. */
  sound: string;
  /** How much of the background wash shows, as a whole percentage ('0'–'99'); absent means all of it. */
  wash: string;
}
export type PrefKey = keyof Prefs;

const PREFIX = 'opus:';
const storageKey = (key: PrefKey): string => PREFIX + key;

function storage(): Storage | null {
  try {
    // Merely reading `localStorage` can throw (e.g. Safari with storage blocked).
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function getPref<K extends PrefKey>(key: K): Prefs[K] | null {
  try {
    return storage()?.getItem(storageKey(key)) ?? null;
  } catch {
    return null;
  }
}

export function setPref<K extends PrefKey>(key: K, value: Prefs[K] | null): void {
  try {
    const s = storage();
    if (!s) return;
    if (value === null) s.removeItem(storageKey(key));
    else s.setItem(storageKey(key), value);
  } catch {
    // A preference that cannot be saved is simply not remembered.
  }
}

/**
 * A JavaScript expression (as source text) that reads a preference with the same safety, for inline scripts that
 * must run before any module loads, such as the theme's no-flash script in layouts/Base.astro.
 */
export function prefReadExpression(key: PrefKey): string {
  return `(function(){try{return localStorage.getItem(${JSON.stringify(storageKey(key))})}catch(e){return null}})()`;
}
