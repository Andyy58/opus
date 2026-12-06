// A piece of music is two files (AGENTS.md § Hard rules 6): src/content/pieces/<id>.mid and <id>.ts, always as a pair.

export const name = 'pieces';

export function run(ctx) {
  const dir = ctx.path('src', 'content', 'pieces');
  if (!ctx.exists(dir)) return [];
  const files = ctx.walk(dir).filter((f) => !f.slice(dir.length + 1).includes('/'));
  const ids = (ext) =>
    new Set(
      files
        .filter((f) => f.endsWith(ext))
        .map((f) => f.slice(dir.length + 1, -ext.length))
        .filter((id) => id !== 'index' && !id.endsWith('.test')),
    );
  const mids = ids('.mid');
  const metas = ids('.ts');
  const out = [];
  const see = 'See AGENTS.md § Hard rules 6 and ARCHITECTURE.md § Music ("Adding a piece").';

  for (const id of mids) {
    if (metas.has(id)) continue;
    out.push({
      file: `${dir}/${id}.mid`,
      message: `piece "${id}" has no metadata file`,
      fix: `add src/content/pieces/${id}.ts (titles in both languages, composer, tempo marking, key signature; copy an existing piece's .ts as a template), or remove the .mid. ${see}`,
    });
  }
  for (const id of metas) {
    if (mids.has(id)) continue;
    out.push({
      file: `${dir}/${id}.ts`,
      message: `piece "${id}" has no MIDI file`,
      fix: `add src/content/pieces/${id}.mid next to it, or remove ${id}.ts (only index.ts may stand alone in that folder). ${see}`,
    });
  }
  return out;
}
