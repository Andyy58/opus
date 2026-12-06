// A work's incipit: eight notes on a small five-line staff (docs/design.md § Sections, "Works"). They are a passage
// of the piece the page is playing: each row of the catalogue takes the next eight notes of the piece's opening
// line, so the first row begins as the piece does and the catalogue changes with the programme. Pure; the drawing
// is components/works/Incipit.astro, redrawn by features/works when the piece changes.
import { place } from './staff.ts';

/** The drawing's box, in its own units (the prototype's viewBox). */
export const INCIPIT_WIDTH = 220;
export const INCIPIT_HEIGHT = 56;
/** The five staff lines, top to bottom. */
export const INCIPIT_LINES: readonly number[] = [12, 20, 28, 36, 44];
/** Notes in an incipit. */
export const INCIPIT_NOTES = 8;

export interface IncipitNote {
  /** Centre of the notehead. */
  readonly x: number;
  readonly y: number;
  /** Staff position, 0 (top line) to 8 (bottom line), in half-spaces. */
  readonly step: number;
  /** The head's slant, as an SVG transform about its centre. */
  readonly turn: string;
  /** The stem, as an SVG path: it rises from the right of the head (low notes) or falls from its left (high ones). */
  readonly stem: string;
  /** The last note is a half note: an open head. */
  readonly half: boolean;
}

/**
 * The incipit of catalogue row `row` (from 0) for a piece's opening line (MIDI pitches): the row's own eight notes
 * of it, each written where it sits on the staff. Rows past the end of the line come round to its beginning.
 */
export function incipit(opening: readonly number[], row: number): IncipitNote[] {
  const passages = Math.max(1, Math.floor(opening.length / INCIPIT_NOTES));
  const from = (((row % passages) + passages) % passages) * INCIPIT_NOTES;
  return opening.slice(from, from + INCIPIT_NOTES).map((pitch, k) => {
    const step = place(pitch);
    const x = 24 + k * 24.5;
    const y = 12 + step * 4;
    return {
      x,
      y,
      step,
      turn: `rotate(-22 ${x} ${y})`,
      stem: step >= 4 ? `M${x + 4.3} ${y - 1}V${y - 21}` : `M${x - 4.3} ${y + 1}V${y + 21}`,
      half: k === INCIPIT_NOTES - 1,
    };
  });
}
