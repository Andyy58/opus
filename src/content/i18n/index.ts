// The dictionaries and their types: which locales exist, the shape every dictionary must have, and typed
// dotted keys ("movements.works") so a misspelt key is a type error rather than a blank on the page.
import { en } from './en';
import { zh } from './zh';

export const locales = ['en', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

/** The value for `<html lang>`; Chinese is marked as Simplified script. */
export const htmlLang: Record<Locale, string> = { en: 'en', zh: 'zh-Hans' };
/** The root path of each language's page (trailing slash: see astro.config.ts). */
export const localeRoot: Record<Locale, string> = { en: '/', zh: '/zh/' };

/** en's shape with every leaf widened to string: what each dictionary must provide, no more, no less. */
type Shape<T> = { readonly [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Dict = Shape<typeof en>;

/** Every dotted path to a string leaf, e.g. "site.title" | "movements.overture" | … */
type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];
export type Key = Paths<Dict>;

export const dictionaries: Record<Locale, Dict> = { en, zh };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** Look a dotted key up in a dictionary. Typed keys make the fallback unreachable in practice. */
export function lookup(dict: Dict, key: Key): string {
  let node: unknown = dict;
  for (const part of key.split('.')) node = (node as Record<string, unknown>)[part];
  return typeof node === 'string' ? node : key;
}

/** Translate for a locale; what Astro components call at build time. */
export const translate = (locale: Locale, key: Key): string => lookup(dictionaries[locale], key);
