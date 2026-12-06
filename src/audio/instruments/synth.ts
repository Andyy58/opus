// The instant piano: the prototype's voice, ported. Two slightly detuned strings built from a piano-ish harmonic
// recipe, brighter the harder they are struck, a quick drop then a long ring; a short burst of noise for the hammer;
// low notes left, high notes right. Needs no download, so it plays while the sampled piano loads.
import type { Instrument } from '../instrument.ts';

const HARMONICS = [0, 1, 0.5, 0.3, 0.17, 0.11, 0.07, 0.045, 0.03, 0.02, 0.012];
/** The prototype's nominal note length, which sets how long the string rings: struck steps vs. played notes. */
const RING = { struck: 1.7, held: 1.6 };

interface Voice {
  gain: GainNode;
  start: number;
  sources: AudioScheduledSourceNode[];
}

const hz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

export function createSynth(ctx: AudioContext, destination: AudioNode): Instrument {
  const wave = ctx.createPeriodicWave(new Float32Array(HARMONICS.length), new Float32Array(HARMONICS));
  const sr = ctx.sampleRate;
  const noise = ctx.createBuffer(1, Math.floor(sr * 0.04), sr);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
  const voices = new Set<Voice>();

  function noteOn(m: number, velocity: number, when: number, duration: number): void {
    const vel = Math.max(0.05, Math.min(1, velocity));
    const t = Math.max(when, ctx.currentTime) + 0.005;
    const f = hz(m);
    const hi = Math.max(0, Math.min(1, (m - 36) / 60));
    const peak = vel * (0.6 - hi * 0.2);
    const tail = Math.max(0.8, (duration > 0 ? RING.held : RING.struck) * (2.1 - hi));

    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.55, Math.min(0.55, (m - 64) / 50));
    pan.connect(destination);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.connect(pan);
    lp.frequency.setValueAtTime(Math.min(12000, 700 + vel * vel * 6800 + f * 2), t);
    lp.frequency.exponentialRampToValueAtTime(Math.min(9000, 420 + f * 1.6), t + 0.9);

    // The voice's own gain, then a damper the key lift (or allOff) closes.
    const g = ctx.createGain();
    const damper = ctx.createGain();
    g.connect(damper);
    damper.connect(lp);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(peak * 0.42, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0006, t + tail);

    const string = (detune: number, level: number): OscillatorNode => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.setPeriodicWave(wave);
      o.frequency.value = f * detune;
      og.gain.value = level;
      o.connect(og);
      og.connect(g);
      o.start(t);
      return o;
    };
    const a = string(1, 0.5);
    const b = string(1.0017, 0.34);

    const hammer = ctx.createBufferSource();
    const bp = ctx.createBiquadFilter();
    const ng = ctx.createGain();
    hammer.buffer = noise;
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(9000, f * 3);
    bp.Q.value = 0.8;
    ng.gain.value = vel * 0.1 * (0.5 + hi);
    hammer.connect(bp);
    bp.connect(ng);
    ng.connect(pan);
    hammer.start(t);

    let end = t + tail + 0.05;
    if (duration > 0 && duration < tail - 0.3) {
      // The key lifts with the pedal up: damp the string.
      damper.gain.setValueAtTime(1, t + duration);
      damper.gain.setTargetAtTime(0, t + duration, 0.07);
      end = t + duration + 0.5;
    }
    a.stop(end);
    b.stop(end);

    const voice: Voice = { gain: damper, start: t, sources: [a, b, hammer] };
    voices.add(voice);
    // Release every node once the strings have stopped.
    a.onended = () => {
      voices.delete(voice);
      for (const node of [a, b, hammer, bp, ng, g, damper, lp, pan]) node.disconnect();
    };
  }

  function allOff(when = ctx.currentTime, fade = 0.16): void {
    for (const v of voices) {
      if (v.start >= when) {
        for (const s of v.sources) s.stop(when);
        continue;
      }
      v.gain.gain.cancelScheduledValues(when);
      v.gain.gain.setTargetAtTime(0, when, fade);
      for (const s of v.sources) {
        try {
          s.stop(when + fade * 6);
        } catch {
          // Already stopped earlier than this; nothing to do.
        }
      }
    }
  }

  return { load: () => Promise.resolve(), noteOn, allOff };
}
