// The docs stay a usable map: AGENTS.md is short (at most 100 lines) and every relative link in the project's
// markdown points at something that exists.

export const name = 'docs';

const MAX_AGENTS_LINES = 100;
const LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

export function run(ctx) {
  const out = [];
  const agents = ctx.path('AGENTS.md');
  if (ctx.isFile(agents)) {
    const count = ctx.read(agents).replace(/\n$/, '').split('\n').length;
    if (count > MAX_AGENTS_LINES) {
      out.push({
        file: agents,
        line: MAX_AGENTS_LINES + 1,
        message: `AGENTS.md is ${count} lines; the limit is ${MAX_AGENTS_LINES}`,
        fix: 'AGENTS.md is a map, not the manual: move the detail into ARCHITECTURE.md, docs/design.md or a new doc under docs/ and link to it from the table at the top of AGENTS.md.',
      });
    }
  }

  const files = [
    ...['AGENTS.md', 'ARCHITECTURE.md', 'README.md'].map((f) => ctx.path(f)).filter(ctx.isFile),
    ...ctx.walk(ctx.path('docs'), ['.md']),
  ];
  for (const file of files) {
    // Links inside code are examples, not links: blank fenced blocks and inline code first.
    const text = ctx
      .read(file)
      .replace(/```[\s\S]*?```/g, (s) => s.replace(/[^\n]/g, ' '))
      .replace(/`[^`\n]*`/g, (s) => ' '.repeat(s.length));
    const dir = file.slice(0, file.lastIndexOf('/'));
    for (const m of text.matchAll(LINK)) {
      const target = m[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(target)) continue;
      const path = decodeURIComponent(target.split('#')[0].split('?')[0]);
      if (!path) continue;
      const resolved = path.startsWith('/') ? ctx.path(path.slice(1)) : `${dir}/${path}`;
      if (ctx.exists(resolved)) continue;
      out.push({
        file,
        line: ctx.lineAt(text, m.index),
        message: `broken link "${target}"`,
        fix: 'point the link at the file or folder it means (paths are relative to the markdown file), or remove it if the target is gone. AGENTS.md is the map of the docs; keep its table in step.',
      });
    }
  }
  return out;
}
