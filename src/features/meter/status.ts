// What the meter and the header's colour tag say for a colour value: pure choice of dictionary keys, so the build
// (Meter.astro) and the browser (index.ts) pick the same words.
import type { Key } from '@/content/i18n';

/** The short status: "Monochrome", "n% in colour", "In full colour". */
export function statusKey(v: number): Key {
  return v <= 0 ? 'meter.mono' : v >= 1 ? 'meter.full' : 'meter.pct';
}

/** The `{n}` of a status text: the whole percentage, formatted for the language. */
export function percent(v: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(Math.round(v * 100));
}
