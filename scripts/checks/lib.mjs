// Shared helpers for repo checks: walking files and mapping string offsets to line numbers.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = new Set(['node_modules', 'dist', '.astro', '.git']);

/** All files under `dir` (absolute paths), optionally filtered by extension. Missing dirs yield nothing. */
export function walk(dir, exts) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path, exts));
    else if (!exts || exts.some((e) => entry.name.endsWith(e))) out.push(path);
  }
  return out;
}

/** 1-based line number of a character offset. */
export function lineAt(text, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

export function context(root) {
  return {
    root,
    path: (...parts) => join(root, ...parts),
    read: (file) => readFileSync(file, 'utf8'),
    exists: (file) => existsSync(file),
    isFile: (file) => existsSync(file) && statSync(file).isFile(),
    walk,
    lineAt,
  };
}
