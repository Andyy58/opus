// The roll pinned under the header (docs/design.md § Sections, "Experience"). It stands in a sticky slot whose
// height never changes; as the page scrolls past the point where it pins, the roll's rows go up under its band of
// months until one is left with every role on it (--k, 0 → 1, over exactly the distance the rows give up), so the
// role below stays against its bottom edge the whole way, and the single row stays pinned until the section has
// gone. The stylesheet moves the rows (components/experience/Roll.astro); this only writes --k, and --cut on the
// roles: the roll has no ground of its own, so what has passed its bottom edge is cut off there. Choosing a role
// also brings its card up to the roll. The scroll listener only records; the frame reads and writes.
import { onFrame } from '@/platform/frame';
import { reducedMotion } from '@/stage';

/** Where to bring the page when a role is chosen: `into` the stretch where the card sits under the roll, or only
 * `up` to its end when the reader is deeper (in a card that has just changed under them). */
export type Bring = 'into' | 'up';

export class Pin {
  /** Header height (where the roll pins) and the distance it takes to close the rows up, px. */
  private pin = 0;
  private span = 0;
  /** The --k last written; -1 before the first. */
  private k = -1;
  /** The --cut last written, px. */
  private cut = -1;
  private want: Bring | null = null;
  private stop: (() => void) | null = null;

  constructor(
    /** A zero-height marker just before the slot, standing where the slot would be unpinned. */
    private readonly at: HTMLElement,
    private readonly roll: HTMLElement,
    /** The roles below the roll. */
    private readonly detail: HTMLElement,
    private readonly section: HTMLElement,
  ) {
    addEventListener('scroll', () => this.wake(), { passive: true });
  }

  /** Read the pin point and the rows' height from the stylesheet (on load and resize). */
  measure(): void {
    const css = getComputedStyle(this.roll);
    const px = (name: string): number => Number.parseFloat(css.getPropertyValue(name)) || 0;
    this.pin = px('--pin');
    this.span = (px('--rows') - 1) * px('--rowh');
    this.k = -1;
    this.cut = -1;
    this.wake();
  }

  /** Bring the page so the role's card starts right under the roll (see Bring). */
  bring(how: Bring): void {
    if (this.want !== 'into') this.want = how;
    this.wake();
  }

  private wake(): void {
    this.stop ??= onFrame(() => this.frame(), this.section);
  }

  private frame(): void {
    this.stop?.();
    this.stop = null;
    // How far the page is past the point where the roll pins: 0 as it pins, `span` once it is one row.
    const d = this.pin - this.at.getBoundingClientRect().top;
    const k = this.span > 0 ? Math.max(0, Math.min(1, d / this.span)) : 0;
    if (Math.abs(k - this.k) > 1e-4) {
      this.k = k;
      this.roll.style.setProperty('--k', k.toFixed(4));
    }
    // Past the single row, the roles go on up behind the roll: that much of them is cut off.
    const cut = Math.max(0, Math.round(d - this.span));
    if (cut !== this.cut) {
      this.cut = cut;
      if (cut > 0) this.detail.style.setProperty('--cut', `${cut}px`);
      else this.detail.style.removeProperty('--cut');
      this.detail.classList.toggle('under', cut > 0);
    }
    const want = this.want;
    this.want = null;
    if (!want) return;
    const to = want === 'into' ? Math.max(0, Math.min(this.span, d)) : Math.min(this.span, d);
    if (Math.abs(to - d) < 1) return;
    scrollTo({ top: scrollY + to - d, behavior: reducedMotion.get() ? 'instant' : 'smooth' });
  }
}
