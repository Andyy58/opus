// II. Experience as a piano roll (docs/design.md § Sections). Enhances the section's markup in place: the role list
// stays the content, the roll (components/experience/Roll.astro) appears above it, and one role shows at a time.
// The roll scrolls sideways on its own (drag, swipe, two-finger scroll, ← → when focused) and never by itself; the
// role under the playhead is the one shown. Choosing a role (its chip, its note, or the gutter key on its row) glides
// to it; holding an arrow key turns the roll steadily; "Play through" winds back to the start, then runs the
// playhead across the whole roll. The roll ends at today's date. However it is moved, the roll plays the piece while
// it turns (a touch for each month that passes) and strikes each role the playhead reaches; only the winding back is
// silent. Scroll and pointer handlers only record; the work is in onFrame.
import { music } from '@/audio';
import { atNow, monthAt, monthSpec, progress, target, timeline, under } from '@/core/roll';
import { roles, rollSpan } from '@/content/experience';
import { onFrame } from '@/platform/frame';
import { date, lang, t } from '@/platform/i18n';
import { addRipple, reducedMotion, spawn } from '@/stage';
import { Driver } from './driver';
import { layout, type Layout } from './ruler';
import { Selection } from './selection';
import { turnWithWheel } from './wheel';

/** Playhead speed in play-through: milliseconds per month of roll (the prototype's brisk 290). */
const MS_PER_MONTH = 290;
/** A held arrow key turns the roll at this many months a second. */
const HELD_MONTHS_PER_S = 4.5;

interface Parts {
  roll: HTMLElement;
  scroller: HTMLElement;
  track: HTMLElement;
  ticks: HTMLElement;
  playhead: HTMLElement;
  headLabel: HTMLElement;
  prev: HTMLButtonElement;
  next: HTMLButtonElement;
  play: HTMLButtonElement;
  notes: HTMLElement[];
}

function find(section: HTMLElement): Parts | null {
  const one = <T extends HTMLElement>(sel: string): T | null => section.querySelector<T>(sel);
  const notes = roles.map((r) => one(`[data-note="${r.id}"]`));
  const parts = {
    roll: one('[data-roll]'),
    scroller: one('[data-roll-scroller]'),
    track: one('[data-roll-track]'),
    ticks: one('[data-roll-ticks]'),
    playhead: one('[data-roll-playhead]'),
    headLabel: one('[data-roll-head]'),
    prev: one<HTMLButtonElement>('[data-roll-prev]'),
    next: one<HTMLButtonElement>('[data-roll-next]'),
    play: one<HTMLButtonElement>('[data-roll-play]'),
  };
  if (Object.values(parts).some((el) => !el) || notes.some((n) => !n)) return null;
  return { ...(parts as Omit<Parts, 'notes'>), notes: notes as HTMLElement[] };
}

/** Take over the Experience section's markup; does nothing if the roll's markup is not all there. */
export function initRoll(section: HTMLElement): void {
  const parts = find(section);
  if (parts) run(section, parts);
}

