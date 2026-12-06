// Behaviour of the shared-state primitive every feature relies on.
import { describe, expect, it } from 'vitest';
import { signal } from './signal';

describe('signal', () => {
  it('tells subscribers of changes, not of equal sets, and not after they unsubscribe', () => {
    const s = signal(1);
    const seen: Array<[number, number]> = [];
    const unsubscribe = s.subscribe((value, previous) => seen.push([value, previous]));

    s.set(2);
    s.set(2);
    unsubscribe();
    s.set(3);

    expect(seen).toEqual([[2, 1]]);
    expect(s.get()).toBe(3);
  });
});
