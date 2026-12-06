// Colour helpers for canvas layers: tokens arrive as CSS text (hex or functional notation), canvases need to
// mix them by how much colour the page has. Every colour still comes from styles/tokens.css through token().
import { token } from '@/platform/theme';

export type RGB = readonly [number, number, number];

const parsed = new Map<string, RGB>();
const FALLBACK: RGB = [128, 128, 128];

function parse(text: string): RGB {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(text)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as unknown as RGB;
  }
  const nums = /\(([^)]*)\)/
    .exec(text)?.[1]
    ?.split(/[\s,/]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map(Number);
  return nums && nums.length === 3 && nums.every(Number.isFinite) ? (nums as unknown as RGB) : FALLBACK;
}

/** The channels of a colour token, e.g. rgbOf('--ink'). Follows theme changes (token() re-reads them). */
export function rgbOf(name: `--${string}`): RGB {
  const text = token(name);
  let rgb = parsed.get(text);
  if (!rgb) {
    rgb = parse(text);
    parsed.set(text, rgb);
  }
  return rgb;
}

/** `a` moved towards `b` by `t` (0–1). */
export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** A canvas fill or stroke style from channels that came from tokens, with alpha 0–1. */
export function css(c: RGB, alpha = 1): string {
  const [r, g, b] = c.map(Math.round);
  return `rgb(${r} ${g} ${b} / ${alpha.toFixed(3)})`; // color-ok: channels read from tokens through rgbOf()
}
