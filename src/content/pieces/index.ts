// The programme: every piece in this folder, found by file name. Adding a piece is dropping `<id>.mid` and `<id>.ts`
// here (AGENTS.md § Hard rules 6); nothing else needs to change. Metadata is bundled with the page; each piece's
// notes are their own chunk, loaded when first needed.
import type { Piece, PieceMeta } from '@/core/score';

const modules = import.meta.glob<PieceMeta>(['./*.ts', '!./index.ts', '!./*.test.ts'], {
  eager: true,
  import: 'default',
});

export const pieces: readonly Piece[] = Object.entries(modules)
  .map(([path, meta]) => ({ ...meta, id: path.slice(2, -3) }))
  .sort((a, b) => a.order - b.order);

export function pieceById(id: string): Piece | undefined {
  return pieces.find((p) => p.id === id);
}
