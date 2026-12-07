# Tech debt

One line each: what the shortcut is, and what would retire it. Remove the line when it is paid.

- Dark theme tokens are stubs that repeat the light values → design the night palette once the light site is complete.
- Three of the MIDI files come from BitMidi (bitmidi.com), which states no licence for them; the fourth (Clair de
  lune) was supplied by the owner, its source not recorded, and carries a copyright notice with no holder named;
  the source of the pixel-art duet in the Coda is not known. The owner accepts these → replace any of them if a
  question of rights comes up.
- pnpm is pinned to the major installed on the owner's machine (10.x), not the newest → bump when convenient.
- Two hard rules are only partly mechanical: "canvases read colours through `@/platform/theme`" (the colour check
  catches literals, not the route) and "no user-facing literals" (misses literal attributes in `.astro` and strings
  passed through variables) → tighten each when it first lets something through.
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
- The Experience roll's last stretch of closing (`--c`: the band of months thinning, the row, notes and logos growing smaller) changes sizes inside the roll each scroll frame rather than moving layers. It is short (24 px of scroll) and measured under 1 ms a frame; turn it into moves if it ever shows.
- Where the role's card is cut off under the pinned bar (`--cut`, `features/roll/pin.ts`) is written by script each
  scroll frame, against ARCHITECTURE.md § Performance: in a fast scroll the edge can trail the bar by a frame, a few
  pixels of text inside the bar's foot → cut it off by the page's own scrolling (a clipping box pinned under the
  bar), or give roll and bar a ground, if it ever shows.
