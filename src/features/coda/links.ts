// The Coda's links (docs/design.md § Sections): the rule under each is a string, as under the works' rows. A cursor
// coming onto a link plucks it where it crossed and plays a beat; keyboard focus plucks it in the middle. The lift,
// the colour and the sign's little strike are the Coda's styles. Without scripts the rule is a plain line.
import { music } from '@/audio';
import { Str } from '@/core/strings';
import { addString, reducedMotion } from '@/stage';

/** A short string: few points, quick to settle. */
const POINTS = 56;
const DAMP = 0.984;
const PLUCK = 0.9;
const PLUCK_WIDTH = 5;

export function initLinks(): void {
  const box = document.querySelector<HTMLElement>('[data-links]');
  if (!box) return;
  for (const a of box.querySelectorAll<HTMLAnchorElement>('a')) {
    const canvas = a.querySelector('canvas');
    if (!canvas?.getContext('2d')) continue;
    const rule = addString({ canvas, str: new Str(POINTS, DAMP) });
    const pluck = (x?: number): void => {
      if (reducedMotion.get()) return;
      const r = a.getBoundingClientRect();
      const pos = x === undefined || r.width === 0 ? 0.5 : (x - r.left) / r.width;
      rule.pluck(Math.max(0.08, Math.min(0.92, pos)), PLUCK, PLUCK_WIDTH);
    };
    a.addEventListener('pointerenter', (e) => {
      pluck(e.clientX);
      // Answered now or not at all, like a works row: passing over the three must not leave beats sounding after.
      if (e.pointerType !== 'touch') music.next({ wait: false });
    });
    a.addEventListener('focus', () => {
      if (a.matches(':focus-visible')) pluck();
    });
    box.classList.add('live');
  }
}
