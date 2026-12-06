// The `music` facade: the only way the rest of the site makes sound, and the only owner of AudioContext
// (ARCHITECTURE.md § Music). Other layers import from '@/audio' and nothing deeper.
export { music } from './music.ts';
export type { MusicState, NoteListener, Piano } from './music.ts';
export type { NextOptions } from '@/core/transport';
