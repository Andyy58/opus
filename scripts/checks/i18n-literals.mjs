// Every word a visitor reads is in the dictionaries (AGENTS.md § Hard rules 5). Heuristic for .astro templates:
// flags text nodes holding a word of two or more letters that is not inside an {expression}. Frontmatter,
// <script> and <style> bodies, comments and HTML entities are ignored. A known gap: text inside JSX nested in an
// {expression} is skipped along with the expression. Escape hatch: `<!-- i18n-ok: reason -->` on the same or
// previous line.

export const name = 'i18n-literals';

const WORD = /\p{L}{2,}/u;

/** Blank out a range but keep newlines, so offsets and line numbers stay true. */
const blank = (s) => s.replace(/[^\n]/g, ' ');

function strip(text) {
  return (
    text
      .replace(/^---\n[\s\S]*?\n---/, blank)
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, blank)
      .replace(/<!--[\s\S]*?-->/g, blank)
      // Entities such as &nbsp; are not words.
      .replace(/&(?:#\d+|#x[0-9a-f]+|[a-z]+);/gi, blank)
  );
}

/** Yields [offset, text] for each run of template text outside tags and {expressions}. */
function* textRuns(src) {
  let i = 0;
  let start = 0;
  const flush = function* (end) {
    if (end > start) yield [start, src.slice(start, end)];
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '{') {
      yield* flush(i);
      let depth = 0;
      for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) break;
      }
      start = ++i;
    } else if (c === '<' && /[A-Za-z/!>]/.test(src[i + 1] ?? '')) {
      yield* flush(i);
      // Skip the tag, honouring quotes and {…} attribute values that may contain ">".
      let quote = null;
      let depth = 0;
      for (i++; i < src.length; i++) {
        const d = src[i];
        if (quote) {
          if (d === quote) quote = null;
        } else if (d === '"' || d === "'") quote = depth === 0 ? d : null;
        else if (d === '{') depth++;
        else if (d === '}') depth--;
        else if (d === '>' && depth === 0) break;
      }
      start = ++i;
    } else {
      i++;
    }
  }
  yield* flush(src.length);
}

export function run(ctx) {
  const out = [];
  for (const file of ctx.walk(ctx.path('src'), ['.astro'])) {
    const text = ctx.read(file);
    const lines = text.split('\n');
    const okOn = (line) => /<!--\s*i18n-ok:\s*\S/.test(lines[line - 1] ?? '');
    for (const [offset, run] of textRuns(strip(text))) {
      const m = WORD.exec(run);
      if (!m) continue;
      const line = ctx.lineAt(text, offset + m.index);
      if (okOn(line) || okOn(line - 1)) continue;
      const snippet = run.trim().replace(/\s+/g, ' ').slice(0, 40);
      out.push({
        file,
        line,
        message: `visible text "${snippet}" is written into the template`,
        fix:
          `add the words to src/content/i18n/en.ts and zh.ts, then render {t('your.key')} on an element with ` +
          `data-i18n="your.key" so the language switch can swap it. If it is not prose, add ` +
          `<!-- i18n-ok: reason --> on the line above. See AGENTS.md § Hard rules 5 and ARCHITECTURE.md § Languages.`,
      });
    }
  }
  return out;
}
