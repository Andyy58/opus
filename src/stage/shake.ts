// Scrolling ruffles the branches overhead (docs/design.md § Petals and water): petals come loose from the top edge,
// more the faster the page moves. About one per 340 px at full colour (fewer while the page is still pale), thrown a
// little harder at speed, and never more than nine a second. The listener only records; the frame does the work.
import { onFrame } from '@/platform/frame';
import { bloom } from './bloom';
import { phone, reducedMotion } from './canvas';
import { PHONE_SHARE, spawn } from './petals';

const PX_PER_PETAL = 340;
/** The token bucket that bounds the rate: refills at nine a second, holds at most five. */
const REFILL = 9 / 1000;
const BURST = 5;

let lastY = 0;
let lastT = 0;
let owed = 0;
let tokens = BURST;
let stop: (() => void) | null = null;

function frame(_dt: number, now: number): void {
  stop?.();
  stop = null;
  const y = scrollY;
  const d = Math.abs(y - lastY);
  const gap = lastT ? now - lastT : 1000;
  const speed = d / Math.max(8, Math.min(200, gap));
  lastY = y;
  lastT = now;
  tokens = Math.min(BURST, tokens + gap * REFILL);
  const b = bloom.get();
  if (b <= 0 || reducedMotion.get() || !d) return;
  owed += ((phone.get() ? PHONE_SHARE : 1) * (d * (0.4 + 0.6 * b))) / PX_PER_PETAL;
  const n = Math.min(3, Math.floor(owed), Math.floor(tokens));
  owed = (owed - n) % 1;
  tokens -= n;
  const cx = Math.random() * innerWidth;
  for (let k = 0; k < n; k++) {
    spawn(cx + (Math.random() - 0.5) * 240, -8 - Math.random() * 30, 1, false, {
      vx: (Math.random() - 0.5) * 4.4,
      vy: 1.4 + Math.random() * 1.2 + Math.min(2.2, speed * 0.5),
      vr: (Math.random() - 0.5) * 0.24,
    });
  }
}

let started = false;

/** Start shaking petals loose on scroll. Idempotent. */
export function startShake(): void {
  if (started) return;
  started = true;
  lastY = scrollY;
  addEventListener(
    'scroll',
    () => {
      stop ??= onFrame(frame);
    },
    { passive: true },
  );
}
