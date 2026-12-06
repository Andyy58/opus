// The converter reproduces, number for number, the note data the prototype shipped (prototype-score.json holds the
// prototype's SCORE arrays). The .mid files are imported through the Vite plugin, as the site imports them.
import { describe, expect, it } from 'vitest';
import cyzy, { beats as cyzyBeats } from '@/content/pieces/cyzy.mid';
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
});
