// The programme: every piece in this folder, found by file name. Adding a piece is dropping `<id>.mid` and `<id>.ts`
// here (AGENTS.md § Hard rules 6); nothing else needs to change. Metadata is bundled with the page; each piece's
// notes are their own chunk, loaded when first needed.
import type { Played } from '@/core/piano';
import type { Piece, PieceMeta } from '@/core/score';

const modules = import.meta.glob<PieceMeta>(['./*.ts', '!./index.ts', '!./*.test.ts'], {
  eager: true,
  import: 'default',
});

// What each piece plays, worked out from its MIDI at build time (tools/midi); fetched only by the sampled piano.
const playedBy = import.meta.glob<readonly (readonly [number, number, number])[]>('./*.mid', {
  query: '?played',
  import: 'default',
});

export const pieces: readonly Piece[] = Object.entries(modules)
  .map(([path, meta]) => ({ ...meta, id: path.slice(2, -3) }))
  .sort((a, b) => a.order - b.order);

export function pieceById(id: string): Piece | undefined {
  return pieces.find((p) => p.id === id);
}

/**
 * Every [pitch, velocity, longest hold in seconds] any piece plays, holds slowed by the piece's stretch, so the
 * sampled piano loads only the recordings it will use, and only as much of each as is heard.
 */
export async function playedNotes(): Promise<Played[]> {
  const each = await Promise.all(
    Object.entries(playedBy).map(async ([path, load]) => {
      const stretch = modules[path.replace(/\.mid$/, '.ts')]?.stretch ?? 1;
      return (await load()).map(([pitch, velocity, hold]): Played => [pitch, velocity, (hold / 100) * stretch]);
    }),
  );
  return each.flat();
}