function run(section: HTMLElement, parts: Parts): void {
  const { roll, scroller, headLabel, prev, next, play, notes: noteEls } = parts;
  const line = timeline(
    roles.map((r) => ({ start: r.start, end: r.end, startNudge: r.roll.startNudge, endNudge: r.roll.endNudge })),
    monthAt(new Date()),
    rollSpan.lead,
  );
  const rows = roles.map((r) => r.roll.row);
  section.dataset['live'] = '';
  const select = new Selection(section, roles);

  let geo: Layout | null = null;
  let relabel = (): void => {};
  let dirty = true;
  let through = false;
  /** Winding back before a play-through: nothing sounds and nothing is struck. */
  let quiet = false;
  /** The way a held arrow key is turning the roll; 0 when none is held. */
  let held = 0;
  /** While a chosen role is being glided to, it stays shown (the detail does not flick through the ones passed). */
  let locked = -1;
  let started: boolean[] = line.notes.map(() => false);
  let shownLabel = '';
  let lastMonth = Number.NaN;
  /** The first frame shows the current role without plucking. */
  let opened = false;
  let stop: (() => void) | null = null;

  const setThrough = (on: boolean): void => {
    through = on;
    const icon = play.querySelector<HTMLElement>('[data-roll-icon]');
    const label = play.querySelector<HTMLElement>('[data-i18n]');
    if (icon) icon.textContent = on ? '■' : '▶';
    if (label) {
      label.dataset['i18n'] = on ? 'roll.stop' : 'roll.playThrough';
      label.textContent = t(on ? 'roll.stop' : 'roll.playThrough');
    }
  };
  const driver = new Driver(scroller, () => halt());
  function halt(): void {
    driver.halt();
    locked = -1;
    quiet = false;
    held = 0;
    if (through) setThrough(false);
    wake();
  }

  const posOf = (month: number): number => (geo ? Math.max(0, Math.min(geo.max, (month - line.start) * geo.ppm)) : 0);
  const glideMs = (to: number): number =>
    reducedMotion.get() ? 0 : Math.max(450, Math.min(1300, Math.abs(to - scroller.scrollLeft) * 0.9));

  /** Choose role `i`: show it, play a beat, and bring the playhead to it (`rewind`: to its start). */
  function choose(i: number, rewind = false): void {
    const note = line.notes[i];
    if (!note) return;
    halt();
    locked = i;
    select.show(i, true);
    music.next();
    const to = posOf(rewind ? target({ ...note, open: false }) : target(note));
    driver.glideTo(to, glideMs(to), false, () => {
      locked = -1;
    });
    wake();
  }

  function stepBy(dir: 1 | -1): void {
    const i = select.current;
    const note = line.notes[i];
    if (!note || !geo) return;
    const now = line.start + scroller.scrollLeft / geo.ppm;
    if (dir > 0) {
      if (i < line.notes.length - 1) choose(i + 1);
      else {
        halt();
        driver.glideTo(geo.max, reducedMotion.get() ? 0 : 600);
      }
    } else if (now > note.a + 1.2 || i === 0) choose(i, true);
    else choose(i - 1);
  }

  function strike(i: number): void {
    const el = noteEls[i];
    if (!el) return;
    // Restart the logo's strike if it is still running from the last pass.
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
    const r = el.getBoundingClientRect();
    addRipple(r.left + 16, r.top + 16, 0.9);
    spawn(r.left + 16, r.top, 3, true);
  }

  function frame(dt: number, now: number): void {
    dirty = false;
    driver.step(dt, now);
    if (!geo) return;
    const pos = scroller.scrollLeft;
    const at = line.start + pos / geo.ppm;
    const best = under(line.notes, at);
    let struck = false;
    line.notes.forEach((note, i) => {
      const el = noteEls[i];
      if (!el) return;
      el.style.setProperty('--p', `${(progress(note, at) * 100).toFixed(2)}%`);
      const room = (note.b - note.a) * geo!.ppm - (geo!.phone ? 96 : 150);
      el.style.setProperty(
        '--sx',
        `${Math.max(0, Math.min(room, pos + geo!.gutter + 10 - geo!.x(note.a))).toFixed(1)}px`,
      );
      const now = at >= note.a;
      if (now && !started[i] && opened && !quiet) {
        strike(i);
        struck = true;
      }
      started[i] = now;
    });
    // Cranking the roll plays the piece like a music box: a touch for each month that passes and one where a
    // role begins; the music keeps going while the roll keeps turning.
    const month = Math.floor(at);
    if (opened && !quiet && (struck || month !== lastMonth)) music.next({ turning: true });
    lastMonth = month;
    if (locked < 0) select.show(best, opened);
    opened = true;
    const label = atNow(at, line)
      ? t('roll.now', { date: date(`month:${monthSpec(line.end)}`) })
      : date(`month:${monthSpec(at)}`);
    if (label !== shownLabel) headLabel.textContent = shownLabel = label;
    prev.disabled = select.current === 0 && at < (line.notes[0]?.a ?? 0) + 1;
    next.disabled = atNow(at, line);
    if (!driver.busy && !dirty) {
      stop?.();
      stop = null;
    }
  }
  function wake(): void {
    dirty = true;
    stop ??= onFrame(frame, roll);
  }

  function build(): void {
    const keep = geo ? scroller.scrollLeft / geo.ppm : null;
    ({ layout: geo, relabel } = layout(parts, line, rows, rollSpan.rows));
    // It opens on the present, and never moves unless it is moved.
    scroller.scrollLeft = keep === null ? geo.max : keep * geo.ppm;
    wake();
  }

  // ── Input: record, then let the frame act. ──
  let size = { w: 0, h: 0 };
  new ResizeObserver(([entry]) => {
    if (!entry) return;
    const { width: w, height: h } = entry.contentRect;
    if (Math.abs(w - size.w) <= 8 && Math.abs(h - size.h) <= 8) return;
    size = { w, h };
    build();
  }).observe(roll);
  scroller.addEventListener('scroll', wake, { passive: true });
  turnWithWheel(scroller, () => geo?.ppm ?? 0, halt);
  scroller.addEventListener('keydown', (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat) return stepBy(dir);
    // Held down: the roll turns steadily, where stepping again at every repeat would stutter.
    if (held === dir || reducedMotion.get() || !geo) return;
    halt();
    held = dir;
    driver.run((dir * geo.ppm * HELD_MONTHS_PER_S) / 60);
    wake();
  });
  const letGo = (): void => {
    if (held) driver.run(0);
    held = 0;
  };
  scroller.addEventListener('keyup', letGo);
  scroller.addEventListener('blur', letGo);
  scroller.addEventListener('pointerdown', (e) => {
    halt();
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    driver.grab(e.clientX, e.timeStamp);
    wake();
  });
  addEventListener('pointermove', (e) => driver.move(e.clientX, e.timeStamp), { passive: true });
  addEventListener(
    'pointerup',
    () => {
      driver.release(reducedMotion.get());
      if (driver.busy) wake();
    },
    { passive: true },
  );
  noteEls.forEach((el, i) =>
    el.addEventListener('click', () => {
      if (!driver.dragged) choose(i);
    }),
  );
  select.onChoose(choose);
  // A key of the gutter chooses the role written on its row (the newest, should two ever share one).
  section.querySelectorAll<HTMLElement>('[data-roll-gut] > b').forEach((key, row) =>
    key.addEventListener('click', () => {
      if (!driver.dragged) choose(rows.lastIndexOf(row));
    }),
  );
  prev.addEventListener('click', () => stepBy(-1));
  next.addEventListener('click', () => stepBy(1));
  play.addEventListener('click', () => {
    if (through) return halt();
    halt();
    setThrough(true);
    const run = (): void => {
      quiet = false;
      locked = -1;
      for (const el of noteEls) el.classList.remove('hit');
      started = line.notes.map((n) => line.start >= n.a);
      driver.glideTo(geo?.max ?? 0, (line.end - line.start) * MS_PER_MONTH, true, () => setThrough(false));
    };
    if (scroller.scrollLeft < 2) run();
    else {
      // It winds back to the beginning first, silently and showing the role it was on, and plays from there.
      quiet = true;
      locked = select.current;
      driver.glideTo(0, glideMs(0), false, run);
    }
    wake();
  });
  lang.subscribe(() => {
    relabel();
    shownLabel = '';
    wake();
  });
}
