// Every colour is a token (AGENTS.md § Hard rules 4): no colour literals in src/ outside src/styles/tokens.css.
// Allowed: forms that only reference tokens, such as color-mix(in srgb, var(--ink), var(--accent) 40%) or
// rgb(from var(--ink) r g b / 50%); and any line carrying a `color-ok: <reason>` comment.

export const name = 'colors';

const EXTS = ['.css', '.ts', '.js', '.mjs', '.astro', '.svg'];
// Not after a word char, `&` (HTML entities like &#123;) or `.` (private fields like this.#add).
const HEX = /(?<![\w&.#])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
const HEX_ANY = new RegExp(HEX.source, 'i');
const FN =
  /(?<![\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color(?=\(\s*(?:srgb|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz)))\(/gi;
const NAMED =
  /(?:^|[;{\s"'`])(?:color|background(?:-color)?|border(?:-[a-z]+)?-color|border|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|text-decoration-color|column-rule-color)\s*:\s*[^;}"'`]*?(?<![\w-])(white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|silver|maroon|navy|teal|olive|lime|aqua|fuchsia|brown|gold|beige|ivory)(?![\w-])/gi;

/** The text of a parenthesised call starting at `open` (index of "("), or the rest of the line if unbalanced. */
function argsOf(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i);
    else if (text[i] === '\n') break;
  }
  return text.slice(open + 1, text.indexOf('\n', open) >>> 0);
}

export function run(ctx) {
  const tokens = ctx.path('src', 'styles', 'tokens.css');
  const fix = (what) =>
    `replace ${what} with a token, var(--name), defined in src/styles/tokens.css (add one there if none fits; ` +
    `canvas code reads it with token('--name') from '@/platform/theme'). Mixing is fine through ` +
    `color-mix(… var(--a) …). See AGENTS.md § Hard rules 4 and ARCHITECTURE.md § Themes.`;
  const out = [];

  for (const file of ctx.walk(ctx.path('src'), EXTS)) {
    if (file === tokens) continue;
    const text = ctx.read(file);
    const lines = text.split('\n');
    const allowed = (offset) => /color-ok:\s*\S/.test(lines[ctx.lineAt(text, offset) - 1] ?? '');
    const report = (offset, literal) => {
      if (allowed(offset)) return;
      out.push({ file, line: ctx.lineAt(text, offset), message: `colour literal ${literal}`, fix: fix(literal) });
    };

    for (const m of text.matchAll(HEX)) report(m.index, m[0]);
    for (const m of text.matchAll(FN)) {
      const args = argsOf(text, m.index + m[0].length - 1);
      // Relative colour syntax over a token, e.g. rgb(from var(--ink) r g b / 50%), is a token use.
      if (/\bvar\(--/.test(args) && !HEX_ANY.test(args)) continue;
      report(m.index, `${m[1]}(…)`);
    }
    if (file.endsWith('.css') || file.endsWith('.astro')) {
      for (const m of text.matchAll(NAMED)) report(m.index + m[0].lastIndexOf(m[1]), `named colour "${m[1]}"`);
    }
  }
  return out;
}
