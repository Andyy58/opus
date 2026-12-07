// The sampled piano: smplr's Splendid Grand Piano (MIT code, public-domain samples), loaded with a dynamic import
// only after sound is first switched on. A subset of samples comes first (two velocity layers, a root every fourth or
// so, the rest filled in by pitch-shifting the nearest); then the full set loads and takes over, letting notes
// already ringing on the subset finish. Samples come from smplr's default host (docs/decisions.md).
//
// The full set is not every recording. Decoded, all 226 of them come to about 537 MB, which is more than a phone's
// browser lets a tab hold, so only the recordings the pieces need are loaded (core/piano.ts): the loudest layer is
// left out (a few notes in a thousand reach it; they play on the one below), and in every other layer only the
// roots within a semitone of a note the pieces play there. Each layer is its own instance, loading its own roots.
// Each recording is then cut a little after the furthest any note reaches into it (trim.ts). The cut is worked out
// for the full set; while only the subset is here, a long note shifted further than a semitone may end early.
import type { Smplr } from 'smplr';
import { longestUse, neededRoots, type Layer, type Played } from '@/core/piano';
import { VELOCITY_SPREAD } from '@/core/transport';
import type { Instrument } from '../instrument.ts';
import { trimmingLoader } from './trim.ts';

const MAX_VOICES = 48;
/** Sample roots of the first, small load, spread over the keyboard. */
const FIRST_NOTES = [33, 40, 45, 50, 55, 60, 64, 69, 74, 79, 85, 91, 97];
/** The pp and mp layers (velocities 41–84) cover most of what the pieces play; the rest arrive with the full set. */
const FIRST_VELOCITIES: [number, number] = [41, 84];
/** The loudest velocity loaded: the ff layer above it is left out. */
const LOUDEST = 100;
/** A note is played from a recording at most this many semitones away. */
const REACH = 1;
/** A struck key (duration 0) has no written length; let the sample ring this long before releasing it. */
const RING_SECONDS = 2.5;
/** How long a note fades out after its key is let go, seconds (smplr's own default for this piano). */
const RELEASE = 0.5;
/** No recording is cut shorter than a struck key, shifted up as far as a note may be, can reach. */
const SHORTEST = (RING_SECONDS + RELEASE) * 2 ** (REACH / 12);
/** How long a replaced instance keeps running so its ringing notes can finish. */
const RETIRE_MS = 8000;

/** An instance and the velocities it has samples for. smplr drops a note whose velocity none of them covers. */
interface Part {
  readonly piano: Smplr;
  readonly range: readonly [number, number];
}

/** The part for a velocity: the one covering it, else the nearest, with the velocity brought into its range. */
function route(parts: readonly Part[], velocity: number): { piano: Smplr; velocity: number } | null {
  let best: { piano: Smplr; velocity: number; off: number } | null = null;
  for (const { piano, range } of parts) {
    const v = Math.max(range[0], Math.min(range[1], velocity));
    const off = Math.abs(v - velocity);
    if (!best || off < best.off) best = { piano, velocity: v, off };
  }
  return best;
}

type Layers = (typeof import('smplr'))['LAYERS'];

