// Pieces and their notes (ARCHITECTURE.md § Music). A piece's MIDI arrives as a compact flat array (made at build
// time by tools/midi); here it is decoded into notes and grouped into steps — the notes that sound together, which
// is what one touch plays. Pure: no DOM, no audio.

/** A piece's text in both languages. The one place localized text lives outside the dictionaries. */
export interface Localized {
  en: string;
  zh: string;
}

/** What a piece's `<id>.ts` default-exports (through definePiece). */
export interface PieceMeta {
  /** Position in the programme, ascending. */
  order: number;
  /** Short title, as the programme and the bottom bar show it. */
  title: Localized;
  /** Longer title for running text ("… and it plays Chopin's Étude Op. 25 No. 5"). */
  longTitle: Localized;
  composer: Localized;
  subtitle: Localized;
  /** Tempo marking as printed above the staff, e.g. "Andante ♩ = 92". Not translated. */
  tempo: string;
  /** Time signature as [beats, beat unit]. */
  meter: readonly [number, number];
  /** Key signature: number of sharps (negative for flats). */
  sharps: number;
  /** Index of the note playback starts from (to skip an introduction). Default 0. */
  start?: number;
  /** How much slower than the MIDI the piece is played (1 = as recorded). Default 1. */
  stretch?: number;
  /** Pause after the last note before the piece comes round again, in ms. */
  tail: number;
  /** The converted MIDI, loaded lazily as its own chunk: `() => import('./<id>.mid')`. */
  notes: () => Promise<{ default: readonly number[] }>;
}

export interface Piece extends PieceMeta {
  /** The file name without extension: `cyzy` for cyzy.mid + cyzy.ts. */
  id: string;
}

/** Identity with checks, so a piece file states its shape and fails early when a value is out of range. */
export function definePiece(meta: PieceMeta): PieceMeta {
  if ((meta.stretch ?? 1) <= 0) throw new Error('definePiece: stretch must be positive.');
  if ((meta.start ?? 0) < 0) throw new Error('definePiece: start must not be negative.');
  if (Math.abs(meta.sharps) > 7) throw new Error('definePiece: sharps must be between -7 and 7.');
  return meta;
}

/** One note: when it starts (ms from the first note), its pitch, how long it is held (s) and its loudness. */
export interface Note {
  t: number;
  p: number;
  h: number;
  /** Loudness, (velocity / 100) ^ 1.3: about 0–1, a little above 1 for the loudest notes. */
  v: number;
}

/** A step: the notes that sound together. `a` is the index of its first note. */
export interface Step {
  a: number;
  n: readonly Note[];
}

export interface Score {
  notes: readonly Note[];
  steps: readonly Step[];
}

/** Notes closer together than this (scaled by the stretch) are one step: a chord, or a rolled chord. */
const CHORD_MS = 45;

/** Decode the compact array, slowing it by `stretch`. */
export function decode(flat: readonly number[], stretch = 1): Note[] {
  const notes: Note[] = [];
  let t = 0;
  for (let q = 0; q + 3 < flat.length; q += 4) {
    t += (flat[q] as number) * stretch;
    notes.push({
      t,
      p: flat[q + 1] as number,
      h: ((flat[q + 2] as number) / 100) * stretch,
      v: Math.pow((flat[q + 3] as number) / 100, 1.3),
    });
  }
  return notes;
}

/**
 * Group notes into steps. A trill would take a dozen touches to get through, so its alternations are passed over:
 * a single note that repeats the one two steps back, while the step before it repeats the one three back, is skipped.
 */
export function group(notes: readonly Note[], stretch = 1): Step[] {
  const groups: Step[] = [];
  for (let q = 0; q < notes.length;) {
    let e = q + 1;
    while (e < notes.length && (notes[e] as Note).t - (notes[q] as Note).t < CHORD_MS * stretch) e++;
    groups.push({ a: q, n: notes.slice(q, e) });
    q = e;
  }
  // The pitch of a one-note step; a value no pitch can equal for a chord.
  const single = (y: number): number => {
    const n = (groups[y] as Step).n;
    return n.length === 1 ? (n[0] as Note).p : -1 - y;
  };
  return groups.filter((_, x) => {
    if (x < 3) return true;
    const trill =
      single(x) >= 0 && single(x) === single(x - 2) && single(x - 1) >= 0 && single(x - 1) === single(x - 3);
    return !trill;
  });
}

export function toScore(flat: readonly number[], stretch = 1): Score {
  const notes = decode(flat, stretch);
  return { notes, steps: group(notes, stretch) };
}
