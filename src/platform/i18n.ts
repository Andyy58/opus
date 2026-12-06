// The language runtime. Both pages are prerendered; switching swaps the marked text in place (nothing reloads, so
// music and colour carry on), sets <html lang>, rewrites the URL between / and /zh/, and remembers the choice
// (ARCHITECTURE.md § Languages, docs/design.md § Language).
//
// Markup contract:
//   data-i18n="movements.works"                       → the element's text is that key
//   data-i18n-attr="aria-label:switch.label title:switch.title"  → each attribute is set from its key
import { signal } from '@/core/signal';
import { dictionaries, htmlLang, isLocale, localeRoot, lookup, type Key, type Locale } from '@/content/i18n';
import { setPref } from './prefs';
import { track } from './telemetry';

/** Netlify's language redirect honours this cookie over Accept-Language (see netlify.toml). */
const COOKIE = 'nf_lang';
const YEAR = 60 * 60 * 24 * 365;

function pageLocale(): Locale {
  if (typeof document === 'undefined') return 'en';
  return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
}

export const lang = signal<Locale>(pageLocale());

export function t(key: Key): string {
  return lookup(dictionaries[lang.get()], key);
}

function swapText(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset['i18n'];
    if (key) el.textContent = t(key as Key);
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
    lang.set(to);
    document.documentElement.lang = htmlLang[to];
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
  track('lang_switch', { from, to });
}
