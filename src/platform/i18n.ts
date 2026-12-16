// The language runtime. Both pages are prerendered; switching swaps the marked text in place (nothing reloads, so
// music and colour carry on), sets <html lang>, rewrites the URL between / and /zh/, and remembers the choice
// (ARCHITECTURE.md § Languages, docs/design.md § Language).
//
// Markup contract (what Astro components write and what swapText re-renders):
//   data-i18n="movements.works"                          → the element's text is that key
//   data-i18n="roll.of" data-i18n-vars='{"n":1,"total":5}' → … with its {placeholders} filled
//   data-date="range:2024-05/2024-09"                    → the element's text is that date, formatted (DateSpec)
//   data-i18n-attr="aria-label:switch.label title:switch.title"  → each attribute is set from its key
//
// Code that writes text itself calls t(), list() and date(), and re-renders on `lang.subscribe`.
import { signal } from '@/core/signal';
import {
  dictionaries,
  formatDate,
  htmlLang,
  isLocale,
  localeRoot,
  lookup,
  lookupList,
  type DateSpec,
  type Key,
  type ListKey,
  type Locale,
  type Vars,
} from '@/content/i18n';
import { setPref } from './prefs';

/** Netlify's language redirect honours this cookie over Accept-Language (see netlify.toml). */
const COOKIE = 'nf_lang';
const YEAR = 60 * 60 * 24 * 365;

function pageLocale(): Locale {
  if (typeof document === 'undefined') return 'en';
  return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
}

export const lang = signal<Locale>(pageLocale());

/** The current language's text for `key`, with `{placeholders}` filled from `vars`. */
export function t(key: Key, vars?: Vars): string {
  return lookup(dictionaries[lang.get()], key, vars);
}

/** A list (e.g. a role's topics) in the current language. */
export function list(key: ListKey): readonly string[] {
  return lookupList(dictionaries[lang.get()], key);
}

/** A date or duration in the current language; see DateSpec in content/i18n for the forms. */
export function date(spec: DateSpec): string {
  return formatDate(lang.get(), spec);
}

function readVars(el: HTMLElement): Vars | undefined {
  const raw = el.dataset['i18nVars'];
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as Vars;
  } catch {
    return undefined;
  }
}

/** Re-render every marked element under `root` in the current language. */
export function swapText(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset['i18n'];
    if (key) el.textContent = t(key as Key, readVars(el));
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-date]')) {
    const spec = el.dataset['date'];
    if (spec) el.textContent = date(spec as DateSpec);
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of (el.dataset['i18nAttr'] ?? '').split(/\s+/)) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr, t(key as Key));
    }
  }
}

/** The current URL moved to the other language's root, keeping the rest of the path, query and hash. */
function pathFor(to: Locale, path: string): string {
  const rest = path.replace(/^\/zh(\/|$)/, '/');
  return to === 'en' ? rest : localeRoot.zh + rest.replace(/^\//, '');
}

function remember(to: Locale): void {
  setPref('lang', to);
  document.cookie = `${COOKIE}=${to}; path=/; max-age=${YEAR}; samesite=lax`;
}

function prefersReducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Switch the page to `to` in place. A no-op when it is already showing. */
export function setLang(to: Locale): void {
  const from = lang.get();
  if (!isLocale(to) || to === from) return;

  const swap = (): void => {
    document.documentElement.lang = htmlLang[to];
    lang.set(to);
    swapText(document);
    const { pathname, search, hash } = location;
    history.replaceState(history.state, '', pathFor(to, pathname) + search + hash);
  };

  // The cross-fade is part of the design (docs/design.md § Motion); reduced-motion visitors get an instant swap.
  if (typeof document.startViewTransition === 'function' && !document.hidden && !prefersReducedMotion()) {
    // `ready` rejects when the browser skips the animation (e.g. the tab is hidden mid-switch); the swap itself
    // still runs, so there is nothing to handle beyond keeping the rejection out of the console.
    document.startViewTransition(swap).ready.catch(() => {});
  } else {
    swap();
  }
  remember(to);
}
