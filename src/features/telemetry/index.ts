// What gets reported about a visit (ARCHITECTURE.md § Telemetry), recorded in one place by watching signals and the
// DOM, so no other feature has to know telemetry exists. Every property is an id or an enumeration; nothing a
// visitor typed or could be identified by is ever read. The list and the reasons are in docs/decisions.md.
import { music } from '@/audio';
import { movements, site, type MovementId } from '@/content/site';
import type { WorkId } from '@/content/works';
import { lang } from '@/platform/i18n';
import { getPref } from '@/platform/prefs';
import { reportError, track, type OutboundId } from '@/platform/telemetry';
import { bloom } from '@/stage';

/** The movement being read is the one crossing a thin band across the middle of the screen (as in the header). */
const READING_BAND = '-50% 0px -49% 0px';

function watchMusic(): void {
  // Sound coming back on because it was left on last time is the remembered setting, not a choice made now.
  let remembered = getPref('sound') === 'on';
  music.soundOn.subscribe((on) => {
    const restored = on && remembered;
    remembered = false;
    if (!restored) track('sound', { on });
  });
  // Only the programme changes the piece (docs/design.md § Music), so every change is the visitor's choice.
  music.state.subscribe((now, was) => {
    if (now.id !== was.id) track('piece', { id: now.id });
  });
}

function watchColour(): void {
  const stop = bloom.subscribe((v) => {
    if (v < 1) return;
    track('colour-full');
    stop();
  });
}

function watchMovements(): void {
  const known = new Set<string>(movements.map((m) => m.id));
  const seen = new Set<string>(['overture']); // the overture is the page view itself
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset['movement'];
        if (!entry.isIntersecting || !id || !known.has(id) || seen.has(id)) continue;
        seen.add(id);
        observer.unobserve(entry.target);
        track('movement', { id: id as MovementId });
      }
    },
    { rootMargin: READING_BAND },
  );
  for (const section of document.querySelectorAll('[data-movement]')) observer.observe(section);
}

/** A works row is open when a control inside it reports aria-expanded="true"; count each row's first opening. */
function watchWorks(): void {
  const opened = new Set<string>();
  const root = document.querySelector('[data-movement="works"]') ?? document.body;
  new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target as HTMLElement;
      if (el.getAttribute('aria-expanded') !== 'true' || record.oldValue === 'true') continue;
      const id = el.closest<HTMLElement>('[data-work]')?.dataset['work'];
      if (!id || opened.has(id)) continue;
      opened.add(id);
      track('work', { id: id as WorkId });
    }
  }).observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true });
}

/** The category of an outbound link, or null when it stays on this site. Never the URL. */
function outbound(a: HTMLAnchorElement): OutboundId | null {
  let url: URL;
  try {
    url = new URL(a.href, location.href);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const listed = site.links.find((l) => new URL(l.href, location.href).href === url.href);
  if (listed) return listed.id;
  if (url.origin === location.origin) return null;
  if (a.closest('[data-work]')) return 'project';
  if (url.hostname.endsWith('linkedin.com')) return 'linkedin';
  if (url.hostname === 'github.com') return 'github';
  return 'other';
}

function watchLinks(): void {
  const follow = (e: MouseEvent): void => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!(a instanceof HTMLAnchorElement)) return;
    const to = outbound(a);
    if (to) track('outbound', { to });
  };
  document.addEventListener('click', follow, { capture: true, passive: true });
  document.addEventListener('auxclick', follow, { capture: true, passive: true });
}

function watchErrors(): void {
  addEventListener('error', (e) => reportError(e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => reportError(e.reason));
}

let started = false;

/** Start recording. Idempotent; call once from the page's client script. */
export function startTelemetry(): void {
  if (started) return;
  started = true;
  watchErrors();
  watchMusic();
  watchColour();
  lang.subscribe((to) => track('language', { to }));
  watchMovements();
  watchWorks();
  watchLinks();
}
