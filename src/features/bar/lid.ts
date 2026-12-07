// The lid (docs/design.md § Bottom bar). Closing it brings the string down over the bar: whatever it passes is cut
// away, keys and all, until it reaches the bottom; then the bar becomes one line of small text and the string lifts
// to sit beside it. Opening runs the other way: the string drops, then rises and uncovers the keys. The lid starts
// shut and opens by itself the first time the page reaches the Coda; a choice made by hand is remembered. The room the page leaves for the bar is published on <html> as --kb and moves with the lid's tab,
// so the meter and the end of the page glide with it; the hero is sized by the open height and never reflows.
import { onFrame } from '@/platform/frame';
import { inCoda } from '@/platform/place';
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
 * Inline script for the end of the bar's markup: closes the bar before first paint unless the visitor left it open,
 * so a load never flashes the keys.
 */
export function lidBootScript(readPref: string): string {
  return (
    `(function(){if(${readPref}==="open")return;var b=document.querySelector("[data-bar]");` +
    `if(b)b.classList.add("flat");document.documentElement.style.setProperty("--kb","${FLAT}px")})()`
  );
}

export function startLid(bar: HTMLElement, button: HTMLButtonElement, edge: Edge): void {
  const root = document.documentElement;
  const label = button.querySelector<HTMLElement>('[data-i18n]');
  const glyph = button.querySelector<HTMLElement>('i');
  let shut = getPref('lid') !== 'open';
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
  // The string at `y` below the open bar's top edge. The tab rides it down as far as the closed bar's edge
  // (`drop`), and the room the page leaves for the bar (--kb) follows the tab, so the meter and the page's end
  // move with the lid instead of jumping when it lands.
  let room = '';
  const put = (y: number, drop: number): void => {
    const tab = Math.min(y, drop);
    edge.setLid(y, tab);
    bar.style.setProperty('--lid', `${y.toFixed(1)}px`);
    bar.style.setProperty('--tab', `${tab.toFixed(1)}px`);
    const kb = `${(FLAT + drop - tab).toFixed(1)}px`;
    if (kb !== room) root.style.setProperty('--kb', (room = kb));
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
    // Open again: back to the stylesheet's own height, which follows the screen's width.
    if (!shut) root.style.removeProperty('--kb');
    room = '';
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

  const turn = (): void => {
    shut = !shut;
    show();
    busy = true;
    bar.classList.add('busy');
    if (shut) close();
    else open();
  };
  button.addEventListener('click', () => {
    if (busy) return;
    turn();
    setPref('lid', shut ? 'shut' : 'open');
  });
  // The piano comes out for the Coda: once a page view, and not remembered, so the next visit begins shut again.
  let arrived = false;
  const arrive = (inside: boolean): void => {
    if (!inside || arrived) return;
    arrived = true;
    if (shut && !busy) turn();
  };
  inCoda.subscribe(arrive);

  show();
  if (shut) flatten();
  arrive(inCoda.get());
}
