// Arriving in the Coda (docs/design.md § Sections, § Music). While the page is in the Coda (platform/place.ts), and
// only with the sound on, the piece plays itself from the shared position, and petals come loose more often; the
// duet (duet.ts) and the bottom bar's lid wait on the same thing. Leaving stops what arriving started, and nothing
// else: a piece the visitor set playing themselves plays on.
import { music } from '@/audio';
import { inCoda, watchCoda } from '@/platform/place';
import { setPetalLift, storm } from '@/stage';

/** Petals come loose this many times as often in the Coda. */
const PETALS = 1.75;

export function initArrival(): void {
  const coda = document.querySelector<HTMLElement>('#coda');
  if (!coda) return;
  watchCoda(coda, document.querySelector<HTMLElement>('[data-page-end]'));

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
