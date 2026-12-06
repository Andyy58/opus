// Hashes for the page's inline boot scripts, for the content-security policy (astro.config.ts § security). Astro
// hashes the scripts and styles it bundles; the ones written with `is:inline` it leaves alone, so each is hashed
// here, at build time, from the very string that is written into the page.
import { createHash } from 'node:crypto';

export type CspHash = `sha256-${string}`;

export function scriptHash(source: string): CspHash {
  return `sha256-${createHash('sha256').update(source).digest('base64')}`;
}
