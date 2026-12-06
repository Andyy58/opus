// The incipits follow the programme: when another piece is chosen, each row's bar is rewritten as that row's bar of
// the new piece, and takes that piece's time when it sings (core/incipit.ts). The markup is
// components/works/Incipit.astro, which drew them for the piece the page opened with.
import { music } from '@/audio';
import { incipitOf } from '@/core/incipit';
import { pieceById } from '@/content/pieces';

export function followPiece(list: ParentNode): void {
  const svgs = [...list.querySelectorAll<SVGElement>('[data-incipit]')];
  const write = (id: string): void => {
    const piece = pieceById(id);
    if (!piece) return;
    for (const svg of svgs) {
      const { notes, ms } = incipitOf(piece.opening, piece.stretch ?? 1, Number(svg.dataset['incipit'] ?? 0));
      const group = svg.querySelector('[data-notes]');
      // Our own text, built from numbers: nothing a visitor or a file wrote.
      if (group) group.innerHTML = notes;
      svg.style.setProperty('--bar', `${ms}ms`);
    }
  };
  let id = music.state.get().id;
  music.state.subscribe((s) => {
    if (s.id === id) return;
    id = s.id;
    write(id);
  });
}
