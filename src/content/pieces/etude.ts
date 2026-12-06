// Chopin, Étude Op. 25 No. 5, the più lento middle section, from a MIDI of a performance.
import { definePiece } from '@/core/score';
// One track holds both hands: the right hand's figures lie from E4 up, the melody and the bass below.
import opening from './etude.mid?from=0&split=64&opening';

export default definePiece({
  order: 1,
  title: { en: 'Op. 25 No. 5', zh: 'Op. 25 No. 5' },
  longTitle: { en: 'Chopin’s Étude Op. 25 No. 5', zh: '肖邦练习曲 Op. 25 No. 5' },
  composer: { en: 'Chopin', zh: '肖邦' },
  subtitle: { en: 'the “Wrong Note” étude, its più lento middle section', zh: '“错音”练习曲的 più lento 中段' },
  tempo: 'Più lento  ♩ = 128',
  meter: [3, 4],
  sharps: 4,
  // The performance runs at about 171 to the quarter; it is played at 128.
  stretch: 171 / 128,
  opening,
  tail: 1800,
  notes: () => import('./etude.mid'),
});
