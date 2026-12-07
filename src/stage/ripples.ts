// Water: fine rings where a note sounds, where a petal lands, where the visitor presses (docs/design.md § Petals and
// water). No two splashes are alike: one to three rings, their spacing, reach, flatness and speed all vary. A falling
// drop is seen coming down first, then throws up a few beads, and sometimes one that lands again and rings a second
// time. Ink-coloured on a grey page, turning to water blue as the page blooms. Only in the Coda, never on a phone,
// and off for reduced motion.
import { onFrame } from '@/platform/frame';
import { inCoda } from '@/platform/place';
import { bloom } from './bloom';
import { phone, reducedMotion, surface, type Surface } from './canvas';
import { css, mix, rgbOf } from './color';

interface Bead {
  vx: number;
  vy: number;
  big: boolean;
}

interface Ripple {
  x: number;
  y: number;
  s: number;
  /** Start time on the layer's clock, seconds; a drop starts after its fall. */
  t: number;
  n: number;
  gap: number;
  reach: number;
  flat: number;
  sp: number;
  beads: Bead[];
  /** Launch speed of the bead that comes back down and rings again; 0 once it has. */
  reb: number;
}

const MAX = 12;
const FALL = 0.24;
/** What pulls the beads back down, px/s². */
const G = 420;
const TAU = Math.PI * 2;

const list: Ripple[] = [];
let layer: Surface | null = null;
let clock = 0;
let stop: (() => void) | null = null;

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

/** A ring at (x, y) in viewport px, of size `s` (about 0.4–1). `drop`: a falling drop that splashes. */
export function add(x: number, y: number, s = 1, drop = false): void {
  // Water belongs to the Coda, and there is none on a phone, where the rings crowd a small screen.
  if (!layer || reducedMotion.get() || phone.get() || !inCoda.get()) return;
  if (list.length > MAX) list.shift();
  const u = Math.random();
  const r: Ripple = {
    x,
    y,
    s,
    t: clock + (drop ? FALL : 0),
    n: u < 0.28 ? 1 : u < 0.74 ? 2 : 3,
    gap: rnd(0.2, 0.48),
    reach: rnd(100, 195),
    flat: rnd(0.29, 0.43),
    sp: rnd(0.7, 1.15),
    beads: [],
    reb: 0,
  };
  if (drop) {
    for (let k = 0, m = 2 + Math.floor(Math.random() * 3); k < m; k++) {
      r.beads.push({ vx: (Math.random() - 0.5) * 90 * s, vy: 55 + Math.random() * 60 * s, big: false });
    }
    if (Math.random() < 0.55) {
      r.reb = rnd(95, 140);
      r.beads.push({ vx: (Math.random() - 0.5) * 8, vy: r.reb, big: true });
    }
  }
  list.push(r);
  stop ??= onFrame(frame, layer.canvas);
}

/** How many rings are on the water now (for checks and tuning). */
export const count = (): number => list.length;

function frame(dt: number): void {
  const L = layer;
  if (!L) return;
  clock += dt;
  L.clear();
  const e = Math.min(1, bloom.get() * 1.4);
  const col = mix(rgbOf('--ink'), rgbOf('--water'), e);
  const tone = 0.75 + 0.25 * e;
  const { ctx } = L;
  for (let i = list.length - 1; i >= 0; i--) {
    const r = list[i]!;
    const age = clock - r.t;
    const life = 2.3 + r.s * 0.9 + (r.n - 1) * r.gap;
    if (age > life) {
      list.splice(i, 1);
      continue;
    }
    if (age < 0) {
      // The drop on its way down: a short streak, speeding up.
      const q = 1 + age / FALL;
      const y = r.y - 70 * (1 - q) * (1 - q) - 2;
      ctx.strokeStyle = css(col, 0.34 * q * tone);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r.x, y - 9 - 8 * (1 - q));
      ctx.lineTo(r.x, y);
      ctx.stroke();
      continue;
    }
    ctx.lineWidth = 1;
    for (let k = 0; k < r.n; k++) {
      const a = age - k * r.gap;
      if (a <= 0) continue;
      const rad = 8 + r.reach * r.s * (1 - Math.exp(-a * 0.85 * r.sp));
      ctx.strokeStyle = css(col, Math.pow(1 - age / life, 1.6) * 0.25 * Math.pow(0.62, k) * tone);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * r.flat, 0, 0, TAU);
      ctx.stroke();
    }
    for (const d of r.beads) {
      const T = (2 * d.vy) / G;
      if (age >= T) continue;
      ctx.fillStyle = css(col, (d.big ? 0.42 : 0.32) * (1 - (0.5 * age) / T) * tone);
      ctx.beginPath();
      ctx.arc(r.x + d.vx * age, r.y - (d.vy * age - (G * age * age) / 2), d.big ? 1.7 : 1.1, 0, TAU);
      ctx.fill();
    }
    if (r.reb && age >= (2 * r.reb) / G) {
      // …and the bead that comes back down rings again.
      r.reb = 0;
      list.push({ ...r, s: r.s * 0.45, t: clock, n: 1, gap: 0.3, reach: rnd(70, 110), sp: 1.1, beads: [], reb: 0 });
    }
  }
  if (!list.length) {
    stop?.();
    stop = null;
  }
}

/** Start the layer on its canvas, with a ring wherever the visitor presses (except inside `[data-no-ripple]`). */
export function startRipples(canvas: HTMLCanvasElement): void {
  if (layer) return;
  layer = surface(canvas);
  reducedMotion.subscribe((reduce) => {
    if (reduce) list.length = 0;
  });
  addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Element && e.target.closest('[data-no-ripple]')) return;
      add(e.clientX, e.clientY, 1);
    },
    { passive: true },
  );
}
