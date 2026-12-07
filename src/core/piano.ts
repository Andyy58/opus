// Which recorded samples a sampled piano needs, given every note the pieces play (ARCHITECTURE.md § Music). A
// sampled piano is velocity layers, each a set of recorded roots; a note sounds on the layer its velocity falls in,
// from the nearest loaded root, pitch-shifted. Loading every root of every layer costs hundreds of megabytes of
// decoded audio, more than a phone's browser allows a tab, so only the roots some played note is near are loaded,
// and of each only as much as the longest note played on it can reach.
//
// Pure: the layers are the instrument's (audio/instruments/sampled.ts), the notes the pieces' (tools/midi).

/** One velocity layer: the MIDI velocities it answers and the pitches it has a recording of. */
export interface Layer {
  readonly velocity: readonly [low: number, high: number];
  readonly roots: readonly number[];
}

/** A pitch and a MIDI velocity (1–127) that some piece plays, and the longest it is held there, in seconds. */
export type Played = readonly [pitch: number, velocity: number, hold: number];

export interface RootOptions {
  /** How far, in semitones, a note may be shifted from the recording it is played on. */
  reach: number;
  /** Velocities are played up to this fraction louder or softer than written (core/transport.ts). */
  spread: number;
}

export interface UseOptions {
  /** Velocities are played up to this fraction louder or softer than written (core/transport.ts). */
  spread: number;
  /** How long a note fades out after its key is let go, seconds. */
  release: number;
}

/** The layers a velocity can land on, once spread and clamped to the velocities the layers cover. */
function layersFor(layers: readonly Layer[], velocity: number, spread: number): Layer[] {
  const lowest = Math.min(...layers.map((l) => l.velocity[0]));
  const highest = Math.max(...layers.map((l) => l.velocity[1]));
  const clamp = (v: number): number => Math.max(lowest, Math.min(highest, Math.round(v)));
  const soft = clamp(velocity * (1 - spread));
  const loud = clamp(velocity * (1 + spread));
  return layers.filter((l) => l.velocity[0] <= loud && l.velocity[1] >= soft);
}

/** The fewest roots that put every pitch within `reach` of one, or failing that, its nearest root. */
function cover(pitches: readonly number[], roots: readonly number[], reach: number): number[] {
  const sorted = [...new Set(pitches)].sort((a, b) => a - b);
  const picked: number[] = [];
  const nearestTo = (p: number, among: readonly number[]): number =>
    among.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
  for (const p of sorted) {
    if (picked.some((r) => Math.abs(r - p) <= reach)) continue;
    const within = roots.filter((r) => Math.abs(r - p) <= reach);
    if (within.length === 0) {
      picked.push(nearestTo(p, roots));
      continue;
    }
    // Of the roots in reach, the ones that also cover the most pitches above it (so the fewest roots in all), and of
    // those the closest, so a note is shifted no further than it has to be.
    const covers = (r: number): number => sorted.filter((q) => q >= p && Math.abs(r - q) <= reach).length;
    const most = Math.max(...within.map(covers));
    picked.push(
      nearestTo(
        p,
        within.filter((r) => covers(r) === most),
      ),
    );
  }
  return [...new Set(picked)].sort((a, b) => a - b);
}

/** For each layer, in order, the roots to load so that every played note has a recording within reach. */
export function neededRoots(layers: readonly Layer[], played: Iterable<Played>, options: RootOptions): number[][] {
  const pitches = layers.map(() => new Set<number>());
  for (const [pitch, velocity] of played) {
    for (const layer of layersFor(layers, velocity, options.spread)) pitches[layers.indexOf(layer)]?.add(pitch);
  }
  return layers.map((layer, i) =>
    layer.roots.length === 0 ? [] : cover([...(pitches[i] ?? [])], layer.roots, options.reach),
  );
}

/**
 * The root a pitch is played from: the nearest loaded one, a pitch halfway between two going to the lower, as the
 * piano spreads its roots over the keyboard (smplr's key ranges).
 */
function rootFor(sorted: readonly number[], pitch: number): number {
  for (let i = 0; i < sorted.length - 1; i++) {
    const r = sorted[i] as number;
    if (pitch <= Math.floor((r + (sorted[i + 1] as number)) / 2)) return r;
  }
  return sorted.at(-1) as number;
}

/**
 * For each layer, how many seconds of each loaded root's recording the played notes can reach: a note sounds for
 * its hold and then its release, and one shifted up plays its recording faster, so further into it. Roots no note
 * is played from are absent.
 */
export function longestUse(
  layers: readonly Layer[],
  loaded: readonly (readonly number[])[],
  played: Iterable<Played>,
  options: UseOptions,
): Map<number, number>[] {
  const uses = layers.map(() => new Map<number, number>());
  const sorted = loaded.map((roots) => [...roots].sort((a, b) => a - b));
  for (const [pitch, velocity, hold] of played) {
    for (const layer of layersFor(layers, velocity, options.spread)) {
      const i = layers.indexOf(layer);
      const roots = sorted[i] ?? [];
      if (roots.length === 0) continue;
      const root = rootFor(roots, pitch);
      const seconds = (hold + options.release) * 2 ** ((pitch - root) / 12);
      const use = uses[i] as Map<number, number>;
      use.set(root, Math.max(use.get(root) ?? 0, seconds));
    }
  }
  return uses;
}
