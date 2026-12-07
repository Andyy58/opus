// Ravel, Pavane pour une infante défunte, from a MIDI of a performance.
import { definePiece } from '@/core/score';
// Played in freely, both hands on one track: bars are counted in time at the marked tempo, the right hand from C4.
import opening from './pavane.mid?from=0&split=60&bpm=70&opening';

export default definePiece({
  order: 4,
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
