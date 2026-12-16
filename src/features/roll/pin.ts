// The roll pinned under the header (docs/design.md § Sections, "Experience"). The page's own scrolling pins it and
// cuts it off from below as it closes (sections/Experience.astro), so its edge, the bar and the role beneath keep
// together without any script. What is left for this: inside the roll, the rows go up under the band of months until
// one is left with every role on it (--k, 0 → 1, over exactly the distance the rows give up; transforms only, so
// nothing is laid out again), and then the band thins and the last row grows smaller (--c, 0 → 1, over what they
// give up); and, once the roll has closed, --cut on the roles: roll and bar have no ground of their own, so what
// has passed the bar's foot is cut off there. Choosing a role also brings its card up to the bar. The scroll
// listener only records; the frame reads and writes, and sleeps again a moment after the page stops.
import { onFrame } from '@/platform/frame';
import { reducedMotion } from '@/stage';

/** Where to bring the page when a role is chosen: `into` the stretch where the card sits under the roll, or only
 * `up` to its end when the reader is deeper (in a card that has just changed under them). */
export type Bring = 'into' | 'up';

/** Frames without the page moving after which the pin stops looking. */
const IDLE_FRAMES = 12;

export class Pin {
  /** Header height (where the roll pins), the distance the rows take to leave, and the further distance the band
   * and the last row take to close, px. */
  private pin = 0;
  private rows = 0;
  private close = 0;
  /** The --k and --c last written; -1 before the first. */
  private k = -1;
  private c = -1;
  /** The --cut last written, px. */
  private cut = -1;
  private want: Bring | null = null;
  private stop: (() => void) | null = null;
  /** Frames since the page last moved. */
  private still = 0;

  constructor(
    /** What keeps the open roll's place in the page: its top is where the roll stands before it is pinned. */
    private readonly room: HTMLElement,
    private readonly roll: HTMLElement,
    /** The roles below the roll. */
    private readonly detail: HTMLElement,
    private readonly section: HTMLElement,
    private readonly onFold: (k: number) => void,
  ) {
    addEventListener('scroll', () => this.wake(), { passive: true });
  }

  /** Read the pin point and the closing distances from the stylesheet and the layout (on load and resize). */
  measure(): void {
    const css = getComputedStyle(this.roll);
    const px = (name: string): number => Number.parseFloat(css.getPropertyValue(name)) || 0;
    this.pin = px('--pin');
    this.rows = (px('--rows') - 1) * px('--rowh');
    // The whole distance is the room the stylesheet gives the pinned roll to stay put in (--shut): what stands
    // around it is taller than it by exactly that.
    const shut = (this.roll.parentElement?.offsetHeight ?? 0) - this.roll.offsetHeight;
    this.close = Math.max(0, shut - this.rows);
    this.k = this.c = -1;
    this.cut = -1;
    this.wake();
  }

  /** Bring the page so the role's card starts right under the roll (see Bring). */
  bring(how: Bring): void {
    if (this.want !== 'into') this.want = how;
    this.wake();
  }

  private wake(): void {
    this.still = 0;
    this.stop ??= onFrame(() => this.frame(), this.section);
  }

  private frame(): void {
    // Stay awake a few frames after the last move, so a scroll in progress does not start the loop anew each frame.
    if (++this.still > IDLE_FRAMES) {
      this.stop?.();
      this.stop = null;
    }
    // How far the page is past the point where the roll pins: 0 as it pins, `rows` once it is one row, `span`
    // once the band is thin too.
    const d = this.pin - this.room.getBoundingClientRect().top;
    const span = this.rows + this.close;
    const part = (from: number, len: number): number => (len > 0 ? Math.max(0, Math.min(1, (d - from) / len)) : 0);
    const k = part(0, this.rows);
    const c = part(this.rows, this.close);
    if (Math.abs(k - this.k) > 1e-4) {
      this.k = k;
      this.onFold(k);
      this.roll.style.setProperty('--k', k.toFixed(4));
      // A page opened this far down (a reload while reading) shows too little of the roll for features/reveal.
      if (k > 0) this.roll.classList.add('in');
    }
    if (Math.abs(c - this.c) > 1e-4) {
      this.c = c;
      this.roll.style.setProperty('--c', c.toFixed(4));
    }
    // Past the closed roll, the roles go on up behind it: that much of them is cut off.
    const cut = Math.max(0, Math.round(d - span));
    if (cut !== this.cut) {
      this.cut = cut;
      if (cut > 0) this.detail.style.setProperty('--cut', `${cut}px`);
      else this.detail.style.removeProperty('--cut');
      this.detail.classList.toggle('under', cut > 0);
    }
    const want = this.want;
    this.want = null;
    if (!want) return;
    const to = want === 'into' ? Math.max(0, Math.min(span, d)) : Math.min(span, d);
    if (Math.abs(to - d) < 1) return;
    scrollTo({ top: scrollY + to - d, behavior: reducedMotion.get() ? 'instant' : 'smooth' });
  }
}
