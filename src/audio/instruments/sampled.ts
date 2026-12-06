// The sampled piano: smplr's Splendid Grand Piano (MIT code, public-domain samples), loaded with a dynamic import
// only after sound is first switched on. A subset of samples comes first (two velocity layers, a root every fourth or
// so, the rest filled in by pitch-shifting the nearest); then the whole set loads and takes over, letting notes
// already ringing on the subset finish. Samples come from smplr's default host for now (docs/tech-debt.md).
import type { Smplr } from 'smplr';
import type { Instrument } from '../instrument.ts';

const MAX_VOICES = 48;
/** Sample roots of the first, small load, spread over the keyboard. */
const FIRST_NOTES = [33, 40, 45, 50, 55, 60, 64, 69, 74, 79, 85, 91, 97];
/** The mp and mf layers cover what the page plays; the rest arrive with the full set. */
const FIRST_VELOCITIES: [number, number] = [68, 100];
/** A struck key (duration 0) has no written length; let the sample ring this long before releasing it. */
const RING_SECONDS = 2.5;
/** How long a replaced instance keeps running so its ringing notes can finish. */
const RETIRE_MS = 8000;

export function createSampled(ctx: AudioContext, destination: AudioNode): Instrument {
  let piano: Smplr | null = null;
  let loading: Promise<void> | null = null;
  const all = new Set<Smplr>();

  async function load(): Promise<void> {
    const { SplendidGrandPiano, SampleLoader, Scheduler } = await import('smplr');
    // Our scheduler already looks ahead on the audio clock; smplr's should hand every note straight through.
    const scheduler = Scheduler(ctx, { lookaheadMs: 5000 });
    const loader = SampleLoader(ctx);
    const make = (notesToLoad?: { notes: number[]; velocityRange: [number, number] }): Smplr => {
      const p = SplendidGrandPiano(ctx, {
        destination,
        maxVoices: MAX_VOICES,
        scheduler,
        loader,
        ...(notesToLoad ? { notesToLoad } : {}),
      });
      all.add(p);
      return p;
    };

    const first = make({ notes: FIRST_NOTES, velocityRange: FIRST_VELOCITIES });
    await first.ready;
    piano = first;

    // The full set, in the background; it replaces the subset when it is all here.
    const full = make();
    void full.ready
      .then(() => {
        piano = full;
        setTimeout(() => {
          first.dispose();
          all.delete(first);
        }, RETIRE_MS);
      })
      .catch(() => undefined);
  }

  return {
    load(): Promise<void> {
      loading ??= load();
      return loading;
    },
    noteOn(pitch, velocity, when, duration) {
      if (!piano) return;
      piano.start({
        note: pitch,
        velocity: Math.max(1, Math.min(127, Math.round(velocity * 127))),
        time: Math.max(when, ctx.currentTime),
        duration: duration > 0 ? duration : RING_SECONDS,
      });
    },
    allOff(when = ctx.currentTime) {
      for (const p of all) p.stop({ time: when });
    },
  };
}
