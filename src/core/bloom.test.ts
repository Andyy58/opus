// Behaviour of the colour accounting (docs/design.md § Colour).
import { describe, expect, it } from 'vitest';
import { createBloom, type Bloom } from './bloom';

const SPAN = 5000;
const FRAME = 1 / 60;

/** Scroll from `from` to `to` px at `speed` px per second, one reading per frame, paying out as it goes. */
function scrollTo(b: Bloom, from: number, to: number, speed: number): void {
  const dir = Math.sign(to - from);
  for (let y = from; y !== to;) {
    const next = dir > 0 ? Math.min(to, y + speed * FRAME) : Math.max(to, y - speed * FRAME);
    b.scroll({ distance: Math.abs(next - y), gap: FRAME, position: next, span: SPAN });
    b.step(FRAME);
    y = next;
  }
}

function settle(b: Bloom): void {
  for (let i = 0; i < 60 * 30; i++) b.step(FRAME);
}

describe('bloom', () => {
  it('brings colour in quickly, then finishes at the original 15 points a second', () => {
    const b = createBloom();
    b.scroll({ distance: SPAN, gap: FRAME, position: SPAN, span: SPAN });
    for (let i = 0; i < 60; i++) b.step(FRAME);
    expect(b.shown).toBeGreaterThan(0.35);
    const atThree = b.step(2);
    expect(atThree).toBeGreaterThan(0.7);
    expect(b.step(1) - atThree).toBeCloseTo(0.15);
    expect(b.step(1)).toBe(1);
  });

  it('shows about two thirds colour after a short scroll to Works on phone and desktop', () => {
    for (const fraction of [0.42, 0.49]) {
      const b = createBloom();
      scrollTo(b, 0, SPAN * fraction, 3000);
      b.step(2);
      expect(b.shown).toBeGreaterThanOrEqual(0.6);
      expect(b.shown).toBeLessThanOrEqual(0.7);
    }
  });

  it('earns full colour even when the scroll ends a fraction of a pixel short', () => {
    const b = createBloom();
    b.scroll({ distance: SPAN - 0.5, gap: FRAME, position: SPAN - 0.5, span: SPAN });
    expect(b.goal).toBe(1);
  });

  it('adds colour while reading, settling to a point per visible second', () => {
    const b = createBloom();
    expect(b.step(3)).toBeGreaterThan(0.08);
    b.set(0.75);
    expect(b.step(1)).toBeCloseTo(0.76);
  });

  it('adds as much for scrolling up as for scrolling down', () => {
    const down = createBloom();
    const up = createBloom();
    // Both have been past the test stretch, so the floor is met and only movement and time count.
    for (const b of [down, up]) {
      scrollTo(b, 0, 3000, 100000);
      scrollTo(b, 3000, 2000, 100000);
    }
    const before = down.goal;
    scrollTo(down, 2000, 3000, 600);
    scrollTo(up, 2000, 1000, 600);
    expect(up.goal - before).toBeCloseTo(0.2 * 0.36 + (100 / 60) * 0.03, 6);
    expect(up.goal - before).toBeCloseTo(down.goal - before, 6);
  });

  it('gives early notes a boost and counts scroll notes only through scrolling', () => {
    const b = createBloom();
    b.note(true);
    expect(b.goal).toBe(0);
    b.note(false);
    expect(b.goal).toBeGreaterThan(0.025);
    b.set(0.8);
    b.note(false);
    expect(b.goal).toBeCloseTo(0.81);
  });

  it('never exceeds 1', () => {
    const b = createBloom();
    for (let i = 0; i < 300; i++) b.note(false);
    scrollTo(b, 0, SPAN, 3000);
    scrollTo(b, SPAN, 0, 3000);
    settle(b);
    expect(b.goal).toBe(1);
    expect(b.shown).toBe(1);
  });
});
