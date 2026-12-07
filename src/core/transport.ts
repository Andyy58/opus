// The transport: one current piece, one position per piece, and every source of sound moving that position
// (ARCHITECTURE.md § Music, docs/design.md § Music). Pure: time is passed in as `now` (ms on any steady clock) and
// every command returns what should sound; the audio layer turns that into sound and calls tick() on its timer.
//
//   · next   — one beat of the recording for a touch (a strum, a click, a scroll tick, a month on the roll), in
//              its written rhythm and at its recorded loudness. A touch while a beat is sounding adds the beat after it, in time, one deep; a
//              touch may decline to wait, so a gesture is never answered after it is over, and touches from
//              something being turned count only near the end of the beat. A beat with no notes
//              is passed over: the next one that sounds follows a beat's length after the last;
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
  /** Played by scrolling the page, not by touching anything (it earns no colour). */
  free?: boolean;
  /** false: sound now or not at all — never added after a beat that is still sounding. Default true. */
  wait?: boolean;
  /**
   * One of a stream of touches from something being turned (the page scrolled, the roll cranked). It carries the
   * music on only if it comes near the end of the beat, so the music stops soon after the turning does.
   */
  turning?: boolean;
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
  /** A beat run stops before this note; null for any other playback. */
  until: number | null;
  /** A beat run: when its last beat is over, in the piece's own time (ms from the first note). */
  endT: number;
  /** A beat run that has been asked, by another touch, for the beat after its own. */
  more: boolean;
  /** A beat run started by scrolling. */
  free: boolean;
}

/** A touch answers almost at once, the staff at once; the play button takes a breath first. */
const LEAD = { beat: 20, hover: 40, play: 150 };
/** How long the piece's last beat is given to sound before another may start, ms. */
const BEAT_TAIL = 600;
const TASTE_MS = 1900;
/** How fast scheduled notes are silenced on stop: a taste fades gently. */
const DAMP = { play: 0.16, taste: 0.4 };
/** A beat is over when its end is this close (ms), so a timer firing a hair early still lets the next begin. */
const EARLY = 4;
/** The next beat's first note this many beats away or more means empty beats lie between. */
const EMPTY_BEATS = 1.75;
/** A turning touch carries the music on only if it comes this close to the end of the beat, ms. */
const TURN_WINDOW = 300;
/** Each note is played up to this fraction louder or softer than written, so repeats are never quite identical. */
export const VELOCITY_SPREAD = 0.04;

