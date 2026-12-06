// Pictures are WebP (AGENTS.md § Working agreements): a PNG or JPEG in src/ or public/ fails unless it is listed
// in KEEP below with the reason it has to stay as it is. A picture cannot carry a comment, so the list is where the
// decision is written down. An entry whose file has gone fails too, so the list stays true.

export const name = 'pictures';

/** Pictures kept as PNG or JPEG on purpose: path from the repository root → why. */
const KEEP = {
  'public/apple-touch-icon.png': 'the home-screen icon iOS asks for, which must be a PNG',
  'public/favicon-32.png': 'the fallback favicon for browsers that do not take the SVG one',
};

const EXTS = ['.png', '.jpg', '.jpeg'];

export function run(ctx) {
  const out = [];
  const found = new Set();
  for (const dir of ['src', 'public']) {
    for (const file of ctx.walk(ctx.path(dir), EXTS)) {
      const path = file
        .slice(ctx.root.length + 1)
        .split('\\')
        .join('/');
      found.add(path);
      if (KEEP[path]?.trim()) continue;
      out.push({
        file,
        message: 'a PNG or JPEG: pictures are WebP',
        fix:
          'convert it to WebP (lossless for logos and flat art; `sharp`, which Astro installs, or `cwebp`) and ' +
          'point its import at the new file. If it has to stay as it is, add it to KEEP in ' +
          'scripts/checks/pictures.mjs with the reason. See AGENTS.md § Working agreements.',
      });
    }
  }
  for (const path of Object.keys(KEEP)) {
    if (found.has(path)) continue;
    out.push({
      file: ctx.path(path),
      message: 'listed in KEEP but no longer in the repository',
      fix: 'remove its entry from KEEP in scripts/checks/pictures.mjs.',
    });
  }
  return out;
}
