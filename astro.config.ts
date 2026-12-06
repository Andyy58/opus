// Astro configuration: a fully static, two-language site (English at /, Chinese at /zh/) with self-hosted fonts.
import { defineConfig, fontProviders } from 'astro/config';
import { midiPlugin } from './tools/midi/vite-plugin.ts';

export default defineConfig({
  site: 'https://azyyang.dev',
  output: 'static',
  // Directory URLs with a trailing slash everywhere, so `/zh/` and `/` are the canonical forms the
  // language switch writes with history.replaceState.
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh'],
    routing: { prefixDefaultLocale: false },
  },
  // Downloaded at build time and served from our own origin (ARCHITECTURE.md § Performance).
  // Chinese uses system faces, so only the latin subset is fetched.
  fonts: [
    {
      name: 'Cormorant Garamond',
      cssVariable: '--font-serif',
      provider: fontProviders.fontsource(),
      weights: ['400 700'],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['Garamond', 'Times New Roman', 'serif'],
    },
    {
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      provider: fontProviders.fontsource(),
      weights: [400, 500, 600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-monospace', 'Menlo', 'monospace'],
    },
  ],
  // `.mid` imports become compact note arrays at build time (ARCHITECTURE.md § Music).
  vite: { plugins: [midiPlugin()] },
});
