// Which language the site opens in (ARCHITECTURE.md § Languages). Runs on `/` only: a link to /zh/ always stays put.
//
//   /?lang=en   the visitor chose (the seal's link, src/components/Seal.astro): remember it, go to that page
//   /           what they chose before (the cookie); failing that, Chinese for a browser whose first language is
//               Chinese; otherwise the English page that is already here
//
// Not a Netlify redirect rule: those are cached without regard to the cookie, so a visitor who had chosen English was
// often sent back to /zh/ by someone else's cached redirect (docs/decisions.md, 2026-12-27). An edge function without
// a `cache` setting runs before Netlify's cache, so every answer here is the visitor's own.
import {
  isLocale,
  LANG_COOKIE,
  LANG_PARAM,
  langCookie,
  localeRoot,
  type Locale,
} from '../../src/content/i18n/locales.ts';

function remembered(request: Request): Locale | null {
  for (const pair of (request.headers.get('cookie') ?? '').split(';')) {
    const [name, value] = pair.trim().split('=');
    if (name === LANG_COOKIE && isLocale(value)) return value;
  }
  return null;
}

/** The browser's first language decides; Chinese further down its list does not. */
function preferred(request: Request): Locale {
  return /^\s*zh\b/i.test(request.headers.get('accept-language') ?? '') ? 'zh' : 'en';
}

export default function language(request: Request): Response | undefined {
  const url = new URL(request.url);
  const chosen = url.searchParams.get(LANG_PARAM);
  const to = isLocale(chosen) ? chosen : (remembered(request) ?? preferred(request));
  if (!isLocale(chosen) && to === 'en') return undefined; // carry on to the page at `/`

  // The rest of the query (campaign tags) goes along; the browser carries the #fragment itself.
  url.searchParams.delete(LANG_PARAM);
  const headers = new Headers({ Location: localeRoot[to] + url.search, 'Cache-Control': 'no-store' });
  if (isLocale(chosen)) headers.set('Set-Cookie', langCookie(chosen));
  return new Response(null, { status: 302, headers });
}

// If this ever fails, the visitor gets the English page rather than an error.
export const config = { path: '/', onError: 'bypass' };
