// The bottom bar's keys (docs/design.md § Bottom bar): white and black keys over the prototype's range, C labels,
// a key lit while its note sounds, and pressing a key — pointer, a sweep across the keys, the computer keyboard's
// home row, or the arrow keys on the focused keyboard — sounds that key's own pitch.
//
// Accessibility: the keyboard is one tab stop (role group, aria-activedescendant). Left/Right move a cursor along
// every key, Home/End jump to the ends, Enter/Space play the key under it. Thirty-odd separate tab stops would make
// the page tedious to cross, and the computer-keyboard mapping already plays from anywhere.

import type { PianoInput } from '@/platform/controls';

/** Lowest key by viewport width (the prototype's ranges); the top is always C6. */
const RANGES: readonly (readonly [query: string, low: number])[] = [
  ['(width < 640px)', 60],
  ['(width < 1000px)', 53],
];
const LOW = 48;
const HIGH = 84;
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
const isWhite = (m: number): boolean => !(NAMES[m % 12] as string).endsWith('♯');
const octave = (m: number): number => Math.floor(m / 12) - 1;
/** How long a key stays lit after its note sounds, ms; then it fades out in CSS. */
const LIT_MS = 190;
/** The computer keyboard's home row, as in the prototype: a = middle C, w = C♯, … ; = E5. */
const KEYMAP: Readonly<Record<string, number>> = {
  a: 60,
  w: 61,
  s: 62,
  e: 63,
  d: 64,
  f: 65,
  t: 66,
  g: 67,
  y: 68,
  h: 69,
  u: 70,
  j: 71,
  k: 72,
  o: 73,
  l: 74,
  p: 75,
  ';': 76,
};

export interface Keys {
  /** Light the key for `pitch`, if it is on the keyboard. */
  light(pitch: number): void;
  /** Where the key for `pitch` sits across the whole bar, 0–1, or null when it is not on the keyboard. */
  position(pitch: number): number | null;
}

function editable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export function createKeys(el: HTMLElement, press: (pitch: number, method: PianoInput) => void): Keys {
  const keys = new Map<number, HTMLElement>();
  /** Centre of each key across the keys element, 0–1. */
  const centres = new Map<number, number>();
  const timers = new Map<number, number>();
  let low = LOW;
  let cursor = 60;
  // Where the keys element sits in the bar, kept by a ResizeObserver so nothing reads layout per note.
  let left = 0;
  let span = 1;

  const build = (): void => {
    low = RANGES.find(([q]) => matchMedia(q).matches)?.[1] ?? LOW;
    el.replaceChildren();
    keys.clear();
    centres.clear();
    const whites: number[] = [];
    for (let m = low; m <= HIGH; m++) if (isWhite(m)) whites.push(m);
    const ww = 100 / whites.length;
    const make = (m: number, cls: string): HTMLElement => {
      const k = document.createElement('div');
      k.className = cls;
      k.id = `bar-key-${m}`;
      k.dataset['pitch'] = String(m); // also how features/play finds the key a petal should rise from
      k.setAttribute('role', 'button');
      k.setAttribute('aria-label', `${NAMES[m % 12] as string}${octave(m)}`);
      keys.set(m, k);
      return k;
    };
    whites.forEach((m, i) => {
      const k = make(m, 'w');
      if (m % 12 === 0) {
        const label = document.createElement('span');
        label.setAttribute('aria-hidden', 'true');
        label.textContent = `C${octave(m)}`;
        k.append(label);
      }
      centres.set(m, (i + 0.5) / whites.length);
      el.append(k);
    });
    for (let m = low; m <= HIGH; m++) {
      if (isWhite(m)) continue;
      const wi = whites.findIndex((w) => w > m);
      if (wi < 0) continue;
      const k = make(m, 'b');
      k.style.left = `${wi * ww - ww * 0.3}%`;
      k.style.width = `${ww * 0.6}%`;
      centres.set(m, wi / whites.length);
      el.append(k);
    }
    moveCursor(Math.min(HIGH, Math.max(low, cursor)));
  };

  const moveCursor = (m: number): void => {
    keys.get(cursor)?.classList.remove('cursor');
    cursor = m;
    const k = keys.get(m);
    k?.classList.add('cursor');
    if (k) el.setAttribute('aria-activedescendant', k.id);
  };

  // Pointer: press a key, and keep playing keys as the pointer sweeps across them.
  let down = false;
  let last: number | null = null;
  const pressAt = (x: number, y: number): void => {
    const hit = document.elementFromPoint(x, y);
    const m = hit instanceof HTMLElement ? Number(hit.closest<HTMLElement>('[data-pitch]')?.dataset['pitch']) : NaN;
    if (!Number.isFinite(m) || m === last || !keys.has(m)) return;
    last = m;
    press(m, 'pointer');
  };
  el.addEventListener('pointerdown', (e) => {
    down = true;
    last = null;
    el.setPointerCapture(e.pointerId);
    pressAt(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', (e) => {
    if (down) pressAt(e.clientX, e.clientY);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    el.addEventListener(type, () => {
      down = false;
      last = null;
    });
  }
  // A pointer press must not leave the focus ring on the keyboard.
  el.addEventListener('mousedown', (e) => e.preventDefault());

  // The focused keyboard: a cursor moved with the arrows.
  el.addEventListener('keydown', (e) => {
    const moves: Record<string, number> = { ArrowLeft: cursor - 1, ArrowRight: cursor + 1, Home: low, End: HIGH };
    const to = moves[e.key];
    if (to !== undefined) {
      e.preventDefault();
      moveCursor(Math.min(HIGH, Math.max(low, to)));
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      press(cursor, 'keyboard');
    }
  });

  // The computer keyboard plays from anywhere on the page, unless something is being typed.
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || editable(e.target)) return;
    const m = KEYMAP[e.key.toLowerCase()];
    if (m !== undefined) press(m, 'keyboard');
  });

  for (const [q] of RANGES) matchMedia(q).addEventListener('change', build);
  new ResizeObserver(() => {
    const bar = el.offsetParent instanceof HTMLElement ? el.offsetParent.clientWidth : 0;
    left = bar ? el.offsetLeft / bar : 0;
    span = bar ? el.clientWidth / bar : 1;
  }).observe(el);
  build();

  return {
    light(pitch) {
      const k = keys.get(pitch);
      if (!k) return;
      k.classList.add('on');
      clearTimeout(timers.get(pitch));
      timers.set(
        pitch,
        window.setTimeout(() => k.classList.remove('on'), LIT_MS),
      );
    },
    position(pitch) {
      const c = centres.get(pitch);
      return c === undefined || span <= 0 ? null : left + c * span;
    },
  };
}