/** What the full set loads: for each layer, its velocities and roots; and how long to keep each recording. */
function plan(
  source: Layers,
  played: readonly Played[],
): { parts: { range: [number, number]; notes: number[] }[]; seconds: Map<string, number> } {
  const kept = source.filter((l) => (l.vel_range[1] ?? 0) <= LOUDEST);
  const layers: Layer[] = kept.map((l) => ({
    velocity: [l.vel_range[0] ?? 1, l.vel_range[1] ?? 127],
    roots: l.samples.map(([midi]) => Number(midi)),
  }));
  const files = kept.map((l) => new Map(l.samples.map(([midi, file]) => [Number(midi), String(file)])));
  const file = (i: number, midi: number): string => files[i]?.get(midi) ?? '';
  const roots = neededRoots(layers, played, { reach: REACH, spread: VELOCITY_SPREAD });
  // Layers can share recordings (ppp is pp's, filtered), and the subset's are loaded anyway. A layer may use any
  // recording that is loaded: it costs nothing and shifts less.
  const loaded = new Set<string>();
  layers.forEach((layer, i) => {
    const overlapsFirst = layer.velocity[0] <= FIRST_VELOCITIES[1] && layer.velocity[1] >= FIRST_VELOCITIES[0];
    for (const m of [...(roots[i] ?? []), ...(overlapsFirst ? FIRST_NOTES : [])]) loaded.add(file(i, m));
  });
  const notes = layers.map((layer, i) => layer.roots.filter((m) => loaded.has(file(i, m))));
  const uses = longestUse(layers, notes, played, { spread: VELOCITY_SPREAD, release: RELEASE });
  const seconds = new Map([...loaded].map((name) => [name, SHORTEST]));
  uses.forEach((use, i) => {
    for (const [m, s] of use) seconds.set(file(i, m), Math.max(seconds.get(file(i, m)) ?? 0, s));
  });
  const parts = layers.flatMap((layer, i) =>
    (notes[i] ?? []).length > 0 ? [{ range: layer.velocity as [number, number], notes: notes[i] ?? [] }] : [],
  );
  return { parts, seconds };
}

/** `played` gives every note the pieces play (with its longest hold); it is asked once, before anything loads. */
export function createSampled(
  ctx: AudioContext,
  destination: AudioNode,
  played: () => Promise<readonly Played[]>,
): Instrument {
  let parts: Part[] = [];
  let loading: Promise<void> | null = null;
  const all = new Set<Smplr>();

  async function load(): Promise<void> {
    const [{ LAYERS, SplendidGrandPiano, SampleLoader, Scheduler }, notes] = await Promise.all([
      import('smplr'),
      played(),
    ]);
    const full = plan(LAYERS, notes);
    // Our scheduler already looks ahead on the audio clock; smplr's should hand every note straight through.
    const scheduler = Scheduler(ctx, { lookaheadMs: 5000 });
    // Shared, and it keeps every buffer it has trimmed: the full set reuses the subset's and nothing is stranded.
    const loader = trimmingLoader(SampleLoader, ctx, (name) => full.seconds.get(name));
    const make = (notes: number[], velocityRange: [number, number]): Smplr => {
      const p = SplendidGrandPiano(ctx, {
        destination,
        maxVoices: MAX_VOICES,
        decayTime: RELEASE,
        scheduler,
        loader,
        notesToLoad: { notes, velocityRange },
      });
      all.add(p);
      return p;
    };

    const first = make(FIRST_NOTES, FIRST_VELOCITIES);
    await first.ready;
    parts = [{ piano: first, range: FIRST_VELOCITIES }];

    // The full set, in the background; it replaces the subset when it is all here. One layer at a time, so a
    // recording two layers share is fetched and decoded once, not by both at once.
    void (async () => {
      const loadedParts: Part[] = [];
      for (const { range, notes } of full.parts) {
        const piano = make(notes, range);
        await piano.ready;
        loadedParts.push({ piano, range });
      }
      parts = loadedParts;
      setTimeout(() => {
        first.dispose();
        all.delete(first);
      }, RETIRE_MS);
    })().catch(() => undefined);
  }

  return {
    load(): Promise<void> {
      loading ??= load();
      return loading;
    },
    noteOn(pitch, velocity, when, duration) {
      const to = route(parts, Math.max(1, Math.round(velocity * 127)));
      to?.piano.start({
        note: pitch,
        velocity: to.velocity,
        time: Math.max(when, ctx.currentTime),
        duration: duration > 0 ? duration : RING_SECONDS,
      });
    },
    allOff(when = ctx.currentTime) {
      for (const p of all) p.stop({ time: when });
    },
  };
}
