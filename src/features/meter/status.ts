// What the meter and the header's colour tag say for a colour value: pure choice of dictionary keys, so the build
// (Meter.astro) and the browser (index.ts) pick the same words.
import type { Key } from '@/content/i18n';

/** The short status: "Monochrome", "n% in colour", "In full colour". */
export function statusKey(v: number): Key {
  return v <= 0 ? 'meter.mono' : v >= 1 ? 'meter.full' : 'meter.pct';
}

/** The hint on how to move it along, long and short (narrow screens); null once the page is in full colour. */
export function tipKeys(v: number): { long: Key; short: Key } | null {
  if (v <= 0) return { long: 'meter.tip.start', short: 'meter.tip.startShort' };
  if (v < 0.7) return { long: 'meter.tip.more', short: 'meter.tip.moreShort' };
  if (v < 1) return { long: 'meter.tip.near', short: 'meter.tip.nearShort' };
  return null;
}

/** Fill a status text: `{n}` becomes the whole percentage, formatted for the language. */
export function fillStatus(text: string, v: number, locale: string): string {
  return text.replace('{n}', new Intl.NumberFormat(locale).format(Math.round(v * 100)));
}
