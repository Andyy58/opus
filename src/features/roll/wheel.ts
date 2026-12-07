// A mouse wheel over the roll (docs/design.md § Sections, "Experience"). A wheel has one direction, so without this
// a visitor with a plain mouse could only drag the roll: over the roll, a notch turns it two months, down for later
// and up for earlier. At either end the wheel goes back to scrolling the page, so the page is never held. A trackpad
// (or any wheel that scrolls smoothly, or sideways) is left alone: it can already scroll the roll sideways, and its
// vertical scrolling belongs to the page.
import { reducedMotion } from '@/stage';

/** Months of roll for one notch of the wheel. */
const MONTHS_PER_NOTCH = 2;
/** Notches closer together than this add up to one turn, ms. */
const QUIET_MS = 240;

/**
 * How many notches this event is, or 0 when it is not a notched wheel. Browsers do not say what sent a wheel
 * event; a notched wheel reports whole lines (Firefox) or the old `wheelDelta` in steps of 120 (the others),
 * where a trackpad reports pixels and arbitrary values.
 */
function notches(e: WheelEvent): number {
  if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) return e.deltaX || e.ctrlKey ? 0 : e.deltaY / 3;
  if (e.ctrlKey || e.deltaX !== 0) return 0;
  const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
  return legacy && legacy % 120 === 0 ? -legacy / 120 : 0;
}

/**
 * Let a notched wheel turn `scroller` sideways. `monthPx` is the width of a month now; `taking` is called as the
 * wheel takes the roll, to stop whatever else was moving it.
 */
export function turnWithWheel(scroller: HTMLElement, monthPx: () => number, taking: () => void): void {
  let aim = 0;
  let last = -Infinity;
  scroller.addEventListener(
    'wheel',
    (e) => {
      const n = notches(e);
      if (!n) return;
      const max = scroller.scrollWidth - scroller.clientWidth;
      const from = e.timeStamp - last > QUIET_MS ? scroller.scrollLeft : aim;
      const to = Math.max(0, Math.min(max, from + n * monthPx() * MONTHS_PER_NOTCH));
      // Already at that end: the page takes the wheel.
      if (Math.abs(to - scroller.scrollLeft) < 1) return;
      e.preventDefault();
      taking();
      last = e.timeStamp;
      aim = to;
      scroller.scrollTo({ left: to, behavior: reducedMotion.get() ? 'auto' : 'smooth' });
    },
    { passive: false },
  );
}
