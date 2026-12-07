// Shared plumbing for the canvas layers: a backing store sized to the element (device-pixel-ratio capped at 2) and
// kept in step through ResizeObserver, and the reduced-motion preference (docs/design.md § Motion).
import { signal } from '@/core/signal';

const MAX_DPR = 2;

export interface Surface {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** Size in CSS pixels; the context is scaled so drawing uses CSS pixels too. */
  width: number;
  height: number;
  /** Clear the whole surface. */
  clear(): void;
}

/** Wrap a canvas so its backing store follows its CSS size. `onResize` runs after each resize. */
export function surface(canvas: HTMLCanvasElement, onResize?: () => void): Surface | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const s: Surface = {
    canvas,
    ctx,
    width: 0,
    height: 0,
    clear: () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
  };
  let dpr = 1;
  const fit = (): void => {
    dpr = Math.min(MAX_DPR, devicePixelRatio || 1);
    s.width = canvas.clientWidth;
    s.height = canvas.clientHeight;
    canvas.width = Math.round(s.width * dpr);
    canvas.height = Math.round(s.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize?.();
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  return s;
}

const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

const phoneQuery = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px)') : null;

/** True on a phone-sized screen, where the stage is quieter: far fewer petals, no water. Follows changes live. */
export const phone = signal(phoneQuery?.matches ?? false);
phoneQuery?.addEventListener('change', (e) => phone.set(e.matches));

/** True when the visitor asks for reduced motion: nothing falls, drifts or ripples. Follows changes live. */
export const reducedMotion = signal(motionQuery?.matches ?? false);
motionQuery?.addEventListener('change', (e) => reducedMotion.set(e.matches));
