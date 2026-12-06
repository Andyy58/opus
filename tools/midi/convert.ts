// MIDI → compact note data, at build time (ARCHITECTURE.md § Music). The output is the flat array the prototype
// shipped: for every note, [ms since the previous note, pitch, hold in 1/100 s, velocity]. The tempo map is applied,
// the sustain pedal (CC64) is folded into each note's hold, and any silence before the first note is dropped.
//
// This reproduces the prototype's converter (reference/midi/gen.py `encode`, with its tiny SMF reader) number for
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
}

function read(bytes: Uint8Array): Events {
  const { header, tracks } = parseMidi(bytes);
  const ppq = header.ticksPerBeat;
  if (!ppq) throw new Error('SMPTE time division is not supported; export the MIDI with ticks per quarter note.');
  const tempos: Events['tempos'] = [];
  const notes: RawNote[] = [];
  const pedals: Events['pedals'] = [];

  tracks.forEach((events, track) => {
    let tick = 0;
    const sounding = new Map<number, [tick: number, velocity: number][]>(); // by pitch, oldest first
    for (const e of events) {
      tick += e.deltaTime;
      if (e.type === 'setTempo') tempos.push([tick, e.microsecondsPerBeat]);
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
  return { ppq, tempos, notes, pedals };
}

/**
 * Where each beat begins: the indices (into the notes convertMidi returns, in the same order) of the first note of
 * every beat that has one. A beat is a quarter note on the file's own grid; a note up to a sixty-fourth early (a
 * grace note, the first note of a rolled chord) belongs to the beat it leads into. For a file played in freely
 * rather than written out, the "beats" are simply even slices of about that length.
 */
export function beatStarts(bytes: Uint8Array): number[] {
  const { ppq, notes } = read(bytes);
  const starts: number[] = [];
  let last = Number.NaN;
  notes.forEach(([tick], i) => {
    const beat = Math.floor((tick + ppq / 16) / ppq);
    if (beat !== last) starts.push(i);
    last = beat;
  });
  return starts;
}

/** Convert the bytes of a Standard MIDI File into the compact note array. */
export function convertMidi(bytes: Uint8Array): CompactNotes {
  const { ppq, tempos, notes, pedals } = read(bytes);
  if (notes.length === 0) return [];

  const seconds = (tick: number): number => {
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

/** Notes that begin within this many ms of one another are one chord. */
const CHORD_MS = 40;

/**
 * The piece's opening as one line: the top pitch of each of its first `count` onsets, starting at note `from`
 * (where the page starts the piece). The hero staff writes the first four as its noteheads and the works
 * catalogue takes its incipits from the rest.
 */
export function openingLine(notes: CompactNotes, from = 0, count = 64): number[] {
  const line: number[] = [];
  let since = Infinity;
  for (let q = from * 4; q + 3 < notes.length; q += 4) {
    const pitch = notes[q + 1] as number;
    since = q === from * 4 ? Infinity : since + (notes[q] as number);
    if (since > CHORD_MS) {
      if (line.length === count) break;
      line.push(pitch);
      since = 0;
    } else {
      line[line.length - 1] = Math.max(line[line.length - 1] as number, pitch);
    }
  }
  return line;
}
