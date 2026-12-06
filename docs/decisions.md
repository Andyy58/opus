# Decisions

Dated, short, newest last. One entry per decision: what was decided and why. If a decision changes a rule, the rule's
home (`design.md`, `ARCHITECTURE.md` or `AGENTS.md`) is updated in the same change.

## 2026-12-05 — Rebuild the prototype as "opus"

The single-file prototype (`reference/prototype/`) is the behaviour spec. The rebuild reproduces it in maintainable
code. The project is named opus; releases are numbered "Op. 01, 02, …" and the number is shown small near the bottom
of the page.

## 2026-12-05 — Stack: Astro (static) + TypeScript, no UI framework

The site is content-light and interaction-heavy (canvas, Web Audio). Astro gives prerendered pages for two languages
and bundles plain TypeScript modules; a UI framework would add weight and nothing we need. TypeScript is pinned to
6.0.x because the linter and `astro check` do not yet support 7. pnpm, Vitest, ESLint + Prettier.

## 2026-12-05 — Hand-build the parts that are the site

The sequencer, canvas layers, piano roll, i18n runtime, theme switch and MIDI conversion are small and specific, so
they are written here. Libraries are used for MIDI parsing at build time and for the sampled piano, each behind an
interface of ours.

## 2026-12-05 — One music engine, pieces as files

Every sound routes through one engine with one shared position per piece, so pacing is identical everywhere. A piece
is a `.mid` plus a small metadata file in `src/content/pieces/`.

## 2026-12-05 — Piano sound: sampled, swappable

The prototype's hand-written additive synth sounds synthetic. Use `smplr`'s Splendid Grand Piano (MIT code,
public-domain samples) with self-hosted samples, loading a subset first; keep the synth as the instant stand-in.
Runner-up if pedal realism ever matters: `spessasynth_lib` with a CC0 piano SoundFont (heavier, needs a worklet).
Both sit behind `Instrument`, so swapping is one file. Sustain pedal is folded into note lengths at build time, so the
instrument needs no pedal support.

## 2026-12-05 — Languages: `/` and `/zh/`, switched in place

Both pages are prerendered from the same dictionaries; the switch swaps text without a load so music continues.
Chinese-language browsers are sent to `/zh/` by a CDN redirect unless the visitor has chosen otherwise.
The first Chinese text is a rough machine pass and needs the owner's review.

## 2026-12-05 — Light theme first

Themes are centralised tokens from day one, with the dark block stubbed. Dark mode is designed after the light site is
complete; components must never assume a light page.

## 2026-12-05 — Header keeps the name and the movement

Top left is the favicon mark followed by the name and the current movement's marking. The owner liked having both.

## 2026-12-05 — Both seals switch language, and the switch is animated

The hero's large seal is a switch as well as the header's. Any jarring change of text or size on switching is
animated.

## 2026-12-05 — Favicon: the uncoloured mark

Chosen over the pink variant.

## 2026-12-05 — Hosting: Netlify, Personal plan

Production deploys from `main`; previews from pull requests. Each production deploy costs credits (15 of 1,000 a
month), so `main` is not a scratch branch. Netlify's own analytics are dashboard switches and need no code; they
cannot receive custom events.

## 2026-12-05 — Telemetry behind an interface; provider undecided

Code reports through `platform/telemetry` with a no-op default sink. Candidate provider: Umami Cloud (free tier,
cookieless, proxied through our domain), plus `web-vitals`. No vendor is wired until the owner chooses.

## 2026-12-05 — The repository is public

It is a portfolio; the source is part of it.

## 2026-12-05 — Testing and delegation

Few tests, of behaviour only; no browser tests. Well-scoped coding work is delegated to sub-agents, preferably on a
faster and cheaper model than the one orchestrating; the harness exists so their work follows these rules.

## 2026-12-05 — Decisions are recorded here, and rules are offered to the harness

Agents record decisions as they are made, and ask the owner whether something discussed should become a standing rule
or an enforced check.

## 2026-12-05 — The prototype stays in `reference/` until the rebuild is done

It is a useful reference while building. When plan 001 is finished it is removed from this repository; all prototypes
are kept in the owner's private `portfolio-site-ideas` project.

## 2026-12-05 — No telemetry in the code

Supersedes "Telemetry behind an interface". The owner wants only what Netlify provides from its dashboard (Web
Analytics, and Real User Monitoring if the plan includes it); if that is nothing, that is fine. The telemetry module
was removed rather than left as a seam nothing uses.

## 2026-12-05 — The owner will write the Chinese copy

Agents keep `zh.ts` complete and structurally in step with `en.ts` using rough translations, and leave the wording
to the owner.

## 2026-12-05 — Company logos live in the repo

The owner supplied the Rundoo logo (`src/assets/logos/rundoo.png`). The other companies' logos are copied from the
old site into `src/assets/logos/` when the Experience section is built; none load from another host.

## 2026-12-05 — Licence: MIT for code, content reserved

The code is MIT so others can learn from and reuse it. The owner's content (biography and experience text, name,
favicon mark, visual design) is all rights reserved, so the site cannot lawfully be republished as someone else's
portfolio. Third-party material (logos, the university seal, the pixel-art duet, MIDI performances, piano samples)
keeps its own terms. Stated in `LICENSE` and README § Licence.

## 2026-12-05 — Dependencies added for music

- `smplr` (runtime, lazy chunk): the sampled piano. Sample decoding, velocity layers, nearest-sample fallback and
  voice stealing are already debugged there; it is used only in `src/audio/instruments/sampled.ts`.
