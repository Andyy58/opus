// Vite plugin: `import notes from './piece.mid'` (static or dynamic) yields the compact note array from convert.ts,
// so the browser never parses MIDI (ARCHITECTURE.md § Music). Registered in astro.config.ts; Vitest picks it up
// through getViteConfig.
import { readFile } from 'node:fs/promises';
import type { ViteUserConfig } from 'astro';
import { convertMidi } from './convert.ts';

// Vite itself is Astro's dependency, not ours, so its Plugin type is reached through Astro's config type.
type Plugin = Extract<NonNullable<ViteUserConfig['plugins']>[number], { name: string }>;

const MIDI = /\.midi?$/i;

export function midiPlugin(): Plugin {
  return {
    name: 'opus:midi',
    enforce: 'pre',
    async load(id) {
      const file = id.split('?')[0] ?? id;
      if (!MIDI.test(file)) return null;
      this.addWatchFile(file);
      const notes = convertMidi(new Uint8Array(await readFile(file)));
      return { code: `export default ${JSON.stringify(notes)};\n`, map: null };
    },
  };
}
