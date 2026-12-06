// Each piece's length, for the programme and the bar's clock before a piece's notes have loaded. Worked out when
// the page is built (Bar.astro's frontmatter), so the browser loads no notes just to print a length.
import { pieces } from '@/content/pieces';
import { decode } from '@/core/score';

/** Time of each piece's last note, ms, by piece id — the same measure as music.state's `duration`. */
export async function pieceDurations(): Promise<Record<string, number>> {
  const entries = await Promise.all(
    pieces.map(async (p) => {
      const notes = decode((await p.notes()).default, p.stretch ?? 1);
      return [p.id, Math.round(notes[notes.length - 1]?.t ?? 0)] as const;
    }),
  );
  return Object.fromEntries(entries);
}
