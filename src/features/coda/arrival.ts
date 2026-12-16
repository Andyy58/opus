// Arriving in the Coda (docs/design.md § Sections, § Music). While the page is in the Coda (platform/place.ts: the
// copyright line at its foot is showing), and only with the sound on, the piece plays itself from the shared
// position. The stage's petals and water, the duet (duet.ts) and the bottom bar's lid follow the same signal.
// Leaving stops what arriving started, and nothing else: a piece the visitor set playing themselves plays on.
import { music } from '@/audio';
import { inCoda, watchCoda } from '@/platform/place';
import { storm } from '@/stage';

export function initArrival(): void {
  const mark = document.querySelector<HTMLElement>('[data-copyright]');
  if (!mark) return;
  watchCoda(mark);

  // The piece plays itself here, once per arrival: paused by the visitor, it stays paused until they come back.
  let mine = false;
  const begin = (): void => {
    if (!inCoda.get() || !music.soundOn.get() || music.state.get().playing) return;
    // Played to its end, it is answered with petals like any other play-through.
    music.play('coda', (ended) => {
      if (ended) storm();
    });
    mine = true;
  };
  inCoda.subscribe((inside) => {
    if (inside) begin();
    else if (mine && music.state.get().playing) music.stop();
  });
  music.soundOn.subscribe((on) => {
    // Pressing Play can also enable sound. The bar already starts that play-through.
    if (on && music.soundSource !== 'play') begin();
  });
  music.state.subscribe((s, was) => {
    if (was.playing && !s.playing) mine = false;
  });
}
