// The transport: one current piece, one position per piece, and every source of sound moving that position
// (ARCHITECTURE.md § Music, docs/design.md § Music). Pure: time is passed in as `now` (ms on any steady clock) and
// every command returns what should sound; the audio layer turns that into sound and calls tick() on its timer.
//
//   · next   — one step for a touch or a scroll tick, never faster than the written rhythm (85–900 ms between steps),
//              two touches may wait their turn, the rest are let go; a touch may also decline to wait, so that
//              a gesture is never answered after it is over;
//   · play   — the recording in real time from the position, scheduled a little ahead; stopping rewinds to the first
//              note not yet heard. `hover` is play while something rests on the staff; `taste` is play for 1–2 s.
// So the staff picks up where scrolling got to, and scrolling carries on from the note where the staff stopped.
import type { Note, Score } from './score.ts';

export interface Sounding {
  pitch: number;
  /** Loudness, roughly 0–1 (may exceed 1 slightly; clamp before synthesis). */
  velocity: number;
  /** When it sounds, on the caller's clock (ms). */
  at: number;
  /** Seconds the key is held, pedal included; 0 for a struck step, which rings out. */
  hold: number;
  /** Played by scrolling the page, not by touching anything (it earns no colour). */
  free: boolean;
}

export interface Output {
  notes: Sounding[];
  /** Notes already handed out must be silenced, fading over this many seconds. */
  damp?: number;
  /** A playback ended: true when it reached the end of the piece, false when it was stopped. */
  done?: boolean;
}

export interface NextOptions {
  /** 0–1, default 0.8. */
  velocity?: number;
  free?: boolean;
  /** false: sound now or not at all, never from the queue (a strum, a hover). Default true. */
  wait?: boolean;
}

export interface TransportState {
  id: string;
  /** Playing through (not counting a taste). */
  playing: boolean;
  /** Held by hover: plays while something rests on the staff. */
  held: boolean;
  /** Position in the current piece, ms from its first note. */
  time: number;
  /** Time of the current piece's last note, ms (0 while its notes are not loaded). */
  duration: number;
}

export interface TransportPiece {
  id: string;
  start?: number;
  tail: number;
}

interface Track {
  score: Score | null;
  pos: number;
  tail: number;
}

interface Playback {
  /** The note this playback started from. */
  from: number;
  k: number;
  t0: number;
  held: boolean;
  tasteEnd: number | null;
  endAt: number | null;
}

/** Shortest and longest wait between two interaction steps, ms. */
export const MIN_GAP = 85;
export const MAX_GAP = 900;
const QUEUE = 2;
const STEP_VELOCITY = 0.8;
/** The staff answers at once; the play button takes a breath first. */
const LEAD = { hover: 40, play: 150 };
const TASTE_MS = 1900;
/** How fast scheduled notes are silenced on stop: a taste fades gently. */
const DAMP = { play: 0.16, taste: 0.4 };
/** A queued step is due when it is this close (ms), so a timer firing a hair early still plays it. */
const EARLY = 4;

