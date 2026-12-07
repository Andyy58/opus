// Debussy, Clair de lune (Suite bergamasque, III), from a MIDI of the full score with its rubato written in.
import { definePiece } from '@/core/score';
// One track holds both hands, and both begin in the treble: the melody lies from B♭4 up. The piece opens on a
// quaver rest, so its bars are counted from the bar line before the first note.
import opening from './clair.mid?from=0&split=70&rest=0.5&opening';

export default definePiece({
  order: 1,
  title: { en: 'Clair de lune', zh: '月光' },
  longTitle: { en: 'Debussy’s Clair de lune', zh: '德彪西《月光》' },
  composer: { en: 'Debussy', zh: '德彪西' },
  subtitle: { en: 'from the Suite bergamasque', zh: '选自《贝加马斯克组曲》' },
  tempo: 'Andante  ♩. = 54',
  meter: [9, 8],
  sharps: -5,
  opening,
  tail: 4000,
  notes: () => import('./clair.mid'),
});
