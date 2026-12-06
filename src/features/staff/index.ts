// The hero staff (docs/design.md § Sections, Overture): the page's navigation and an instrument at once. Its five
// lines are strings: a pointer crossing them plucks each, and the whole sweep is one strum, which plays one beat;
// resting the cursor on the staff plays the piece in real time until it moves on or leaves (a tap starts and stops
// it on touch screens). Every note that sounds strikes the line it is written on. The clef, key and time signatures
// and tempo follow the current piece; four noteheads are the section links, their labels in the current language.
import { music } from '@/audio';
import { crossed, hitNote, onStaff, place, STAFF_POINTS, staffLayout, type StaffLayout } from '@/core/staff';
import { Str } from '@/core/strings';
import { pieceById } from '@/content/pieces';
import { onFrame } from '@/platform/frame';
import { lang } from '@/platform/i18n';
import { resolvedTheme } from '@/platform/theme';
import { bloom, reducedMotion, spawn, surface } from '@/stage';
import { drawStaff, forgetInks } from './draw';
import { startHint } from './hint';
import { startNav, type StaffNav } from './nav';

/** Below this a line is at rest and the staff is not redrawn. */
const REST = 0.004;
/** The cursor counts as resting once it has been still on the staff this long, ms. */
const STILL_MS = 260;
/** After a note strikes a line, the line ignores further notes this long, so a chord or a run cannot jitter it. */
const LINE_REST = 130;
/** One sweep across the lines is one strum: it lasts while lines keep being crossed the same way, no further apart
 * than this, ms. Turning back, or pausing longer, begins another. */
const SWEEP_GAP_MS = 350;
/** A strum's loudness: a slow one to a fast one. Narrow, so speed colours the note without startling. */
const STRUM = { soft: 0.5, loud: 0.76, fast: 4.5 };
/** A new piece picked while resting on the staff starts after this pause, ms. */
const RESUME_MS = 350;

