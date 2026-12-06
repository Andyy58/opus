// Dates and counts through Intl, for the current language (ARCHITECTURE.md § Languages): months are written as
// "YYYY-MM" in the data and become "May 2024" / "2024年5月" here. Only the patterns that join them live in the
// dictionaries (`dates.*`); index.ts combines the two in formatDate().
import { htmlLang, type Locale } from './locales';

/** A month in the data, e.g. '2024-05'. */
export type YearMonth = `${number}-${number}`;

/** Year and month (1–12) of a YearMonth. */
export function parseYearMonth(ym: YearMonth): { year: number; month: number } {
  const [year = 0, month = 1] = ym.split('-').map(Number);
  return { year, month };
}

// Mid-month in UTC, so no time zone can move the date into a neighbouring month.
const toDate = (ym: YearMonth): Date => {
  const { year, month } = parseYearMonth(ym);
  return new Date(Date.UTC(year, month - 1, 15));
};

const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();
function dateFormat(locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const id = `d:${locale}:${JSON.stringify(options)}`;
  let f = cache.get(id) as Intl.DateTimeFormat | undefined;
  if (!f) cache.set(id, (f = new Intl.DateTimeFormat(htmlLang[locale], { ...options, timeZone: 'UTC' })));
  return f;
}

/** "May 2024" / "2024年5月". */
export const monthYear = (locale: Locale, ym: YearMonth): string =>
  dateFormat(locale, { year: 'numeric', month: 'short' }).format(toDate(ym));

/** "May" / "5月". */
export const monthName = (locale: Locale, ym: YearMonth): string =>
  dateFormat(locale, { month: 'short' }).format(toDate(ym));

/** "4 months" / "4个月". */
export function monthCount(locale: Locale, n: number): string {
  const id = `n:${locale}`;
  let f = cache.get(id) as Intl.NumberFormat | undefined;
  if (!f) {
    f = new Intl.NumberFormat(htmlLang[locale], { style: 'unit', unit: 'month', unitDisplay: 'long' });
    cache.set(id, f);
  }
  return f.format(n);
}
