// The transport's beats and its one shared position (ARCHITECTURE.md § Testing, docs/design.md § Music).
import { describe, expect, it } from 'vitest';
import { toScore } from './score.ts';
import { createTransport, type Output } from './transport.ts';

// Notes (ms → pitch): 0 → 60 · 100 → 62 · 400 → 64 · 410 → 67 · 2000 → 65 · 2050 → 69 · 2500 → 71.
// Beats: [60 62] · [64 67] · [65 69] · [71]. A beat is 400–500 ms long, and empty beats follow the second.
const A = [
  ...[0, 60, 50, 80, 100, 62, 50, 80, 300, 64, 50, 80, 10, 67, 50, 80],
  ...[1590, 65, 50, 80, 50, 69, 50, 80, 450, 71, 50, 80],
];
const A_BEATS = [0, 2, 4, 6];
// Notes: 0 → 72 · 500 → 74 · 1000 → 76, each its own beat.
const B = [0, 72, 50, 80, 500, 74, 50, 80, 500, 76, 50, 80];

function setup() {
  const t = createTransport(
    [
      { id: 'a', tail: 1000 },
      { id: 'b', tail: 1000 },
    ],
    () => 0.5,
  );
  t.load('a', toScore(A, 1, A_BEATS));
  t.load('b', toScore(B));
  return t;
}

const pitches = (out: Output): number[] => out.notes.map((n) => n.pitch);

/** Tick every 5 ms from `from` to `to`, collecting every note handed out as [when it sounds, pitch]. */
function run(t: ReturnType<typeof setup>, from: number, to: number): [number, number][] {
  const heard: [number, number][] = [];
  for (let now = from; now <= to; now += 5) {
    for (const n of t.tick(now, 240).notes) heard.push([Math.round(n.at), n.pitch]);
  }
  return heard;
}

/** Touch at `now` and let the beat play out. */
function touch(t: ReturnType<typeof setup>, now: number): number[] {
  t.next(now);
  return run(t, now, now + 900).map(([, p]) => p);
}

describe('transport', () => {
  it('plays one beat per touch, in its written rhythm, and nothing more until it is touched again', () => {
    const t = setup();
    t.next(0);
    expect(run(t, 0, 1000)).toEqual([
      [23, 60],
      [123, 62], // 100 ms after the first, as written
    ]);
    expect(t.state().playing).toBe(false);
  });

  it('follows a beat with the next when touched while it sounds, one deep, passing over silence', () => {
    const t = setup();
    t.next(0);
    run(t, 0, 500);
    t.next(1000);
    for (let now = 1010; now < 1100; now += 10) t.next(now); // touched again and again during the beat
    expect(run(t, 1000, 1495)).toEqual([
      [1023, 64],
      [1033, 67],
      [1523, 65], // one beat (500 ms) after the chord, not the 1600 ms written: the empty beats are passed over
      [1573, 69],
    ]);
    // Touched during that beat, the next joins exactly where it is written: 500 ms after the 65.
    t.next(1500);
    expect(run(t, 1500, 4000)).toEqual([[2023, 71]]);
  });

  it('lets go of a touch that will not wait, instead of answering it after the gesture', () => {
    const t = setup();
    t.next(0);
    t.next(10, { wait: false });
    expect(run(t, 0, 2000).map(([, p]) => p)).toEqual([60, 62]);
  });

  it('carries on for something being turned only if it is still turning near the end of the beat', () => {
    const t = setup();
    t.next(0, { turning: true });
    t.next(50, { turning: true }); // early in the beat: the turning may be over by its end
    expect(run(t, 0, 2000).map(([, p]) => p)).toEqual([60, 62]);

    const u = setup();
    u.next(0, { turning: true });
    run(u, 0, 195);
    u.next(200, { turning: true }); // in the beat's second half
    expect(run(u, 200, 2000).map(([, p]) => p)).toEqual([64, 67]);
  });

  it('shares one position: playback continues after touched beats, and stopping rewinds to the first unheard note', () => {
    const t = setup();
    expect(touch(t, 0)).toEqual([60, 62]);
    t.play(1000);
    // Starts 150 ms after the command, at the chord: nothing the touch played is played again.
    expect(t.tick(1000, 240).notes.map((n) => [n.pitch, Math.round(n.at)])).toEqual([
      [64, 1153],
      [67, 1163],
    ]);
    // Stopped after 64 sounded but before 67: playback resumes at 67.
    expect(t.stop(1155)).toMatchObject({ done: false, damp: expect.any(Number) });
    t.play(2000);
    expect(pitches(t.tick(2000, 240))).toEqual([67]);
    // Stopped again before 67 was heard: it is still next, and a touch plays what is left of its beat.
    t.stop(2001);
    expect(touch(t, 3000)).toEqual([67]);
    expect(touch(t, 4000)).toEqual([65, 69]);
  });

  it('wraps at the end of the piece, for touches and for playback', () => {
    const t = setup();
    expect([0, 1000, 2000, 3000, 4000].map((now) => touch(t, now))).toEqual([
      [60, 62],
      [64, 67],
      [65, 69],
      [71],
      [60, 62],
    ]);

    const u = setup();
    let done: boolean | undefined;
    u.play(0);
    for (let now = 0; now < 5000 && done === undefined; now += 50) done = u.tick(now, 240).done;
    expect(done).toBe(true);
    expect(u.state()).toMatchObject({ playing: false, time: 0 });
  });

  it('keeps each piece’s own position when switching', () => {
    const t = setup();
    touch(t, 0); // a: 60, 62
    t.use(1000, 'b');
    expect(t.state().id).toBe('b');
    expect(touch(t, 1000)).toEqual([72]);
    t.use(2000, 'a');
    expect(touch(t, 3000)).toEqual([64, 67]);
    t.use(4000, 'b');
    expect(touch(t, 5000)).toEqual([74]);
  });
});
