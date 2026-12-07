// 彩云追月 — Ren Guang's melody (1935) in Wang Jianzhong's piano arrangement, from a MIDI of the full score.
import { definePiece } from '@/core/score';
import opening from './cyzy.mid?from=192&opening';

export default definePiece({
  order: 3,
  title: { en: '彩云追月', zh: '彩云追月' },
  longTitle: { en: '彩云追月', zh: '《彩云追月》' },
  composer: { en: '任光, arr. 王建中', zh: '任光 曲，王建中 改编' },
  subtitle: { en: 'Colourful Clouds Chasing the Moon', zh: '钢琴曲' },
  tempo: 'Andante  ♩ = 92',
  meter: [4, 4],
  sharps: 3,
  // The theme begins at bar 10; the page starts there, past the introduction.
  start: 192,
  opening,
  tail: 4200,
  notes: () => import('./cyzy.mid'),
});
