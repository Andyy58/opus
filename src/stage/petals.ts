// Petals (docs/design.md § Petals and water): a full-viewport canvas over the page. They fall only once there is
// colour, more as colour grows, and music adds a little energy (boost); but only a few of them anywhere except the
// Coda, where they come thick. Moving the page looses none: the rest come from what the visitor plays or touches. About one in ten carries a drop of water, and about one in eight lands with a soft
// ring. Grey petals blush pink as the page blooms. Nothing falls for reduced motion; the layer sleeps when empty.
import { onFrame } from '@/platform/frame';
import { inCoda } from '@/platform/place';
import { bloom } from './bloom';
import { phone, reducedMotion, surface, type Surface } from './canvas';
import { css, mix, rgbOf, type RGB } from './color';
import { add as ripple } from './ripples';

export interface SpawnOptions {
  /** Initial velocities in px per frame (at 60 fps) and spin in radians per frame. */
  vx?: number;
  vy?: number;
  vr?: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  s: number;
  c: number;
  ph: number;
  /** The y at which it settles on the water, or 0. */
  land: number;
  /** Fade: 1 while falling, down to 0 as it settles. */
  f: number;
}

const MAX = 190;
/** On a phone petals come loose this much as often, however they are asked for. */
const PHONE_SHARE = 0.3;
/** How often petals come loose by themselves, against the full rate: seldom on the way, often in the Coda. */
const ELSEWHERE = 0.3;
const IN_CODA = 1.75;
const STORM_GAP_MS = 34;
const PINKS = ['--bloom-pink', '--bloom-blush', '--bloom-rose', '--bloom-mist'] as const;

const petals: Petal[] = [];
let layer: Surface | null = null;
let energy = 0;
/** Petals still owed by a storm, and the time banked towards the next one, ms. */
let owed = 0;
let banked = 0;
let stop: (() => void) | null = null;

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

function wake(): void {
  if (layer && !reducedMotion.get()) stop ??= onFrame(frame, layer.canvas);
}

/**
 * Loose `n` petals at (x, y) viewport px. `up`: thrown upwards (bursts from a key or the meter), which never carry
 * water. `opts` overrides the starting velocities.
 */
export function spawn(x: number, y: number, n = 1, up = false, opts: SpawnOptions = {}): void {
  if (!layer || reducedMotion.get()) return;
  const { width: W, height: H } = layer;
  for (let i = 0; i < n && petals.length < MAX; i++) {
    // Now and then a drop of water falls with the petals: about one for every ten.
    if (!up && Math.random() < 0.1) ripple(W * rnd(0.06, 0.94), H * rnd(0.26, 0.86), rnd(0.5, 0.95), true);
    petals.push({
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: opts.vx ?? (Math.random() - 0.5) * 1.8,
      vy: opts.vy ?? (up ? -rnd(2, 5.4) : rnd(0.3, 1.2)),
      r: Math.random() * 6.3,
      vr: opts.vr ?? (Math.random() - 0.5) * 0.1,
      s: rnd(4.5, 10),
      c: Math.floor(Math.random() * PINKS.length),
      ph: Math.random() * 6.3,
      land: !up && Math.random() < 0.12 ? H * rnd(0.28, 0.88) : 0,
      f: 1,
    });
  }
  wake();
}

/** A shower from above the top edge: `n` petals, one about every 34 ms (the end of a piece, the hidden tune). */
export function storm(n = 60): void {
  if (!layer || reducedMotion.get()) return;
  owed = Math.min(MAX, owed + Math.round(n * (phone.get() ? PHONE_SHARE : 1)));
  wake();
}

/** Music stirs the branches: a little energy (0–1) that briefly raises the rate of falling petals. */
export function boost(d: number): void {
  if (reducedMotion.get() || bloom.get() <= 0) return;
  energy = Math.min(1, energy + d);
  wake();
}

/** How many petals are in the air now (for checks and tuning). */
export const count = (): number => petals.length;

/** The ambient chance per 60 fps frame that a petal comes loose, from colour and energy. */
function rate(b: number): number {
  if (b <= 0) return 0;
  const share = (phone.get() ? PHONE_SHARE : 1) * (inCoda.get() ? IN_CODA : ELSEWHERE);
  return share * (0.3 + 0.7 * b) * ((b > 0.05 ? 0.0045 + 0.0045 * b * b : 0) + energy * 0.15);
}

function frame(dt: number): void {
  const L = layer;
  if (!L) return;
  const k = dt * 60;
  const b = bloom.get();
  energy = energy > 0.01 ? energy * Math.pow(0.962, k) : 0;
  const above = (): number => Math.random() * L.width * 1.2 - L.width * 0.1;
  if (Math.random() < rate(b) * k) spawn(above(), -12, 1);
  if (owed > 0) {
    banked += dt * 1000;
    for (; owed > 0 && banked >= STORM_GAP_MS; banked -= STORM_GAP_MS, owed--) spawn(above(), -14, 1);
  } else banked = 0;

  L.clear();
  const { ctx, width: W, height: H } = L;
  const e = Math.min(1, b * 1.5);
  const grey = rgbOf('--petal-grey');
  const tints: RGB[] = PINKS.map((name) => mix(grey, rgbOf(name), e));
  for (let i = petals.length - 1; i >= 0; i--) {
    const p = petals[i]!;
    // One shaken loose starts fast, then slows to a drift; one thrown up arcs over and falls.
    const top = 1.35;
    p.vy = p.vy > top ? Math.max(top, p.vy * Math.pow(0.972, k)) : Math.min(top, p.vy + 0.045 * k);
    p.ph += 0.045 * k;
    p.vx += (Math.sin(p.ph) * 0.7 - p.vx) * Math.min(1, 0.035 * k);
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.r += p.vr * k;
    if (p.land && p.y > p.land) {
      // Settling on the water.
      if (p.f === 1) ripple(p.x, p.y, rnd(0.4, 0.6));
      p.f -= 0.05 * k;
      p.vy *= Math.pow(0.8, k);
    }
    if (p.f <= 0 || p.y > H + 20 || p.x < -80 || p.x > W + 80) {
      petals.splice(i, 1);
      continue;
    }
    const s = p.s;
    ctx.fillStyle = css(tints[p.c]!, 0.82 * p.f);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.scale(1, 0.55 + 0.45 * Math.sin(p.ph * 1.3));
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.55, s * 0.55, s * 0.8, 0, s);
    ctx.bezierCurveTo(-s * 0.55, s * 0.8, -s * 0.9, -s * 0.55, 0, -s);
    ctx.fill();
    ctx.restore();
  }
  // Asleep when nothing is in the air and nothing will come loose.
  if (!petals.length && owed === 0 && rate(b) === 0) {
    stop?.();
    stop = null;
  }
}

/** Start the layer on its canvas. Colour arriving wakes it; reduced motion empties it. */
export function startPetals(canvas: HTMLCanvasElement): void {
  if (layer) return;
  layer = surface(canvas);
  bloom.subscribe((b) => {
    if (rate(b) > 0) wake();
  });
  inCoda.subscribe(() => {
    if (rate(bloom.get()) > 0) wake();
  });
  reducedMotion.subscribe((reduce) => {
    if (!reduce) return wake();
    petals.length = 0;
    energy = 0;
    owed = 0;
    layer?.clear();
    stop?.();
    stop = null;
  });
  if (rate(bloom.get()) > 0) wake();
}
