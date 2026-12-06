import { describe, expect, it } from 'vitest';
import { incipit, incipitOf } from './incipit';

// A bar of four quarter notes: a dotted crotchet E4, a quaver F#4, a triplet of quavers (the first a dyad B4 + E5),
// then a crotchet A4.
const third = 1 / 12;
const bar = {
  ms: 2000,
  chords: [
    [0, 1.5, 64],
    [0.375, 0.5, 66],
    [0.5, 0.333, 71, 76],
    [0.5 + third, 0.333, 69],
    [0.5 + 2 * third, 0.333, 71],
    [0.75, 1, 69],
  ],
};

describe('incipit', () => {
  it('stands each chord where it falls in the bar, its notes where they sit on the staff', () => {
    const chords = incipit(bar, 4);

    // Half a bar apart in time is half the bar's width apart on the page.
    expect((chords[2]?.x ?? 0) - (chords[0]?.x ?? 0)).toBeCloseTo(((chords[5]?.x ?? 0) - (chords[0]?.x ?? 0)) / 1.5);
    // E4 is the bottom line (8), F#4 the space above; E5 the top space (1) over B4 on the middle line (4).
    expect(chords.slice(0, 3).map((c) => c.steps)).toEqual([[8], [7], [1, 4]]);
  });

  it('writes each chord with its value: a dot, a flag for a lone quaver, one beam over a triplet', () => {
    const chords = incipit(bar, 4);

    expect(chords.map((c) => c.dotted)).toEqual([true, false, false, false, false, false]);
    expect(chords.map((c) => c.tails)).toEqual([0, 1, 1, 1, 1, 0]);
    // The lone quaver stands alone; the triplet's three share a beam.
    expect(chords.map((c) => c.beam)).toEqual([-1, -1, 0, 0, 0, -1]);
    expect(chords.map((c) => c.triplet)).toEqual([false, false, true, true, true, false]);
    expect(incipit({ ms: 1, chords: [[0, 2, 60]] }, 4)[0]).toMatchObject({ open: true, whole: false });
  });

  it('gives each row its own bar, lasting as long as the piece plays it, and comes round after the last', () => {
    const opening = { line: [64, 66, 76, 69], beats: 4, bars: [bar, { ms: 1000, chords: [[0, 4, 60]] }] };

    expect(incipitOf(opening, 1.5, 0).ms).toBe(3000);
    expect(incipitOf(opening, 1.5, 1).notes).not.toBe(incipitOf(opening, 1.5, 0).notes);
    expect(incipitOf(opening, 1.5, 2)).toEqual(incipitOf(opening, 1.5, 0));
  });
});
