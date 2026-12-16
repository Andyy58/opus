// The dictionaries and their types: the shape every dictionary must have, typed dotted keys ("movements.works") so
// a misspelt key is a type error rather than a blank on the page, placeholders ("{n}"), lists, and dates.
// Astro components call translate()/list()/formatDate() with a locale at build time; platform/i18n binds the same
// functions to the current language in the browser.
import { en } from './en';
import { zh } from './zh';
import { monthCount, monthName, monthYear, parseYearMonth, type YearMonth } from './dates';
import type { Locale } from './locales';

export * from './locales';
export { monthCount, monthName, monthYear, parseYearMonth, type YearMonth } from './dates';

/** A role's bullet: a lead-in ("Managing concurrent state") and the text it opens to. */
export interface Point {
  readonly lead: string;
  readonly text: string;
}

/** en's shape with every leaf widened (strings to string, lists to string[]): what each dictionary must provide. */
type Shape<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends readonly string[]
      ? readonly string[]
      : T[K] extends readonly Point[]
        ? readonly Point[]
        : Shape<T[K]>;
};
export type Dict = Shape<typeof en>;

/** Every dotted path to a string, e.g. "site.title" | "experience.roles.sgcc.bullets.0.lead" | … */
type Paths<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends readonly string[]
      ? `${K}.${number}`
      : T[K] extends readonly Point[]
        ? `${K}.${number}.${keyof Point}`
        : `${K}.${Paths<T[K]>}`;
}[keyof T & string];
/** Every dotted path to a list, e.g. "experience.roles.sgcc.topics". */
type ListPaths<T> = {
  [K in keyof T & string]: T[K] extends string | readonly Point[]
    ? never
    : T[K] extends readonly string[]
      ? K
      : `${K}.${ListPaths<T[K]>}`;
}[keyof T & string];
export type Key = Paths<Dict>;
export type ListKey = ListPaths<Dict>;

/** Values for `{name}` placeholders. */
export type Vars = Readonly<Record<string, string | number>>;

export const dictionaries: Record<Locale, Dict> = { en, zh };

function walk(dict: Dict, key: string): unknown {
  let node: unknown = dict;
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part];
  return node;
}

/** Fill `{name}` placeholders; an unknown placeholder is left as written so it shows up in review. */
export function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/** Look a dotted key up in a dictionary. Typed keys make the fallback unreachable in practice. */
export function lookup(dict: Dict, key: Key, vars?: Vars): string {
  const node = walk(dict, key);
  return typeof node === 'string' ? interpolate(node, vars) : key;
}

/** A list from a dictionary (the bio's paragraphs, topics). */
export function lookupList(dict: Dict, key: ListKey): readonly string[] {
  const node = walk(dict, key);
  return Array.isArray(node) ? (node as readonly string[]) : [];
}

/** Translate for a locale; what Astro components call at build time. */
export const translate = (locale: Locale, key: Key, vars?: Vars): string => lookup(dictionaries[locale], key, vars);
export const list = (locale: Locale, key: ListKey): readonly string[] => lookupList(dictionaries[locale], key);

/**
 * A date or duration written as a small spec, so markup can carry it (`data-date="range:2024-05/2024-09"`) and the
 * language switch can re-format it in place:
 *   month:2024-05            May 2024
 *   range:2024-05/2024-09    May — Sep 2024        (the year once when both ends share it)
 *   since:2026-09            Sep 2026 — now
 *   sinceMonth:2026-09       since Sep
 *   months:4                 4 months
 *   yearNow:2026             2026 — now
 */
export type DateSpec =
  | `month:${YearMonth}`
  | `range:${YearMonth}/${YearMonth}`
  | `since:${YearMonth}`
  | `sinceMonth:${YearMonth}`
  | `months:${number}`
  | `yearNow:${number}`;

export function formatDate(locale: Locale, spec: DateSpec): string {
  const [kind, value = ''] = spec.split(':') as [string, string];
  const t = (key: Key, vars: Vars): string => translate(locale, key, vars);
  const ym = value as YearMonth;
  switch (kind) {
    case 'month':
      return monthYear(locale, ym);
    case 'range': {
      const [a, b] = value.split('/') as [YearMonth, YearMonth];
      const vars = {
        from: monthYear(locale, a),
        fromMonth: monthName(locale, a),
        to: monthYear(locale, b),
        toMonth: monthName(locale, b),
      };
      return t(parseYearMonth(a).year === parseYearMonth(b).year ? 'dates.rangeSameYear' : 'dates.range', vars);
    }
    case 'since':
      return t('dates.since', { from: monthYear(locale, ym) });
    case 'sinceMonth':
      return t('dates.sinceMonth', { month: monthName(locale, ym) });
    case 'months':
      return monthCount(locale, Number(value));
    case 'yearNow':
      return t('dates.yearNow', { year: value });
    default:
      return spec;
  }
}
