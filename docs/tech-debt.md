# Tech debt

One line each: what the shortcut is, and what would retire it. Remove the line when it is paid.

- Chinese copy is a rough machine translation → the owner reviews `src/content/i18n/zh.ts`.
- Dark theme tokens are stubs that repeat the light values → design the night palette once the light site is complete.
- Telemetry has only a no-op sink → wire a provider when the owner chooses one (see decisions.md).
- Provenance of two assets is unrecorded: the pixel-art duet in the Coda and the Pavane MIDI file → note the source
  and licence of each, or replace them.
- `reference/` (the prototype, its images and source MIDI) is in this public repo only while the rebuild is under way →
  remove it when plan 001 is finished; the prototypes live in the private `portfolio-site-ideas` project.
- pnpm is pinned to the major installed on the owner's machine (10.x), not the newest → bump when convenient.
- Three hard rules are only partly mechanical: "no sound library outside `src/audio/`" (add the import ban when the
  library is installed in M2), "canvases read colours through `@/platform/theme`" (the colour check catches literals,
  not the route), and "no user-facing literals" (misses literal attributes in `.astro` and strings passed through
  variables) → tighten each when it first lets something through.
