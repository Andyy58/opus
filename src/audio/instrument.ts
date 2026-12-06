// What the engine needs from something that makes piano sound. The synth and the sampled piano implement it; a
// different sound library is one more file in instruments/ (ARCHITECTURE.md § Music).

export interface Instrument {
  /** Resolves when the instrument can play. */
  load(): Promise<void>;
  /**
   * Sound `pitch` (MIDI number) at `velocity` (0–1) at audio-clock time `when` (seconds). `duration` is how long the
   * key is held in seconds, pedal included; 0 means struck and left to ring out.
   */
  noteOn(pitch: number, velocity: number, when: number, duration: number): void;
  /** Silence everything sounding or scheduled from `when` (default now), fading over about `fade` seconds. */
  allOff(when?: number, fade?: number): void;
}
