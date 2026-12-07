// The pixel-art duet behind the Coda (docs/design.md § Sections): it fades in once the page is in the Coda
// (platform/place.ts) and in full colour, and goes again when either stops being true.
// Markup: [data-duet] gets .on; the fade and its delay are the Coda's styles.
import { inCoda } from '@/platform/place';
import { bloom } from '@/stage';

export function initDuet(): void {
  const duet = document.querySelector<HTMLElement>('[data-duet]');
  if (!duet) return;
  const show = (): void => {
    duet.classList.toggle('on', inCoda.get() && bloom.get() >= 1);
  };
  inCoda.subscribe(show);
  bloom.subscribe(show);
  show();
}
