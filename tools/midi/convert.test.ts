// The converter reproduces, number for number, the note data the prototype shipped (prototype-score.json holds the
// prototype's SCORE arrays). The .mid files are imported through the Vite plugin, as the site imports them.
import { describe, expect, it } from 'vitest';
import cyzy from '@/content/pieces/cyzy.mid';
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
});
