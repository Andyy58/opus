// Arriving in the Coda (docs/design.md § Sections, § Music). "In the Coda" is where its shortcut lands, or lower:
// the section's top at the top of the screen, or the page at its end where the section is too short to get there.
// While that holds, and only with the sound on, the piece plays itself from the shared position, and petals come
// loose more often; the duet (duet.ts) waits on the same thing. Leaving stops what arriving started, and nothing
// else: a piece the visitor set playing themselves plays on.
import { music } from '@/audio';
import { signal } from '@/core/signal';
import { setPetalLift, storm } from '@/stage';

/** The Coda's top counts as arrived within this band at the top of the screen (the rest of the screen is cut off). */
const TOP_BAND = '0px 0px -96% 0px';
/** How much of the end spacer ([data-page-end]) must show for the page to count as at its end. */
const AT_END = 0.9;
/** Petals come loose this many times as often in the Coda. */
const PETALS = 1.75;

/** Whether the page is in the Coda. */
export const inCoda = signal(false);

export function initArrival(): void {
  const coda = document.querySelector<HTMLElement>('#coda');
  const end = document.querySelector<HTMLElement>('[data-page-end]');
  if (!coda) return;

  let atTop = false;
  let atEnd = false;
  const place = (): void => inCoda.set(atTop || atEnd);
  new IntersectionObserver(
    ([entry]) => {
      atTop = entry?.isIntersecting ?? false;
      place();
    },
    { rootMargin: TOP_BAND },
  ).observe(coda);
  if (end) {
    new IntersectionObserver(
      ([entry]) => {
        atEnd = (entry?.intersectionRatio ?? 0) >= AT_END;
        place();
      },
      { threshold: AT_END },
    ).observe(end);
  }

  // The piece plays itself here, once per arrival: paused by the visitor, it stays paused until they come back.
  let mine = false;
  const begin = (): void => {
    if (!inCoda.get() || !music.soundOn.get() || music.state.get().playing) return;
    // Played to its end, it is answered with petals like any other play-through.
    music.play((ended) => {
      if (ended) storm();
    });
    mine = true;
  };
  inCoda.subscribe((inside) => {
    setPetalLift(inside ? PETALS : 1);
    if (inside) begin();
    else if (mine && music.state.get().playing) music.stop();
  });
  music.soundOn.subscribe((on) => {
    if (on) begin();
  });
  music.state.subscribe((s, was) => {
    if (was.playing && !s.playing) mine = false;
  });
}
