// The piano roll's arithmetic (docs/design.md § Sections, "Experience"): time on the roll is counted in months since
// year 0 (fractions allowed), roles become notes with a start and an end, the roll runs from just before the first
// role to "now", and the playhead's month decides which role is showing. Pure; the roll feature does the drawing.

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

export interface Timeline {
  readonly start: number;
  /** "Now": the roll ends here. */
  readonly end: number;
  readonly notes: readonly Note[];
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

/**
 * The roll for `roles` (oldest first) at the moment `now` (from monthAt). It starts `lead` months before the first
 * role and ends at now; a current role runs to now. Now is never earlier than a little into the newest role.
 */
export function timeline(roles: readonly RollRole[], now: number, lead = 0.45): Timeline {
  const latest = roles.reduce((t, r) => Math.max(t, month(r.start) + (r.startNudge ?? 0)), -Infinity);
  const end = Math.max(now, latest + 0.15);
  const notes = roles.map((r) => ({
    a: month(r.start) + (r.startNudge ?? 0),
    b: r.end ? month(r.end) + (r.endNudge ?? 0) : end,
    open: !r.end,
  }));
  const first = notes.reduce((t, n) => Math.min(t, n.a), Infinity);
  return { start: first - lead, end, notes };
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

/** True when the playhead at `t` is at the end of the roll (shown as "now"). */
export const atNow = (t: number, line: Timeline): boolean => t >= line.end - 0.08;

export interface Tick {
  readonly t: number;
  readonly spec: MonthSpec;
  /** January: drawn as the year. */
  readonly year: boolean;
}

/** One tick per month from `from` to `to` (rounded outwards). */
export function ticks(from: number, to: number): Tick[] {
  const out: Tick[] = [];
  for (let t = Math.floor(from); t <= Math.ceil(to); t++) {
    out.push({ t, spec: monthSpec(t), year: ((t % 12) + 12) % 12 === 0 });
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

export function geometry(width: number): Geometry {
  const phone = width < 760;
  const gutter = phone ? 42 : 68;
  const ppm = phone ? 46 : Math.max(56, Math.min(78, width / 16));
  return { phone, gutter, ppm, head: Math.max(gutter + 40, width - (phone ? 64 : 168)) };
}
