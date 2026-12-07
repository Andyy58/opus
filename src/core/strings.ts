// String physics: a row of points under tension, with damping and loss, that can be plucked, pulled or pushed and
// steps itself forward. Pure; drawing is the stage's job (stage/strings.ts). Used by the hero staff, the works
// rows and the keyboard's edge. The numbers are the prototype's.

export class Str {
  readonly n: number;
  /** Displacement of each point, px. */
  readonly y: Float32Array;
  /** Velocity of each point, px per step. */
  readonly v: Float32Array;
  /** Mean absolute motion after the last step; below ~0.004 the string is at rest. */
  energy = 0;
  /** Points from `heldFrom` up to and including `nut` are held fast; the string is free on both sides of them
   * (with `heldFrom` 0, it is held from its start). */
  heldFrom = 0;
  nut = 0;

  /**
   * @param n     number of points
   * @param damp  velocity kept per sub-step (closer to 1 rings longer)
   * @param k     tension (higher is stiffer: waves cross faster)
   * @param loss  how quickly sharp corners die away, as on a real string
   */
  constructor(
    n = 140,
    readonly damp = 0.9925,
    readonly k = 0.3,
    readonly loss = 0,
  ) {
    this.n = n;
    this.y = new Float32Array(n);
    this.v = new Float32Array(n);
  }

  /** Strike at `pos` (0–1 along the string): a bump of velocity `amp` and half-width `width` points. */
  pluck(pos: number, amp: number, width = 5): void {
    const c = pos * (this.n - 1);
    for (let i = 1; i < this.n - 1; i++) {
      const d = (i - c) / width;
      this.v[i] = this.v[i]! + amp * Math.exp(-d * d);
    }
    this.energy = 1;
  }

  /** Draw the string aside and let it go from rest: a peak at point `peak`, sloping over `rise` and `fall` points. */
  pull(peak: number, amp: number, rise: number, fall: number): void {
    for (let i = this.nut + 1; i < this.n - 1; i++) {
      const d = i - peak;
      const u = d < 0 ? Math.max(0, 1 + d / rise) : Math.max(0, 1 - d / fall);
      this.y[i] = this.y[i]! + amp * u * u;
    }
    this.energy = 1;
  }

  /** A pulse that travels one way, to the right: a displacement plus the velocity that carries it. */
  push(pos: number, amp: number, width = 8): void {
    const c0 = pos * (this.n - 1);
    const c = Math.sqrt(this.k);
    for (let i = 1; i < this.n - 1; i++) {
      const d = (i - c0) / width;
      const g = amp * Math.exp(-d * d);
      this.y[i] = this.y[i]! + g;
      this.v[i] = this.v[i]! + ((c * 2 * d) / width) * g;
    }
    this.energy = 1;
  }

  /** One frame: three sub-steps of the wave equation. */
  step(): void {
    const { y, v, n, damp, k, loss } = this;
    // The held stretch is [hi, lo): at rest, and an end to the free string on either side.
    const lo = Math.min(n - 2, this.nut) + 1;
    const hi = Math.max(1, Math.min(this.heldFrom, lo));
    let e = 0;
    for (let i = hi; i < lo; i++) y[i] = v[i] = 0;
    for (let s = 0; s < 3; s++) {
      for (let i = 1; i < n - 1; i++) {
        if (i === hi) i = lo;
        if (i >= n - 1) break;
        const yi = y[i]!;
        const vi = v[i]!;
        v[i] = vi + k * (y[i - 1]! + y[i + 1]! - 2 * yi) - 0.0015 * yi + loss * (v[i - 1]! + v[i + 1]! - 2 * vi);
      }
      for (let i = 1; i < n - 1; i++) {
        if (i === hi) i = lo;
        if (i >= n - 1) break;
        const vi = v[i]! * damp;
        v[i] = vi;
        y[i] = y[i]! + vi;
        e += Math.abs(vi) + Math.abs(y[i]!);
      }
    }
    this.energy = e / n;
  }

  /**
   * Keep the string inside its row: if any point swings further than `limit` px from rest, scale the whole string
   * back so the peak sits at the limit (docs/design.md § Motion: a vibrating line never leaves its row).
   */
  contain(limit: number): void {
    const { y, v } = this;
    let peak = 0;
    for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]!));
    if (peak <= limit) return;
    const f = Math.max(0, limit) / peak;
    for (let i = 0; i < y.length; i++) {
      y[i] = y[i]! * f;
      v[i] = v[i]! * f;
    }
  }

  /** Displacement at `pos` (0–1 along the string), interpolated. */
  at(pos: number): number {
    const f = Math.max(0, Math.min(1, pos)) * (this.n - 1);
    const i = f | 0;
    const t = f - i;
    return this.y[i]! * (1 - t) + this.y[Math.min(this.n - 1, i + 1)]! * t;
  }
}
