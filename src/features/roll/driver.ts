// Moves the roll's scroller from the frame loop: glides (a selection, or the play-through), a steady turn while an
// arrow key is held, a mouse grab-and-throw, and the coast after a throw or a turn. Input handlers only record; step() does the work once per frame. Touch, trackpads
// and the wheel scroll the scroller natively; any such scroll during a glide is noticed in step() and wins.

/** A glide's easing: in-out quadratic, or linear for the play-through. */
const ease = (k: number, linear: boolean): number => (linear ? k : k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/** How far the scroller may stray from where it was put before it counts as the visitor's own scroll, px. */
const SLACK = 2;
/** A mouse must travel this far before a press becomes a drag, px. */
const DRAG = 5;

interface Glide {
  from: number;
  to: number;
  ms: number;
  linear: boolean;
  t0: number;
  done?: (() => void) | undefined;
}

export class Driver {
  private glide: Glide | null = null;
  private coast = 0;
  /** The speed a held key asks for, px per frame at 60 Hz; 0 when none is held. */
  private cruise = 0;
  /** Where step() last put the scroller; NaN when it is not driving. */
  private put = Number.NaN;
  private press: { x0: number; s0: number; x: number; lx: number; lt: number; v: number } | null = null;
  /** The last press became a drag (so the click that ends it is not a selection). */
  dragged = false;

  constructor(
    private readonly el: HTMLElement,
    /** Called when the visitor takes over (a grab, or their own scroll during a glide). */
    private readonly onTakeover: () => void,
  ) {}

  /** Programmatic motion. A mouse drag, like a swipe or a wheel turn, is direct scrolling. */
  get driving(): boolean {
    return this.glide !== null || this.cruise !== 0 || this.coast !== 0;
  }

  /** Anything to do on the next frame. */
  get busy(): boolean {
    return this.driving || this.press !== null;
  }

  /** Glide to `to` over `ms` (0: jump on the next frame); `done` runs when it arrives, not if it is cut short. */
  glideTo(to: number, ms: number, linear = false, done?: () => void): void {
    this.coast = 0;
    const from = this.el.scrollLeft;
    this.glide = { from, to, ms, linear, t0: Number.NaN, done };
    this.put = from;
  }

  /** Turn steadily at `v` px per frame (at 60 Hz), gathering speed; at 0 it coasts to a stop. */
  run(v: number): void {
    if (v !== 0 && this.cruise === 0) {
      this.glide = null;
      this.put = this.el.scrollLeft;
    }
    this.cruise = v;
  }

  /** Keep a glide or a held key on the same months across a change in pixels per month. */
  rescale(ratio: number): void {
    if (this.glide) {
      this.glide.from *= ratio;
      this.glide.to = Math.ceil(this.glide.to * ratio);
    }
    this.cruise *= ratio;
    this.coast *= ratio;
    if (this.driving) this.put = this.el.scrollLeft;
    if (this.press) this.press.s0 = this.el.scrollLeft + (this.press.x - this.press.x0);
  }

  /** Stop any glide, turn or coast where it is. */
  halt(): void {
    this.glide = null;
    this.coast = 0;
    this.cruise = 0;
    this.put = Number.NaN;
  }

  grab(x: number, time: number): void {
    this.halt();
    this.dragged = false;
    this.press = { x0: x, s0: this.el.scrollLeft, x, lx: x, lt: time, v: 0 };
  }

  move(x: number, time: number): void {
    const p = this.press;
    if (!p) return;
    p.x = x;
    p.v = 0.75 * p.v + (0.25 * (p.lx - x)) / Math.max(1, time - p.lt);
    p.lx = x;
    p.lt = time;
  }

  /** End a press; a quick drag is thrown and coasts to a stop (unless `still`, for reduced motion). */
  release(still: boolean): void {
    const p = this.press;
    if (!p) return;
    this.press = null;
    this.el.classList.remove('drag');
    if (this.dragged && Math.abs(p.v) > 0.12 && !still) {
      this.coast = p.v * 16;
      this.put = this.el.scrollLeft;
    }
  }

  step(dt: number, now: number): void {
    const p = this.press;
    if (p) {
      const d = p.x - p.x0;
      if (!this.dragged && Math.abs(d) > DRAG) {
        this.dragged = true;
        this.el.classList.add('drag');
      }
      if (this.dragged) this.el.scrollLeft = p.s0 - d;
      return;
    }
    if (!this.glide && !this.coast && !this.cruise) return;
    // The visitor scrolled it themselves (touch, wheel, trackpad): let go.
    if (Math.abs(this.el.scrollLeft - this.put) > SLACK) {
      this.halt();
      this.onTakeover();
      return;
    }
    const g = this.glide;
    if (g) {
      if (Number.isNaN(g.t0)) g.t0 = now;
      const k = g.ms > 0 ? Math.min(1, (now - g.t0) / g.ms) : 1;
      this.write(g.from + (g.to - g.from) * ease(k, g.linear));
      if (k >= 1) {
        this.halt();
        g.done?.();
      }
      return;
    }
    const frames = dt * 60;
    if (this.cruise) this.coast += (this.cruise - this.coast) * (1 - 0.82 ** frames);
    this.write(this.el.scrollLeft + this.coast * frames);
    if (this.cruise) return;
    this.coast *= 0.945 ** frames;
    if (Math.abs(this.coast) < 0.4) this.halt();
  }

  private write(to: number): void {
    this.el.scrollLeft = to;
    this.put = this.el.scrollLeft;
  }
}
