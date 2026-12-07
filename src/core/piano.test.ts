// Behaviour of choosing which piano recordings to load: enough for every played note, nothing for unplayed ones,
// and of each recording only as much as the notes played on it reach.
import { describe, expect, it } from 'vitest';
import { longestUse, neededRoots, type Layer, type Played } from './piano';

const keyboard = Array.from({ length: 40 }, (_, i) => 40 + i);
const layers: Layer[] = [
  { velocity: [1, 60], roots: keyboard },
  { velocity: [61, 100], roots: keyboard },
];

describe('neededRoots', () => {
  it('puts every played note within reach of a loaded root on each layer it can sound on', () => {
    const played: Played[] = [
      [50, 30, 1],
      [51, 30, 1],
      [52, 30, 1],
      [53, 30, 1],
      [70, 61, 1], // played up to 4% softer: may sound on either layer
      [60, 127, 1], // louder than any layer: sounds on the loudest
    ];
    const roots = neededRoots(layers, played, { reach: 1, spread: 0.04 });

    expect(roots[0]).toEqual([51, 53, 70]);
    expect(roots[1]).toEqual([60, 70]);
  });
});

describe('longestUse', () => {
  it('reaches as far into a recording as its longest note, further for a note shifted up', () => {
    const played: Played[] = [
      [50, 30, 1],
      [50, 30, 3], // the same note held longer
      [52, 30, 3], // a whole tone above the root it is played from: its recording runs faster, so further
    ];
    const uses = longestUse(layers, [[50, 60], []], played, { spread: 0, release: 0.5 });

    expect(uses[0]?.get(50)).toBeCloseTo(3.5 * 2 ** (2 / 12));
    expect(uses[0]?.has(60)).toBe(false);
    expect(uses[1]?.size).toBe(0);
  });
});
