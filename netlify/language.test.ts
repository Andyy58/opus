// Beside the edge-functions folder, not in it: Netlify deploys every file in there as a function.
import { describe, expect, it } from 'vitest';
import language from './edge-functions/language.ts';

const CHINESE = 'zh-CN,zh;q=0.9,en;q=0.8';
const ENGLISH = 'en-US,en;q=0.9,zh;q=0.8';

/** Where a visit ends up: the redirect's target, or null when the English page at `/` is served. */
function visit(path: string, browser: string, cookie = ''): string | null {
  const headers = { 'accept-language': browser, cookie };
  return language(new Request(`https://example.test${path}`, { headers }))?.headers.get('location') ?? null;
}

describe('the language the site opens in', () => {
  it("follows the browser's first language on a first visit", () => {
    expect(visit('/', CHINESE)).toBe('/zh/');
    expect(visit('/', ENGLISH)).toBeNull();
  });

  it("puts the visitor's earlier choice before the browser's language", () => {
    expect(visit('/', CHINESE, 'theme=light; nf_lang=en')).toBeNull();
    expect(visit('/', ENGLISH, 'nf_lang=zh')).toBe('/zh/');
  });

  it('takes a new choice over an earlier one, remembers it, and keeps the rest of the query', () => {
    const request = new Request('https://example.test/?lang=en&utm_source=cv', {
      headers: { 'accept-language': CHINESE, cookie: 'nf_lang=zh' },
    });
    const response = language(request);
    expect(response?.headers.get('location')).toBe('/?utm_source=cv');
    expect(response?.headers.get('set-cookie')).toContain('nf_lang=en');
  });

  it('ignores a language the site does not have', () => {
    expect(visit('/?lang=fr', ENGLISH)).toBeNull();
    expect(visit('/?lang=fr', CHINESE, 'nf_lang=fr')).toBe('/zh/');
  });
});
