// MIDI → compact note data, at build time (ARCHITECTURE.md § Music). The output is the flat array the prototype
// shipped: for every note, [ms since the previous note, pitch, hold in 1/100 s, velocity]. The tempo map is applied,
// the sustain pedal (CC64) is folded into each note's hold, and any silence before the first note is dropped.
//
// This reproduces the prototype's converter (a Python script, with its own tiny SMF reader) number for
// number, including its quirks: notes pair on/off by pitch within a track regardless of channel, holds are clamped
// to 0.12–5 s, and rounding is Python's (half to even).
import { parseMidi } from 'midi-file';

/** [ms since previous note, pitch, hold in 1/100 s, velocity 0–127] repeated, one group of four per note. */
export type CompactNotes = number[];

type RawNote = [tick: number, pitch: number, length: number, velocity: number, track: number];

const DEFAULT_TEMPO = 500000; // µs per quarter note, the MIDI default (120 bpm)
const MIN_HOLD = 0.12;
const MAX_HOLD = 5;

/** Python's round(): to the nearest integer, halves to the even neighbour. */
function pyRound(x: number): number {
  const floor = Math.floor(x);
  const frac = x - floor;
  if (frac > 0.5) return floor + 1;
  if (frac < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

/** Lexicographic comparison of number tuples, as Python sorts lists. */
function byTuple(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const d = (a[i] as number) - (b[i] as number);
    if (d !== 0) return d;
  }
  return a.length - b.length;
}

interface Events {
  ppq: number;
  tempos: [tick: number, usPerQuarter: number][];
  notes: RawNote[];
  /** [tick, 1 if the pedal went down / 0 if it came up] */
  pedals: [tick: number, down: number][];
  /** The first time signature, [beats, beat unit]; 4/4 when the file states none. */
  meter: [number, number];
}

function read(bytes: Uint8Array): Events {
  const { header, tracks } = parseMidi(bytes);
  const ppq = header.ticksPerBeat;
  if (!ppq) throw new Error('SMPTE time division is not supported; export the MIDI with ticks per quarter note.');
  const tempos: Events['tempos'] = [];
  const notes: RawNote[] = [];
  const pedals: Events['pedals'] = [];
  let meter: Events['meter'] | null = null;

  tracks.forEach((events, track) => {
    let tick = 0;
    const sounding = new Map<number, [tick: number, velocity: number][]>(); // by pitch, oldest first
    for (const e of events) {
      tick += e.deltaTime;
      if (e.type === 'setTempo') tempos.push([tick, e.microsecondsPerBeat]);
      else if (e.type === 'timeSignature') meter ??= [e.numerator, e.denominator];
      else if (e.type === 'controller' && e.controllerType === 64) pedals.push([tick, e.value >= 64 ? 1 : 0]);
      else if (e.type === 'noteOn') {
        const list = sounding.get(e.noteNumber) ?? [];
        list.push([tick, e.velocity]);
        sounding.set(e.noteNumber, list);
      } else if (e.type === 'noteOff') {
        const start = sounding.get(e.noteNumber)?.shift();
        if (start) notes.push([start[0], e.noteNumber, tick - start[0], start[1], track]);
      }
    }
  });

  notes.sort(byTuple);
  pedals.sort(byTuple);
  tempos.sort(byTuple);
  return { ppq, tempos, notes, pedals, meter: meter ?? [4, 4] };
}

/** Quarter notes in a beat: a dotted crotchet in compound time (6/8, 9/8, 12/8), a crotchet otherwise. */
const pulseOf = ([count, unit]: Events['meter']): number => (unit === 8 && count > 3 && count % 3 === 0 ? 1.5 : 1);

/**
 * Where each beat begins: the indices (into the notes convertMidi returns, in the same order) of the first note of
 * every beat that has one. A beat is a quarter note on the file's own grid (a dotted one in compound time); a note
 * up to a sixty-fourth early (a grace note, the first note of a rolled chord) belongs to the beat it leads into.
 * For a file played in freely rather than written out, the "beats" are simply even slices of about that length.
 */
export function beatStarts(bytes: Uint8Array): number[] {
  const { ppq, notes, meter } = read(bytes);
  const starts: number[] = [];
  const per = ppq * pulseOf(meter);
  let last = Number.NaN;
  notes.forEach(([tick], i) => {
    const beat = Math.floor((tick + ppq / 16) / per);
    if (beat !== last) starts.push(i);
    last = beat;
  });
  return starts;
}

/** Seconds from the start of the file to `tick`, by its tempo map. */
function clock(tempos: Events['tempos'], ppq: number): (tick: number) => number {
  return (tick) => {
    let t = 0;
    let last = 0;
    let us = DEFAULT_TEMPO;
    for (const [tk, u] of tempos) {
      if (tk >= tick) break;
      t += ((tk - last) * us) / ppq / 1e6;
      last = tk;
      us = u;
    }
    return t + ((tick - last) * us) / ppq / 1e6;
  };
}

/** Convert the bytes of a Standard MIDI File into the compact note array. */
export function convertMidi(bytes: Uint8Array): CompactNotes {
  const { ppq, tempos, notes, pedals } = read(bytes);
  if (notes.length === 0) return [];

  const seconds = clock(tempos, ppq);

  // If the pedal is down when a key lifts, the note rings until the pedal comes up.
  const pedalEnd = (tick: number): number => {
    let down = false;
    for (const [tk, d] of pedals) {
      if (tk > tick) break;
      down = d === 1;
    }
    if (!down) return tick;
    for (const [tk, d] of pedals) if (tk > tick && d === 0) return tk;
    return tick;
  };

  const flat: CompactNotes = [];
  const lead = seconds((notes[0] as RawNote)[0]);
  let prev = 0;
  for (const [tick, pitch, length, velocity] of notes) {
    const on = seconds(tick) - lead;
    const hold = Math.min(MAX_HOLD, Math.max(MIN_HOLD, seconds(pedalEnd(tick + length)) - lead - on));
    const ms = pyRound(on * 1000);
    flat.push(ms - prev, pitch, pyRound(hold * 100), velocity);
    prev = ms;
  }
  return flat;
}

/** What the page writes out of a piece: see `opening`. The shape is core/score.ts `Opening`. */
export interface OpeningData {
  line: number[];
  beats: number;
  pulse: number;
  bars: { ms: number; chords: number[][] }[];
}

export interface OpeningOptions {
  /** Index of the note the page starts the piece from (the piece's `start`). */
  from?: number | undefined;
  /** In a file with one track for both hands, the right hand is every note at or above this pitch. */
  split?: number | undefined;
  /**
   * For a file played in freely, whose own grid does not follow the bars: the tempo it is played at, in quarter
   * notes a minute. Bars are then counted in time from the first note instead of on the grid.
   */
  bpm?: number | undefined;
  /**
   * For a piece that opens on a rest: how long after its bar line the first note comes, in quarter notes. Bars are
   * counted from that bar line instead of from the first note.
   */
  rest?: number | undefined;
}

/** Notes that begin within this fraction of a quarter note of the one before are one chord (a rolled one, too). */
const CHORD = 0.1;
/** A note this fraction of a quarter early belongs to the bar it leads into. */
const EARLY = 1 / 16;
const BARS = 8;
/** The note values a chord may be written with, in quarter notes: semiquaver, triplet quaver, quaver, … semibreve. */
const VALUES = [0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.5, 2, 3, 4];

/**
 * A hand never plays a run quite evenly: where most of a bar's chords share one value, those that came out as a
 * neighbouring value (a triplet quaver heard as a quaver, say) are written with it too.
 */
function even(values: number[]): number[] {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [most = 0, count = 0] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (count < values.length * 0.6) return values;
  return values.map((v) => (Math.max(v, most) / Math.min(v, most) <= 1.6 ? most : v));
}

/** The written value nearest to `quarters` (a played length is never exact), in quarter notes. */
function value(quarters: number): number {
  const nearest = VALUES.reduce((best, v) =>
    Math.abs(Math.log(quarters / v)) < Math.abs(Math.log(quarters / best)) ? v : best,
  );
  return Math.round(nearest * 1000) / 1000;
}

/**
 * The right hand's first bars, from where the page starts the piece: for each bar its length as recorded (ms) and
 * its chords as [when (0–1 through the bar), value (in quarter notes: how long until the next chord or the bar
 * line, as the nearest written note value), ...pitches], leaving out bars that repeat an earlier one; `beats`, the
 * quarter notes in a bar; `pulse`, the quarter notes in a beat; and `line`, the top note of the first four chords.
 * The hero staff writes the line; the works catalogue writes a bar in each row and sings it in time.
 *
 * The right hand is its own track where the file has one (the track that lies highest); otherwise it is every note
 * from `split` up. Bars lie on the file's grid, counted from the first note (or from the bar line `rest` before
 * it), unless `bpm` says to count them in time.
 */
export function opening(bytes: Uint8Array, { from = 0, split = 60, bpm, rest = 0 }: OpeningOptions = {}): OpeningData {
  const { ppq, tempos, notes, meter } = read(bytes);
  const first = notes[from];
  const pulse = pulseOf(meter);
  if (!first) return { line: [], beats: (4 * meter[0]) / meter[1], pulse, bars: [] };
  const seconds = clock(tempos, ppq);
  const perBar = (4 * meter[0]) / meter[1]; // quarter notes in a bar
  // A note's place in quarter notes from the first bar line, on the grid or in time.
  const t0 = seconds(first[0]);
  const line0 = first[0] - rest * ppq;
  const at = (tick: number): number => (bpm ? ((seconds(tick) - t0) * bpm) / 60 + rest : (tick - line0) / ppq);

  const tracks = [...new Set(notes.map((n) => n[4]))];
  const median = (track: number): number => {
    const pitches = notes.filter((n) => n[4] === track).map((n) => n[1]);
    pitches.sort((a, b) => a - b);
    return pitches[pitches.length >> 1] ?? 0;
  };
  const top = tracks.reduce((best, t) => (median(t) > median(best) ? t : best), tracks[0] ?? 0);
  const hand = notes.slice(from).filter((n) => (tracks.length > 1 ? n[4] === top : n[1] >= split));

  // Each bar's chords as [when, in quarter notes from the bar line, ...pitches].
  const bars = new Map<number, number[][]>();
  const line: number[] = [];
  let last = -Infinity;
  for (const [tick, pitch] of hand) {
    const q = at(tick);
    const k = Math.floor((q + EARLY) / perBar);
    if (k < 0) continue;
    const chords = bars.get(k) ?? [];
    bars.set(k, chords);
    const chord = chords[chords.length - 1];
    if (chord && q - last <= CHORD) chord.push(pitch);
    else chords.push([Math.max(0, q - k * perBar), pitch]);
    last = q;
  }
  const round = (x: number): number => Math.round(x * 1000) / 1000;
  const out: OpeningData['bars'] = [];
  const seen = new Set<string>();
  for (const [k, raw] of [...bars].sort((a, b) => a[0] - b[0])) {
    for (const c of raw) if (line.length < 4) line.push(Math.max(...c.slice(1)));
    // A chord lasts until the next one, or the bar line: that is the value it is written with.
    const values = even(raw.map(([when = 0], i) => value((raw[i + 1]?.[0] ?? perBar) - when)));
    const chords = raw.map(([when = 0, ...pitches], i) => [round(when / perBar), values[i] as number, ...pitches]);
    // A bar that only repeats one already taken adds nothing to the catalogue; nor does a bar with one chord in it.
    const same = JSON.stringify(chords);
    if (chords.length < 2 || out.length === BARS || seen.has(same)) continue;
    seen.add(same);
    const ms = bpm
      ? (perBar * 60000) / bpm
      : (seconds(line0 + (k + 1) * perBar * ppq) - seconds(line0 + k * perBar * ppq)) * 1000;
    out.push({ ms: Math.round(ms), chords });
  }
  return { line, beats: perBar, pulse, bars: out };
}

/**
 * Every distinct [pitch, velocity] in a compact note array, with the longest hold (1/100 s) it is played with;
 * ascending by pitch then velocity.
 */
export function played(notes: CompactNotes): [pitch: number, velocity: number, hold: number][] {
  const longest = new Map<number, number>();
  for (let q = 0; q + 3 < notes.length; q += 4) {
    const key = (notes[q + 1] as number) * 128 + (notes[q + 3] as number);
    longest.set(key, Math.max(longest.get(key) ?? 0, notes[q + 2] as number));
  }
  return [...longest].sort((a, b) => a[0] - b[0]).map(([key, hold]) => [Math.floor(key / 128), key % 128, hold]);
}
