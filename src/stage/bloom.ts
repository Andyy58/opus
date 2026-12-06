// The page's one colour value (docs/design.md § Colour): accounting from core/bloom, driven by notes and scrolling,
// paid out in the shared frame loop and written to the CSS variable --bloom on <html> for styles to mix from.
// The scroll listener is passive and only records that the page moved; the reading happens in the frame.
import { createBloom } from '@/core/bloom';
import { signal } from '@/core/signal';
import { onFrame } from '@/platform/frame';

const model = createBloom();

/** The colour the page shows, 0–1. */
export const bloom = signal(0);

let started = false;
let moved = false;
let lastY = 0;
let lastMove = -Infinity;
let stop: (() => void) | null = null;

function frame(dt: number, now: number): void {
  if (moved) {
    moved = false;
    const y = scrollY;
    const span = document.documentElement.scrollHeight - innerHeight;
    const distance = Math.abs(y - lastY);
    lastY = y;
    if (distance > 0) {
      model.scroll({ distance, gap: (now - lastMove) / 1000, position: y, span });
      lastMove = now;
    }
  }
  bloom.set(model.step(dt));
  // Nothing owed and nothing moving: let the loop sleep until the next note or scroll.
  if (!moved && model.shown >= model.goal) sleep();
}

function wake(): void {
  stop ??= onFrame(frame);
}

function sleep(): void {
  stop?.();
  stop = null;
}

/** A note sounded. `free` notes (the ones scrolling plays) earn nothing: the scroll has already paid for them. */
export function addNote(free: boolean): void {
  if (free) return;
  model.note(false);
  wake();
}

/** Set the colour at once, earned and shown (e.g. 1 for an easter egg, 0 to start over). */
export function setBloom(n: number): void {
  model.set(n);
  bloom.set(model.shown);
}

/** Start following the scroll and writing --bloom. Idempotent; call from the stage's client script. */
export function startBloom(): void {
  if (started) return;
  started = true;
  const root = document.documentElement;
  bloom.subscribe((v) => root.style.setProperty('--bloom', v.toFixed(3)));
  root.style.setProperty('--bloom', bloom.get().toFixed(3));
  lastY = scrollY;
  addEventListener(
    'scroll',
    () => {
      moved = true;
      wake();
    },
    { passive: true },
  );
}
