// The wash (docs/design.md § Colour): warm painted gradients behind the page, as strong as the page's colour
// (opacity follows --bloom in CSS). Each colour has two placements that cross-fade; every blob drifts slowly and
// pulses a little faster (CSS animations in components/stage/Wash.astro). Three things keep the paper from showing
// through while they move:
// · colours swap in pairs (rose ↔ peach on one diagonal, sky ↔ sage on the other, lilac on its own), so no corner is
//   ever left without one;
// · the fades overlap: the arriving colour comes up before the leaving one goes, so mid-way there is more colour;
// · they only ever rest in one arrangement or the other, never half-way.
// Only opacity and transform are animated. Reduced motion: no drift, no pulse, no swapping.
//
// How much of it shows is also the visitor's own choice (washLevel, set from the header's colour tag and
// remembered): it scales the wash alone, and nothing else that has colour.
import { signal } from '@/core/signal';
import { getPref, setPref } from '@/platform/prefs';
import { bloom } from './bloom';
import { reducedMotion } from './canvas';

/** How much of the wash the visitor wants to see, 0–1. The page's other colour does not follow it. */
export const washLevel = signal(1);

const level = (n: number): number => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1);

/** Set how much of the wash shows (0–1) and remember it; all of it is the default and is not stored. */
export function setWashLevel(n: number): void {
  const v = level(n);
  washLevel.set(v);
  setPref('wash', v >= 1 ? null : String(Math.round(v * 100)));
}

/** [left, top, width, height] in vw / vh. */
export type Box = readonly [number, number, number, number];

const TL: Box = [-30, -18, 80, 68];
const TR: Box = [49, -13, 82, 82];
const BR: Box = [42, 50, 72, 64];
const BL: Box = [-19, 47, 70, 70];

export interface WashColour {
  token: `--${string}`;
  /** Where it sits in arrangement A and in arrangement B. */
  a: Box;
  b: Box;
  /** Colours in the same group swap together. */
  group: number;
}

/** The palette leans warm: blue and green held back, the yellow a peach, the lilac with some rose in it. */
export const WASH: readonly WashColour[] = [
  { token: '--wash-rose', a: TL, b: BR, group: 0 },
  // The peach stays the smallest and faintest wherever it is.
  { token: '--wash-peach', a: [46, 65, 56, 50], b: [-22, -18, 68, 60], group: 0 },
  { token: '--wash-sky', a: TR, b: BL, group: 1 },
  { token: '--wash-sage', a: BL, b: TR, group: 1 },
  { token: '--wash-lilac', a: [21, 28, 62, 56], b: [32, 12, 62, 60], group: 2 },
];
export const WASH_GROUPS = 3;

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const sign = (): number => (Math.random() < 0.5 ? -1 : 1);

/** Start the wash inside `root` (the markup from Wash.astro). Idempotent per element. */
export function startWash(root: HTMLElement): void {
  if (root.dataset['started']) return;
  root.dataset['started'] = '';

  // Every blob gets its own drift, pace and phase, so no two move together.
  for (const u of root.querySelectorAll<HTMLElement>('u')) {
    u.style.setProperty('--dx', `${(rnd(5, 9) * sign()).toFixed(1)}vw`);
    u.style.setProperty('--dy', `${(rnd(4, 6) * sign()).toFixed(1)}vh`);
    u.style.setProperty('--t', `${rnd(44, 84).toFixed(0)}s`);
    u.style.setProperty('--pt', `${rnd(4.5, 7.5).toFixed(1)}s`);
    u.style.animationDelay = `-${rnd(0, 40).toFixed(0)}s, -${rnd(0, 7).toFixed(1)}s`;
  }

  // The visitor's remembered level, and --wash for the stylesheet to multiply the page's colour by.
  const saved = getPref('wash');
  if (saved !== null) washLevel.set(level(Number(saved) / 100));

  // Nothing to see without colour, or with the wash turned right down: hold the animations still until there is.
  const idle = (): void => {
    root.toggleAttribute('data-idle', bloom.get() <= 0 || washLevel.get() <= 0);
  };
  const shown = (v: number): void => {
    root.style.setProperty('--wash', v.toFixed(2));
    idle();
  };
  shown(washLevel.get());
  washLevel.subscribe(shown);
  bloom.subscribe(idle);

  const timers: number[] = [];
  const at: number[] = [];
  const cancel = (): void => timers.forEach((t) => clearTimeout(t));

  const move = (g: number): void => {
    const ms = rnd(6000, 10000);
    at[g] = 1 - (at[g] ?? 0);
    for (const b of root.querySelectorAll<HTMLElement>(`[data-group="${g}"]`)) {
      // The arriving colour takes the first 70% of the time, the leaving one the last 70%.
      const arriving = Number(b.dataset['at']) === at[g];
      b.style.transitionDuration = `${(ms * 0.7).toFixed(0)}ms`;
      b.style.transitionDelay = arriving ? '0ms' : `${(ms * 0.3).toFixed(0)}ms`;
      b.style.opacity = arriving ? '1' : '0';
    }
    timers[g] = window.setTimeout(() => move(g), ms + rnd(3000, 11000));
  };

  const begin = (): void => {
    cancel();
    for (let g = 0; g < WASH_GROUPS; g++) timers[g] = window.setTimeout(() => move(g), rnd(3000, 9000) + g * 2200);
  };

  reducedMotion.subscribe((reduce) => (reduce ? cancel() : begin()));
  if (!reducedMotion.get()) begin();
}
