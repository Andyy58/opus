# Plan 001 — Rebuild the prototype

Goal: the single-file prototype (kept in `reference/` while this plan ran, since removed), reproduced on the
architecture in `ARCHITECTURE.md` and the rules in `docs/design.md`, in English and Chinese, light theme.

**Status: complete** (2026-12-06).

Each milestone ends with `pnpm check` and `pnpm build` passing and the site runnable. Milestones marked ∥ can be
worked on at the same time because they own different folders.

## Milestones

- [x] **M0 — Harness and scaffold.** Docs, enforced checks, CI, Netlify config, an empty two-language page with
      its 404s.
- [x] **M1 — Foundation.** Tokens, base styles, fonts; layout, header, footer with the opus number; dictionaries
      (English from the prototype, Chinese from its rough table); i18n runtime and both seal switches with the
      animated swap; signals; frame loop; preferences; theme plumbing; no-op telemetry. Section shells with their
      static content (works list, notes, coda) rendered by Astro.
- [x] **M2 — Music.** ∥ MIDI converter and Vite plugin (tested); `core/score`, `core/transport` (tested); audio
      engine; synth instrument; sampled instrument (samples from smplr's host; self-hosting was dropped, see
      decisions.md); the `music` facade; the sound switch and its taste.
- [x] **M3 — Stage.** ∥ Colour accounting (tested), the meter and its wreath; wash; petals; ripples; string physics
      and renderer.
- [x] **M4 — Sections.** Hero staff (nav and instrument); experience roll; works rows with incipits and strings;
      notes; coda with the duet.
- [x] **M5 — Bottom bar.** Keyboard, the string edge and key clipping, the lid, the programme.
- [x] **M6 — Finish.** Accessibility pass, performance pass, content-security policy, metadata, README.
- [x] **After the owner's walk-through.** Remove `reference/` from the repo (the owner wants the prototype kept here
      as a reference until the build is finished) and drop the pointers to it from `AGENTS.md`, `ARCHITECTURE.md`
      and `docs/tech-debt.md`.

Later, each its own plan: dark theme; careful Chinese copy (the owner's).

## Progress log

- 2026-12-05 — Plan written. M0 started.
- 2026-12-05 — M0 done: Astro 7.4, TypeScript 6.0, ESLint 10, Vitest 5. Every hard rule in AGENTS.md was shown to
  fail with a fix-it message before being accepted. The language switch works in place on the skeleton page.
- 2026-12-05 — M1, M2 and M3 done in parallel by three sub-agents and integrated. The three MIDI files convert to
  exactly the prototype's note arrays. Piano samples load from smplr's host (see decisions.md). Sound, scroll-play and note-to-colour wiring are not connected yet.
- 2026-12-05 — M4 and M5 done by four sub-agents (staff, roll, works, bottom bar) with a fifth wiring sound,
  scroll-play, note-to-colour and Umami telemetry; integrated and reviewed against the prototype at 1440 × 900 and
  375 × 812 in both languages. Review fixes: works rows open one at a time with the first open and a mouse crossing
  a row plays a soft step (as the prototype); the hidden tune and the petals at the end of a piece were ported; the
  colour and canvas helpers are exported from `@/stage` instead of being imported from its files. Not yet checked
  by ear or at full frame rate: the sampled piano's sound, animation feel, reduced-motion paths.
- 2026-12-05 — M6 done. Content-security policy through Astro's `security.csp` (checked on the built site: no
  violations with sound on, the language switched, the lid closed and the samples loading). Link-preview metadata.
  Accessibility checked by script on the built page: every control named, no image without alt, headings in order,
  landmarks labelled, a skip link, 37 tab stops in reading order, nothing focusable inside hidden content.
  Performance: about 80 KB of script and 42 KB of styles before compression at load, fonts 122 KB (one preloaded);
  pieces, the sampled piano and its samples load after the first gesture. Left for the owner: listen, look, and say
  when `reference/` can go.

- 2026-12-05 — The owner's first walk-through. The music model changed: a touch now plays a beat, not a step
  (beats are read from the MIDI at build time). Also the roll, works hover, the lid and its tab, the header, the
  duet, the Coda's heading and a frame of lag. The harness documents were revised to match and decisions.md was
  consolidated. All in docs/decisions.md.
- 2026-12-06 — The owner had `reference/` removed, with the rules and harness pieces that pointed at it. The plan
  is complete; what remains is in docs/tech-debt.md.

## Decisions made along the way

Record here anything decided while executing that is local to this plan; anything lasting goes to `docs/decisions.md`.
