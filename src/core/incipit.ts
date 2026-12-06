// A work's incipit: one bar of the right hand of the piece the page is playing, on a small five-line staff
// (docs/design.md § Sections, "Works"). Each row of the catalogue takes the next bar of the piece's opening, so the
// first row begins as the piece does and the catalogue changes with the programme. Every chord stands where it
// falls in the bar, so the spacing is the rhythm; when the row sings, each lifts at its own moment and the bar
// takes as long as it does in the piece. Pure: it returns numbers and SVG text; components/works/Incipit.astro draws
// it at build time and features/works redraws it when the piece changes.
import type { Opening, OpeningBar } from './score.ts';
import { place } from './staff.ts';

/** The drawing's box, in its own units (the prototype's viewBox). */
export const INCIPIT_WIDTH = 220;
export const INCIPIT_HEIGHT = 56;
/** The five staff lines, top to bottom. */
export const INCIPIT_LINES: readonly number[] = [12, 20, 28, 36, 44];
/** Where the bar begins and how wide it is: a chord at time `at` (0–1) stands at LEFT + at × SPAN. */
const LEFT = 18;
const SPAN = 182;
/** A note held this many beats or more is written with an open head. */
const OPEN_BEATS = 1.8;

export interface IncipitChord {
  /** When it sounds, 0–1 through the bar. */
  readonly at: number;
  /** Centre of its noteheads. */
  readonly x: number;
  /** Each head's height and staff position (0 top line … 8 bottom line), highest first. */
  readonly heads: readonly { readonly y: number; readonly step: number }[];
  /** The stem, as an SVG path: up from the right of low notes, down from the left of high ones. */
  readonly stem: string;
  /** Held long: open heads. */
  readonly open: boolean;
}

/** The chords of one bar, each where it falls in the bar and its notes where they sit on the staff. */
export function incipit(bar: OpeningBar, beats: number): IncipitChord[] {
  return bar.chords.map(([at = 0, length = 0, ...pitches]) => {
    const steps = [...new Set(pitches.map(place))].sort((a, b) => a - b);
    const x = LEFT + at * SPAN;
    const heads = steps.map((step) => ({ y: 12 + step * 4, step }));
    const high = heads[0]?.y ?? 28;
    const low = heads[heads.length - 1]?.y ?? 28;
    const up = (high + low) / 2 >= 28;
    return {
      at,
      x,
      heads,
      stem: up ? `M${x + 4.3} ${low - 1}V${high - 21}` : `M${x - 4.3} ${high + 1}V${low + 21}`,
      open: length * beats >= OPEN_BEATS,
    };
  });
}

const round = (n: number): number => Math.round(n * 10) / 10;

/**
 * Catalogue row `row` (from 0) for a piece: the bar it writes, as the SVG text of its notes (one `<g class="n">` a
 * chord, `--at` its moment in the bar), and how long the bar lasts as the page plays it, ms. Rows past the last bar
 * come round to the first.
 */
export function incipitOf(opening: Opening, stretch: number, row: number): { notes: string; ms: number } {
  const count = opening.bars.length;
  const bar = opening.bars[((row % count) + count) % count];
  if (!bar) return { notes: '', ms: 0 };
  const notes = incipit(bar, opening.beats)
    .map((c) => {
      const x = round(c.x);
      const heads = c.heads
        .map((h) => `<ellipse cx="${x}" cy="${h.y}" rx="4.7" ry="3.3" transform="rotate(-22 ${x} ${h.y})"/>`)
        .join('');
      return `<g class="n${c.open ? ' half' : ''}" style="--at:${c.at}">${heads}<path d="${c.stem}"/></g>`;
    })
    .join('');
  return { notes, ms: Math.round(bar.ms * stretch) };
}
