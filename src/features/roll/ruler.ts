// The roll's layout: the month ruler and row lines (decorative, drawn here), and where each note and the playhead
// stand. Everything is placed with transforms; widths change only when the roll is laid out again (on resize).
// Month names come from Intl for the current language and are re-labelled in place when it changes.
import { geometry, ticks, type Geometry, type Timeline } from '@/core/roll';
import { monthName, type YearMonth } from '@/content/i18n';
import { lang } from '@/platform/i18n';

/** Height of the ruler band above the first row, px. */
export const RULER = 30;
/** Height of a note, px. */
const NOTE = 32;

export interface Layout extends Geometry {
  /** Visible width of the roll, px. */
  readonly width: number;
  /** Furthest the roll scrolls: the playhead at "now". */
  readonly max: number;
  /** Track x of month `t`. */
  x(t: number): number;
}

interface Label {
  readonly el: HTMLElement;
  readonly spec: YearMonth;
}

const div = (cls: string): HTMLElement => {
  const el = document.createElement('div');
  el.className = cls;
  return el;
};

/** Writes the month names (January is written as its year, which needs no translating). */
export function relabel(labels: readonly Label[]): void {
  for (const { el, spec } of labels) el.textContent = monthName(lang.get(), spec);
}

/**
 * Lay the roll out for its current size: rule the rows, draw the ticks, size the track, place the notes (in rows,
 * `rows[i]` for note i) and the playhead. Returns the geometry and a function that re-labels the months.
 */
export function layout(
  parts: { roll: HTMLElement; track: HTMLElement; ticks: HTMLElement; playhead: HTMLElement; notes: HTMLElement[] },
  line: Timeline,
  rows: readonly number[],
  rowCount: number,
): { layout: Layout; relabel: () => void } {
  const width = parts.roll.clientWidth;
  const height = parts.roll.clientHeight;
  const geo = geometry(width);
  const x = (t: number): number => geo.head + (t - line.start) * geo.ppm;
  const max = (line.end - line.start) * geo.ppm;
  const rowH = (height - RULER) / rowCount;

  const frag = document.createDocumentFragment();
  frag.append(div('ruler'));
  for (let r = 1; r < rowCount; r++) {
    const rule = div('rowline');
    rule.style.transform = `translateY(${RULER + r * rowH}px)`;
    frag.append(rule);
  }
  const labels: Label[] = [];
  for (const tick of ticks(line.start - geo.head / geo.ppm, line.end + (width - geo.head) / geo.ppm)) {
    const el = div(tick.year ? 'yr' : 'mo');
    el.style.transform = `translateX(${x(tick.t)}px)`;
    const label = document.createElement('span');
    if (tick.year) {
      label.textContent = tick.spec.slice(0, 4);
    } else {
      label.className = 'mono';
      labels.push({ el: label, spec: tick.spec });
    }
    el.append(label);
    frag.append(el);
  }
  parts.ticks.replaceChildren(frag);
  relabel(labels);

  parts.track.style.width = `${Math.ceil(max + width)}px`;
  parts.playhead.style.transform = `translateX(${geo.head}px)`;
  line.notes.forEach((note, i) => {
    const el = parts.notes[i];
    if (!el) return;
    el.style.width = `${(note.b - note.a) * geo.ppm}px`;
    el.style.setProperty('--x', `${x(note.a)}px`);
    el.style.setProperty('--y', `${RULER + (rows[i] ?? 0) * rowH + (rowH - NOTE) / 2}px`);
  });

  return { layout: { ...geo, width, max, x }, relabel: () => relabel(labels) };
}
