// The `music` facade: every sound on the page goes through here (ARCHITECTURE.md § Music). It owns the transport
// (core/transport.ts, which decides what sounds and when), feeds it the clock, turns what it returns into notes on
// the current instrument, and tells listeners about every note so visuals can answer it.
//
// Sound is off until the visitor turns it on (docs/design.md § Music). With sound off the transport still runs and
// listeners still hear every note — the page reacts silently, as the prototype's did — but nothing is synthesized.
import { signal, type Signal } from '@/core/signal';
import { toScore } from '@/core/score';
import { createTransport, type NextOptions, type Output, type TransportState } from '@/core/transport';
import { pieceById, pieces, playedNotes } from '@/content/pieces';
import type { PlaySource, SoundSource } from '@/platform/controls';
import { current, unlock } from './engine.ts';
import type { Instrument } from './instrument.ts';
import { createSampled } from './instruments/sampled.ts';
import { createSynth } from './instruments/synth.ts';
import { createScheduler } from './scheduler.ts';

/** Called for every note as it sounds. `velocity` is about 0–1; `free` notes were played by scrolling. */
export type NoteListener = (pitch: number, velocity: number, free: boolean) => void;
export type MusicState = TransportState;
/** Which piano is answering: none before sound is first turned on, the synth until the samples arrive. */
export type Piano = 'none' | 'synth' | 'sampled';

/** How far ahead notes are scheduled, ms. A hidden tab's timers slow to once a second, so look further. */
const AHEAD = { visible: 240, hidden: 1500 };
/** Listeners for notes closer than this are told at once rather than on a timer. */
const NOTIFY_EARLY_MS = 20;

const transport = createTransport(
  pieces.map((p) => ({ id: p.id, tail: p.tail, ...(p.start === undefined ? {} : { start: p.start }) })),
);
const sameState = (a: MusicState, b: MusicState): boolean =>
  a.id === b.id && a.playing === b.playing && a.held === b.held && a.time === b.time && a.duration === b.duration;

let soundSource: SoundSource | null = null;
const playStarted = signal<{ from: PlaySource; id: string; sound: boolean } | null>(null);
const soundOn: Signal<boolean> = signal(false);
const state: Signal<MusicState> = signal(transport.state(), sameState);
const piano: Signal<Piano> = signal<Piano>('none');

const listeners = new Set<NoteListener>();
const pending = new Set<ReturnType<typeof setTimeout>>();
const instruments: Instrument[] = [];
const loads = new Map<string, Promise<void>>();
let instrument: Instrument | null = null;
let onDone: ((ended: boolean) => void) | null = null;

const now = (): number => performance.now();
const ahead = (): number => (document.hidden ? AHEAD.hidden : AHEAD.visible);
const scheduler = createScheduler(() => apply(transport.tick(now(), ahead())));

function notify(pitch: number, velocity: number, free: boolean, delay: number): void {
  const tell = (): void => listeners.forEach((f) => f(pitch, velocity, free));
  if (delay <= NOTIFY_EARLY_MS) return tell();
  const id = setTimeout(() => {
    pending.delete(id);
    tell();
  }, delay);
  pending.add(id);
}

/** Carry out what the transport decided. */
function apply(out: Output): void {
  const engine = current();
  const t = now();
  if (out.damp !== undefined) {
    // Notes scheduled but not yet heard will be played again from the rewound position: silence them everywhere.
    pending.forEach(clearTimeout);
    pending.clear();
    if (engine) for (const i of instruments) i.allOff(engine.context.currentTime, out.damp);
  }
  const audible = soundOn.get() && engine && instrument ? { engine, instrument } : null;
  for (const n of out.notes) {
    const delay = n.at - t;
    audible?.instrument.noteOn(
      n.pitch,
      n.velocity,
      audible.engine.context.currentTime + Math.max(0, delay) / 1000,
      n.hold,
    );
    notify(n.pitch, n.velocity, n.free, delay);
  }
  if (out.done !== undefined) {
    const done = onDone;
    onDone = null;
    done?.(out.done);
  }
  scheduler.run(transport.active);
  state.set(transport.state());
}

function load(id: string): Promise<void> {
  let p = loads.get(id);
  if (!p) {
    const piece = pieceById(id);
    if (!piece) return Promise.resolve();
    p = piece.notes().then((m) => {
      transport.load(id, toScore(m.default, piece.stretch ?? 1, m.beats));
      state.set(transport.state());
    });
    loads.set(id, p);
  }
  return p;
}

