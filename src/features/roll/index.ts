// II. Experience as a piano roll (docs/design.md § Sections). Enhances the section's markup in place: the role list
// stays the content, the roll (components/experience/Roll.astro) appears above it, pinned under the header while the
// section is read (the stylesheet pins it; pin.ts moves what is inside as it closes), and one role shows at a time. The roll scrolls sideways on its own (drag, swipe,
// two-finger scroll, ← → when focused) and never by itself; the playhead stands near its right edge and the role
// under it is the one shown. Choosing a role (its chip, its badge, its note, the gutter key on its row, or ← →) glides the
// role's end to the playhead and, when chosen by hand, brings its card up under the roll; holding an arrow key turns
// the roll steadily; "Play through" winds back to the start, then runs the playhead across the whole roll. The roll
// skips time between roles. However it is moved, the roll plays the piece while it turns (a touch for each month that
// passes) and strikes each role the playhead reaches; only the winding back is silent. Scroll and pointer handlers
// only record; the work is in onFrame.
import { music } from '@/audio';
import { atEnd, calendarMonth, monthAt, monthSpec, progress, target, timeline, under } from '@/core/roll';
import { roles, rollSpan } from '@/content/experience';
import { onFrame } from '@/platform/frame';
import { date, lang, t } from '@/platform/i18n';
import { rollMode } from '@/platform/roll';
import { addRipple, reducedMotion, spawn } from '@/stage';
import { Driver } from './driver';
import { Pin } from './pin';
import { layout, type Layout } from './ruler';
import { Selection } from './selection';
import { turnWithWheel } from './wheel';

/** Playhead speed in play-through: milliseconds per month of roll (the prototype's brisk 290). */
const MS_PER_MONTH = 290;
/** A held arrow key turns the roll at this many months a second. */
const HELD_MONTHS_PER_S = 4.5;

interface Parts {
  roll: HTMLElement;
  room: HTMLElement;
  detail: HTMLElement;
  scroller: HTMLElement;
  gutter: HTMLElement;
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
    room: one('[data-roll-room]'),
    detail: one('[data-roll-detail]'),
    scroller: one('[data-roll-scroller]'),
    gutter: one('[data-roll-gut]'),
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
  const pin = new Pin(parts.room, roll, parts.detail, section, (k) => {
    // A pointer needs a full row of clearance below the notes collecting at the top.
    select.fold(k > 0 ? Math.ceil(k * (rollSpan.rows - 1)) + 1 : 0);
  });

  let geo: Layout | null = null;
  let relabel = (): void => {};
  let dirty = true;
  /** Last position after layout, a driven move or a deliberate scroll. Ignore subpixel drift. */
  let baseline = 0;
  /** Winding back before a play-through: nothing sounds and nothing is struck. */
  let quiet = false;
  /** The way a held arrow key is turning the roll; 0 when none is held. */
  let held = 0;
  /** While a chosen role is being glided to, it stays shown (the detail does not flick through the ones passed). */
  let locked = -1;
  let started: boolean[] = line.notes.map(() => false);
  let shownLabel = '';
  let lastMonth = Number.NaN;
  /** The playhead's month at the last frame, kept through a new layout (the old one may be clamped by then). */
  let shownAt = Number.NaN;
  /** The first frame shows the current role without striking it or sounding a beat. */
  let opened = false;
  let stop: (() => void) | null = null;

  const setThrough = (on: boolean): void => {
    rollMode.set(on ? 'play' : 'after-play');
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
    if (rollMode.get() === 'play') setThrough(false);
    wake();
  }

  const glideMs = (to: number): number =>
    reducedMotion.get() ? 0 : Math.max(450, Math.min(1300, Math.abs(to - scroller.scrollLeft) * 0.9));

  /** Glide the roll to `to` px, stopping whatever else was moving it. */
  function glide(to: number): void {
    halt();
    driver.glideTo(to, glideMs(to));
    wake();
  }