export function startStaff(section: HTMLElement | null): void {
  if (!section) return;
  const hint = section.querySelector<HTMLElement>('[data-hint]');
  if (hint) startHint(hint);
  const canvas = section.querySelector<HTMLCanvasElement>('canvas[data-staff]');
  if (!canvas) return;
  const navEl = section.querySelector<HTMLElement>('.staff-nav');
  const hrefs = [...(navEl?.querySelectorAll('a') ?? [])].map((a) => a.hash);

  // Stiffer than the page's other strings, so a hit crosses the staff in under a second.
  const strings = Array.from({ length: 5 }, () => new Str(STAFF_POINTS, 0.9935, 0.6, 0.045));
  const piece = () => pieceById(music.state.get().id);
  let layout: StaffLayout = staffLayout(0, 0, 0);
  let pointerHot = -1;
  let focusHot = -1;
  let dirty = true;
  let stop: (() => void) | null = null;
  let visible = true;
  let nav: StaffNav | null = null;

  const hot = (): number => (focusHot >= 0 ? focusHot : pointerHot);

  const frame = (): void => {
    if (!s || (!dirty && strings.every((str) => str.energy < REST))) {
      stop?.();
      stop = null;
      return;
    }
    if (reducedMotion.get()) {
      // Reduced motion: the lines never swing.
      for (const str of strings) {
        str.y.fill(0);
        str.v.fill(0);
        str.energy = 0;
      }
    } else {
      for (const str of strings) {
        str.step();
        str.contain(layout.s * 0.48);
      }
    }
    s.clear();
    const p = piece();
    drawStaff(s.ctx, {
      layout,
      strings,
      hot: hot(),
      bloom: bloom.get(),
      tempo: p?.tempo ?? '',
      meter: p?.meter ?? [4, 4],
    });
    dirty = false;
  };
  const wake = (): void => {
    dirty = true;
    stop ??= onFrame(frame, canvas);
  };
  const relayout = (): void => {
    layout = staffLayout(canvas.clientWidth, canvas.clientHeight, piece()?.sharps ?? 0);
    for (const str of strings) str.nut = layout.nut;
    nav?.place(layout);
    wake();
  };
  const s = surface(canvas, relayout);
  if (!s) return;

  if (navEl) {
    nav = startNav(navEl, {
      focus(i) {
        focusHot = i;
        wake();
      },
      blur(i) {
        if (focusHot === i) focusHot = -1;
        wake();
      },
      activate: () => music.next({ velocity: 0.7 }),
    });
    nav.place(layout);
  }

  // ── what the lines do ──
  const pluck = (line: number, x: number, amp: number): void => {
    if (reducedMotion.get()) return;
    strings[line]?.pluck(x / layout.width, amp, 4 + Math.abs(amp));
    wake();
  };

  const rested = [0, 0, 0, 0, 0];
  let curX: number | null = null;
  let inside = false;
  const strike = (line: number, amp: number, now: number): void => {
    const str = strings[line];
    if (!str || now - (rested[line] ?? 0) < LINE_REST) return;
    rested[line] = now;
    // Pulled aside and let go from rest. Under a resting cursor the peak parts into two halves running opposite
    // ways; otherwise it is plucked beside the point where the line is held, like a string near the bridge.
    const { s: sp, width: w } = layout;
    const px = w / (STAFF_POINTS - 1);
    const near = Math.max(3, (sp * 1.3) / px);
    if (inside && curX !== null && curX / px > str.nut + near) {
      const c = Math.min(str.n - 4, curX / px);
      const half = Math.max(8, Math.min(30, (sp * 5) / px));
      str.pull(c, amp * 1.45, Math.min(half, c - str.nut), Math.min(half, str.n - 1 - c));
    } else {
      str.pull(str.nut + near, amp * 1.45, near, Math.min(45, Math.max(sp * 10, w * 0.16) / px));
    }
    wake();
  };
  music.onNote((pitch, velocity) => {
    if (!visible || document.hidden || reducedMotion.get()) return;
    const st = place(pitch);
    const now = performance.now();
    // A soft note moves its line a fifth of a space, a loud one under half a space.
    const amp = layout.s * Math.min(0.43, 0.18 + velocity * 0.26);
    if (st % 2 === 0) strike(st / 2, amp, now);
    else {
      strike((st - 1) / 2, -amp * 0.6, now);
      strike((st + 1) / 2, amp * 0.6, now);
    }
  });

  // ── how it is played ──
  let still = 0;
  let pointer = 'mouse';
  let lastY: number | null = null;
  let sweep = { way: 0, at: -Infinity };
  const where = (e: PointerEvent | MouseEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const release = (): void => {
    clearTimeout(still);
    if (music.state.get().held) music.hover(false);
  };
  const rest = (ms = STILL_MS): void => {
    clearTimeout(still);
    still = window.setTimeout(() => {
      if (inside) music.hover(true);
    }, ms);
  };
  const leave = (): void => {
    inside = false;
    curX = null;
    release();
  };
  const go = (i: number): void => {
    const target = hrefs[i] ? document.querySelector(hrefs[i]) : null;
    target?.scrollIntoView({ behavior: reducedMotion.get() ? 'auto' : 'smooth' });
  };

  canvas.addEventListener('pointerdown', (e) => {
    pointer = e.pointerType;
    lastY = where(e)[1];
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = where(e);
    if (lastY !== null) {
      const lines = crossed(layout, lastY, y);
      if (lines.length > 0) {
        // Strumming takes over from playing on.
        release();
        const amp = Math.max(-4.5, Math.min(4.5, (y - lastY) * 0.35)) || 1;
        const r = canvas.getBoundingClientRect();
        for (const line of lines) {
          pluck(line, x, amp);
          spawn(r.left + x, r.top + layout.y0 + line * layout.s, 1, Math.random() < 0.5);
        }
        // However many lines the sweep crosses it is one strum, and a strum plays one beat of the piece
        // (docs/design.md § Music).
        const now = performance.now();
        const way = Math.sign(y - lastY);
        const fresh = way !== sweep.way || now - sweep.at > SWEEP_GAP_MS;
        sweep = { way, at: now };
        if (fresh) {
          const speed = Math.min(1, Math.abs(amp) / STRUM.fast);
          music.next({ velocity: STRUM.soft + (STRUM.loud - STRUM.soft) * speed });
        }
      }
    }
    lastY = y;
    if (e.pointerType === 'touch') return;
    curX = x;
    const h = hitNote(layout, x, y);
    if (h !== pointerHot) {
      pointerHot = h;
      canvas.style.cursor = h >= 0 ? 'pointer' : '';
      wake();
    }
    if (onStaff(layout, x, y)) {
      inside = true;
      rest();
    } else if (inside) leave();
  });
  canvas.addEventListener('pointerleave', (e) => {
    lastY = null;
    sweep.way = 0; // coming back in is another strum
    if (e.pointerType === 'touch') return;
    if (pointerHot >= 0) {
      pointerHot = -1;
      wake();
    }
    leave();
  });
  canvas.addEventListener('pointercancel', () => {
    lastY = null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') lastY = null;
  });
  canvas.addEventListener('click', (e) => {
    const [x, y] = where(e);
    const h = hitNote(layout, x, y);
    if (h >= 0) {
      music.next({ velocity: 0.7 });
      go(h);
      return;
    }
    if (y < layout.zoneTop || y > layout.zoneBottom) return;
    if (pointer === 'touch') {
      // Nothing hovers on a touch screen: a tap starts it playing, another stops it.
      if (music.state.get().held) music.hover(false);
      else music.hover(true);
      return;
    }
    let best = 0;
    for (let i = 1; i < 5; i++) {
      if (Math.abs(y - (layout.y0 + i * layout.s)) < Math.abs(y - (layout.y0 + best * layout.s))) best = i;
    }
    pluck(best, x, 1.2);
  });

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (!visible) leave();
  }).observe(canvas);
  addEventListener('blur', () => {
    if (inside) leave();
  });

  // ── what it follows ──
  let id = music.state.get().id;
  music.state.subscribe((st) => {
    if (st.id === id) return;
    id = st.id;
    relayout();
    if (inside) rest(RESUME_MS);
  });
  lang.subscribe(relayout);
  bloom.subscribe(() => {
    if (hot() >= 0) wake();
  });
  resolvedTheme.subscribe(wake);
  reducedMotion.subscribe(wake);
  document.fonts.addEventListener('loadingdone', () => {
    forgetInks();
    wake();
  });

  // The staff draws a breath when the page opens.
  if (!reducedMotion.get()) {
    [4, 3, 2, 1, 0].forEach((line, k) =>
      window.setTimeout(
        () => {
          strings[line]?.pluck(0.22 + k * 0.14, 1.6, 9);
          wake();
        },
        900 + k * 130,
      ),
    );
  }
  relayout();
}
