// A work's incipit: eight notes on a small five-line staff, their contour drawn from the letters of its (English)
// title, so every work has its own and it never changes (docs/design.md § Sections, "Works"). Pure; the drawing is
// components/works/Incipit.astro. The seeded walk is the prototype's exactly, so each title keeps its incipit.

/** The drawing's box, in its own units (the prototype's viewBox). */
export const INCIPIT_WIDTH = 220;
export const INCIPIT_HEIGHT = 56;
/** The five staff lines, top to bottom. */
export const INCIPIT_LINES: readonly number[] = [12, 20, 28, 36, 44];

export interface IncipitNote {
  /** Centre of the notehead. */
  readonly x: number;
  readonly y: number;
  /** Staff position, 0 (top line) to 8 (bottom line), in half-spaces. */
  readonly step: number;
  /** The stem rises from the right of the head (low notes) or falls from its left (high notes). */
  readonly up: boolean;
  /** The last note is a half note: an open head. */
  readonly half: boolean;
}

const MOVES = [-2, -1, -1, 1, 1, 2, 3, -3] as const;

/** The eight notes of `title`'s incipit. The same title always gives the same notes. */
export function incipit(title: string): IncipitNote[] {
  let seed = 7;
  for (const c of title) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = (): number => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  let step = 2 + ((rnd() * 5) | 0);
  const notes: IncipitNote[] = [];
  for (let k = 0; k < 8; k++) {
    step = Math.max(0, Math.min(8, step + MOVES[(rnd() * 8) | 0]!));
    notes.push({ x: 24 + k * 24.5, y: 12 + step * 4, step, up: step >= 4, half: k === 7 });
  }
  return notes;
}
