// Colour accounting ("bloom", docs/design.md § Colour). Pure: time, scroll and notes are passed in by the stage.
//
// Two values from 0 to 1: `goal`, what has been earned, and `shown`, what the page displays. Earning moves the goal;
// `step` pays the difference out at no more than RATE per second, so a jump to the foot of the page or a burst of fast
// notes never flashes the page into colour.
//
// Earning:
// · a played note adds NOTE; a "free" note (one the scroll played) adds nothing, because the scroll already paid;
// · scrolling, up or down, adds for time spent moving and for distance covered (prototype numbers below);
// · position sets a floor: having reached a fraction f of the way down, scrolling has given at least FLOOR × f.

/** The most colour paid out per second. */
export const RATE = 0.15;
/** What one played note earns. */
export const NOTE = 0.01;
/** What reaching the bottom of the page is worth, however one got there. */
export const FLOOR = 0.7;
/** Pages shorter than this (px of scrollable distance) earn nothing by scrolling. */
const MIN_SPAN = 200;

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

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
  /** Advance the payout by `dt` seconds. Returns the shown value. */
  step(dt: number): number;
  /** Jump straight to `n`, earned and shown at once, and start the scroll accounting over from there. */
  set(n: number): void;
}

export function createBloom(): Bloom {
  let goal = 0;
  let shown = 0;
  // How far down the page has been (0–1), and how much scrolling has given so far: together they make the floor.
  let far = 0;
  let given = 0;

  const earn = (d: number): void => {
    if (goal < 1) goal = clamp01(goal + d);
  };

  return {
    get goal() {
      return goal;
    },
    get shown() {
      return shown;
    },
    note(free) {
      if (!free) earn(NOTE);
    },
    scroll({ distance, gap, position, span }) {
      if (span < MIN_SPAN || !(distance > 0)) return;
      // After a pause the first movement counts as a single frame, and no reading counts for more than 0.12 s.
      const dt = gap > 0.4 ? 0.016 : Math.min(Math.max(gap, 0), 0.12);
      // 2% per second in motion, plus 36% per page length covered (counted up to 0.3 lengths per second).
      let add = dt * 0.02 + Math.min(distance / span, dt * 0.3) * 0.36;
      far = Math.max(far, clamp01(position / span));
      if (given + add < far * FLOOR) add = far * FLOOR - given;
      given += add;
      earn(add);
    },
    step(dt) {
      shown = goal <= shown ? goal : Math.min(goal, shown + RATE * Math.max(0, dt));
      return shown;
    },
    set(n) {
      // Start the accounting over from here: the floor is measured again from the next scroll.
      goal = shown = given = clamp01(n);
      far = 0;
    },
  };
}