/** Run a transport command once the current piece's notes are here (they load on first use). */
function command(run: (now: number) => Output, after?: () => void): void {
  if (soundOn.get()) unlock(); // inside a gesture this resumes a context the browser suspended
  const go = (): void => {
    apply(run(now()));
    after?.();
  };
  const id = transport.state().id;
  if (transport.loaded(id)) go();
  else void load(id).then(go, (error: unknown) => console.error(error));
}

/**
 * Start a playback command and schedule at once. `done` is given only by a play-through, whose completion callback
 * it replaces; a hover, a taste or a touch leaves the callback of a play-through it did not interrupt.
 */
function start(
  run: (now: number) => Output,
  play?: { from: PlaySource; done: ((ended: boolean) => void) | null },
): void {
  command(run, () => {
    if (play) onDone = play.done;
    apply(transport.tick(now(), ahead()));
    if (play && state.get().playing) {
      playStarted.set({ from: play.from, id: state.get().id, sound: soundOn.get() });
    }
  });
}

function setSound(on: boolean, from: SoundSource): void {
  if (on) {
    const engine = unlock();
    if (engine && !instrument) {
      const synth = createSynth(engine.context, engine.input);
      const sampled = createSampled(engine.context, engine.input, playedNotes);
      instruments.push(synth, sampled);
      instrument = synth;
      piano.set('synth');
      // The sampled piano takes over when it is ready; notes already ringing on the synth finish on their own.
      sampled.load().then(
        () => {
          instrument = sampled;
          piano.set('sampled');
        },
        (error: unknown) => console.error(error),
      );
    }
  } else {
    const engine = current();
    if (engine) for (const i of instruments) i.allOff(engine.context.currentTime);
  }
  soundSource = from;
  soundOn.set(on);
}

export const music = {
  /** Sound on/off. Off by default; nothing is heard until a visitor turns it on. */
  soundOn: soundOn as Pick<Signal<boolean>, 'get' | 'subscribe'>,
  /** Which control changed the sound setting, including restoration on a return visit. */
  get soundSource() {
    return soundSource;
  },
  /** Successful play-through starts, distinct from short previews, beats and hover playback. */
  playStarted: playStarted as Pick<typeof playStarted, 'subscribe'>,
  /** The transport's state: current piece, playing, held, position and length (ms). */
  state: state as Pick<Signal<MusicState>, 'get' | 'subscribe'>,
  /** Which piano is answering. */
  piano: piano as Pick<Signal<Piano>, 'get' | 'subscribe'>,
  /** Turn sound on or off. Call from a user gesture: turning it on creates or resumes the audio context there. */
  setSound,
  /**
   * Play the next beat of the current piece in its written rhythm: what every touch does (a strum, a click, a
   * scroll tick). Touched again while it sounds, the beat after follows in time.
   */
  next(options: NextOptions = {}): void {
    start((t) => transport.next(t, options));
  },
  /** Play through from the shared position. `done(true)` when the piece ends, `done(false)` if stopped. */
  play(from: PlaySource, done?: (ended: boolean) => void): void {
    start((t) => transport.play(t), { from, done: done ?? null });
  },
  /** Stop playing; the position goes back to the first note not yet heard. */
  stop(): void {
    command((t) => transport.stop(t));
  },
  /** Something rests on the staff (true) or has left it (false): play while it stays. */
  hover(on: boolean): void {
    if (!on) return command((t) => transport.hover(t, false));
    start((t) => transport.hover(t, true));
  },
  /** A second or two of the piece at its own tempo, from the shared position. */
  taste(ms?: number): void {
    start((t) => transport.taste(t, ms));
  },
  /**
   * Sound one key by itself, outside the piece (a key of the bottom bar's keyboard pressed). Struck and left to
   * ring; listeners hear it like any other note. The piece's position does not move.
   */
  strike(pitch: number, velocity = 0.63): void {
    const engine = soundOn.get() ? unlock() : null;
    if (engine && instrument) instrument.noteOn(pitch, velocity, engine.context.currentTime, 0);
    notify(pitch, velocity, false, 0);
  },
  /** Fetch the current piece's notes ahead of the first touch, so that touch is answered without a wait. */
  warm(): void {
    void load(transport.state().id);
  },
  /** Make another piece current; each piece keeps its own position. */
  use(id: string): void {
    command((t) => transport.use(t, id));
    void load(id);
  },
  /** Hear every note as it sounds (also while sound is off). Returns a function that stops listening. */
  onNote(listener: NoteListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
