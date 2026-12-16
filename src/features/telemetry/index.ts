// What gets reported about a visit (ARCHITECTURE.md § Telemetry), recorded in one place by watching signals and the
// DOM, so no other feature has to know telemetry exists. Every property is an id or an enumeration; nothing a
// visitor typed or could be identified by is ever read. The list and the reasons are in docs/decisions.md.
import { music } from '@/audio';
import { movements, site, type MovementId } from '@/content/site';
import { hiddenTune, pianoInput, staffJump, type PianoInput } from '@/platform/controls';
import { lang } from '@/platform/i18n';
import { reportError, track, type Events, type OutboundId } from '@/platform/telemetry';
import { bloom } from '@/stage';
import { watchExperience } from './experience';
import { watchWorks, workId } from './works';

/** The movement being read is the one crossing a thin band across the middle of the screen (as in the header). */
const READING_BAND = '-50% 0px -49% 0px';

function watchMusic(): void {
  music.soundOn.subscribe((on) => {
    const from = music.soundSource;
    if (from && from !== 'restore') track('sound', { on, from });
  });
  music.playStarted.subscribe((play) => {
    if (play) track('music-play', play);
  });
  const used = new Set<PianoInput>();
  pianoInput.subscribe((method) => {
    if (!method || used.has(method)) return;
    used.add(method);
    track('piano-play', { method });
  });
  hiddenTune.subscribe(() => track('hidden-tune'));
  // Only the programme changes the piece (docs/design.md § Music), so every change is the visitor's choice.
  music.state.subscribe((now, was) => {
    if (now.id !== was.id) track('piece', { id: now.id });
  });
}

function watchColour(): void {
  const pending = new Map([
    [0.25, 'colour-25'],
    [0.5, 'colour-50'],
    [0.75, 'colour-75'],
    [1, 'colour-full'],
  ] as const);
  function record(value: number): void {
    // A single change can take the meter straight to full colour.
    for (const [threshold, event] of pending) {
      if (value < threshold) break;
      pending.delete(threshold);
      track(event);
    }
    if (pending.size === 0) stop();
  }
  const stop = bloom.subscribe(record);
  record(bloom.get());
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

function jump(from: Events['navigation']['from'], id: string | null): void {
  const target = movements.find((m) => m.id === id);
  if (target) track('navigation', { from, to: target.id });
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
  staffJump.subscribe((id) => jump('staff', id));
  const follow = (e: MouseEvent): void => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!(a instanceof HTMLAnchorElement)) return;
    if (a.matches('a[href^="#"]')) {
      const id = a.hash.slice(1);
      if (a.matches('[data-nav], [data-header-id]')) jump('header', id);
      else if (a.closest('[data-staff-wrap]')) jump('staff', id);
      else if (a.closest('[data-movement="notes"]')) jump('notes', id);
      return;
    }
    const project = workId(a);
    if (project) track('project-link', { id: project });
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
  watchExperience();
  watchWorks();
  watchLinks();
}
