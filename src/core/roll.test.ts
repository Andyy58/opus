// Behaviour of the piano roll's timeline: roles land on the right months, and "now" comes from the real date.
import { describe, expect, it } from 'vitest';
import { month, monthAt, target, timeline, under } from './roll';

const roles = [
  { start: '2024-05', end: '2024-09' },
  { start: '2025-04', end: '2025-11', startNudge: 0.45, endNudge: 0.6 },
  { start: '2026-09' },
] as const;

describe('roll timeline', () => {
  it("places a finished role's note from its first month to its last, nudges included", () => {
    const { notes } = timeline(roles, monthAt(new Date(2026, 11, 5)));

    expect(notes[0]).toMatchObject({ a: 2024 * 12 + 4, b: 2024 * 12 + 8, open: false });
    expect(notes[1]?.a).toBeCloseTo(month('2025-04') + 0.45);
    expect(notes[1]?.b).toBeCloseTo(month('2025-11') + 0.6);
  });

  it('ends the roll at the real date, inside the current role, which the playhead there shows', () => {
    const now = monthAt(new Date(2026, 11, 16));
    const line = timeline(roles, now);
    const current = line.notes[2];

    expect(line.end).toBeCloseTo(month('2026-12') + 0.5, 1);
    expect(current).toMatchObject({ open: true, b: line.end });
    expect(current && current.a < line.end).toBe(true);
    expect(under(line.notes, line.end)).toBe(2);
  });

  it('runs on to the real date after the newest role has ended, empty from there, still showing that role', () => {
    const now = monthAt(new Date(2026, 11, 5));
    const line = timeline(roles.slice(0, 2), now);

    expect(line.end).toBe(now);
    expect(line.notes[1]?.b).toBeCloseTo(month('2025-11') + 0.6);
    expect(line.notes[1]).toMatchObject({ open: false });
    expect(under(line.notes, line.end)).toBe(1);
  });

  it('brings a chosen role to its end, where it is still the role showing (the current one: to now)', () => {
    const line = timeline(roles, monthAt(new Date(2026, 11, 5)));

    line.notes.forEach((note, i) => expect(under(line.notes, target(note))).toBe(i));
    const current = line.notes[2];
    expect(current && target(current)).toBe(line.end);
  });
});
