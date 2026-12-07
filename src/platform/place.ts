// Where on the page the visitor is, for whatever acts on it (ARCHITECTURE.md § Signals). So far one place: the
// Coda. The page is "in the Coda" while the copyright line at its foot is showing: on screen, and clear of the fixed
// bottom bar. No scroll listener: one observer.
import { signal } from '@/core/signal';

/** How much of the line must be on screen to count as showing. */
const SHOWING = 0.9;

/** Whether the page is in the Coda. */
export const inCoda = signal(false);

let watching = false;

/** Start following it: `mark` is the copyright line at the foot of the Coda. */
export function watchCoda(mark: Element): void {
  if (watching) return;
  watching = true;
  // The bottom bar covers the foot of the screen, and a line behind it is not showing. Its closed height is used:
  // the lid opens only once the page is here.
  const bar = getComputedStyle(document.documentElement).getPropertyValue('--kb-shut').trim() || '0px';
  new IntersectionObserver(([entry]) => inCoda.set((entry?.intersectionRatio ?? 0) >= SHOWING), {
    rootMargin: `0px 0px -${bar} 0px`,
    threshold: SHOWING,
  }).observe(mark);
}