export function createTransport(pieces: readonly TransportPiece[], random: () => number = Math.random) {
  if (pieces.length === 0) throw new Error('createTransport: no pieces.');
  const tracks = new Map<string, Track>(pieces.map((p) => [p.id, { score: null, pos: p.start ?? 0, tail: p.tail }]));
  let id = (pieces[0] as TransportPiece).id;
  let playback: Playback | null = null;

  const track = (): Track => tracks.get(id) as Track;
  const empty = (): Output => ({ notes: [] });

  /** Which beat note `k` is in: the last beat that begins at or before it. */
  function beatOf(score: Score, k: number): number {
    const { beats } = score;
    let lo = 0;
    let hi = beats.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if ((beats[m] as number) <= k) lo = m + 1;
      else hi = m;
    }
    return Math.max(0, lo - 1);
  }

  /**
   * Give a beat run the beat note `k` is in. It stops before the next beat's first note and is over when that
   * note is due as written, so beats join in the piece's own time, rubato and all. Only when the next note is far
   * off — whole beats of silence lie between — is the beat over a beat's length after it began, so that the silence
   * is passed over.
   */
  function span(p: Playback, score: Score, k: number): void {
    const { beats, notes, beatMs } = score;
    const i = beatOf(score, k);
    const until = beats[i + 1] ?? notes.length;
    const begins = (notes[beats[i] ?? 0] as Note).t;
    const following = notes[until];
    const written = following ? following.t : (notes[notes.length - 1] as Note).t + BEAT_TAIL;
    p.until = until;
    const silent = written - begins > beatMs * EMPTY_BEATS;
    // Never before its own last note (a position late in a long beat).
    p.endT = Math.max(silent ? begins + beatMs : written, (notes[until - 1] as Note).t);
  }

  /** Carry a beat run on into the beat after its own; empty beats between the two are passed over. */
  function extend(p: Playback, score: Score): void {
    const first = score.notes[p.until as number] as Note;
    p.t0 -= Math.max(0, first.t - p.endT);
    span(p, score, p.until as number);
    p.more = false;
  }

  function next(now: number, o: NextOptions = {}): Output {
    const t = track();
    const score = t.score;
    if (!score || score.notes.length === 0) return empty();
    const p = playback;
    if (p) {
      // Touched again while a beat is sounding: the beat after it follows in time. Other playback is left alone.
      if (p.until === null || o.wait === false || p.until >= score.notes.length) return empty();
      if (o.turning && now < p.t0 + p.endT - TURN_WINDOW) return empty();
      if (!o.free) p.free = false;
      if (p.k >= p.until) extend(p, score);
      else p.more = true;
      return empty();
    }
    const k = t.pos < score.notes.length ? t.pos : 0;
    playback = {
      from: k,
      k,
      t0: now + LEAD.beat - (score.notes[k] as Note).t,
      held: false,
      tasteEnd: null,
      endAt: null,
      until: null,
      endT: 0,
      more: false,
      free: o.free ?? false,
    };
    span(playback, score, k);
    return empty();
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
      until: null,
      endT: 0,
      more: false,
      free: false,
    };
    return out;
  }

  function pump(now: number, ahead: number, out: Output): void {
    const p = playback as Playback;
    const t = track();
    const score = t.score as Score;
    const { notes } = score;
    const heard = now - p.t0;
    for (;;) {
      const limit = p.until ?? notes.length;
      while (p.k < limit && (notes[p.k] as Note).t < heard + ahead) {
        const n = notes[p.k++] as Note;
        const at = Math.max(now, p.t0 + n.t + random() * 6);
        // As loud as it was recorded, however it came to be played: a touch and real-time playback sound alike.
        out.notes.push({
          pitch: n.p,
          velocity: n.v * (1 - VELOCITY_SPREAD + random() * 2 * VELOCITY_SPREAD),
          at,
          hold: n.h,
          free: p.free,
        });
      }
      // A beat run that was asked for another beat carries straight on into it.
      if (p.until === null || !p.more || p.k < p.until || p.until >= notes.length) break;
      extend(p, score);
    }
    t.pos = p.k < notes.length ? p.k : 0;
    if (p.until === null && p.k >= notes.length) p.endAt = now + t.tail;
  }

  /** Advance time: schedule playback up to `ahead` ms ahead, and end beats, tastes and finished pieces. */
  function tick(now: number, ahead: number): Output {
    if (!playback) return empty();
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
    // A beat run with all its notes handed out is over when its beat is.
    if (p.until !== null && p.k >= p.until && now >= p.t0 + p.endT - EARLY) playback = null;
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
      if (playback && playback.until !== null) {
        // Resting after a strum: the beat it started simply plays on.
        Object.assign(playback, { until: null, more: false, free: false, held: true });
        return empty();
      }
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
      id = pieceId;
      return out;
    },
    /** Attach a piece's decoded notes (they load lazily). */
    load(pieceId: string, score: Score): void {
      const t = tracks.get(pieceId);
      if (t) t.score = score;
    },
    loaded: (pieceId: string): boolean => tracks.get(pieceId)?.score != null,
    get active(): boolean {
      return playback !== null;
    },
    state(): TransportState {
      const t = track();
      const notes = t.score?.notes ?? [];
      const last = notes[notes.length - 1];
      return {
        id,
        playing: playback !== null && playback.tasteEnd === null && playback.until === null,
        held: playback?.held ?? false,
        time: notes.length ? (notes[Math.min(t.pos, notes.length - 1)] as Note).t : 0,
        duration: last ? last.t : 0,
      };
    },
  };
}

export type Transport = ReturnType<typeof createTransport>;
