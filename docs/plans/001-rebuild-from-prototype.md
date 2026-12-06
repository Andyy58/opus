# Plan 001 — Rebuild the prototype

Goal: the site in `reference/prototype/opus-april.html`, reproduced on the architecture in `ARCHITECTURE.md` and the
rules in `docs/design.md`, in English and Chinese, light theme.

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
      engine; synth instrument; sampled instrument with self-hosted samples; the `music` facade; the sound switch
      and its taste.
- [x] **M3 — Stage.** ∥ Colour accounting (tested), the meter and its wreath; wash; petals; ripples; string physics
      and renderer.
- [ ] **M4 — Sections.** Hero staff (nav and instrument); experience roll; works rows with incipits and strings;
      notes; coda with the duet.
- [ ] **M5 — Bottom bar.** Keyboard, the string edge and key clipping, the lid, the programme.
- [ ] **M6 — Finish.** Accessibility pass, performance pass, content-security policy, metadata, README.
      Remove `reference/` from the repo (the owner wants the prototype kept here only as a reference while building)
      and drop the pointers to it from `AGENTS.md`.

Later, each its own plan: dark theme; telemetry provider; careful Chinese copy.

## Progress log

- 2026-12-05 — Plan written. M0 started.
- 2026-12-05 — M0 done: Astro 7.4, TypeScript 6.0, ESLint 10, Vitest 5. Every hard rule in AGENTS.md was shown to
  fail with a fix-it message before being accepted. The language switch works in place on the skeleton page.
- 2026-12-05 — M1, M2 and M3 done in parallel by three sub-agents and integrated. The three MIDI files convert to
  exactly the prototype's note arrays. Piano samples load from smplr's host for now (see decisions.md), so
  "self-hosted samples" in M2 is deferred. Sound, scroll-play and note-to-colour wiring are not connected yet.

## Decisions made along the way

Record here anything decided while executing that is local to this plan; anything lasting goes to `docs/decisions.md`.
