// Behaviour of the piano roll's timeline: roles land on the right months, and "now" comes from the real date.
import { assert, describe, expect, it } from 'vitest';
import { calendarMonth, month, monthAt, target, ticks, timeline, under } from './roll';

const roles = [
  { start: '2024-05', end: '2024-09' },
  { start: '2025-04', end: '2025-11', startNudge: 0.45, endNudge: 0.6 },
  { start: '2026-09' },
] as const;

describe('roll timeline', () => {
  it("places a finished role's note from its first month to its last, nudges included", () => {
    const line = timeline(roles, monthAt(new Date(2026, 11, 5)));
    const { notes } = line;

    expect(notes[0]).toMatchObject({ a: 2024 * 12 + 4, b: 2024 * 12 + 8, open: false });
    const second = notes[1];
    assert(second);
    expect(calendarMonth(line, second.a)).toBeCloseTo(month('2025-04') + 0.45);
    expect(calendarMonth(line, second.b)).toBeCloseTo(month('2025-11') + 0.6);
    expect(second.b - second.a).toBeCloseTo(7.15);
  });

  it('ends the roll at the real date, inside the current role, which the playhead there shows', () => {
    const now = monthAt(new Date(2026, 11, 16));
    const line = timeline(roles, now);
    const current = line.notes[2];

    expect(calendarMonth(line, line.end)).toBeCloseTo(month('2026-12') + 0.5, 1);
    expect(current).toMatchObject({ open: true, b: line.end });
    expect(current && current.a < line.end).toBe(true);
    expect(under(line.notes, line.end)).toBe(2);
  });

  it('skips idle months on the ruler and playhead, marking the new year even when January is skipped', () => {
    const line = timeline(roles, month('2026-12'));
    const [first, second, third] = line.notes;
    assert(first && second && third);
    expect(second.a - first.b).toBeLessThan(1);
    expect(third.a - second.b).toBeLessThan(1);
    const ruler = ticks(line);
    expect(ruler.map((tick) => tick.spec)).not.toContain('2025-01');
    expect(ruler.filter((tick) => tick.year).map((tick) => tick.spec)).toEqual(['2025-04', '2026-09']);
    expect(Math.floor(calendarMonth(line, third.a - 0.01))).toBe(month('2025-11'));
    expect(calendarMonth(line, third.a)).toBe(month('2026-09'));
  });

  it('stops at the last finished role when there is no current role', () => {
    const line = timeline(roles.slice(0, 2), month('2026-12'));

    expect(line.end).toBe(line.notes[1]?.b);
    expect(calendarMonth(line, line.end)).toBeCloseTo(month('2025-11') + 0.6);
    expect(under(line.notes, line.end)).toBe(1);
  });

  it('brings a chosen role to its end, where it is still the role showing (the current one: to now)', () => {
    const line = timeline(roles, monthAt(new Date(2026, 11, 5)));

    line.notes.forEach((note, i) => expect(under(line.notes, target(note))).toBe(i));
    const current = line.notes[2];
    expect(current && target(current)).toBe(line.end);
  });
});
