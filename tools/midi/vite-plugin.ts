// Vite plugin: `import notes, { beats } from './piece.mid'` (static or dynamic) yields the compact note array from
// convert.ts and the indices of the notes that begin each beat, so the browser never parses MIDI
// (ARCHITECTURE.md § Music). `import opening from './piece.mid?from=<note>&opening'` yields only the right hand's
// first bars from that note on (convert.ts `opening`; `split=<pitch>`, `bpm=<tempo>` and `rest=<quarter notes>`
// are its other options),
// small enough to ship with the page. `import played from './piece.mid?played'` yields every distinct
// [pitch, velocity] the piece plays and its longest hold, from which the sampled piano picks and trims the
// recordings it loads (core/piano.ts). Registered in astro.config.ts; Vitest picks it up
// through getViteConfig.
import { readFile } from 'node:fs/promises';
import type { ViteUserConfig } from 'astro';
import { beatStarts, convertMidi, opening, played } from './convert.ts';

// Vite itself is Astro's dependency, not ours, so its Plugin type is reached through Astro's config type.
type Plugin = Extract<NonNullable<ViteUserConfig['plugins']>[number], { name: string }>;

const MIDI = /\.midi?$/i;

interface VitestHook {
  defineCacheKeyGenerator(generate: (context: { id: string }) => string | false | undefined): void;
}

export function midiPlugin(): Plugin {
  return {
    name: 'opus:midi',
    enforce: 'pre',
    async load(id) {
      const file = id.split('?')[0] ?? id;
      if (!MIDI.test(file)) return null;
      this.addWatchFile(file);
      const bytes = new Uint8Array(await readFile(file));
      const query = new URLSearchParams(id.slice(file.length + 1));
      if (query.has('opening')) {
        const number = (name: string): number | undefined => (query.has(name) ? Number(query.get(name)) : undefined);
        const data = opening(bytes, {
          from: number('from'),
          split: number('split'),
          bpm: number('bpm'),
          rest: number('rest'),
        });
        return { code: `export default ${JSON.stringify(data)};\n`, map: null };
      }
      if (query.has('played')) {
        return { code: `export default ${JSON.stringify(played(convertMidi(bytes)))};\n`, map: null };
      }
      const notes = JSON.stringify(convertMidi(bytes));
      const beats = JSON.stringify(beatStarts(bytes));
      return { code: `export default ${notes};\nexport const beats = ${beats};\n`, map: null };
    },
    // Vitest keeps transformed modules on disk, keyed by the file's own content. A .mid's result also depends on
    // the converter, so a cached copy would outlive a change to convert.ts: never cache these.
    configureVitest({ defineCacheKeyGenerator }: VitestHook) {
      defineCacheKeyGenerator(({ id }) => (MIDI.test(id.split('?')[0] ?? id) ? false : undefined));
    },
  } as Plugin;
}