  /** Choose role `i`: show it, play a beat, and bring its end to the playhead (and, unless stepping by keyboard, its card up). */
  function choose(i: number, source: 'select' | 'badge' | 'keyboard' = 'select'): void {
    const note = line.notes[i];
    if (!note) return;
    halt();
    locked = i;
    rollMode.set(source);
    select.show(i);
    pin.bring(source === 'keyboard' ? 'up' : 'into');
    music.next();
    // Rounding down at a month boundary would show the previous month for a fully played role.
    const to = geo ? Math.ceil((target(note) - line.start) * geo.ppm) : 0;
    driver.glideTo(to, glideMs(to), false, () => {
      locked = -1;
    });
    wake();
  }

  /** ← →: the role before or after the one showing; past the first, the start of the roll; past the last, the end. */
  function stepBy(dir: 1 | -1, byHand: boolean): void {
    const i = select.current + dir;
    if (line.notes[i]) choose(i, byHand ? 'select' : 'keyboard');
    else glide(dir > 0 ? (geo?.max ?? 0) : 0);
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
    // Widening can clamp scrollLeft before ResizeObserver rebuilds the track. Keep the last
    // month until then: the clamped offset belongs to neither layout and is not a visitor turn.
    if (scroller.clientWidth !== width) return;
    dirty = false;
    const driving = driver.driving;
    driver.step(dt, now);
    if (!geo) return;
    const pos = scroller.scrollLeft;
    // A glide's last frame still belongs to the driver, even though it has now stopped.
    if (driving) baseline = pos;
    else if (Math.abs(pos - baseline) >= 8) {
      rollMode.set('scroll');
      baseline = pos;
    }
    const at = line.start + pos / geo.ppm;
    shownAt = at;
    const best = under(line.notes, at);
    let struck = false;
    line.notes.forEach((note, i) => {
      const el = noteEls[i];
      if (!el) return;
      select.markEarlier(i, geo!.x(note.b) <= pos + geo!.gutter);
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
    const done = atEnd(at, line);
    const month = Math.floor(calendarMonth(line, done ? line.end : at));
    if (opened && !quiet && (struck || month !== lastMonth)) music.next({ turning: true });
    lastMonth = month;
    if (locked < 0 && best !== select.current) {
      // Moved there some other way than by choosing: a reader deep in the card that changed is brought back up.
      if (opened) pin.bring('up');
      select.show(best);
    }
    opened = true;
    const when = date(`month:${monthSpec(month)}`);
    const label = done && line.notes.at(-1)?.open ? t('roll.now', { date: when }) : when;
    if (label !== shownLabel) headLabel.textContent = shownLabel = label;
    prev.disabled = pos < 1;
    next.disabled = done;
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
    const previous = geo;
    ({ layout: geo, relabel } = layout(parts, line, rows, rollSpan.rows));
    pin.measure();
    // It opens on the newest role, and never moves unless it is moved.
    scroller.scrollLeft = Number.isNaN(shownAt) ? geo.max : (shownAt - line.start) * geo.ppm;
    baseline = scroller.scrollLeft;
    if (previous) driver.rescale(geo.ppm / previous.ppm);
    wake();
  }

  // ── Input: record, then let the frame act. ──
  // Only its width lays the roll out again: its height never changes (it closes by being cut off, pin.ts).
  let width = 0;
  new ResizeObserver(() => {
    const w = scroller.clientWidth;
    if (w === width) return;
    width = w;
    build();
  }).observe(roll);
  scroller.addEventListener('scroll', wake, { passive: true });
  turnWithWheel(scroller, () => geo?.ppm ?? 0, halt);
  scroller.addEventListener('keydown', (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat) return stepBy(dir, false);
    // Held down: the roll turns steadily, where stepping again at every repeat would stutter.
    if (held === dir || reducedMotion.get() || !geo) return;
    halt();
    rollMode.set('keyboard');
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
  select.onChoose(choose, () => driver.dragged);
  // A key of the gutter chooses the role written on its row (the newest, should two ever share one).
  section.querySelectorAll<HTMLElement>('[data-roll-gut] b').forEach((key, row) =>
    key.addEventListener('click', () => {
      if (!driver.dragged) choose(rows.lastIndexOf(row));
    }),
  );
  prev.addEventListener('click', () => stepBy(-1, true));
  next.addEventListener('click', () => stepBy(1, true));
  play.addEventListener('click', () => {
    if (rollMode.get() === 'play') return halt();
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
