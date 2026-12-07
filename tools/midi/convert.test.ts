// The converter reproduces, number for number, the note data the prototype shipped (prototype-score.json holds the
// prototype's SCORE arrays). The .mid files are imported through the Vite plugin, as the site imports them.
import { describe, expect, it } from 'vitest';
import cyzy, { beats as cyzyBeats } from '@/content/pieces/cyzy.mid';
import cyzyOpening from '@/content/pieces/cyzy.mid?from=192&opening';
import { beats as clairBeats } from '@/content/pieces/clair.mid';
import clairOpening from '@/content/pieces/clair.mid?from=0&split=70&rest=0.5&opening';
import etude from '@/content/pieces/etude.mid';
import pavane from '@/content/pieces/pavane.mid';
import prototype from './prototype-score.json';

describe('MIDI conversion', () => {
  it.each([
    ['cyzy', cyzy, prototype.cy],
    ['etude', etude, prototype.et],
    ['pavane', pavane, prototype.pv],
  ])('%s.mid converts to exactly the notes the prototype played', (_, converted, expected) => {
    expect(converted).toEqual(expected);
  });

  it('marks where each beat begins: 彩云追月 has 275 beats with notes, the first of two notes, then five each', () => {
    expect(cyzyBeats.length).toBe(275);
    expect(cyzyBeats.slice(0, 5)).toEqual([0, 2, 7, 12, 17]);
  });

  it("writes out the right hand's first bars: 彩云追月's theme begins E F♯ A B, in bars of four beats", () => {
    expect(cyzyOpening.line).toEqual([64, 66, 69, 71]);
    expect(cyzyOpening.beats).toBe(4);
    expect(cyzyOpening.bars).toHaveLength(8);
    // The first bar: a dotted crotchet E, then F♯ A B C♯ E in quavers.
    expect(cyzyOpening.bars[0]?.chords.map(([at]) => at)).toEqual([0, 0.375, 0.5, 0.625, 0.75, 0.875]);
    expect(cyzyOpening.bars[0]?.chords.map((chord) => chord[2])).toEqual([64, 66, 69, 71, 73, 76]);
    expect(cyzyOpening.bars[0]?.chords.map((chord) => chord[1])).toEqual([1.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  });

  it('counts compound time in dotted crotchets, and bars from the bar line before an opening rest: Clair de lune', () => {
    // 9/8: a bar is four and a half quarter notes, a beat one and a half; the melody begins A♭ F E♭ F.
    expect(clairOpening.beats).toBe(4.5);
    expect(clairOpening.pulse).toBe(1.5);
    expect(clairOpening.line).toEqual([80, 77, 75, 77]);
    // The melody comes in on the third quaver of the first bar, after the rest and the left hand's thirds.
    expect(clairOpening.bars[0]?.chords[0]?.[0]).toBeCloseTo(1 / 4.5, 2);
    // A beat every quarter note would make 263 of them; there are 204.
    expect(clairBeats.length).toBe(204);
  });
});
