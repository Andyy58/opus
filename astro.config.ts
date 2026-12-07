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
    // An engraver's script, as on the title page of old sheet music: only for the greeting the bio opens with
    // (components/sections/Notes.astro; docs/decisions.md).
    {
      name: 'Pinyon Script',
      cssVariable: '--font-script',
      provider: fontProviders.fontsource(),
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Snell Roundhand', 'cursive'],
    },
  ],
  // Content-security policy, written into each page as a <meta> with hashes of our own scripts and styles
  // (ARCHITECTURE.md § Build and deploy). Everything is same-origin except the piano samples and the collector of
  // Netlify's Real User Monitoring, whose script Netlify adds to the deployed page (ARCHITECTURE.md § Telemetry).
  // Netlify's docs do not name that host; it is the one the script was seen reporting to.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://smpldsnds.github.io https://ingesteer.services-prod.nsvcs.net",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: { resources: ["'self'"] },
      // Layout values reach CSS as custom properties in style attributes (--i, --x, …), so those are allowed.
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
  // `.mid` imports become compact note arrays at build time (ARCHITECTURE.md § Music).
  vite: { plugins: [midiPlugin()] },
});
