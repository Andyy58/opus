// Umami's collector, served from our own domain (ARCHITECTURE.md § Telemetry). The tracker posts each report to
// /stats/api/send; this edge function passes it on to Umami Cloud with the visitor's address attached.
//
// A plain Netlify rewrite cannot do that: Umami's collector sits behind Cloudflare, which names whoever connects as
// the client, and with a rewrite that is Netlify's server (so every visit looked as if it came from Ashburn,
// Virginia, and visitors on the same browser could merge into one). Umami Cloud reads its own `x-umami-client-ip`
// header first, so the address Netlify saw the visitor connect from goes there. Umami uses it for the visit's
// location and to tell visitors apart; see docs/decisions.md (2026-12-08) for what it keeps.

const COLLECTOR = 'https://gateway.umami.is/api/send';

/** The part of Netlify's edge-function context used here (types from `@netlify/edge-functions`, not a dependency). */
interface Context {
  /** The address the visitor connected to Netlify from. */
  ip: string;
}

/** Headers passed on from the tracker's request: its own `x-umami-*` headers and the two Umami reads from a browser. */
function forwarded(request: Request, ip: string): Headers {
  const headers = new Headers();
  for (const [name, value] of request.headers) {
    if (name.startsWith('x-umami-') || name === 'content-type' || name === 'user-agent') headers.set(name, value);
  }
  // Set last, so a visitor cannot choose their own address by sending the header themselves.
  headers.set('x-umami-client-ip', ip);
  headers.set('x-forwarded-for', ip);
  return headers;
}

export default async function statsSend(request: Request, context: Context): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  try {
    const sent = await fetch(COLLECTOR, {
      method: 'POST',
      headers: forwarded(request, context.ip),
      body: await request.text(),
    });
    return new Response(sent.body, {
      status: sent.status,
      headers: { 'Content-Type': sent.headers.get('Content-Type') ?? 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    // Analytics must never break the page; the tracker ignores a failed send.
    return new Response(null, { status: 502 });
  }
}

export const config = { path: '/stats/api/send' };
