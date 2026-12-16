// The piano roll (docs/design.md § Experience) measures distance in months worked. Each break records how much
// calendar time to add back from that point on, so the ruler and playhead still show real dates.

/** A month as written in the data, e.g. '2024-05'. */
export type MonthSpec = `${number}-${number}`;

/** What the roll needs to know about a role. Nudges are fractions of a month (so neighbouring notes do not touch). */
export interface RollRole {
  readonly start: MonthSpec;
  /** Last month worked; absent while the role is current. */
  readonly end?: MonthSpec | undefined;
  readonly startNudge?: number | undefined;
  readonly endNudge?: number | undefined;
}

/** A role on the roll: from `a` to `b`, in months. `open` while it is still going (it ends at "now"). */
export interface Note {
  readonly a: number;
  readonly b: number;
  readonly open: boolean;
}

interface Break {
  readonly at: number;
  readonly skipped: number;
}

export interface Timeline {
  readonly start: number;
  readonly end: number;
  readonly notes: readonly Note[];
  readonly breaks: readonly Break[];
}

/** '2024-05' → months since year 0 (the start of that month). */
export function month(spec: MonthSpec): number {
  const [year = 0, m = 1] = spec.split('-').map(Number);
  return year * 12 + (m - 1);
}

/** Months since year 0 → '2024-05' (the month that contains it). */
export function monthSpec(t: number): MonthSpec {
  const whole = Math.floor(t);
  const m = ((whole % 12) + 12) % 12;
  return `${Math.floor(whole / 12)}-${String(m + 1).padStart(2, '0')}` as MonthSpec;
}

/** The moment `date` as months since year 0: the month, plus how far through it the date is. */
export function monthAt(date: Date): number {
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const into = (date.getDate() - 1 + date.getHours() / 24) / days;
  return date.getFullYear() * 12 + date.getMonth() + into;
}

/** Leave just enough space between pills to tell them apart when the roll folds down to one row. */
const SEPARATION = 0.2;

/** Roles arrive oldest first. A current role reaches today, or just past its start if the clock is early. */
export function timeline(roles: readonly RollRole[], now: number, lead = 0.45): Timeline {
  const breaks: Break[] = [];
  let skipped = 0;
  let last: number | undefined;
  const notes = roles.map((r) => {
    const first = month(r.start);
    const start = first + (r.startNudge ?? 0);
    const finish = r.end ? month(r.end) + (r.endNudge ?? 0) : Math.max(now, start + 0.15);
    // Keep adjacent and shared months intact, including the small nudges that part their notes.
    if (last !== undefined && first > last + 1) {
      const at = last - skipped + SEPARATION;
      skipped = first - at;
      breaks.push({ at, skipped });
    }
    last = Math.max(last ?? finish, finish);
    return { a: start - skipped, b: finish - skipped, open: !r.end };
  });
  return { start: (notes[0]?.a ?? now) - lead, end: (last ?? now) - skipped, notes, breaks };
}

/** The real month at a position on the shortened roll. */
export function calendarMonth(line: Timeline, t: number): number {
  return t + (line.breaks.findLast((jump) => jump.at <= t)?.skipped ?? 0);
}

/** How far the playhead at `t` is through `note`, 0–1. */
export function progress(note: Note, t: number): number {
  return Math.max(0, Math.min(1, (t - note.a) / (note.b - note.a)));
}

/** The note the playhead at `t` is in: the last one to have started (the first before any has). */
export function under(notes: readonly Note[], t: number): number {
  let best = 0;
  notes.forEach((n, i) => {
    if (t >= n.a) best = i;
  });
  return best;
}

/**
 * Where to bring the playhead to show `note`: its end, so the whole note lies behind the playhead, filled ("now" for
 * the current role, which ends there).
 */
export const target = (note: Note): number => note.b;

/** Allow for pixel rounding at the end of the roll. */
export const atEnd = (t: number, line: Timeline): boolean => t >= line.end - 0.08;

export interface Tick {
  readonly t: number;
  readonly spec: MonthSpec;
  /** The first visible month of a year carries its year. */
  readonly year: boolean;
  readonly jump: boolean;
}

/** Rule the roll plus its margins, leaving room for the seam where the calendar jumps. */
export function ticks(line: Timeline, before = 0, after = 0): Tick[] {
  const out: Tick[] = [];
  let next = 0;
  for (let t = Math.floor(line.start - before); t <= line.end + after; t++) {
    const cut = line.breaks[next];
    // A month label needs about 70% of a column. Omit it if it would run into the next year.
    const jump = cut !== undefined && cut.at - t < 0.7;
    if (jump) {
      t = cut.at;
      next++;
    }
    const spec = monthSpec(calendarMonth(line, t));
    const year = spec.endsWith('-01') || (jump && spec.slice(0, 4) !== out.at(-1)?.spec.slice(0, 4));
    out.push({ t, spec, year, jump });
  }
  return out;
}

/** The roll's proportions at a given width, as in the prototype: phone below 760 px. */
export interface Geometry {
  readonly phone: boolean;
  /** Width of the keyboard gutter, px. */
  readonly gutter: number;
  /** Pixels per month. */
  readonly ppm: number;
  /**
   * Where the playhead stands, px from the roll's left edge: near the right, so the window shows the past. The
   * margin keeps room for a note just beginning (its logo and name) and the dashed line of a role still going.
   */
  readonly head: number;
}

export function geometry(width: number, gutter: number): Geometry {
  const phone = width < 760;
  const ppm = phone ? 46 : Math.max(56, Math.min(78, width / 16));
  return { phone, gutter, ppm, head: Math.max(gutter + 40, width - (phone ? 64 : 168)) };
}