- `midi-file` (dev): parses MIDI bytes at build time for `tools/midi/`. Everything after parsing (tempo map, pedal
  folding, trimming) is ours and is tested against the prototype's arrays.
- `@types/node` (dev): types for the build-time Vite plugin, which reads files.

## 2026-12-05 — Piano samples load from smplr's host for now

To try the sampled piano without committing megabytes of audio, samples come from smplr's public host
(first subset about 2.7 MB; the full four-layer set is about 20 MB). If the owner likes the sound, a trimmed set
(two or three velocity layers) is self-hosted before launch.

## 2026-12-05 — Umami telemetry, approved by the owner

Supersedes "No telemetry in the code". Umami Cloud, cookieless, behind `platform/telemetry`; see that entry's
follow-up when the integration lands.

## 2026-12-05 — Umami telemetry

The integration that follows from the entry above; it supersedes "No telemetry in the code" (and with it the older
"Telemetry behind an interface", whose seam it brings back). Rules in ARCHITECTURE.md § Telemetry and AGENTS.md
hard rule 9.

- **Provider and loading.** Umami Cloud, free tier, cookieless. The tracker loads only in production builds, from
  `/stats/script.js`, and posts to `/stats/api/send`; both are Netlify proxy rewrites (status 200) to
  `cloud.umami.is` and `gateway.umami.is` (the Cloud collector named in Umami's docs). First-party serving keeps the
  visitor's browser off third-party hosts and leaves the coming content-security policy at `'self'`.
- **Privacy posture.** No cookies or storage, no identifiers, Do Not Track honoured (`data-do-not-track`), query
  strings and fragments not collected, counted only on `azyyang.dev` (`data-domains`), so previews and local
  builds send nothing. Event properties are ids and enumerations only; the one free-form value is an error message,
  cut to ~80 characters with addresses removed, deduplicated, at most three per page view.
- **Events, and why each earns its place** (page views come from the tracker itself):
  - `sound {on}` — whether visitors take up the site's central invitation (the initial value is not reported).
  - `piece {id}` — whether the programme is found and which pieces people choose.
  - `language {to}` — how much the Chinese page is used, to judge the effort the copy deserves.
  - `movement {id}` — how far down people read; once per section per page view. The overture is left out: it is
    the page view itself.
  - `work {id}` — which projects people open; once per row per page view.
  - `outbound {to}` — which links are followed, as `github`, `linkedin`, `resume`, `project` or `other`; never the URL.
  - `colour-full` — whether anyone reaches full colour, the page's one reward.
  - `error {message}` — to hear about breakage on browsers the owner does not test.
- **Left out.** The bottom bar's lid and the roll's play-through: interface preferences that answer no question the
  owner has asked, and each new event is one more thing to keep honest. Add them if a question comes up.
- **Recorded centrally.** `features/telemetry/` observes signals and the DOM; no other feature calls `track()`, so
  telemetry can be removed by deleting one folder, one platform module and the script tag.

## 2026-12-05 — Review fixes: the works rows and the bar follow the prototype

Decided by the agent while reviewing the integrated build, under the owner's instruction to fix what does not
behave as expected: works rows open one at a time with the first open (not several), a mouse crossing a row plays a
soft step, a piece played to its end is answered with petals, and the hidden seven-note tune is kept. `music.strike`
sounds one key outside the piece for the bottom bar's keyboard. Rules in docs/design.md § Sections and § Bottom bar.

## 2026-12-05 — Content-security policy: Astro's, as a `<meta>`

Astro's `security.csp` writes the policy into each page with hashes of the scripts and styles it bundles, so the
policy cannot drift from the build and can be tested locally with `astro preview`. A header in `netlify.toml` would
need hand-kept hashes and could only be tested in production. Costs accepted: style attributes are allowed
(`style-src-attr 'unsafe-inline'`, for the custom properties that carry layout values), inline scripts written with
`is:inline` must add their own hash, and `frame-ancestors` stays an `X-Frame-Options` header. The samples' host is
the only third-party origin, until the samples are self-hosted.

## 2026-12-05 — Owner's first walk-through

What the owner asked for after trying the built site, and what was decided. The rules are in docs/design.md.

- **One gesture, one step.** A sweep across the staff asked for a step per line crossed; the first sounded and the
  transport queued two more, so every strum played three, the last two after the hand had gone. A strum is now one
  touch and declines to wait (`next({ wait: false })`), as does a cursor crossing a works row. Clicks, page
  scrolling and the roll still queue two deep. A strum's speed still colours its loudness, over a narrower range.
- **The roll plays as it turns**, however it is moved (one step a month and one where a role begins), as in the
  prototype; the rebuild had limited this to "Play through".
- **Resting on the works catalogue plays the piece**, like resting on the staff.
- **The lid no longer jolts the page.** The hero is sized by the open bar's height, so it never reflows; the room
  the page leaves for the bar follows the lid's tab while it moves. (The prototype jumped here too.)
- **A layer that wakes draws in the same frame.** The frame loop remembers whether an element was on screen, so the
  roll's fill no longer trails the playhead by a frame or two each time scrolling resumes.
- **The header's nav is centred** (a three-column grid) and the sides give up, in turn, the switch's "turn on", the
  movement's marking, the colour tag and finally the nav as the page narrows.
- **The duet waits**: only at the very end of the page, only in full colour, and after a pause.
- **The Coda's heading has looser leading**, so "play" no longer touches "something".
