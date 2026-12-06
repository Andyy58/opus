// The pixel-art duet behind the Coda (docs/design.md § Sections): it fades in only when the page is scrolled right
// to its end and is in full colour, and goes again when either stops being true. "The end" is the spacer under the
// Coda that makes room for the bottom bar ([data-page-end], components/Page.astro) being wholly on screen.
// Markup: [data-duet] gets .on; the fade and its delay are the Coda's styles.
import { bloom } from '@/stage';

/** How much of the end spacer must be on screen: all of it, less a little for fractional scroll positions. */
const AT_END = 0.9;

export function initDuet(): void {
  const duet = document.querySelector<HTMLElement>('[data-duet]');
  const end = document.querySelector<HTMLElement>('[data-page-end]');
  if (!duet || !end) return;
  let atEnd = false;
  const show = (): void => {
    duet.classList.toggle('on', atEnd && bloom.get() >= 1);
  };
  new IntersectionObserver(
    ([entry]) => {
      atEnd = (entry?.intersectionRatio ?? 0) >= AT_END;
      show();
    },
    { threshold: AT_END },
  ).observe(end);
  bloom.subscribe(show);
}
