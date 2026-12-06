// Notes make the page react, and scrolling plays (docs/design.md § Colour, § Music, § Petals and water).
//
// Every note a visitor plays adds colour and stirs the petals (a chord counts once); now and then one makes a ripple
// where the pointer is, or somewhere on the water, and now and then a petal rises from where the note was struck —
// the element marked data-pitch="<midi note>" (a key of the bottom bar), when there is one. Notes played by
// scrolling ("free") have already paid for their colour, and raise petals less often.
//
// Scrolling turns the music box: a touch for about every 110 px, in either direction, so the piece plays, beat
// after beat, for as long as the page keeps moving. The scroll
// and pointer listeners only record; the reading and playing happen in the frame.
import { music } from '@/audio';
import { onFrame } from '@/platform/frame';
import { addNote, addRipple, boost, spawn } from '@/stage';

/** Scrolled distance per touch. */
const PX_PER_STEP = 110;
/** A page shorter than this (beyond the viewport) does not play when scrolled. */
const MIN_SPAN = 200;
/** Notes closer together than this are one chord: colour and petal energy once. */
const CHORD_MS = 40;
const BOOST = 0.03;
/** Ripples: the share of played notes that make one, and the least time between two. */
const RIPPLE_CHANCE = 0.6;
const RIPPLE_GAP_MS = 520;
/** The pointer position counts for this long after it last moved, and not over the bottom bar's band. */
const POINTER_FRESH_MS = 1200;
const BOTTOM_BAND = 80;
/** Petals from the struck key: the share of played and of scrolled notes. */
const PETAL_CHANCE = { played: 0.5, free: 0.25 };

let px = 0;
let py = 0;
let pointerAt = -Infinity;
let lastChord = -Infinity;
let lastRipple = -Infinity;

function ripple(now: number): void {
  if (now - lastRipple <= RIPPLE_GAP_MS || Math.random() >= RIPPLE_CHANCE) return;
  lastRipple = now;
  if (now - pointerAt < POINTER_FRESH_MS && py < innerHeight - BOTTOM_BAND) addRipple(px, py, 0.8);
  else addRipple(innerWidth * (0.08 + Math.random() * 0.84), innerHeight * (0.14 + Math.random() * 0.66), 0.7);
}

function petal(pitch: number, free: boolean): void {
  if (Math.random() >= (free ? PETAL_CHANCE.free : PETAL_CHANCE.played)) return;
  const key = document.querySelector(`[data-pitch="${pitch}"]`);
  if (!key) return;
  const r = key.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return;
  spawn(r.left + r.width / 2, r.top, 1, true);
}

function onNote(pitch: number, _velocity: number, free: boolean): void {
  const now = performance.now();
  if (!free) {
    if (now - lastChord > CHORD_MS) {
      lastChord = now;
      addNote(false);
      boost(BOOST);
    }
    ripple(now);
  }
  petal(pitch, free);
}

// ── Scrolling plays ──────────────────────────────────────────────────────────────────────────────────────────────
let lastY = 0;
let run = 0;
let stopFrame: (() => void) | null = null;

function scrollFrame(): void {
  stopFrame?.();
  stopFrame = null;
  const y = scrollY;
  const d = Math.abs(y - lastY);
  lastY = y;
  if (!d || document.documentElement.scrollHeight - innerHeight < MIN_SPAN) return;
  run += d;
  if (run >= PX_PER_STEP) {
    run %= PX_PER_STEP;
    music.next({ velocity: 0.5, free: true, turning: true });
  }
}

let started = false;

/** Start answering notes and playing on scroll. Idempotent; call once from the page's client script. */
export function startPlay(): void {
  if (started) return;
  started = true;
  music.onNote(onNote);
  const point = (e: PointerEvent): void => {
    px = e.clientX;
    py = e.clientY;
    pointerAt = performance.now();
  };
  // A tap has no pointermove before it, so pointerdown records the place too.
  addEventListener('pointermove', point, { passive: true });
  addEventListener('pointerdown', point, { passive: true });
  // The piece's notes are fetched at the visitor's first movement of any kind, so the first touch is answered
  // at once instead of after a download.
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll'] as const) {
    addEventListener(type, () => music.warm(), { passive: true, once: true });
  }
  lastY = scrollY;
  addEventListener(
    'scroll',
    () => {
      stopFrame ??= onFrame(scrollFrame);
    },
    { passive: true },
  );
}
