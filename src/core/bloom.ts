// Colour accounting ("bloom", docs/design.md § Colour). Keep earned and paid amounts on the same
// linear scale so a single jump and many small steps have the same curve at every frame rate.
// The first 32 points earn a fading bonus of another 32. After that, one point earns one point.
const BONUS = 0.32;
const FULL = 1 - BONUS;
const RATE = 0.15;
const NOTE = 0.01;
const READING = 0.01;
/** Pages shorter than this (px of scrollable distance) earn nothing by scrolling. */
const MIN_SPAN = 200;

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

/** The slope falls from 3 to 1 by 64% colour, then stays at 1 through the end. */
function colour(n: number): number {
  if (n >= FULL) return 1;
  return n < BONUS ? n * (3 - n / BONUS) : n + BONUS;
}

/** Inverse of colour for a direct set, where the caller gives the displayed value. */
function amount(value: number): number {
  if (value >= 2 * BONUS) return value - BONUS;
  return (BONUS / 2) * (3 - Math.sqrt(9 - (4 * value) / BONUS));
}

/** One reading of the scroll, taken in a frame in which the page moved. */
export interface ScrollInput {
  /** Pixels moved since the previous reading, in either direction. */
  distance: number;
  /** Seconds since the previous reading in which the page moved. */
  gap: number;
  /** Scroll position, px from the top. */
  position: number;
  /** Scrollable distance: document height minus viewport height. */
  span: number;
}

export interface Bloom {
  readonly goal: number;
  readonly shown: number;
  /** A note sounded; free notes (played by scrolling) earn nothing. */
  note(free: boolean): void;
  scroll(input: ScrollInput): void;
  /** Count `dt` visible seconds and advance the payout. Returns the shown value. */
  step(dt: number): number;
  /** Jump straight to `n`, earned and shown at once, and start the scroll accounting over from there. */
  set(n: number): void;
}

export function createBloom(): Bloom {
  let goal = 0;
  let shown = 0;
  // Only scrolling counts towards the position floor.
  let given = 0;

  const earn = (d: number): void => {
    goal = Math.min(FULL, goal + d);
  };

  return {
    get goal() {
      return colour(goal);
    },
    get shown() {
      return colour(shown);
    },
    note(free) {
      if (!free) earn(NOTE);
    },
    scroll({ distance, gap, position, span }) {
      if (span < MIN_SPAN || !(distance > 0)) return;
      // After a pause the first movement counts as a single frame, and no reading counts for more than 0.12 s.
      const dt = gap > 0.4 ? 0.016 : Math.min(Math.max(gap, 0), 0.12);
      // 2% per second in motion, plus 36% per page length (up to 0.3 lengths per second).
      const motion = dt * 0.02 + Math.min(distance / span, dt * 0.3) * 0.36;
      // Scroll offsets can be fractional even though the document height is rounded.
      const floor = position >= span - 1 ? FULL : FULL * clamp01(position / span);
      const add = Math.max(motion, floor - given);
      given += add;
      earn(add);
    },
    step(dt) {
      const seconds = Math.max(0, dt);
      earn(READING * seconds);
      shown = Math.min(goal, shown + RATE * seconds);
      return colour(shown);
    },
    set(n) {
      // Start the accounting over from here: the floor is measured again from the next scroll.
      goal = shown = given = amount(clamp01(n));
    },
  };
}