export function createTransport(pieces: readonly TransportPiece[], random: () => number = Math.random) {
  if (pieces.length === 0) throw new Error('createTransport: no pieces.');
  const tracks = new Map<string, Track>(pieces.map((p) => [p.id, { score: null, pos: p.start ?? 0, tail: p.tail }]));
  let id = (pieces[0] as TransportPiece).id;
  let due = -Infinity;
  const queue: NextOptions[] = [];
  let playback: Playback | null = null;

  const track = (): Track => tracks.get(id) as Track;
  const empty = (): Output => ({ notes: [] });

  /** The first step at or after the position. */
  function stepAt(t: Track, score: Score): number {
    const steps = score.steps;
    let lo = 0;
    let hi = steps.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if ((steps[m] as Score['steps'][number]).a < t.pos) lo = m + 1;
      else hi = m;
    }
    return lo % steps.length;
  }

  function strike(o: NextOptions, at: number, out: Output): void {
    const t = track();
    const score = t.score;
    if (!score || score.steps.length === 0) return;
    const { steps } = score;
    const k = stepAt(t, score);
    const step = steps[k] as Score['steps'][number];
    const following = steps[k + 1];
    const vel = (o.velocity ?? STEP_VELOCITY) * (0.93 + random() * 0.14);
    for (const n of step.n) {
      out.notes.push({ pitch: n.p, velocity: vel * (0.45 + n.v * 0.9), at, hold: 0, free: o.free ?? false });
    }
    t.pos = following ? following.a : 0;
    const gap = following ? (following.n[0] as Note).t - (step.n[0] as Note).t : MAX_GAP;
    due = at + Math.max(MIN_GAP, Math.min(MAX_GAP, gap));
  }

  function next(now: number, o: NextOptions = {}): Output {
    if (playback) return empty();
    const out = empty();
    if (due - now <= 0 && queue.length === 0) strike(o, now, out);
    else if (o.wait === false) return out;
    else if (queue.length < QUEUE) queue.push(o);
    else if (!o.free) queue[QUEUE - 1] = o;
    return out;
  }

  function stop(now: number, done = false): Output {
    if (!playback) return empty();
    const p = playback;
    playback = null;
    const out: Output = { notes: [], done };
    const t = track();
    if (!done && t.score) {
      // Notes are scheduled a little ahead: go back to the first one not yet heard.
      const notes = t.score.notes;
      const heard = now - p.t0;
      let k = t.pos;
      // Never further back than where this playback began (the prototype could, when stopped during its lead-in).
      while (k > p.from && (notes[k - 1] as Note).t > heard) k--;
      t.pos = k;
      out.damp = p.tasteEnd !== null ? DAMP.taste : DAMP.play;
    }
    return out;
  }

  function play(now: number, hover = false): Output {
    queue.length = 0;
    const out = stop(now);
    const t = track();
    const notes = t.score?.notes;
    if (!notes || notes.length === 0) return out;
    const k = t.pos < notes.length ? t.pos : 0;
    playback = {
      from: k,
      k,
      t0: now + (hover ? LEAD.hover : LEAD.play) - (notes[k] as Note).t,
      held: hover,
      tasteEnd: null,
      endAt: null,
    };
    return out;
  }

  function pump(now: number, ahead: number, out: Output): void {
    const p = playback as Playback;
    const t = track();
    const notes = (t.score as Score).notes;
    const heard = now - p.t0;
    while (p.k < notes.length && (notes[p.k] as Note).t < heard + ahead) {
      const n = notes[p.k++] as Note;
      const at = Math.max(now, p.t0 + n.t + random() * 6);
      out.notes.push({ pitch: n.p, velocity: n.v * (0.96 + random() * 0.08), at, hold: n.h, free: false });
    }
    t.pos = p.k < notes.length ? p.k : 0;
    if (p.k >= notes.length) p.endAt = now + t.tail;
  }

  /** Advance time: play due queued steps, schedule playback up to `ahead` ms ahead, end tastes and finished pieces. */
  function tick(now: number, ahead: number): Output {
    if (!playback) {
      const out = empty();
      while (queue.length > 0 && due - now <= EARLY) strike(queue.shift() as NextOptions, Math.max(now, due), out);
      return out;
    }
    const p = playback;
    if (p.tasteEnd !== null && now >= p.tasteEnd) return stop(now);
    if (p.endAt !== null) {
      if (now < p.endAt) return empty();
      if (!p.held) return stop(now, true);
      // Held through the tail: come round again from the top (the position has already wrapped).
      playback = null;
      play(now, true);
      return tick(now, ahead);
    }
    const out = empty();
    pump(now, ahead, out);
    return out;
  }

  return {
    next,
    tick,
    stop: (now: number) => stop(now),
    play: (now: number) => play(now),
    /** Rest on the staff (true) or leave it (false). */
    hover(now: number, on: boolean): Output {
      if (!on) return playback?.held ? stop(now) : empty();
      if (playback && playback.tasteEnd === null) return empty();
      return play(now, true);
    },
    /** A second or two of the piece at its own speed, from the position (sound switched on, piece changed). */
    taste(now: number, ms = TASTE_MS): Output {
      if (playback) return empty();
      const out = play(now);
      if (playback) (playback as Playback).tasteEnd = now + ms;
      return out;
    },
    /** Make another piece current. Each piece keeps its own position. */
    use(now: number, pieceId: string): Output {
      if (pieceId === id || !tracks.has(pieceId)) return empty();
      const out = stop(now);
      queue.length = 0;
      id = pieceId;
      return out;
    },
    /** Attach a piece's decoded notes (they load lazily). */
    load(pieceId: string, score: Score): void {
      const t = tracks.get(pieceId);
      if (t) t.score = score;
    },
    loaded: (pieceId: string): boolean => tracks.get(pieceId)?.score != null,
    /** The earliest time tick() has work to do without a playback running (a queued step), or null. */
    wake: (): number | null => (!playback && queue.length > 0 ? due : null),
    get active(): boolean {
      return playback !== null;
    },
    state(): TransportState {
      const t = track();
      const notes = t.score?.notes ?? [];
      const last = notes[notes.length - 1];
      return {
        id,
        playing: playback !== null && playback.tasteEnd === null,
        held: playback?.held ?? false,
        time: notes.length ? (notes[Math.min(t.pos, notes.length - 1)] as Note).t : 0,
        duration: last ? last.t : 0,
      };
    },
  };
}

export type Transport = ReturnType<typeof createTransport>;
