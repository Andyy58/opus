// Ravel, Pavane pour une infante défunte, from a MIDI of a performance.
import { definePiece } from '@/core/score';
import opening from './pavane.mid?from=0&opening';

export default definePiece({
  order: 3,
  title: { en: 'Pavane', zh: '帕凡舞曲' },
  longTitle: { en: 'Ravel’s Pavane pour une infante défunte', zh: '拉威尔《悼念公主的帕凡舞曲》' },
  composer: { en: 'Ravel', zh: '拉威尔' },
  subtitle: { en: 'Pavane pour une infante défunte', zh: '悼念公主的帕凡舞曲' },
  tempo: 'Assez doux  ♩ = 70',
  meter: [4, 4],
  sharps: 1,
  opening,
  tail: 4000,
  notes: () => import('./pavane.mid'),
});
