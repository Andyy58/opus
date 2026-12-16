// Telemetry: the only way the site reports anything about a visit (ARCHITECTURE.md § Telemetry). Events are a
// closed, typed list whose properties are ids and enumerations only — never free text, never anything personal.
// They are recorded centrally by features/telemetry, which observes signals and the DOM, so no other code calls
// track(). Reports go to a sink; the tracker sink hands them to the analytics script loaded by layouts/Base.astro
// in production, and drops them silently when that script is absent (development, previews, blocked, Do Not Track).
// This is the only file that may touch the tracker's global (eslint enforces it). It also writes the boot script that
// trims every report's addresses before it leaves the page (analyticsBootScript).
import type { RoleId } from '@/content/experience';
import type { Locale } from '@/content/i18n';
import type { MovementId } from '@/content/site';
import type { WorkId } from '@/content/works';
import type { PianoInput, PlaySource, SoundSource } from './controls';
import type { RollInput, RollMode } from './roll';

/** Where an outbound link goes, as a category: never the URL itself. */
export type OutboundId = 'github' | 'linkedin' | 'resume' | 'project' | 'other';

/** Every event the site may report, with its properties. Add an event here first; see ARCHITECTURE.md § Telemetry. */
export interface Events {
  /** The visitor turned the sound on or off. */
  sound: { on: boolean; from: Exclude<SoundSource, 'restore'> };
  /** First use of each piano input method and the first discovery of the hidden tune. */
  'piano-play': { method: PianoInput };
  'hidden-tune': Record<string, never>;
  /** Play-throughs actually started by the visitor or automatically in the Coda. */
  'music-play': { from: PlaySource; id: string; sound: boolean };
  /** The visitor chose another piece from the programme. */
  piece: { id: string };
  /** The visitor switched language. */
  language: { to: Locale };
  /** A movement became the one being read, the first time in this page view. */
  movement: { id: MovementId };
  /** An intentional section jump, distinct from passing a movement on the way there. */
  navigation: { from: 'staff' | 'header' | 'notes'; to: MovementId };
  /** First use of each way of navigating the Experience roll, per page view. */
  'experience-use': { method: RollInput };
  /** Each distinct role viewed, with its order in this page view (regardless of timeline order). */
  'experience-view': {
    id: RoleId;
    depth: '1' | '2' | '3' | '4' | '5' | '6+';
    via: Exclude<RollMode, 'play'>;
  };
  /** A works row was opened, the first time in this page view. */
  work: { id: WorkId };
  /** First pause on the visible description, including the initially expanded row. */
  'work-view': { id: WorkId };
  /** A repository link was followed from a work. */
  'project-link': { id: WorkId };
  /** An external link was followed. */
  outbound: { to: OutboundId };
  /** Each quarter of the colour meter, once per page view. */
  'colour-25': Record<string, never>;
  'colour-50': Record<string, never>;
  'colour-75': Record<string, never>;
  'colour-full': Record<string, never>;
  /** An uncaught error: its message, cut short. Reported only through reportError(). */
  error: { message: string };
}
export type EventName = keyof Events;
type Props = Readonly<Record<string, string | number | boolean>>;

/** Receives every report. Swap it with setSink() (e.g. in a test, or for another provider). */
export interface TelemetrySink {
  track(event: string, props?: Props): void;
}

/** Reports nothing. The sink wherever there is no browser. */
export const noopSink: TelemetrySink = { track() {} };

interface Tracker {
  track?: (event: string, data?: Props) => unknown;
}

/** Hands reports to the analytics script's global when it is there; queues nothing, drops silently otherwise. */
const trackerSink: TelemetrySink = {
  track(event, props) {
    const tracker = (globalThis as { umami?: Tracker }).umami;
    if (typeof tracker?.track !== 'function') return;
    try {
      tracker.track(event, props && Object.keys(props).length > 0 ? props : undefined);
    } catch {
      // Analytics must never break the page.
    }
  },
};

let sink: TelemetrySink = typeof window === 'undefined' ? noopSink : trackerSink;

/** Replace the sink; returns the previous one. */
export function setSink(next: TelemetrySink): TelemetrySink {
  const previous = sink;
  sink = next;
  return previous;
}

type Args<E extends EventName> = Events[E] extends Record<string, never> ? [] : [props: Events[E]];

/** Report an event. Only features/telemetry calls this. */
export function track<E extends Exclude<EventName, 'error'>>(event: E, ...props: Args<E>): void {
  sink.track(event, props[0]);
}

/** The global function the tracker calls before every report (`data-before-send` in layouts/Base.astro). */
export const BEFORE_SEND = 'opusBeforeSend';

/**
 * The inline script that defines BEFORE_SEND, written into the page ahead of the tracker so the first page view
 * passes through it too. Of a report's page address it keeps the path and the campaign tags (`utm_*` query
 * parameters) and drops every other parameter and the fragment. The referrer keeps its site and path and loses its
 * query and fragment, so where visitors come from is still counted without what they searched for there.
 */
export function analyticsBootScript(): string {
  return (
    `(function(){function clean(u,tags){try{var x=new URL(u,location.origin),q=new URLSearchParams();` +
    `if(tags)x.searchParams.forEach(function(v,k){if(/^utm_/.test(k))q.append(k,v)});` +
    `x.search=q.toString();x.hash="";return x.origin===location.origin?x.pathname+x.search:x.href}` +
    `catch(e){return String(u).split(/[?#]/)[0]}}` +
    `window.${BEFORE_SEND}=function(type,p){if(p&&typeof p.url==="string")p.url=clean(p.url,true);` +
    `if(p&&typeof p.referrer==="string"&&p.referrer)p.referrer=clean(p.referrer,false);return p}})()`
  );
}

const MAX_ERRORS = 3;
const MAX_MESSAGE = 80;
const reported = new Set<string>();

/** Report an uncaught error: message only, cut to ~80 characters, each message once, at most three a page view. */
export function reportError(error: unknown): void {
  if (reported.size >= MAX_ERRORS) return;
  const raw = error instanceof Error ? error.message || error.name : typeof error === 'string' ? error : 'unknown';
  // Addresses can carry a query string; the kind of error is what matters, so they are cut out.
  const message =
    raw
      .replace(/\b[a-z][\w+.-]*:\/\/\S+/gi, '<url>')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_MESSAGE) || 'unknown';
  if (reported.has(message)) return;
  reported.add(message);
  sink.track('error', { message });
}
