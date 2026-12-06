// The incipits follow the programme: when another piece is chosen, each row's eight notes are rewritten as that
// row's passage of the new piece (core/incipit.ts). The markup is components/works/Incipit.astro, which drew them
// for the piece the page opened with.
import { music } from '@/audio';
import { incipit } from '@/core/incipit';
import { pieceById } from '@/content/pieces';

function rewrite(svg: SVGElement, opening: readonly number[]): void {
  const notes = incipit(opening, Number(svg.dataset['incipit'] ?? 0));
  svg.querySelectorAll<SVGGElement>('.n').forEach((g, i) => {
    const n = notes[i];
    const head = g.querySelector('ellipse');
    if (!n || !head) return;
    head.setAttribute('cx', String(n.x));
    head.setAttribute('cy', String(n.y));
    head.setAttribute('transform', n.turn);
    g.querySelector('path')?.setAttribute('d', n.stem);
  });
}

export function followPiece(list: ParentNode): void {
  const svgs = [...list.querySelectorAll<SVGElement>('[data-incipit]')];
  const write = (id: string): void => {
    const opening = pieceById(id)?.opening;
    if (opening) for (const svg of svgs) rewrite(svg, opening);
  };
  let id = music.state.get().id;
  music.state.subscribe((s) => {
    if (s.id === id) return;
    id = s.id;
    write(id);
  });
}
