# Tech debt

One line each: what the shortcut is, and what would retire it. Remove the line when it is paid.

- Chinese copy is a rough machine translation → the owner will rewrite `src/content/i18n/zh.ts`; agents keep
  it complete and in step with English, but do not polish it.
- Dark theme tokens are stubs that repeat the light values → design the night palette once the light site is complete.
- Provenance of two assets is unrecorded: the pixel-art duet in the Coda and the Pavane MIDI file → note the source
  and licence of each, or replace them.
- `reference/` (the prototype, its images and source MIDI) is in this public repo only while the rebuild is under way →
  remove it when plan 001 is finished; the prototypes live in the private `portfolio-site-ideas` project.
- pnpm is pinned to the major installed on the owner's machine (10.x), not the newest → bump when convenient.
- Two hard rules are only partly mechanical: "canvases read colours through `@/platform/theme`" (the colour check
  catches literals, not the route) and "no user-facing literals" (misses literal attributes in `.astro` and strings
  passed through variables) → tighten each when it first lets something through.
- Chinese titles and subtitles of the pieces (`src/content/pieces/*.ts`) are rough, like the rest of the Chinese.
- Link previews have no image (`og:image`) → draw a 1200 × 630 card in the site's style and add it to
  `layouts/Base.astro`.
- No sitemap or robots.txt: two URLs, each with a canonical link and hreflang alternates → add them if search
  consoles ask.
- Reduced-motion paths have been read in code but not checked on a real device → try the site with the system's
  reduce-motion setting on; fix what it turns up.
- A touch now sounds several notes and each adds 1% of colour, so colour arrives two to three times faster per touch
  than when a touch was one chord → retune `NOTE` in `core/bloom.ts` if the owner finds it too quick.
- The Netlify analytics proxy forwards the visitor's address only as Netlify passes it on (`X-Forwarded-For`) →
  after the first production deploy, check that Umami's countries look plausible; if every visit comes from one
  place, move the collector proxy into a small edge function that sets the header.
- Umami's tracker is proxied unpinned (whatever `cloud.umami.is/script.js` serves) → acceptable for a first-party
  analytics script from the chosen provider; pin or self-host it if it ever misbehaves.
