// The transport's pacing and its one shared position (ARCHITECTURE.md § Testing, docs/design.md § Music).
import { describe, expect, it } from 'vitest';
import { toScore } from './score.ts';
import { createTransport, type Output } from './transport.ts';

// Steps (ms → pitches): 0 → 60 · 100 → 62 · 400 → 64+67 (a chord) · 2000 → 65 · 2050 → 69.
const A = [0, 60, 50, 80, 100, 62, 50, 80, 300, 64, 50, 80, 10, 67, 50, 80, 1590, 65, 50, 80, 50, 69, 50, 80];
// Steps: 0 → 72 · 500 → 74 · 1000 → 76.
const B = [0, 72, 50, 80, 500, 74, 50, 80, 500, 76, 50, 80];

function setup() {
  const t = createTransport(
    [
      { id: 'a', tail: 1000 },
      { id: 'b', tail: 1000 },
    ],
    () => 0.5,
  );
  t.load('a', toScore(A));
  t.load('b', toScore(B));
  return t;
}

const pitches = (out: Output): number[] => out.notes.map((n) => n.pitch);

/** Tick every 5 ms from `from` to `to`, collecting every step struck as [time, pitches]. */
function run(t: ReturnType<typeof setup>, from: number, to: number): [number, number[]][] {
  const struck: [number, number[]][] = [];
  for (let now = from; now <= to; now += 5) {
    const out = t.tick(now, 240);
    if (out.notes.length) struck.push([(out.notes[0] as Output['notes'][number]).at, pitches(out)]);
  }
  return struck;
}

describe('transport', () => {
  it('paces interaction to the written rhythm, never closer than 85 ms or further than 900 ms', () => {
    const t = setup();
    const struck: [number, number[]][] = [[0, pitches(t.next(0))]];
    // Touch far faster than the music: each touch waits until its step is due.
    for (let now = 1; now <= 2000; now += 5) {
      if (t.wake() === null) {
        const out = t.next(now);
        if (out.notes.length) struck.push([now, pitches(out)]);
      }
      struck.push(...run(t, now, now + 4));
    }
    expect(struck.slice(0, 5)).toEqual([
      [0, [60]],
      [100, [62]],
      [400, [64, 67]],
      [1300, [65]], // written 1600 ms later; held up 900 ms at most
      [1385, [69]], // written 50 ms later; never closer than 85 ms
    ]);
  });

  it('queues two touches and lets the rest go', () => {
    const t = setup();
    t.next(0);
    for (let i = 1; i <= 6; i++) expect(t.next(i).notes).toEqual([]);
    expect(run(t, 10, 5000).map(([, p]) => p)).toEqual([[62], [64, 67]]);
  });

  it('drops a touch that will not wait, instead of sounding it after the gesture', () => {
    const t = setup();
    expect(pitches(t.next(0, { wait: false }))).toEqual([60]);
    // Too soon for the next step (written 100 ms later): gone, not queued.
    expect(t.next(30, { wait: false }).notes).toEqual([]);
    expect(run(t, 30, 1000)).toEqual([]);
    expect(pitches(t.next(1000, { wait: false }))).toEqual([62]);
  });

  it('shares one position: playback continues after touched steps, and stopping rewinds to the first unheard note', () => {
    const t = setup();
    t.next(0);
    t.next(1);
    run(t, 5, 200); // 60 and 62 have been played by touch
    t.play(1000);
    // Starts 150 ms after the command, at the chord: nothing the touches played is played again.
    const first = t.tick(1000, 240);
    expect(first.notes.map((n) => [n.pitch, Math.round(n.at)])).toEqual([
      [64, 1153],
      [67, 1163],
    ]);
    // Stopped after 64 sounded but before 67: playback resumes at 67.
    expect(t.stop(1155)).toMatchObject({ done: false, damp: expect.any(Number) });
    t.play(2000);
    expect(pitches(t.tick(2000, 240))).toEqual([67]);
    // Stopped again before 67 was heard: it is still next, and a touch carries on from the step after it.
    t.stop(2001);
    t.play(2500);
    expect(pitches(t.tick(2500, 240))).toEqual([67]);
    t.stop(2700);
    expect(pitches(t.next(3000))).toEqual([65]);
  });

  it('wraps at the end of the piece, for touches and for playback', () => {
    const t = setup();
    // Touches slower than the music each play at once, and after the last step comes the first.
    const touched = [0, 1000, 2000, 3000, 4000, 5000, 6000].map((now) => pitches(t.next(now)));
    expect(touched).toEqual([[60], [62], [64, 67], [65], [69], [60], [62]]);

    const u = setup();
    let done: boolean | undefined;
    u.play(0);
    for (let now = 0; now < 5000 && done === undefined; now += 50) done = u.tick(now, 240).done;
    expect(done).toBe(true);
    expect(u.state()).toMatchObject({ playing: false, time: 0 });
  });

  it('keeps each piece’s own position when switching', () => {
    const t = setup();
    t.next(0);
    t.next(1);
    run(t, 5, 200); // a: 60, 62
    t.use(300, 'b');
    expect(t.state().id).toBe('b');
    expect(pitches(t.next(1000))).toEqual([72]);
    t.use(2000, 'a');
    expect(pitches(t.next(3000))).toEqual([64, 67]);
    t.use(4000, 'b');
    expect(pitches(t.next(5000))).toEqual([74]);
  });
});
