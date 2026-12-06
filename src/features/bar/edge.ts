// The bar's top edge is a string (docs/design.md § Bottom bar): every sounding note plucks it above its own key, and
// each time it is drawn the keys and the bar's ground are cut to its shape — a clip-path polygon in --edge, with
// 12 px of key reaching above the bar to fill a rise — so the line is the keys' real edge and never lies across a
// key. The same cut follows the string down when the lid closes (lid.ts sets `lid`). The lid's tab stands on the
// string and is cut to it from the other side (--tab-edge), so the line is the tab's foot as well.
//
// The string is stepped and drawn by the stage (addString) only while it moves; the polygon is rebuilt only in its
// `after` hook, i.e. on frames where it was drawn, from the string's own numbers — no layout is read per frame.
// Reduced motion: notes do not pluck it, so the edge stays straight.
import { music } from '@/audio';
import { Str } from '@/core/strings';
import { token } from '@/platform/theme';
import { addString, bloom, reducedMotion } from '@/stage';

/** How far the keys reach above the bar, px; must match the 12 px inset in Bar.astro's styles. */
const ALLOWANCE = 12;
/** Below this displacement (px) everywhere, the edge is straight and the cut is removed. */
const STILL = 0.12;
/** At most one pluck per this many ms, so a chord or a fast run does not pile up. */
const PLUCK_GAP = 45;
/** The stage's rest threshold for a string (stage/strings.ts): below it the string is no longer drawn. */
const REST = 0.004;

export interface Edge {
  /** Pluck at `x` (0–1 along the bar) as hard as `velocity` (0–1) asks. */
  pluck(x: number, velocity: number): void;
  /** A deliberate pluck (the lid landing): position, amplitude and width as for Str.pluck. */
  thump(x: number, amp: number, width: number): void;
  /** How far the lid has come down over the bar, px, and how far its tab has ridden down with it. */
  setLid(px: number, tab?: number): void;
  /** The bar is flat (lid closed): no cut at all. */
  setFlat(flat: boolean): void;
}

export function createEdge(bar: HTMLElement, canvas: HTMLCanvasElement, tab: HTMLElement | null = null): Edge {
  const str = new Str(170, 0.988);
  let lid = 0;
  let tabDown = 0;
  // Where the tab stands on the bar, kept by a ResizeObserver so nothing reads layout while the string moves:
  // the bar's width, the tab's left edge and width, and how far below the tab's top the string rests.
  const at = { bar: 0, left: 0, width: 0, rest: 0 };
  if (tab) {
    const measure = (): void => {
      Object.assign(at, { bar: bar.clientWidth, left: tab.offsetLeft, width: tab.offsetWidth, rest: -tab.offsetTop });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(bar);
    sizes.observe(tab);
  }

  /** Cut the tab's foot to the string under it. Once the lid has carried the string past the tab, its own foot. */
  const cutTab = (): void => {
    if (!tab) return;
    if (lid - tabDown > 0.5 || at.width === 0) return void tab.style.removeProperty('--tab-edge');
    const { y, n } = str;
    const step = at.bar / (n - 1);
    const from = Math.max(0, Math.floor(at.left / step) - 1);
    const to = Math.min(n - 2, Math.ceil((at.left + at.width) / step));
    // The top corners, then back along the string from right to left, through the points the line is drawn through.
    let p = '0 0,100% 0';
    for (let i = to; i >= from; i--) {
      p += `,${((i + 0.5) * step - at.left).toFixed(1)}px ${(at.rest + (y[i]! + y[i + 1]!) / 2).toFixed(1)}px`;
    }
    tab.style.setProperty('--tab-edge', `polygon(${p})`);
  };

  let flat = false;
  let cut = false;
  let lastPluck = -Infinity;

  const clear = (): void => {
    if (!cut) return;
    cut = false;
    bar.style.removeProperty('--edge');
    tab?.style.removeProperty('--tab-edge');
  };

  const after = (): void => {
    if (flat) return clear();
    const { y, n } = str;
    let still = lid === 0;
    if (still) {
      for (let i = 0; i < n; i++) {
        if (Math.abs(y[i]!) > STILL) {
          still = false;
          break;
        }
      }
    }
    if (still) return clear();
    if (lid === 0 && str.energy < REST) {
      // The stage is about to let the string sleep; settle it exactly straight and draw once more, so no residue
      // of a swing is left frozen in the cut.
      str.y.fill(0);
      str.v.fill(0);
      handle.wake();
      return;
    }
    const top = ALLOWANCE + lid;
    // Through the same midpoints drawString curves through, so the cut lies under the drawn line.
    let p = `0 ${(top + y[0]!).toFixed(1)}px`;
    for (let i = 1; i < n - 1; i++) {
      p += `,${(((i + 0.5) / (n - 1)) * 100).toFixed(2)}% ${(top + (y[i]! + y[i + 1]!) / 2).toFixed(1)}px`;
    }
    p += `,100% ${(top + y[n - 1]!).toFixed(1)}px,100% 100%,0 100%`;
    bar.style.setProperty('--edge', `polygon(${p})`);
    cutTab();
    cut = true;
  };

  // Ink at rest; while the piece plays itself, the accent as far as the page has bloomed.
  const stroke = (): string => {
    const ink = token('--ink');
    if (!music.state.get().playing) return ink;
    return `color-mix(in srgb, ${ink}, ${token('--bloom-hi')} ${Math.round(bloom.get() * 100)}%)`;
  };

  const handle = addString({ canvas, str, stroke, after });
  music.state.subscribe((s, was) => {
    if (s.playing !== was.playing) handle.wake();
  });

  return {
    pluck(x, velocity) {
      const now = performance.now();
      if (reducedMotion.get() || now - lastPluck < PLUCK_GAP) return;
      lastPluck = now;
      const sign = Math.random() < 0.5 ? 1 : -1;
      handle.pluck(Math.max(0.02, Math.min(0.98, x)), (0.5 + velocity * 1.2) * sign, 6);
    },
    thump(x, amp, width) {
      if (!reducedMotion.get()) handle.pluck(x, amp, width);
    },
    setLid(px, tab = 0) {
      lid = px;
      tabDown = tab;
      handle.wake();
    },
    setFlat(f) {
      flat = f;
      handle.wake();
    },
  };
}
