// Which languages exist and how each is addressed: its `<html lang>` value (also the Intl locale), its root path, and
// how a visitor's choice of it is asked for and remembered. Netlify's edge function (netlify/edge-functions/language.ts)
// uses this file too, so it imports nothing.

export const locales = ['en', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

/** The value for `<html lang>` and for Intl; Chinese is marked as Simplified script. */
export const htmlLang: Record<Locale, string> = { en: 'en', zh: 'zh-Hans' };
/** The root path of each language's page (trailing slash: see astro.config.ts). */
export const localeRoot: Record<Locale, string> = { en: '/', zh: '/zh/' };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** `/?lang=en` chooses a language without script; the edge function remembers it and goes to that language's page. */
export const LANG_PARAM = 'lang';
export const chooseHref = (locale: Locale): string => `/?${LANG_PARAM}=${locale}`;

/** The cookie holding the visitor's choice, which `/` honours over the browser's language. */
export const LANG_COOKIE = 'nf_lang';
const YEAR = 60 * 60 * 24 * 365;
export const langCookie = (locale: Locale): string => `${LANG_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax`;
