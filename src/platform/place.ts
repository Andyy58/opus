// Where on the page the visitor is, for the features that act on it (ARCHITECTURE.md § Signals). So far one place:
// the Coda. "In the Coda" is where its shortcut lands, or lower: the section's top at the top of the screen, or the
// page at its end where the section is too short to get there (phones). No scroll listener: two observers.
import { signal } from '@/core/signal';

/** The Coda's top counts as arrived within this band at the top of the screen (the rest of the screen is cut off). */
const TOP_BAND = '0px 0px -96% 0px';
/** How much of the end spacer must show for the page to count as at its end. */
const AT_END = 0.9;

/** Whether the page is in the Coda. */
export const inCoda = signal(false);

let watching = false;

/** Start following it: `coda` is the section, `end` the spacer under it that makes room for the bottom bar. */
export function watchCoda(coda: Element, end: Element | null): void {
  if (watching) return;
  watching = true;
  let atTop = false;
  let atEnd = false;
  const place = (): void => inCoda.set(atTop || atEnd);
  new IntersectionObserver(
    ([entry]) => {
      atTop = entry?.isIntersecting ?? false;
      place();
    },
    { rootMargin: TOP_BAND },
  ).observe(coda);
  if (!end) return;
  new IntersectionObserver(
    ([entry]) => {
      atEnd = (entry?.intersectionRatio ?? 0) >= AT_END;
      place();
    },
    { threshold: AT_END },
  ).observe(end);
}
