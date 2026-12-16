// Actions that the rendered page alone cannot distinguish. Only the input method leaves the
// piano. The staff's canvas jumps directly to a section without activating its matching link.
import { signal } from '@/core/signal';

export type PianoInput = 'keyboard' | 'pointer';
export type SoundSource = 'hero' | 'header' | 'piano' | 'play' | 'restore';
export type PlaySource = 'bar' | 'coda';

export const pianoInput = signal<PianoInput | null>(null);
export const hiddenTune = signal(false);
// Two consecutive jumps can target the same section.
export const staffJump = signal<string | null>(null, () => false);
