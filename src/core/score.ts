// Pieces and their notes (ARCHITECTURE.md § Music). A piece's MIDI arrives as a compact flat array and a list of
// where its beats begin (both made at build time by tools/midi); here they become a score: the notes, and the beats
// — what one touch plays. Pure: no DOM, no audio.

/** A piece's text in both languages. The one place localized text lives outside the dictionaries. */
export interface Localized {
  en: string;
  zh: string;
}

/** One bar of the right hand, as written out of the MIDI at build time. */
export interface OpeningBar {
  /** The bar's length as recorded, ms (before the piece's stretch). */
  readonly ms: number;
  /** Each chord: [when (0–1 through the bar), value (quarter notes: 0.5 a quaver, 1.5 a dotted crotchet), ...MIDI pitches]. */
  readonly chords: readonly (readonly number[])[];
}

/** The right hand's first bars (tools/midi/convert.ts `opening`): what the page writes out of a piece. */
export interface Opening {
  /** The top note of each of the first four chords, MIDI pitches. */
  readonly line: readonly number[];
  /** Quarter notes in a bar. */
  readonly beats: number;
  /** Quarter notes in a beat: 1.5 in compound time (9/8), 1 otherwise and when not given. */
  readonly pulse?: number;
  readonly bars: readonly OpeningBar[];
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
  /**
   * The right hand's first bars from `start` on: `import opening from './<id>.mid?from=<start>&opening'`. The hero
   * staff writes its first four notes; each row of the works catalogue writes one bar and sings it in time.
   */
  opening: Opening;
  /** How much slower than the MIDI the piece is played (1 = as recorded). Default 1. */
  stretch?: number;
  /** Pause after the last note before the piece comes round again, in ms. */
  tail: number;
  /** The converted MIDI, loaded lazily as its own chunk: `() => import('./<id>.mid')`. */
  notes: () => Promise<{ default: readonly number[]; beats?: readonly number[] }>;
}

export interface Piece extends PieceMeta {
  /** The file name without extension: `cyzy` for cyzy.mid + cyzy.ts. */
  id: string;
}

/** Identity with checks, so a piece file states its shape and fails early when a value is out of range. */
export function definePiece(meta: PieceMeta): PieceMeta {
  if ((meta.stretch ?? 1) <= 0) throw new Error('definePiece: stretch must be positive.');
  if ((meta.start ?? 0) < 0) throw new Error('definePiece: start must not be negative.');
  if (meta.opening.line.length < 4 || meta.opening.bars.length === 0) {
    throw new Error("definePiece: opening is empty; import it from './<id>.mid?from=<start>&opening'.");
  }
  if (Math.abs(meta.sharps) > 7) throw new Error('definePiece: sharps must be between -7 and 7.');
  return meta;
}

/** One note: when it starts (ms from the first note), its pitch, how long it is held (s) and its loudness. */
export interface Note {
  t: number;
  p: number;
  h: number;
  /** Loudness as recorded: the MIDI velocity over 127, so 0–1. Not reshaped: the piano plays what was played. */
  v: number;
}

export interface Score {
  notes: readonly Note[];
  /** The index of the first note of each beat, ascending from 0. One touch plays from one to the next. */
  beats: readonly number[];
  /** A beat's usual length, ms: the median time from one beat's first note to the next's. */
  beatMs: number;
}

/** Notes closer together than this (scaled by the stretch) sound together: a chord, or a rolled chord. */
const CHORD_MS = 45;
/** A beat's length when a piece is too short to say. */
const DEFAULT_BEAT_MS = 500;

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
      v: (flat[q + 3] as number) / 127,
    });
  }
  return notes;
}

/** Without beats from the converter, every chord is its own beat. */
function chords(notes: readonly Note[], stretch: number): number[] {
  const starts: number[] = [];
  for (let q = 0; q < notes.length;) {
    starts.push(q);
    let e = q + 1;
    while (e < notes.length && (notes[e] as Note).t - (notes[q] as Note).t < CHORD_MS * stretch) e++;
    q = e;
  }
  return starts;
}

export function toScore(flat: readonly number[], stretch = 1, beats?: readonly number[]): Score {
  const notes = decode(flat, stretch);
  const starts = beats && beats.length > 0 ? beats : chords(notes, stretch);
  const gaps = starts
    .slice(1)
    .map((k, i) => (notes[k] as Note).t - (notes[starts[i] as number] as Note).t)
    .sort((x, y) => x - y);
  return { notes, beats: starts, beatMs: gaps[(gaps.length - 1) >> 1] ?? DEFAULT_BEAT_MS };
}
