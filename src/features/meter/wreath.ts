// The wreath (docs/design.md § Colour): in full colour, petals sprout along the meter's border, clockwise from the
// top middle, sparse and uneven in size and not quite in step, until the ring closes. Then the meter pops and those
// same petals are thrown into the air, handed over to the petal layer where they stand.
import { addRipple, spawn } from '@/stage';

const COLOURS = ['--bloom-pink', '--bloom-blush', '--bloom-rose', '--bloom-mist'];
/** How long the ring stands once closed, and how long the pop takes, ms. */
const HOLD = 950;
const POP = 460;

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

/** A point `d` px along a pill's border, clockwise from the top middle, and the outward angle there. */
function along(d: number, w: number, h: number): [number, number, number] {
  const r = h / 2;
  const flat = w - h;
  const arc = Math.PI * r;
  if (d < flat / 2) return [w / 2 + d, 0, 0];
  if ((d -= flat / 2) < arc) {
    const a = d / r;
    return [w - r + Math.sin(a) * r, r - Math.cos(a) * r, a];
  }
  if ((d -= arc) < flat) return [w - r - d, h, Math.PI];
  if ((d -= flat) < arc) {
    const a = Math.PI + d / r;
    return [r + Math.sin(a) * r, r - Math.cos(a) * r, a];
  }
  return [r + d - arc, 0, 0];
}

/**
 * Grow the wreath on `meter`, pop it, throw the petals and call `done`. Returns a function that cancels it and
 * removes the petals (when the colour drops again before it has finished).
 */
export function wreath(meter: HTMLElement, done: () => void): () => void {
  const w = meter.offsetWidth;
  const h = meter.offsetHeight;
  const per = 2 * (w - h) + Math.PI * h;
  const n = Math.max(9, Math.round(per / 25));
  const petals: HTMLElement[] = [];
  let last = 0;
  let timer = 0;

  // One petal: its own size, proportions, lean, colour and pace.
  const grow = (d: number, big: boolean, t: number): void => {
    const [x, y, a] = along(Math.max(0, Math.min(per - 0.01, d)), w, h);
    const len = big ? rnd(9, 18) : rnd(5, 9);
    const el = document.createElement('i');
    el.className = 'pt';
    el.style.left = `${(x - 1).toFixed(1)}px`;
    el.style.top = `${(y - 1 + rnd(-1, 1.5)).toFixed(1)}px`;
    el.style.setProperty('--w', `${(len * rnd(0.5, 0.78)).toFixed(1)}px`);
    el.style.setProperty('--h', `${len.toFixed(1)}px`);
    el.style.setProperty('--a', `${(a + rnd(-0.75, 0.75)).toFixed(2)}rad`);
    el.style.setProperty('--t', `${rnd(0.4, 0.95).toFixed(2)}s`);
    el.style.transitionDelay = `${Math.max(0, t).toFixed(0)}ms`;
    el.style.opacity = rnd(0.78, 1).toFixed(2);
    el.style.background = `var(${COLOURS[Math.floor(Math.random() * COLOURS.length)]})`;
    meter.appendChild(el);
    petals.push(el);
    last = Math.max(last, t);
  };

  // Clockwise from the top middle, unevenly spaced; now and then a smaller one grows beside another.
  for (let k = 0; k < n; k++) {
    const d = (per * (k + rnd(-0.36, 0.36))) / n;
    const t = 60 + (Math.max(0, d) / per) * 2600 + rnd(-90, 140);
    grow(d, Math.random() < 0.78, t);
    if (Math.random() < 0.3) grow(d + rnd(-5, 5), false, t + rnd(120, 420));
  }
  // Commit the petals at scale 0 before letting them grow, so the transition runs.
  void meter.offsetWidth;
  meter.classList.add('grow');

  const pop = (): void => {
    const R = meter.getBoundingClientRect();
    for (const el of petals) {
      const q = el.getBoundingClientRect();
      const x = q.left + q.width / 2;
      const y = q.top + q.height / 2;
      const f = (x - R.left) / R.width;
      spawn(x, y, 1, true, {
        vx: (f - 0.5) * 6.5 + (Math.random() - 0.5) * 2.4,
        vy: -(2.2 + Math.random() * 3.8),
        vr: (Math.random() - 0.5) * 0.3,
      });
      el.remove();
    }
    addRipple(R.left + R.width / 2, R.top + R.height / 2, 0.7);
    meter.classList.add('pop');
    timer = window.setTimeout(done, POP);
  };
  timer = window.setTimeout(pop, last + HOLD);

  return () => {
    clearTimeout(timer);
    petals.forEach((el) => el.remove());
    meter.classList.remove('grow', 'pop');
  };
}
