// Repo checks that ESLint and the type checker cannot express. Runs every module in scripts/checks/, prints one
// block per violation, and exits 1 if there are any. Plain Node, no dependencies.
//
// A check module exports `name` (kebab-case) and `run(ctx)`, which returns an array of
//   { file, line?, message, fix }   — `fix` says exactly what to do and names the doc section.
import { readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { context } from './checks/lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'scripts', 'checks');
const ctx = context(root);

const modules = readdirSync(dir)
  .filter((f) => f.endsWith('.mjs') && f !== 'lib.mjs')
  .sort();

let failures = 0;
for (const file of modules) {
  const check = await import(pathToFileURL(join(dir, file)).href);
  const violations = await check.run(ctx);
  for (const v of violations) {
    failures++;
    const where = relative(root, v.file) + (v.line ? `:${v.line}` : '');
    console.error(`✗ [${check.name}] ${where}  ${v.message}`);
    console.error(`    fix: ${v.fix}`);
  }
}

if (failures > 0) {
  console.error(
    `\n${failures} repo-check violation${failures === 1 ? '' : 's'}. Fix the cause; do not weaken the check.`,
  );
  process.exit(1);
}
console.log(`repo checks: ${modules.length} passed`);
