import sys, json
sys.path.insert(0, sys.argv[1])
from kern import parse
from fractions import Fraction as F
SRC = sys.argv[2]
def load(name):
    ev, bars = parse(f'{SRC}/{name}.krn'); return ev, dict(bars)
def excerpt(name, b0, b1, lead=F(0)):
    ev, bt = load(name); t0 = bt[b0] - lead; t1 = bt[b1]; out = []; seen = set()
    for e in ev:
        if not (t0 <= e['t'] < t1): continue
        k = (e['t'], e['p'])
        if k in seen: continue
        seen.add(k)
        out.append([int(round((e['t'] - t0) * 12)), e['p'], max(1, int(round(min(e['d'], F(4)) * 12))), 0 if e['s'] == 'staff1' else 1])
    out.sort(); return out
inc = {
  'b1': excerpt('023-1-BH', 1, 4),
  'b4': excerpt('052-1-BH', 1, 4),
  'noct': excerpt('009-1-KI-002', 1, 3, F(1, 2)),
  'ww': excerpt('025-1b-LE-011', 5, 7),
  'wn': excerpt('op25n5', 1, 5),
}
# 彩云追月 — the user's MIDI of Wang Jianzhong's piano arrangement: every note, with pedal folded into the note lengths
from smf import parse as smf
def encode(path):                    # a whole MIDI as flat [ms since the previous note, midi, length in 1/100 s with the pedal folded in, velocity]
    ppq, tempos, notes, peds, meta = smf(path)
    def secs(tick):
        t = 0.0; last = 0; us = 500000
        for tk, u in tempos:
            if tk >= tick: break
            t += (tk - last) * us / ppq / 1e6; last = tk; us = u
        return t + (tick - last) * us / ppq / 1e6
    def pedal_end(tick):             # if the pedal is down when a key lifts, the note rings until the pedal does
        down = False
        for tk, d in peds:
            if tk > tick: break
            down = d
        if not down: return tick
        for tk, d in peds:
            if tk > tick and not d: return tk
        return tick
    flat = []; prev = 0; lead = secs(notes[0][0])      # any silence before the first note is dropped
    for t, p, d, v, tr in notes:
        on = secs(t) - lead; hold = min(5.0, max(.12, secs(pedal_end(t + d)) - lead - on)); ms = int(round(on * 1000))
        flat += [ms - prev, p, int(round(hold * 100)), v]; prev = ms
    return flat, notes, ppq, prev
cy, notes, ppq, prev = encode(sys.argv[4])
# touch steps: each onset of bars 10–29 (theme and middle section), trills cut short
bar = ppq * 4; groups = []; k = 0
while k < len(notes):
    n = 1
    while k + n < len(notes) and notes[k + n][0] == notes[k][0]: n += 1
    if 9 * bar <= notes[k][0] < 29 * bar: groups.append((k, n, frozenset(x[1] for x in notes[k:k + n] if x[4] == 1), all(x[4] == 1 for x in notes[k:k + n])))
    k += n
steps = []
for x, g in enumerate(groups):
    if x >= 3 and g[3] and len(g[2]) == 1 and g[2] == groups[x - 2][2] and groups[x - 1][2] == groups[x - 3][2]: continue
    steps.append(g)
cyS = [v for g in steps for v in g[:2]]
print('cy notes', len(cy) // 4, 'length s', round(prev / 1000, 1), 'touch steps', len(steps), 'of', len(groups))
# Chopin, Étude Op. 25 No. 5, the più lento middle section, bars 45–97 — the user's MIDI.
# touch steps: every onset of bars 45–80 (the triplet statement); notes within an eighth of a beat of each other (rolled chords) count as one step
et, enotes, eppq, eprev = encode(sys.argv[5])
etS = []; k = 0
while k < len(enotes) and enotes[k][0] < 36 * 3 * eppq:
    n = 1
    while k + n < len(enotes) and enotes[k + n][0] - enotes[k][0] < eppq / 8: n += 1
    etS += [k, n]; k += n
print('et notes', len(et) // 4, 'length s', round(eprev / 1000, 1), 'touch steps', len(etS) // 2)
pv, pnotes, pppq, pprev = encode(sys.argv[6]); print('pv notes', len(pv) // 4, 'length s', round(pprev / 1000, 1))
score = {'cy': cy, 'cyFrom': cyS[0], 'et': et, 'pv': pv}      # the steps are now worked out in the page, over each whole piece;      # the Répertoire incipits (inc) are no longer used
js = 'const SCORE = ' + json.dumps(score, separators=(',', ':')) + ';'
open(sys.argv[3], 'w').write(js)
print(len(js), 'bytes')
