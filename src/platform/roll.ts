// What the Experience roll is showing and how it got there. A role may stay selected while the roll
// winds back for playback, and the last one stays on screen when playback ends.
import type { RoleId } from '@/content/experience';
import { signal } from '@/core/signal';

export type RollInput = 'scroll' | 'select' | 'badge' | 'keyboard' | 'play';
export type RollMode = RollInput | 'initial' | 'after-play';

export const rollMode = signal<RollMode>('initial');
export const activeRole = signal<RoleId | null>(null);
