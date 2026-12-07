// A work's incipit: one bar of the right hand of the piece the page is playing, on a small five-line staff
// (docs/design.md § Sections, "Works"). Each row of the catalogue takes the next bar of the piece's opening, so the
// first row begins as the piece does and the catalogue changes with the programme. Every chord stands where it
// falls in the bar and is written with its value: open heads for long notes, dots, flags, and beams joining the
// quavers and semiquavers of a beat, a 3 over a triplet. When the row sings, each chord lifts at its own moment and
// the bar takes as long as it does in the piece. Pure: it returns numbers and SVG text;
// components/works/Incipit.astro draws it at build time and features/works redraws it when the piece changes.
import type { Opening, OpeningBar } from './score.ts';
import { place } from './staff.ts';

/** The drawing's width, in its own units (the prototype's). */
export const INCIPIT_WIDTH = 220;
/** The five staff lines, top to bottom. */
export const INCIPIT_LINES: readonly number[] = [12, 20, 28, 36, 44];
/** Where the bar begins and how wide it is: a chord at time `at` (0–1) stands at LEFT + at × SPAN. */
const LEFT = 18;
const SPAN = 182;
const MIDDLE = 28;
/** A stem's length, how far it stands from the head's centre, and a beam's thickness and spacing. */
const STEM = 21;
const SIDE = 4.3;
const BEAM = 2.6;
const BEAM_GAP = 4.2;

export interface IncipitChord {
  /** When it sounds, 0–1 through the bar. */
  readonly at: number;
  /** Centre of its noteheads. */
  readonly x: number;
  /** Staff positions of its heads (0 top line … 8 bottom line), highest first. */
  readonly steps: readonly number[];
  /** Open heads: a minim or longer. */
  readonly open: boolean;
  /** No stem: a semibreve. */
  readonly whole: boolean;
  readonly dotted: boolean;
  /** Beams or flags: 1 for a quaver, 2 for a semiquaver, 0 for a crotchet or longer. */
  readonly tails: number;
  readonly triplet: boolean;
  /** Which beam it is under: chords of one beat share a number; -1 when it stands alone. */
  beam: number;
  /** The beat of the bar it falls in, from 0. */
  readonly beat: number;
}

const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.02;

/** The chords of one bar of `beats` quarter notes, `pulse` to a beat: where each stands and how it is written. */
export function incipit(bar: OpeningBar, beats: number, pulse = 1): readonly IncipitChord[] {
  const chords = bar.chords.map(([at = 0, value = 1, ...pitches]) => {
    const short = value < 0.9 && !near(value, 2 / 3);
    return {
      at,
      x: LEFT + at * SPAN,
      steps: [...new Set(pitches.map(place))].sort((a, b) => a - b),
      open: value >= 1.75,
      whole: value >= 3.5,
      dotted: near(value, 0.75) || near(value, 1.5) || near(value, 3),
      tails: !short ? 0 : value < 0.3 ? 2 : 1,
      triplet: near(value, 1 / 3) || near(value, 2 / 3),
      beam: -1,
      beat: Math.floor((at * beats) / pulse + 0.06),
    };
  });
  // The short notes of one beat go under one beam.
  let group = -1;
  chords.forEach((c, i) => {
    const prev = chords[i - 1];
    const next = chords[i + 1];
    const joins = (o: typeof c | undefined): boolean => !!o && o.tails > 0 && o.beat === c.beat;
    if (c.tails === 0 || (!joins(prev) && !joins(next))) return;
    if (!joins(prev)) group++;
    c.beam = group;
  });
  return chords;
}

const n = (v: number): number => Math.round(v * 10) / 10;
const y = (step: number): number => 12 + step * 4;

type Span = readonly [from: number, to: number];

/**
 * One chord as SVG: heads, dots, stem, and its own stretches of beam (`spans`, the main beam first) or its flags;
 * `mark` writes the triplet's 3 by its stem.
 */
