// The room the roles take follows the one showing (docs/design.md § Sections, "Experience"). At rest the stylesheet
// does it: only the role showing has a place in the layout, so the section is as tall as it is, points open and all.
// What is left for this is the change from one role to another: the old height is held, then glides to the new one.
// A taller role gets its room at once. A shorter one gives room back only when the page has stopped, because choosing
// it from its neighbour's foot also scrolls up to its start, and the section's end must not overtake the reader.
import { onFrame } from '@/platform/frame';
import { reducedMotion } from '@/stage';

const GLIDE_S = 0.6;
/** Frames the page must hold still before room is given back. */
const STILL_FRAMES = 6;

const ease = (k: number): number => 1 - (1 - k) ** 3;

export class Fit {
  /** The height the glide started from, px. */
  private from = 0;
  /** Seconds into the glide. */
  private at = 0;
  private still = 0;
  private lastY = 0;
  private stop: (() => void) | null = null;

  constructor(
    /** What the roles share. */
    private readonly box: HTMLElement,
    private readonly section: HTMLElement,
  ) {}

  /** Show `next` in place of the role showing: `swap` does the showing. */
  change(next: HTMLElement, swap: () => void): void {
    this.from = this.box.offsetHeight;
    this.write(this.from);
    swap();
    this.at = this.still = 0;
    this.lastY = scrollY;
    this.stop?.();
    this.stop = onFrame((dt) => this.frame(dt, next), this.section);
  }

  private frame(dt: number, role: HTMLElement): void {
    // Read afresh each time: a point may be opened or closed on the way.
    const to = role.offsetHeight;
    if (this.at === 0 && to < this.from) {
      this.still = scrollY === this.lastY ? this.still + 1 : 0;
      this.lastY = scrollY;
      if (this.still < STILL_FRAMES) return;
    }
    this.at += dt;
    const k = reducedMotion.get() ? 1 : Math.min(1, this.at / GLIDE_S);
    if (k < 1) return this.write(this.from + (to - this.from) * ease(k));
    this.box.style.removeProperty('height');
    this.box.classList.remove('gliding');
    this.stop?.();
    this.stop = null;
  }

  private write(height: number): void {
    this.box.style.height = `${height.toFixed(1)}px`;
    this.box.classList.add('gliding');
  }
}
