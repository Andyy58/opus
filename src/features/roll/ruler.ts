// The roll's layout across: the month ruler and row lines (decorative, drawn here), and where each note and the
// playhead stand. Everything is placed with transforms; widths change only when the roll is laid out again (on
// resize). Heights are the stylesheet's: a note and a row line are only told their row (--row, --r), and the CSS
// takes the rows up as the page scrolls (--k, features/roll/pin.ts). Month names come from Intl for the current
// language and are re-labelled in place when it changes.
import { geometry, ticks, type Geometry, type Timeline } from '@/core/roll';
import { monthName, type YearMonth } from '@/content/i18n';
import { lang } from '@/platform/i18n';

export interface Layout extends Geometry {
  /** Furthest the roll scrolls: the playhead at the newest role's end. */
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

/** Writes the month names (the first month shown each year is written as its year, which needs no translating). */
export function relabel(labels: readonly Label[]): void {
  for (const { el, spec } of labels) el.textContent = monthName(lang.get(), spec);
}

/**
 * Lay the roll out for its current width: rule the rows, draw the ticks, size the track, place the notes (in rows,
 * `rows[i]` for note i) and the playhead. Returns the geometry and a function that re-labels the months.
 */
export function layout(
  parts: {
    roll: HTMLElement;
    gutter: HTMLElement;
    track: HTMLElement;
    ticks: HTMLElement;
    playhead: HTMLElement;
    notes: HTMLElement[];
  },
  line: Timeline,
  rows: readonly number[],
  rowCount: number,
): { layout: Layout; relabel: () => void } {
  const width = parts.roll.clientWidth;
  const geo = geometry(width, parts.gutter.offsetWidth);
  const x = (t: number): number => geo.head + (t - line.start) * geo.ppm;
  const max = (line.end - line.start) * geo.ppm;

  const frag = document.createDocumentFragment();
  // The row lines stand in one sheet, which is what goes up as the roll closes, inside the window that cuts it off.
  const rules = div('rows');
  const sheet = div('sheet');
  for (let r = 1; r < rowCount; r++) {
    const rule = div('rowline');
    rule.style.setProperty('--r', String(r));
    sheet.append(rule);
  }
  rules.append(sheet);
  frag.append(div('ruler'), rules);
  const labels: Label[] = [];
  for (const tick of ticks(line, geo.head / geo.ppm, (width - geo.head) / geo.ppm)) {
    const el = div(tick.year ? 'yr' : 'mo');
    if (tick.jump) el.classList.add('jump');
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
    el.style.setProperty('--row', String(rows[i] ?? 0));
  });

  return { layout: { ...geo, max, x }, relabel: () => relabel(labels) };
}
