import { describe, expect, it } from 'vitest';
import { incipit, incipitOf } from './incipit';

// A bar of four beats: E4 on the first beat, a dyad B4 + E5 on the second, a half note A4 from the third.
const bar = {
  ms: 2000,
  chords: [
    [0, 0.25, 64],
    [0.25, 0.25, 71, 76],
    [0.5, 0.5, 69],
  ],
};

describe('incipit', () => {
  it('stands each chord where it falls in the bar, its notes where they sit on the staff, long notes open', () => {
    const chords = incipit(bar, 4);
    const [first, second, third] = chords;

    // Evenly spaced beats are evenly spaced on the page.
    expect((second?.x ?? 0) - (first?.x ?? 0)).toBeCloseTo((third?.x ?? 0) - (second?.x ?? 0));
    // E4 is the bottom line (8); E5 the top space (1) above B4 on the middle line (4); A4 the second space (5).
    expect(chords.map((c) => c.heads.map((h) => h.step))).toEqual([[8], [1, 4], [5]]);
    expect(chords.map((c) => c.open)).toEqual([false, false, true]);
  });

  it('gives each row its own bar, lasting as long as the piece plays it, and comes round after the last', () => {
    const opening = { line: [64, 71, 76, 69], beats: 4, bars: [bar, { ms: 1000, chords: [[0, 1, 60]] }] };

    expect(incipitOf(opening, 1.5, 0).ms).toBe(3000);
    expect(incipitOf(opening, 1.5, 1).notes).not.toBe(incipitOf(opening, 1.5, 0).notes);
    expect(incipitOf(opening, 1.5, 2)).toEqual(incipitOf(opening, 1.5, 0));
  });
});
