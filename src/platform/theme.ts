// Theme plumbing: a signal holding the visitor's choice (light, dark or follow the system), applied as
// `data-theme` on <html> so styles/tokens.css picks the palette, and `token()` for canvas code that needs a colour
// as a string (ARCHITECTURE.md § Themes). Only the light palette is designed so far.
import { signal } from '@/core/signal';
import { getPref, prefReadExpression, setPref } from './prefs';
import { track } from './telemetry';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark' || v === 'system';

export const theme = signal<Theme>('system');
/** The palette actually showing; canvases subscribe to this to repaint. */
export const resolvedTheme = signal<ResolvedTheme>('light');

const tokenCache = new Map<string, string>();

function systemTheme(): ResolvedTheme {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(): void {
  const resolved = theme.get() === 'system' ? systemTheme() : (theme.get() as ResolvedTheme);
  document.documentElement.dataset['theme'] = resolved;
  tokenCache.clear();
  resolvedTheme.set(resolved);
}

let started = false;

/** Read the saved choice, apply it, and follow system changes. Call once from a client script. */
export function initTheme(): void {
  if (started) return;
  started = true;
  const saved = getPref('theme');
  if (isTheme(saved)) theme.set(saved);
  theme.subscribe((to) => {
    setPref('theme', to === 'system' ? null : to);
    track('theme_change', { to });
    apply();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (theme.get() === 'system') apply();
  });
  apply();
}

/** The computed value of a CSS custom property on <html>, e.g. token('--ink'). Cached until the theme changes. */
export function token(name: `--${string}`): string {
  let value = tokenCache.get(name);
  if (value === undefined) {
    value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    tokenCache.set(name, value);
  }
  return value;
}

/**
 * Inline script for <head> that sets `data-theme` before first paint, so a saved or system dark preference never
 * flashes the light palette. Kept here so the storage key and the resolution rule have one home.
 */
export function themeBootScript(): string {
  return (
    `(function(){var t=${prefReadExpression('theme')};` +
    `if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";` +
    `document.documentElement.dataset.theme=t})()`
  );
}