function draw(c: IncipitChord, up: boolean, tip: number, spans: readonly Span[], mark: boolean): string {
  const x = n(c.x);
  const ys = c.steps.map(y);
  const high = ys[0] ?? MIDDLE;
  const low = ys[ys.length - 1] ?? MIDDLE;
  const sx = n(c.x + (up ? SIDE : -SIDE));
  const inward = up ? 1 : -1;
  let out = ys
    .map((hy) => `<ellipse cx="${x}" cy="${hy}" rx="4.7" ry="3.3" transform="rotate(-22 ${x} ${hy})"/>`)
    .join('');
  // A dot sits in a space: beside a head on a line, it moves up into the space above.
  if (c.dotted) {
    out += c.steps.map((s) => `<circle cx="${n(c.x + 8)}" cy="${y(s) - (s % 2 === 0 ? 2 : 0)}" r="1.2"/>`).join('');
  }
  if (c.whole) return out;
  out += `<path d="M${sx} ${up ? low - 1 : high + 1}V${n(tip)}"/>`;
  for (let k = 0; k < c.tails; k++) {
    const at = tip + inward * k * BEAM_GAP;
    const span = spans[k];
    if (span) {
      out += `<rect x="${n(span[0])}" y="${n(up ? at : at - BEAM)}" width="${n(span[1] - span[0])}" height="${BEAM}"/>`;
    } else {
      out += `<path d="M${sx} ${n(at)}q0.5 ${4.5 * inward} 4.5 ${7 * inward}q1.8 ${2.5 * inward} 0.6 ${6 * inward}"/>`;
    }
  }
  if (mark) out += `<text x="${sx}" y="${n(up ? tip - 2.5 : tip + 8)}">3</text>`;
  return out;
}

/**
 * Catalogue row `row` (from 0) for a piece: the bar it writes, as the SVG text of its notes (one `<g class="n">` a
 * chord, `--at` its moment in the bar), and how long the bar lasts as the page plays it, ms. Rows past the last bar
 * come round to the first.
 */
export function incipitOf(opening: Opening, stretch: number, row: number): { notes: string; ms: number } {
  const count = opening.bars.length;
  const bar = opening.bars[((row % count) + count) % count];
  if (!bar) return { notes: '', ms: 0 };
  const chords = incipit(bar, opening.beats, opening.pulse);
  const notes = chords.map((c, i) => {
    // Chords under one beam share a stem direction and a beam height; the rest decide for themselves.
    const mates = c.beam < 0 ? [c] : chords.filter((o) => o.beam === c.beam);
    const all = mates.flatMap((m) => m.steps.map(y));
    const up = all.reduce((a, b) => a + b, 0) / Math.max(1, all.length) >= MIDDLE;
    const tip = up ? Math.min(...all) - STEM : Math.max(...all) + STEM;
    const stem = (o: IncipitChord): number => o.x + (up ? SIDE : -SIDE);
    const sx = stem(c);
    const spans: Span[] = [];
    if (c.beam >= 0) {
      const mate = (o: IncipitChord | undefined): o is IncipitChord => !!o && o.beam === c.beam;
      const prev = chords[i - 1];
      const next = chords[i + 1];
      // Each chord carries its own stretch of the beam, half way to each neighbour, so the beam rides with it.
      const left = mate(prev) ? (stem(prev) + sx) / 2 : sx - 0.5;
      const right = mate(next) ? (sx + stem(next)) / 2 : sx + 0.5;
      spans.push([left, right]);
      // The second beam joins only neighbours as short; a lone semiquaver gets a stub towards its neighbour.
      const l2 = mate(prev) && prev.tails > 1 ? left : sx;
      const r2 = mate(next) && next.tails > 1 ? right : sx;
      spans.push(l2 < r2 ? [l2, r2] : mate(prev) ? [sx - 4, sx] : [sx, sx + 4]);
    }
    const mark = c.triplet && c.beam >= 0 && mates[mates.length >> 1] === c;
    return `<g class="n${c.open ? ' half' : ''}" style="--at:${c.at}">${draw(c, up, tip, spans, mark)}</g>`;
  });
  return { notes: notes.join(''), ms: Math.round(bar.ms * stretch) };
}
