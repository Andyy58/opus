// The lid (docs/design.md § Bottom bar). Closing it brings the string down over the bar: whatever it passes is cut
// away, keys and all, until it reaches the bottom; then the bar becomes one line of small text and the string lifts
// to sit beside it. Opening runs the other way: the string drops, then rises and uncovers the keys. The choice is
// remembered, and the bar's height is published on <html> as --kb so the page and the meter can make room.
import { onFrame } from '@/platform/frame';
import { getPref, setPref } from '@/platform/prefs';
import { t } from '@/platform/i18n';
import { reducedMotion } from '@/stage';
import type { Edge } from './edge';

/** The closed bar's height, px (the open height is the CSS default of --kb). */
export const FLAT = 38;
const MS = { close: 620, lift: 380, drop: 240, open: 620 };

const ease = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Move from `from` to `to` over `ms` in the shared frame loop; instantly under reduced motion. */
function glide(from: number, to: number, ms: number, each: (v: number) => void, done: () => void): void {
  if (reducedMotion.get() || ms <= 0) {
    each(to);
    done();
    return;
  }
  let t0 = -1;
  const stop = onFrame((_dt, now) => {
    if (t0 < 0) t0 = now;
    const k = Math.min(1, (now - t0) / ms);
    each(from + (to - from) * ease(k));
    if (k < 1) return;
    stop();
    done();
  });
}

/**
 * Inline script for the end of the bar's markup: closes the bar before first paint when the visitor left it closed,
 * so a reload never flashes the keys.
 */
export function lidBootScript(readPref: string): string {
  return (
    `(function(){if(${readPref}!=="shut")return;var b=document.querySelector("[data-bar]");` +
    `if(b)b.classList.add("flat");document.documentElement.style.setProperty("--kb","${FLAT}px")})()`
  );
}

export function startLid(bar: HTMLElement, button: HTMLButtonElement, edge: Edge): void {
  const root = document.documentElement;
  const label = button.querySelector<HTMLElement>('[data-i18n]');
  const glyph = button.querySelector<HTMLElement>('i');
  let shut = getPref('lid') === 'shut';
  let busy = false;

  const show = (): void => {
    button.setAttribute('aria-expanded', String(!shut));
    const key = shut ? 'bar.openLid' : 'bar.closeLid';
    if (label) {
      label.dataset['i18n'] = key;
      label.textContent = t(key);
    }
    if (glyph) glyph.textContent = shut ? '⌃' : '⌄';
  };
  const put = (y: number, drop: number): void => {
    edge.setLid(y);
    bar.style.setProperty('--lid', `${y.toFixed(1)}px`);
    bar.style.setProperty('--tab', `${Math.min(y, drop).toFixed(1)}px`);
  };
  const lift = (y: number): void => bar.style.setProperty('--lid', `${y.toFixed(1)}px`);
  const flatten = (): void => {
    bar.classList.add('flat');
    root.style.setProperty('--kb', `${FLAT}px`);
    bar.style.setProperty('--tab', '0px');
    edge.setFlat(true);
  };
  const end = (): void => {
    busy = false;
    bar.classList.remove('busy', 'leaving');
    bar.style.removeProperty('--lid');
    bar.style.removeProperty('--tab');
    edge.setLid(0);
  };

  const close = (): void => {
    const h = bar.offsetHeight;
    glide(
      0,
      h,
      MS.close,
      (y) => put(y, h - FLAT),
      () => {
        edge.thump(0.5, 2.2, 18); // the string lands…
        flatten();
        glide(FLAT / 2, 0, MS.lift, lift, end); // …and lifts to sit beside the text
      },
    );
  };
  const open = (): void => {
    bar.classList.add('leaving');
    glide(0, FLAT / 2, MS.drop, lift, () => {
      // The string drops to the bottom as the text goes, then rises and uncovers the keys.
      bar.classList.remove('flat', 'leaving');
      root.style.removeProperty('--kb');
      edge.setFlat(false);
      const h = bar.offsetHeight;
      put(h, h - FLAT);
      glide(
        h,
        0,
        MS.open,
        (y) => put(y, h - FLAT),
        () => {
          edge.thump(0.5, -1.6, 18);
          end();
        },
      );
    });
  };

  button.addEventListener('click', () => {
    if (busy) return;
    shut = !shut;
    setPref('lid', shut ? 'shut' : 'open');
    show();
    busy = true;
    bar.classList.add('busy');
    if (shut) close();
    else open();
  });

  show();
  if (shut) flatten();
}
