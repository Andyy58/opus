// Geometry of the hero staff (docs/design.md § Sections, Overture): where the five lines, the clef, the key and
// time signatures, the tempo marking and the four section noteheads go for a canvas of a given size, and which line
// a sounding pitch belongs to. Pure; features/staff draws it. On a wide screen the clef and the noteheads are
// gathered towards the middle, so the staff runs on empty at both ends; a narrow one has no room for that.

/** Points per staff line (core/strings Str). */
export const STAFF_POINTS = 160;

/**
 * The section noteheads when the piece's opening is not known, in half-lines down from the top line (0 = F5 …
 * 8 = E4): G4, B4, D5 and G5 above.
 */
export const NAV_STEPS: readonly number[] = [6, 4, 2, -1];
/** The highest and lowest places a section notehead may take: B5 (above one ledger line) and B3 (below one). */
const NAV_HIGH = -3;
const NAV_LOW = 11;

/** Key-signature places in half-lines from the top line, in the order the accidentals are written. */
const SHARP_STEPS = [0, 3, -1, 2, 5, 1, 4]; // F C G D A E B
const FLAT_STEPS = [4, 1, 5, 2, 6, 3, 7]; // B E A D G C F
/** Horizontal distance between two accidentals, in spaces. */
const KEY_GAP = 1.12;

export interface StaffLayout {
  width: number;
  height: number;
  /** The space between two lines, px. */
  s: number;
  /** y of the top line at rest. */
  y0: number;
  narrow: boolean;
  /** Left edge of the clef and the tempo marking. */
  cx: number;
  /** x of each section notehead. */
  noteX: readonly number[];
  /** Accidentals actually drawn (none when they would not fit before the first notehead). */
  key: { flat: boolean; x: readonly number[]; steps: readonly number[] };
  /** Centre of the time signature's figures. */
  sigX: number;
  /** Lines are held fast between these point indices, from just left of the clef to just right of the time
   * signature, and swing freely on both sides. */
  heldFrom: number;
  nut: number;
  tempoY: number;
  tempoSize: number;
  /** Baseline and size of the section labels beneath the staff. */
  labelY: number;
  labelSize: number;
  /** The band in which the pointer is on the staff. */
  zoneTop: number;
  zoneBottom: number;
}

export function staffLayout(width: number, height: number, sharps: number): StaffLayout {
  const narrow = width < 640;
  const s = narrow ? Math.max(13, Math.min(22, height * 0.028)) : Math.max(13, Math.min(19, height * 0.024));
  const y0 = Math.max(height * 0.68, height - 9.5 * s - 60) - 2 * s - 30;
  // Wide: the noteheads about 58% of the way across, 12% of the width apart (never so close that their labels
  // meet), and the clef a quarter of the width before the first, or as near that as the key signature allows.
  const gap = Math.max(width * 0.12, Math.min(width * 0.15, 120));
  const noteX = NAV_STEPS.map((_, i) => (narrow ? width * (0.36 + i * 0.17) : width * 0.58 + (i - 1.5) * gap));
  const cx = narrow ? 14 : Math.max(28, (noteX[0] ?? 0) - Math.max(width * 0.24, s * 13));
  const want = Math.min(7, Math.abs(sharps));
  const fits = (noteX[0] ?? 0) - s * 1.6 > cx + s * (5.7 + want * KEY_GAP);
  const count = fits ? want : 0;
  const steps = (sharps < 0 ? FLAT_STEPS : SHARP_STEPS).slice(0, count);
  const sigX = cx + s * (narrow ? 4.0 : 4.6) + count * s * KEY_GAP;
  return {
    width,
    height,
    s,
    y0,
    narrow,
    cx,
    noteX,
    key: { flat: sharps < 0, steps, x: steps.map((_, i) => cx + s * 3.6 + i * s * KEY_GAP) },
    sigX,
    heldFrom: width > 0 ? Math.max(0, Math.floor(((cx - s * 0.8) / width) * (STAFF_POINTS - 1))) : 0,
    nut: width > 0 ? Math.ceil(((sigX + s * 0.8) / width) * (STAFF_POINTS - 1)) : 0,
    tempoY: y0 - s * 2.75,
    tempoSize: Math.max(17, s * 1.25),
    labelY: y0 + 4 * s + s * 3.2,
    labelSize: narrow ? 17 : Math.max(20, s * 1.35),
    zoneTop: y0 - s * 1.7,
    zoneBottom: y0 + 4 * s + s * 1.7,
  };
}

/** The line a half-line step sits on or nearest to (0 top … 4 bottom), for following that line's swing. */
export function lineOf(step: number): number {
  return Math.max(0, Math.min(4, Math.round(step / 2)));
}

/** Which section notehead (index) is under x, y, or -1. The label beneath counts as part of it. */
export function hitNote(l: StaffLayout, x: number, y: number): number {
  if (y <= l.y0 - l.s * 2 || y >= l.y0 + 4 * l.s + l.s * 4.2) return -1;
  return l.noteX.findIndex((nx) => Math.abs(x - nx) < l.s * 2.4);
}

/** Is the pointer on the staff (its band, or a notehead with its label)? */
export function onStaff(l: StaffLayout, x: number, y: number): boolean {
  return (y > l.zoneTop && y < l.zoneBottom) || hitNote(l, x, y) >= 0;
}

/** The lines (0 top … 4 bottom) whose resting height lies between y = a and y = b, in the order a pointer meets them. */
export function crossed(l: StaffLayout, a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 5; i++) {
    const ly = l.y0 + i * l.s;
    if ((a - ly) * (b - ly) < 0) out.push(i);
  }
  return b < a ? out.reverse() : out;
}

const DIATONIC = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];

/** A pitch's true place on the treble staff, in half-lines down from the top line (F5 = 0), however far outside. */
function written(pitch: number): number {
  const p = Math.round(pitch);
  return 45 - (7 * Math.floor(p / 12) + (DIATONIC[((p % 12) + 12) % 12] ?? 0));
}

/**
 * Where a MIDI pitch is written on the staff, in half-lines down from the top line: 0 = F5 … 8 = E4 (even is a line,
 * odd a space). A note above the staff goes to the highest place carrying its letter, one below to the lowest.
 */
export function place(pitch: number): number {
  const st = written(pitch);
  if (st >= 0 && st <= 8) return st;
  const r = ((st % 7) + 7) % 7;
  return st < 0 ? r : r + 7 <= 8 ? r + 7 : r;
}

/**
 * Where the four section noteheads sit: the first four notes of the piece's opening line (MIDI pitches), each
 * where it is written — on the staff, or within a ledger line of it (B5 above to B3 below).
 */
export function navSteps(opening: readonly number[] = []): readonly number[] {
  if (opening.length < NAV_STEPS.length) return NAV_STEPS;
  return opening.slice(0, NAV_STEPS.length).map((pitch) => {
    // In its own octave where that is within a ledger line of the staff; otherwise the nearest octave that is.
    let st = written(pitch);
    while (st > NAV_LOW) st -= 7;
    while (st < NAV_HIGH) st += 7;
    return st;
  });
}

/** The ledger lines a notehead at `step` needs, as steps: the even places between it and the staff. */
export function ledgers(step: number): number[] {
  const out: number[] = [];
  for (let l = 10; l <= step; l += 2) out.push(l);
  for (let l = -2; l >= step; l -= 2) out.push(l);
  return out;
}
