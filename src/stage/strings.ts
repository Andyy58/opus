// Drawn strings: a feature registers a canvas and a string (core/strings), and the string is stepped, held inside its
// row and drawn in the shared frame loop while it moves, then left alone once it settles. Used by the works rows and
// the keyboard's edge. The canvas is a strip; the string rests along its middle.
import { Str } from '@/core/strings';
import { onFrame } from '@/platform/frame';
import { resolvedTheme, token } from '@/platform/theme';
import { surface } from './canvas';

/** Below this the string is at rest and is not redrawn. */
const REST = 0.004;
/** How close a swing may come to the edge of its strip, px. */
const MARGIN = 3;

export interface StringOptions {
  canvas: HTMLCanvasElement;
  str: Str;
  /**
   * The stroke each time it is drawn, e.g. () => token('--ink'); it is given the context and the strip's width so it
   * can paint a gradient along the string. Defaults to ink.
   */
  stroke?: (ctx: CanvasRenderingContext2D, width: number) => string | CanvasGradient;
  lineWidth?: number;
  /** Runs after every draw, e.g. to cut an element to the string's shape. */
  after?: () => void;
}

export interface StringHandle {
  readonly str: Str;
  /** Pluck the string and make sure it is drawn until it settles. */
  pluck(pos: number, amp: number, width?: number): void;
  /** Redraw on the next frame (after changing its colour, say, or moving it with pull/push). */
  wake(): void;
  remove(): void;
}

/** Draw `str` as a smooth curve from x0 to x1 about the line y0. */
export function drawString(ctx: CanvasRenderingContext2D, str: Str, x0: number, x1: number, y0: number): void {
  const { n, y } = str;
  const dx = (x1 - x0) / (n - 1);
  ctx.beginPath();
  ctx.moveTo(x0, y0 + y[0]!);
  for (let i = 1; i < n - 1; i++) {
    const xm = x0 + (i + 0.5) * dx;
    const ym = y0 + (y[i]! + y[i + 1]!) / 2;
    ctx.quadraticCurveTo(x0 + i * dx, y0 + y[i]!, xm, ym);
  }
  ctx.lineTo(x1, y0 + y[n - 1]!);
  ctx.stroke();
}

const live = new Set<() => void>();
let themed = false;

/** Register a string to be stepped and drawn in the frame loop. */
export function addString(opts: StringOptions): StringHandle {
  const { canvas, str, stroke = () => token('--ink'), lineWidth = 1, after } = opts;
  let dirty = true;
  let stop: (() => void) | null = null;

  const frame = (): void => {
    if (!s || (str.energy < REST && !dirty)) {
      stop?.();
      stop = null;
      return;
    }
    const { ctx, width: w, height: h } = s;
    s.clear();
    str.step();
    str.contain(h / 2 - MARGIN);
    ctx.strokeStyle = stroke(ctx, w);
    ctx.lineWidth = lineWidth;
    drawString(ctx, str, 0, w, h / 2);
    dirty = false;
    after?.();
  };
  const wake = (): void => {
    dirty = true;
    stop ??= onFrame(frame, canvas);
  };
  const s = surface(canvas, wake);

  live.add(wake);
  if (!themed) {
    themed = true;
    resolvedTheme.subscribe(() => live.forEach((w) => w()));
  }
  wake();

  return {
    str,
    pluck(pos, amp, width) {
      str.pluck(pos, amp, width);
      wake();
    },
    wake,
    remove() {
      live.delete(wake);
      stop?.();
      stop = null;
    },
  };
}
