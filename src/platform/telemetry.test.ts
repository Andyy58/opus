import { describe, expect, it } from 'vitest';
import { analyticsBootScript, BEFORE_SEND } from './telemetry';

type Payload = { url?: string; referrer?: string; name?: string };

/** Run the boot script against a stand-in page at https://azyyang.dev and return the hook it defines. */
function hook(): (type: string, payload: Payload) => Payload {
  const window: Record<string, unknown> = {};
  const location = { origin: 'https://azyyang.dev' };
  new Function('window', 'location', analyticsBootScript())(window, location);
  return window[BEFORE_SEND] as (type: string, payload: Payload) => Payload;
}

describe('what an analytics report says about addresses', () => {
  it('keeps the campaign tags of the page address and drops every other parameter and the fragment', () => {
    const sent = hook()('event', { url: '/zh/?utm_source=linkedin&q=secret&utm_campaign=launch#works' });
    expect(sent.url).toBe('/zh/?utm_source=linkedin&utm_campaign=launch');
  });

  it('keeps the referring site and path, without its query or fragment', () => {
    const sent = hook()('event', { url: '/', referrer: 'https://www.google.com/search?q=andy+yang#top' });
    expect(sent.referrer).toBe('https://www.google.com/search');
  });

  it('leaves an address with nothing to remove, and reports without addresses, as they are', () => {
    const send = hook();
    expect(send('event', { url: '/', referrer: '' })).toEqual({ url: '/', referrer: '' });
    expect(send('event', { name: 'sound' })).toEqual({ name: 'sound' });
  });
});
