// Which languages exist and how each is addressed: its `<html lang>` value (also the Intl locale) and its root path.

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
