// Drawing the hero staff: five lines (strings), the treble clef, the current piece's key and time signatures and
// tempo marking, and the four section noteheads (the piece's first four notes) with their labels. Signs swing with the staff as a whole; every
// colour is a token (ink, and the highlight that turns from grey to rose as the page blooms).
import type { Str } from '@/core/strings';
import { ledgers, lineOf, type StaffLayout } from '@/core/staff';
import type { Key } from '@/content/i18n';
import { t } from '@/platform/i18n';
import { token } from '@/platform/theme';
import { css, drawString, mix, rgbOf } from '@/stage';

export const LABELS: readonly Key[] = ['movements.experience', 'movements.works', 'movements.notes', 'movements.coda'];
const SHORT: readonly Key[] = [
  'movementsShort.experience',
  'movementsShort.works',
  'movementsShort.notes',
  'movementsShort.coda',
];

const CLEF = '\u{1D11E}';
const SHARP = '♯';
const FLAT = '♭';

type Face = (px: number) => string;
const MUSIC: Face = (px) => `${px}px "Noto Music", "Apple Symbols", "Segoe UI Symbol", "Bravura", serif`;
const SIGN: Face = (px) => `600 ${px}px ${token('--serif')}`;

export interface StaffScene {
  layout: StaffLayout;
  strings: readonly Str[];
  /** Where each section notehead sits, in half-lines down from the top line: the piece's first four notes. */
  steps: readonly number[];
  /** How far each notehead has taken its highlight, 0–1 (easeGlow). */
  glow: readonly number[];
  bloom: number;
  tempo: string;
  meter: readonly [number, number];
}

/** The label drawn under notehead `i` at this width. */
export function label(i: number, narrow: boolean): string {
  const key = (narrow ? SHORT : LABELS)[i];
  return key ? t(key) : '';
}

/** The CSS font of the labels: the same whether or not the note is pointed at, so the word never jumps. */
export function labelFont(size: number): string {
  return `500 ${size}px ${token('--serif')}`;
}

/** Seconds a notehead takes to gain or lose its highlight. */
const GLOW_S = 0.28;

/**
 * Move each notehead's highlight a frame towards where it should be (all of it on `hot`, none elsewhere).
 * Returns whether anything changed, so the caller knows to draw.
 */
export function easeGlow(glow: number[], hot: number, dt: number): boolean {
  let changed = false;
  for (let i = 0; i < glow.length; i++) {
    const from = glow[i] ?? 0;
    const to = i === hot ? 1 : 0;
    if (from === to) continue;
    const step = dt / GLOW_S;
    glow[i] = to > from ? Math.min(to, from + step) : Math.max(to, from - step);
    changed = true;
  }
  return changed;
}

/** Ink metrics of signs, measured once per glyph and face; fonts arriving late invalidate them. */
const inks = new Map<string, { a: number; d: number }>();
export function forgetInks(): void {
  inks.clear();
}

/** Set a sign by its ink rather than its font's metrics: `h` is how tall the ink is, `y` where its top goes. */
function sign(ctx: CanvasRenderingContext2D, ch: string, face: Face, x: number, y: number, h: number): void {
  const id = ch + face(1);
  let m = inks.get(id);
  if (!m) {
    ctx.font = face(100);
    const r = ctx.measureText(ch);
    m = { a: r.actualBoundingBoxAscent, d: r.actualBoundingBoxDescent };
    inks.set(id, m);
  }
  const k = h / Math.max(1, m.a + m.d);
  ctx.font = face(100 * k);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(ch, x, y + m.a * k);
}

export function drawStaff(ctx: CanvasRenderingContext2D, scene: StaffScene): void {
  const { layout: l, strings } = scene;
  const { s, y0, width: w } = l;
  const ink = token('--ink');
  const hi = mix(rgbOf('--mute'), rgbOf('--bloom-hi'), Math.min(1, scene.bloom * 1.3));
  // The clef, key and time signature sway together with the staff as a whole.
  const sway = (x: number): number => (strings.reduce((a, str) => a + str.at(x / w), 0) / 5) * 0.7;

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.85;
  strings.forEach((str, i) => drawString(ctx, str, 0, w, y0 + i * s));
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;

  // An engraved G clef is 7 spaces tall, from 1.4 above the top line, which puts its curl on the G line.
  ctx.textAlign = 'left';
  sign(ctx, CLEF, MUSIC, l.cx, y0 - s * 1.39 + sway(l.cx), s * 7.02);
  ctx.textAlign = 'center';
  l.key.steps.forEach((st, i) => {
    const x = l.key.x[i] ?? 0;
    const top = l.key.flat ? y0 + (st * s) / 2 - s * 1.55 : y0 + (st * s) / 2 - s * 1.15;
    sign(ctx, l.key.flat ? FLAT : SHARP, MUSIC, x, top + sway(x), l.key.flat ? s * 2.1 : s * 2.3);
  });
  // Each figure of the time signature fills its half of the staff.
  sign(ctx, String(scene.meter[0]), SIGN, l.sigX, y0 + s * 0.07 + sway(l.sigX), s * 1.86);
  sign(ctx, String(scene.meter[1]), SIGN, l.sigX, y0 + s * 2.07 + sway(l.sigX), s * 1.86);
  ctx.textAlign = 'left';
  ctx.font = `italic 600 ${l.tempoSize}px ${token('--serif')}`;
  ctx.fillText(scene.tempo, l.cx, l.tempoY);

  scene.steps.forEach((step, i) => {
    const x = l.noteX[i] ?? 0;
    const y = y0 + (step * s) / 2 + (strings[lineOf(step)]?.at(x / w) ?? 0);
    // Pointed at, a note and its word take the highlight colour, eased in and out; nothing changes size or face.
    const g = scene.glow[i] ?? 0;
    const colour = css(mix(rgbOf('--ink'), hi, g * g * (3 - 2 * g)));
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    // A note outside the staff stands on its ledger lines.
    ctx.beginPath();
    for (const l of ledgers(step)) {
      const ly = y + ((l - step) * s) / 2;
      ctx.moveTo(x - s * 1.15, ly);
      ctx.lineTo(x + s * 1.15, ly);
    }
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.36);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.66, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (step > 4) {
      ctx.moveTo(x + s * 0.6, y - s * 0.12);
      ctx.lineTo(x + s * 0.6, y - s * 3.5);
    } else {
      ctx.moveTo(x - s * 0.6, y + s * 0.12);
      ctx.lineTo(x - s * 0.6, y + s * 3.5);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = labelFont(l.labelSize);
    ctx.fillText(label(i, l.narrow), x, l.labelY);
  });
}
