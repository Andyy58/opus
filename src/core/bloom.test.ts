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
  it('pays colour out at no more than 15% per second, however much is earned at once', () => {
    const b = createBloom();
    b.scroll({ distance: SPAN, gap: FRAME, position: SPAN, span: SPAN });
    for (let i = 0; i < 60; i++) b.step(FRAME);
    expect(b.goal).toBeGreaterThanOrEqual(0.7);
    expect(b.shown).toBeLessThanOrEqual(0.15 + 1e-9);
  });

  it('gives at least 70% at the bottom of the page, by a jump or by a slow scroll', () => {
    const jumped = createBloom();
    jumped.scroll({ distance: SPAN, gap: 5, position: SPAN, span: SPAN });
    const scrolled = createBloom();
    scrollTo(scrolled, 0, SPAN, 400);
    for (const b of [jumped, scrolled]) {
      settle(b);
      expect(b.shown).toBeGreaterThanOrEqual(0.7);
    }
  });

  it('adds as much for scrolling up as for scrolling down', () => {
    const down = createBloom();
    const up = createBloom();
    // Both have been to the bottom already, so the floor is met and only movement counts.
    for (const b of [down, up]) {
      scrollTo(b, 0, SPAN, 100000);
      scrollTo(b, SPAN, 2000, 100000);
    }
    const before = down.goal;
    scrollTo(down, 2000, 3000, 600);
    scrollTo(up, 2000, 1000, 600);
    expect(up.goal - before).toBeGreaterThan(0);
    expect(up.goal - before).toBeCloseTo(down.goal - before, 6);
  });

  it('adds 1% for a played note and nothing for a note the scroll played', () => {
    const b = createBloom();
    b.note(true);
    expect(b.goal).toBe(0);
    b.note(false);
    expect(b.goal).toBeCloseTo(0.01, 9);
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
