import { describe, expect, it } from 'vitest';
import { incipit } from './incipit';

// E4 F#4 A4 B4 C#5 E5 F#5 A5, then the same an octave lower… sixteen notes: two passages.
const line = [64, 66, 69, 71, 73, 76, 78, 81, 52, 54, 57, 59, 61, 64, 66, 69];

describe('incipit', () => {
  it("writes a row's eight notes of the piece where they sit on the staff, the last a half note", () => {
    const notes = incipit(line, 0);

    // E4 is the bottom line (8), F#4 the space above it, A4 the next space, B4 the middle line, and so on up.
    expect(notes.map((n) => n.step)).toEqual([8, 7, 5, 4, 3, 1, 0, 5]);
    expect(notes.map((n) => n.half)).toEqual([false, false, false, false, false, false, false, true]);
  });

  it('gives each row its own passage, and comes round when the piece runs out', () => {
    expect(incipit(line, 1).map((n) => n.step)).not.toEqual(incipit(line, 0).map((n) => n.step));
    expect(incipit(line, 2)).toEqual(incipit(line, 0));
  });
});
