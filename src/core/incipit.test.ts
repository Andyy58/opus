import { describe, expect, it } from 'vitest';
import { incipit } from './incipit';

describe('incipit', () => {
  it('gives a title the same eight notes every time, ending on a half note', () => {
    const a = incipit('Real-Time ASL Translator');
    expect(a).toHaveLength(8);
    expect(incipit('Real-Time ASL Translator')).toEqual(a);
    expect(a.map((n) => n.half)).toEqual([false, false, false, false, false, false, false, true]);
  });

  it('gives different titles different notes', () => {
    const titles = ['Real-Time ASL Translator', 'Rolefill', 'Portfolio website', 'SiGnL', 'snakeAI', 'TkChess'];
    const contours = new Set(
      titles.map((t) =>
        incipit(t)
          .map((n) => n.step)
          .join(','),
      ),
    );
    expect(contours.size).toBe(titles.length);
  });
});
