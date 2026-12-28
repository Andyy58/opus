# Decisions

What has been decided and why, dated, newest last. One entry per decision that still stands. When a decision is
replaced, its entry is rewritten or removed (git keeps the history) so that nothing here contradicts the rules. If a
decision changes a rule, the rule's home (`design.md`, `ARCHITECTURE.md` or `AGENTS.md`) is updated in the same
change.

## 2026-12-05 — Rebuild the prototype as "opus"

The site began as a single-file prototype, which was the behaviour spec while it was rebuilt in maintainable code.
The project is named opus; releases are numbered "Op. 01, 02, …" and the number is shown small near the bottom
of the page. The prototype was kept in this repository (`reference/`) during the rebuild and removed when the owner
said it was done (see the entry of 2026-12-06 below); all prototypes are kept in the owner's private
`portfolio-site-ideas` project.

## 2026-12-05 — Stack: Astro (static) + TypeScript, no UI framework

The site is content-light and interaction-heavy (canvas, Web Audio). Astro gives prerendered pages for two languages
and bundles plain TypeScript modules; a UI framework would add weight and nothing we need. TypeScript is pinned to
6.0.x because the linter and `astro check` do not yet support 7. pnpm, Vitest, ESLint + Prettier.

## 2026-12-05 — Hand-build the parts that are the site

The transport, canvas layers, piano roll, i18n runtime, theme switch and MIDI conversion are small and specific, so
they are written here. Libraries are used only where the work is generic and already debugged, each behind an
interface of ours:

- `smplr` (runtime, lazy chunk): the sampled piano. Used only in `src/audio/instruments/sampled.ts`.
- `midi-file` (dev): parses MIDI bytes at build time for `tools/midi/`. Everything after parsing (tempo map, pedal
  folding, trimming, beats) is ours and is tested against the prototype's arrays.
- `@types/node` (dev): types for the build-time Vite plugin, which reads files.

## 2026-12-05 — One music engine, pieces as files

Every sound routes through one engine with one shared position per piece, so every source behaves the same. A piece
is a `.mid` plus a small metadata file in `src/content/pieces/`.

## 2026-12-05 — Piano sound: sampled, swappable

The prototype's hand-written additive synth sounds synthetic. The piano is `smplr`'s Splendid Grand Piano (MIT code,
public-domain samples), with the synth as the instant stand-in while samples load. Both sit behind `Instrument`, so
another library is one file; the runner-up, if pedal realism ever matters, is `spessasynth_lib` with a CC0 SoundFont
(heavier, needs a worklet). The sustain pedal is folded into note lengths at build time, so no instrument needs
pedal support. The samples load from smplr's public host (about 2.7 MB for the first subset, about 10 MB in all: see
the entry of 2026-12-06 on which recordings load) and
stay there: the owner approved the sound and decided against self-hosting, which would add megabytes of audio to
the repository for little gain. If that host is ever unreachable, the synth still plays.

**Loudness is the recording's.** A note is sent to the piano at the MIDI velocity it was recorded with. The
prototype reshaped velocities for its synth (`(v / 100) ^ 1.3`), which on the sampled piano pushed a seventh of the
étude's notes into the fortissimo samples and the loudest to full force; the owner heard them as far too loud. Two
things made it sound different from one time to the next: touches had their own, flatter loudness (since removed),
and the first, small download holds two of the five velocity layers — notes outside them were dropped by `smplr`
until the full set arrived, and are now played within those two layers meanwhile.

## 2026-12-05 — Languages: `/` and `/zh/`, switched in place

Both pages are prerendered from the same dictionaries; the switch swaps text without a load so music continues, and
the swap is animated. Both the header seal and the hero's large seal switch. Chinese-language browsers are sent to
`/zh/` unless the visitor has chosen otherwise (how: the entry of 2026-12-27). The owner will write the Chinese copy;
agents keep `zh.ts` complete and structurally in step with `en.ts` using rough translations, and leave the wording
alone.

## 2026-12-05 — Light theme first

Themes are centralised tokens from day one, with the dark block stubbed. Dark mode is designed after the light site is
complete; components must never assume a light page.

## 2026-12-05 — Header: name, movement, and a centred nav

Top left is the favicon mark (the uncoloured one, chosen over the pink variant) followed by the name and the current
movement's marking; the owner liked having both. The nav sits in the middle of the page in a three-column grid, so
it does not move when the things beside it change width; as the page narrows the sides give up, in turn, the sound
switch's "turn on", the movement's marking, the colour tag, and last the nav.

## 2026-12-05 — Hosting: Netlify, Personal plan

Production deploys from `main`; previews from pull requests. Each production deploy costs credits (15 of 1,000 a
month), so `main` is not a scratch branch. Netlify's own analytics are dashboard switches and need no code; they
cannot receive custom events.

## 2026-12-05 — The repository is public, MIT for code, content reserved

It is a portfolio; the source is part of it. The code is MIT so others can learn from and reuse it. The owner's
content (biography and experience text, name, favicon mark, visual design) is all rights reserved, so the site cannot
lawfully be republished as someone else's portfolio. Third-party material (logos, the university seal, the pixel-art
duet, MIDI performances, piano samples) keeps its own terms. Stated in `LICENSE` and README § Licence. Company
logos live in `src/assets/logos/`; none load from another host.

## 2026-12-05 — How the work is done

Few tests, of behaviour only; no browser tests. Well-scoped coding work is delegated to sub-agents, preferably on a
faster and cheaper model than the one orchestrating; the harness exists so their work follows these rules. The
orchestrating agent reviews what comes back by running the site, and fixes what does not behave as expected. Agents
record decisions here as they are made, and ask the owner whether something discussed should become a standing rule
or an enforced check.

## 2026-12-05 — Telemetry: Umami Cloud, behind one module

Approved by the owner after first deciding against any telemetry in code. Rules in ARCHITECTURE.md § Telemetry and
AGENTS.md hard rule 9.

- **Provider and loading.** Umami Cloud, free tier, cookieless. The tracker loads only in production builds, from
  `/stats/script.js`, a Netlify proxy rewrite (status 200) to `cloud.umami.is`, and posts to `/stats/api/send`, an
  edge function that passes reports on to `gateway.umami.is` (see the second entry of 2026-12-08), so the visitor's
  browser talks only to our domain.
- **Privacy posture.** No cookies or storage, no identifiers of our own, Do Not Track honoured, fragments not
  collected, and of a query string only its campaign tags (`utm_*`; see the entries of 2026-12-08), counted only on
  `azyyang.dev`, so previews and local builds send nothing. Umami receives the visitor's address, as it would without
  a proxy. Event properties are ids and enumerations only; the one free-form value is an error message, cut to ~80 characters with addresses removed,
  deduplicated, at most three per page view.
- **Events, and why each earns its place** (page views come from the tracker itself):
  - `sound {on, from}` — which control changed the sound setting. Skip initial and restored preferences.
  - `music-play {from, id, sound}` — separate deliberate playback from automatic starts in the Coda.
  - `piano-play {method}` and `hidden-tune` — whether visitors discover the keyboard and its secret.
  - `piece {id}` — whether the programme is found and which pieces people choose.
  - `language {to}` — how much the Chinese page is used, to judge the effort the copy deserves.
  - `movement {id}` — which sections cross the reading band, once per section per page load. The page view covers
    the overture. `navigation {from, to}` records deliberate jumps separately.
  - `experience-use {method}` and `experience-view {id, depth, via}` measure timeline use and how many roles
    visitors pause on. See the 2026-12-15 entry below.
  - `work {id}` — which projects people open, once per row per page view. The initially expanded row only
    counts if the visitor closes and reopens it.
  - `work-view {id}` and `project-link {id}` — which descriptions get a pause and which projects earn a click.
  - `outbound {to}` — which links are followed, as `github`, `linkedin`, `resume`, `project` or `other`; never the URL.
  - `colour-25`, `colour-50`, `colour-75` and `colour-full` — how much colour visitors see.
  - `error {message}` — to hear about breakage on browsers the owner does not test.
- **Left out.** The bottom bar's lid is an interface preference the owner has no need to measure.
- **Recorded centrally.** `features/telemetry/` observes signals and the DOM; no other feature calls `track()`, so
  telemetry can be removed by deleting one folder, one platform module and the script tag.

## 2026-12-05 — Content-security policy: Astro's, as a `<meta>`

Astro's `security.csp` writes the policy into each page with hashes of the scripts and styles it bundles, so the
policy cannot drift from the build and can be tested locally with `astro preview`. A header in `netlify.toml` would
need hand-kept hashes and could only be tested in production. Costs accepted: style attributes are allowed
(`style-src-attr 'unsafe-inline'`, for the custom properties that carry layout values), inline scripts written with
`is:inline` must add their own hash, and `frame-ancestors` stays an `X-Frame-Options` header. The samples' host is
the only third-party origin.

## 2026-12-05 — A touch plays a beat

Decided with the owner while trying the built site; it replaces the prototype's model, in which a touch played one
step (a note or chord) and two further touches could queue. That model made a strum across the staff play three
steps, the last two after the hand had gone, and felt inconsistent. Now every touch plays the next beat of the piece
in its written rhythm, and a touch during a beat lets the next beat join it in time, one deep. Rules: docs/design.md
§ Music. Things that follow from it:

- **Beats come from the MIDI.** The converter marks a beat at each quarter note of the file's own grid (a note up to
  a sixty-fourth early belongs to the beat it leads into). A file written out against a grid, like 彩云追月, gets real
  beats; one played in freely, like the Pavane, gets even slices of about a beat.
- **Beats join at their written time**, so chained touches keep the piece's own tempo, rubato included. Only when
  whole beats of silence lie ahead is the wait shortened to one beat (the owner's "skip to the next beat that plays
  a note"). An earlier attempt ended every beat after the piece's usual beat length, which cut the longer ones short
  and made the tempo lurch.
- **One gesture is one touch.** A sweep across the staff is one strum however many lines it crosses and however
  slowly.
- **A touch is as loud as the recording.** Touches first had loudness of their own (a strum's speed, a fixed level
  for clicks, scrolling and the roll), which made them sound unlike the piece playing itself. The owner preferred
  the recording's own dynamics everywhere, so the kind or speed of a gesture no longer changes the volume.
- **Turning stops soon.** Scrolling and the roll send a stream of touches; one that comes early in a beat does not
  ask for another, so the music ends within about a beat of the turning.
- **The roll plays however it is moved**, as in the prototype; the rebuild had first limited this to "Play through".
- **The roll, second walk-through.** "Play through" winds back to the start first, silently, and then plays (it
  used to snap there). A gutter key chooses the role on its row. A held arrow key turns the roll steadily; stepping
  again at every key repeat restarted the glide each time and stuttered.
  The hint under the roll no longer says the page never waits for it; the rule itself stands.
- **Resting on the works catalogue plays**, like resting on the staff; a cursor only crossing a row plays one beat
  or nothing.

## 2026-12-05 — What the first walk-through changed elsewhere

- **Works rows** open one at a time with the first open, as in the prototype (the rebuild first allowed several).
- **The bottom bar** keeps the prototype's hidden seven-note tune and its shower of petals when a piece is played
  to its end; `music.strike` sounds one key outside the piece for its keyboard.
- **The lid does not jolt the page.** The hero is sized by the open bar's height, so it never reflows; the room the
  page leaves for the bar is a spacer at its end whose height follows the lid's tab. The tab stands on the string
  and is cut to it, like the keys. (The prototype jumped here, and its tab overlapped the line.)
- **The duet waits**: only at the very end of the page, only in full colour, only after a second there, and then
  over nine seconds. The owner asked for each of these in turn.
- **The Coda's heading has looser leading**, so "play" no longer touches "something".
- **A layer that wakes draws in the same frame.** The frame loop remembers whether an element was on screen, so the
  roll's fill no longer trails the playhead each time scrolling resumes.
- **Stage helpers come through `@/stage`.** Two features had imported them from files inside `src/stage/`.

## 2026-12-05 — The stage is imported only through `@/stage`, and the check enforces it

Asked of the owner and agreed. Sub-agents had twice reached into files inside `src/stage/`; a convention that is
broken on first contact is worth a rule. The same reasoning as for `@/audio`: the inside can be reorganised freely,
and the layer keeps one surface where its rules hold.

## 2026-12-05 — The bar's string shows progress, and the Pavane stays

The owner asked for the string along the bottom bar to show how far through the piece the position is: the played
part takes the highlight colour, so it is ink in monochrome and shows as colour arrives. The Pavane's file was played
in freely, so its beats are even slices rather than the music's own; the owner listened and is happy with it.

## 2026-12-05 — The sound setting is remembered

Asked for by the owner, so a returning visitor need not turn sound on each time. Browsers allow no sound before
the visitor's first click or key press, so that is when it comes back; until then the switch truthfully says off.

## 2026-12-06 — The page is written in the piece it plays

The owner asked for the staff's four noteheads to be the first four notes of the selected piece, and for each work's
incipit to be a bar of its right hand, in its real rhythm, sung at the piece's tempo on hover (the incipits had been
a walk seeded by the work's title, then eight notes in a row).

- **Made at build time.** The MIDI plugin makes a second, small module per piece,
  `<id>.mid?from=<start>&opening` (about 1 kB): the right hand's first eight distinct bars from where the page starts
  the piece — each chord's moment in the bar, its length and pitches, and the bar's length in ms — and the top note of
  the first four chords. A piece's `<id>.ts` imports it and hands it to `definePiece`, so it ships with the page and
  nothing waits for the notes to load.
- **Which notes are the right hand.** Its own track where the file has one (彩云追月). Where one track holds both
  hands, every note from a stated pitch up (`split=64` for the étude, whose right-hand figures lie from E4 up).
- **Where the bars are.** On the file's grid, counted from the first note. The Pavane was played in freely and its
  grid does not follow the bars, so its bars are counted in time at the marked tempo (`bpm=70`); they are close to
  the written bars, not exact.
- **How it is written.** The staff writes its four notes in their own octave where that is within a ledger line of
  the staff. An incipit folds its notes into the staff and spaces them by time. Each chord's value is how long it
  lasts until the next chord or the bar line, as the nearest written value (semiquaver to semibreve, triplets and
  dotted notes included); where most of a bar shares one value, near misses are written with it, since a hand never
  plays a run quite evenly. Short notes of one beat share a beam, a lone one has a flag, a triplet its 3. Rests are
  not written, and a held note under moving ones is written as short as the gap to the next chord. The first
  version drew every note as a crotchet, which the owner rightly read as wrong. Singing, each chord lifts at its
  moment, carrying its stretch of beam, and the bar repeats at its length in the piece.
- The étude is first in the programme, so the page opens with it.

## 2026-12-06 — What the third walk-through changed elsewhere

- **Works.** Opus itself is in the catalogue, in TkChess's place; the label is "Études & projects"; the earlier site is listed
  as "(prev)".
- **Notes.** The bio was rewritten from the owner's new draft, set smaller, and ends by pointing to the Coda for
  contact: the owner wants no outside links in the prose. The Chinese is a draft for the owner to revise.
- **Coda.** Links carry signs, which lift with the word, and a plucked rule (the GitHub and LinkedIn marks are their owners' trademarks, used
  to point at those sites). The closing line is one of a few, chosen at each visit; the owner supplied two ("Spring
  will be here soon.", "Let's go on a journey!"), and "Did it reach you?" is a third allusion to *Your Lie in April*.
  They stay general: this is an engineering portfolio, so none names music outright.
- **Résumé.** Served by the site itself from `public/resume.pdf` (the link used to point at the deployed domain,
  where this build had no file). To update it, replace that file.
- **Roll.** A held arrow key turns it at 4.5 months a second; 9 was too fast.

## 2026-12-06 — Pictures are WebP

The owner's rule: raster pictures in the repository are WebP, and an agent converts a PNG or JPEG before adding it
unless there is a good reason not to. It is the usual format for the web (smaller than PNG or JPEG at the same
quality, supported everywhere that matters), and `<Image>` serves WebP whatever the source, so the gain here is a
lighter repository and one habit. The exceptions: SVG for drawings, the favicon and touch icon in `public/` (Apple's
touch icon must be PNG), and a link-preview image if one is ever added, since some scrapers still refuse WebP.
The seal and the new Rundoo mark were converted, losslessly.

The owner then asked for it to be enforced, with keeping a PNG or JPEG a conscious decision. A picture cannot carry
a comment, so the check (`scripts/checks/pictures.mjs`) holds a `KEEP` list: each kept file with its reason. A PNG or
JPEG in `src/` or `public/` that is not listed fails, and so does a listed file that has gone.

## 2026-12-06 — Experience rewritten from the owner's notes

The bullets written that day were replaced on 2026-12-16 (below). The headline figures follow the owner's, except
BitGo's note, which keeps the 500+ tests beside the latency figure. The Rundoo mark was redrawn from a picture the
owner supplied (the picture did not arrive as a file); replace `src/assets/logos/rundoo.webp` with the original if the
shape or the blue is off.

The role showing has, at either side, the way to the role before and the one after: the roll is often out of sight
while a role is being read. They were first bare round arrow buttons, which the owner found out of keeping; each
is now the neighbour's own chip (logo and name, as over the roll) under a small caption, with an arrow on its outer
side. On one-column screens the two sit in a band across the top of the role.

## 2026-12-06 — The wash can be turned down

The owner's request: a visitor who finds the gradients hard to read over should be able to turn them down, without
losing the rest of the page's colour. Once the page is in full colour the header's colour tag ("In full colour")
becomes a button; it opens a slider from 0 to 100% that scales the background wash and nothing else.

- **Where the level lives.** In the stage (`washLevel`, `setWashLevel` from `@/stage`), written to `--wash` on the
  wash element, whose opacity is `--bloom × --wash`. Every other coloured thing mixes from `--bloom` alone, so it
  cannot follow the slider by accident. The control is `features/header/wash.ts` and `components/ColourTag.astro`.
- **Remembered** (the `wash` preference; all of it is the default and is not stored), and applied from the start of
  a later visit, though the slider itself only appears again at full colour.
- **Narrow headers.** The tag's words are hidden below 1250px because the meter says the same, but the meter is gone
  at full colour, which is when the slider matters. So there the tag comes back as its dot alone, still the button.
  This is my addition, not the owner's request; say so if it should go.
- **The slider** is a staff line with a notehead on it, the line in the highlight colour as far as the notehead.

Also from the owner the same day: the Ensemble is six lists (languages, libraries and frameworks, databases and
search, tools and infrastructure, software and systems, AI and ML), each label over its list because the labels are
too long to stand beside them; and Chase Auto Parts was in Mississauga. The Chinese for both is a draft.

## 2026-12-06 — The prototype has left the repository

The owner called the rebuild finished enough to stand alone: `reference/` (the single-file prototype, its images, the
source MIDI and the script that turned it into note arrays) is removed, with everything that pointed at it: the row
in `AGENTS.md` and its "match the prototype's behaviour" agreement, the lint boundary and the ignore entries for the
folder, and the sentence in `docs/design.md` that ranked the prototype below it. The site is now its own spec:
`docs/design.md` says what it is, and nothing else outranks or sits beside it.

Comments in the code that say a number or a look is "the prototype's" are left as provenance. The converter's test
still holds the prototype's note arrays (`tools/midi/prototype-score.json`) as its expected output. The folder is in
git history up to commit `23dfb11`, and the prototypes live in the owner's private `portfolio-site-ideas` project.

## 2026-12-06 — The Chinese is written for Chinese readers

The owner had a translator rewrite `src/content/i18n/zh.ts` whole: not line by line from the English, but as someone
working in China's tech industry would write their own page and résumé. What that settled:

- **Engineers' own terms stay in English** where that is what is said: Agent (AI Agent, 多 Agent 系统), Harness, RAG,
  LLM, Prompt Cache, AI Infra, Embedding, Query, CI Runner, Co-op. Evaluation is 评测, tracing 链路追踪, a job
  application 网申. One term per concept across the file.
- **Lists of terms are joined with 、** and sentences use full-width punctuation.
- **Sentences split across keys** (the bio's last line with its link, the degree line, the sound switch) are worded
  so the space the markup puts between the parts falls after punctuation, not inside a phrase.
- The page title is "Andy Yang — Opus" in both languages; works are numbered "No. {n}"; 《彩云追月》 carries its
  title marks where it is named in a sentence.

When English copy changes, the Chinese for it should be written the same way, not translated word for word. The
owner still has the last word on any of it.

## 2026-12-06 — Where the borrowed assets come from

The owner's account, before the first deploy: the MIDI files for all three pieces were downloaded from BitMidi
(bitmidi.com; the étude from its `etude-op25-n05-mid` page). The music itself is long out of copyright or, for
彩云追月, a standard of the repertoire; the files are someone's transcription, and BitMidi states no licence for them.
The source of the pixel-art duet in the Coda is not known. The owner judges both acceptable for a personal site; the
line in `docs/tech-debt.md` says what to do if that changes. The résumé is published as it is, contact details
included.

## 2026-12-06 — The site deploys on a release, not on a push

The owner wants the live site to change only at a release. Netlify deploys branches, not tags or GitHub releases, so
a workflow bridges the two: publishing a GitHub release (tag `vX.Y.Z`, titled "Opus NN" after the opus number; the first is `v1.0.0`, "Opus 01") runs `pnpm check` and the build on that tag,
then moves a `release` branch to it; Netlify's production branch is `release`, with branch deploys set to None.
What goes live is exactly the tagged commit, nothing builds on Netlify between releases, and the workflow needs no
secret. Pre-releases do not deploy. The workflow can be run by hand with an earlier tag to roll back.

Considered and set aside: a Netlify build hook called from the workflow (needs a secret, and builds the tip of `main`
rather than the tag); locking auto-publishing in Netlify and publishing by hand (builds on every push, and has no
tie to the opus tags); Netlify's "stop builds" (it also blocks hooks and manual triggers).

The Netlify side is the owner's to set: production branch `release`, branch deploys None.

## 2026-12-06 — Netlify's Real User Monitoring is allowed

After the first deploy the console showed Netlify's Real User Monitoring script (added to the page by Netlify, since
the feature is on for the site) being refused by our content-security policy. The owner chose to keep the feature:
it reports Web Vitals from real visits to Netlify's dashboard, without cookies. So the policy's `connect-src` now
names its collector, `ingesteer.services-prod.nsvcs.net`.

What this costs, knowingly: a visitor's browser now contacts one more host that is not ours (until now only the
piano samples' host), and there are two measuring scripts on the page, Umami for how the page is used and Netlify
for how fast it is. Netlify's documentation does not name the collector host (it only asks for a `script-src`
entry our page does not need, because the script is served from our own domain), so the host is the one observed
on the live site; if Netlify moves it, the monitoring stops and the console errors return, and the entry needs
updating. To drop the feature: disable it in Netlify and remove the host from `astro.config.ts`.

## 2026-12-06 — The Coda plays, and what else the first release turned up

From the owner, looking at the live site (all in v1.0.1):

- **The Coda plays itself.** "In the Coda" is wherever its shortcut lands or lower: the section's top at the top of
  the screen, or, where the section is shorter than the screen (phones), the page at its end. There, with the sound
  on, the piece plays through from the shared position; petals come loose 1.75 times as often; and the duet uses
  the same condition (with full colour) instead of the very end of the page. This is the one exception to "nothing
  plays by itself": the visitor has turned the sound on and walked to the end. Leaving stops only what arriving
  started (`features/coda/arrival.ts`).
- **Staff notes, pointed at.** The note used to swell and its word switch to italic at once, which made the word
  jump. Now note and word ease into the highlight colour and nothing else changes.
- **The line under the name** is the owner's: "Computer Science at UWaterloo. Backend, distributed systems,
  full-stack, agentic AI & ML."

## 2026-12-06 — The opus number is the major version

The owner's rule: the opus number printed on the page changes only with a major version. `v1.x.y` is Opus 01,
`v2.0.0` is Opus 02. A release is titled "Opus NN"; later releases within the same opus carry their version after
it ("Opus 01 · v1.0.1"). Minor and patch releases never touch `site.opus`.

## 2026-12-07 — Phones: sound that is heard, a quieter stage; the lid waits for the Coda

From the owner, after trying the live site on a phone:

- **No sound on the phone, though the browser showed audio playing.** The engine was created and resumed inside the
  gesture as it should be, so the likely cause is the iPhone's ring/silent switch: iOS treats Web Audio as an
  "ambient" sound and mutes it when the switch is on silent. The engine now asks for the "playback" audio session
  (`navigator.audioSession.type`, Safari 16.4 and later) before creating its context. Not confirmed on a device at
  the time of writing: if a phone is still silent with the switch off silent, the cause is something else.
- **A quieter stage on phones** (760 px wide or less, `phone` in `stage/canvas.ts`): petals at about a third of the
  rate from every source (ambient, scrolling, showers), and no ripples at all. A small screen fills up quickly.
- **The lid starts shut and opens in the Coda.** The keyboard used to be open on every screen from the start; now
  the bar is its one line of text until the page reaches the Coda, when the lid opens by itself, once a visit and
  without being remembered. The owner asked for "the same trigger as the duet"; the lid uses the place alone, not
  the duet's second condition (full colour), so the piano opens even if the colour is still filling in. The hero is now sized by the
  closed bar's height, the constant that is true at load.
  The stored preference means only "left open by hand": anything else starts shut.
- **`inCoda` moved to `platform/place.ts`**, a shared signal, because two features now act on it (the Coda and the
  bar) and features do not import each other.

## 2026-12-07 — A mouse wheel turns the roll; the Experience section is to be redesigned

- **Mouse wheel.** The owner's point: without a trackpad the roll could only be dragged. A notched wheel over the
  roll now turns it (two months a notch) and hands the wheel back to the page at either end, so the page is never
  held. Browsers do not say what sent a wheel event, so "notched" is inferred (whole lines, or the legacy
  `wheelDelta` in steps of 120); a trackpad's vertical scrolling is left to the page, as before.
- **Why the Experience section was redesigned.** The owner found that it did not work on phones and felt detached
  from the timeline on desktop, but liked the desktop concept and doubted that it could do without sideways
  scrolling. A first idea was built on a branch and never merged (the whole timeline fitted to the width, a moving
  playhead, the roll pinned under the header; no role chips); the owner kept the pinning and dropped the rest. What
  was built instead, and approved, is the next entry but one.

## 2026-12-07 — Petals and water belong to the Coda; "in the Coda" is the copyright line

From the owner:

- **Few petals on the way.** Outside the Coda petals come loose by themselves at 0.3 of the full rate (about one
  every six seconds at full colour on a desktop); in the Coda at 1.75 times it, as before. The share now scales the
  whole ambient rate, music's stir included.
- **No petals from moving the page.** `stage/shake.ts` is gone. Petals that answer something the visitor does stay:
  a strum, a role struck on the roll, the meter's wreath, a piece played to its end, the hidden tune.
- **Water only in the Coda.** Every ring goes through `add()` in `stage/ripples.ts`, which now does nothing outside
  the Coda (and, as before, nothing on a phone).
- **"In the Coda" is the copyright line showing** (`[data-copyright]` in the footer, at least nine-tenths on screen
  and clear of the closed bottom bar), instead of the section's top reaching the top of the screen. It is one
  observer on one element, and it means the same on every screen. Everything that waited on the old condition
  follows the new one: the piece playing itself, the duet, the lid opening, and now petals and water.
- The Coda's shortcuts would otherwise stop a little short of that line on a screen shorter than the section, and
  nothing would happen; a negative `scroll-margin-top` on the section makes them land at the end of the page.

## 2026-12-07 — The roll pins under the header and closes to one row

Built on a branch, approved by the owner and merged into `main` (the last entry of this day). It replaces the
fit-to-width idea: the owner wanted the roll as it is (sideways scrolling, a fixed playhead), but pinned, so a role
is read with its place on the timeline in sight.

- **Pinned, then one row.** The roll stays under the header while the section is read. Scrolling on takes its rows
  away until one is left, which stays until the section has gone. A career is linear, so every role fits on one row.
- **Clipped, not squashed.** A first build closed the rows up by shrinking them, keys and grid included; the owner
  asked for clipping instead. The rows and keys go up under the band of months whole, at the page's speed; each role
  rides its row and is caught on the top one. The last row is the one left: its key is the one white key showing,
  and its black key is not cut by the band but stands between the band and the row.
- **No ground.** The first build gave the pinned roll a nearly solid paper ground out to the page's edges so the
  card would not show through; the owner saw it as a block of white in the colour. The roll is clear now, and the
  card is cut off at the roll's bottom edge instead.
- **Today at the right.** The playhead stands near the roll's right edge (168 px in, 64 px on phones) so the roll
  shows the past and wastes no room on the future. Choosing a role brings its end, not its start, to the playhead,
  so the whole bar is in sight and filled (the owner agreed).
- **Choosing moves the page too.** A role chosen by hand glides the roll and brings the card's start right under
  the roll. The chips of the role before and after, at the sides of the card, are gone (the owner agreed): the
  roll is always in sight now.
- **Closed further, and the chips pinned.** The owner liked it but found the closed roll still tall, and wanted the
  role chips under the timeline and always in reach. After the rows are gone the band of months thins from 30 px to
  14 (22 to 12 on phones), keeping the years and dropping the months' names and the playhead's date, which the
  card states anyway. At first the row kept its height, so as not to squash the key; the owner then asked for the
  row to close further too and for the logos to fit inside their pills when closed (the larger logos are fine
  while open). So with the band the last row goes from 36 px to 28 (28 to 24 on phones), its notes from 32 to 24
  (26 to 20) and their logos from 42 to 20 (34 to 16), moving inside the pill; the key shrinks in proportion. The
  chips and the step buttons moved from above the roll into the pinned slot under it, on one line, smaller (28 px;
  26 on phones, logos only). Closed, the roll is 44 px (38 on phones), and roll and bar take about 90 px under the
  header on desktop, 80 on phones.
- **No line under the chips; previous and next at the end of a role.** The plucked string along the top of the
  role's card is gone: under the pinned chips the owner saw no point in it. The owner then wanted a way between
  roles near the text again, weighed chevrons at the sides of the card against buttons under the end of the
  description, and chose the buttons, since they work on phones as well. Each role ends with one to the role
  before and one to the role after; pressing one is choosing that role.
- **Phones** have the same design, smaller; the owner is open to a different one there.
- **No headline figure on phones.** At the foot of a one-column card it looked awkward and did not fit (the owner).
  It is left out at 760 px and narrower; what it says is in the role's points anyway.

## 2026-12-07 — The pinned roll is closed by the page's own scrolling

The owner found the closing "very not smooth, stuttery, and laggy". The
first build wrote the roll's height from script on every scroll frame: the roll was laid out and painted again each
frame, and its edge, sized on the main thread, trailed the page, which the browser scrolls by itself. The card's
cut-off was a clip path rewritten each frame, repainting the card.

- **Now the browser does the geometry.** The roll is pinned at its open height and never resized. A shutter, as tall
  as the open roll and only clipping, goes up with the page and stops once the roll has closed; its foot is the
  roll's bottom edge. The chips' bar is pinned under the closed roll and simply rides the page until then, the role
  under it. Roll and bar are pinned within the same stretch, so they leave together at the role's end (the spare
  tail and negative margin that did this before are gone). None of this is script.
- **Script only moves layers.** Inside the roll the keys, the sheet of row lines and each note are layers that are
  moved, not laid out. The card's cut-off is two opposite moves (the roles' box down, its content back up), so the
  box's top edge stays at the bar's foot without repainting.
- **What still lays out:** the last short stretch (the band thinning, the row, notes and logos growing smaller, 24 px
  of scroll on desktop) changes sizes inside the roll. Measured at under 1 ms a frame for style and layout here;
  recorded in tech-debt.
- **Measured, not seen.** The geometry was checked at each stage on desktop and phone widths; smoothness itself was
  not judged by eye here (the test browser's pane does not animate while hidden). The owner is the judge. If script
  still trails on some browser, the next step is CSS scroll-driven animations for the moves inside the roll, with
  this as the fallback.

## 2026-12-07 — A pass over performance; two hint lines removed

The owner found scrolling laggy in general, most of all on a fresh page.

- **Why a fresh page was the worst.** Colour is earned by scrolling, and while it rose it was published every frame.
  `--bloom` is a custom property on the root: each change restyled the whole document (3.3 ms measured for style and
  layout alone, before any painting), repainted everything coloured by `--hi`, restarted a 0.6 s filter transition
  on every logo, rewrote the meter's and the header tag's text, and redrew the bottom bar's string and any open
  works rule. Once the page was in full colour all of that stopped, which is why it felt better later.
- **Colour is published in whole percents.** In a four-second scroll down a fresh page that is 48 changes where
  there were 250. A step that size cannot be seen, and the meter counts whole percents anyway. The logos' filter
  no longer eases between steps.
- **Two animations ran forever and painted every frame:** the ring around the sound switch (a box shadow; in the
  header for as long as the sound is off, which is most visits) and the "now playing" bars (their height, so layout
  too). Both are now only moved and faded: the ring is a copy of the button's shape behind it, grown and faded; the
  bars are scaled from the foot. The ring now spreads about 14 px rather than exactly 14 px, since it is scaled.
- **Left alone, for want of a measurement:** the three backdrop blurs (header, bottom bar, meter), which the
  graphics card redoes whenever what is behind them changes, and the two full-window canvases at twice the pixel
  density. Dropping the blur under the bar and the meter, or drawing petals at 1.5 times, would change the look
  slightly; the owner's call.
- **Hints removed** (the owner): the line under the staff about resting the cursor on it (and its "tap" and
  "monochrome" forms), and the line over the roll about dragging, swiping or two-finger scrolling it. The empty line
  under the hero's call to action stays, because the nudge to turn the sound on is written there for a moment.

## 2026-12-07 — How the roll closes, in the owner's words; a measuring mark that drifted

- **The rule, as the owner put it:** the rows should not move at all; only the header (the band of months) moves
  down, and pushes any experience content down with it; the collapse happens from the top and none of the bottom
  rows should ever move. That is what was built on 2026-12-07 ("clipped, not squashed"), described then from the
  window's side ("the rows go up under the band"). `docs/design.md` now says it the owner's way, from the page's
  side, because the first wording was misread once: for one unshipped build the rows were pinned in the window and
  cut off from below, with the top row left. That was undone.
- **What actually broke.** Removing the roll's hint line moved a margin between the roll's place in the page and
  the zero-height mark the script measured from, so everything script moves (the rows inside the pinned roll, the
  band thinning, the role's cut-off) ran 26 px ahead of the edges the browser moves. The owner saw the rows pulled
  up and "weird jumping". The mark is gone: the script measures from the element that keeps the roll's place
  (`.room`), so no spacing can come between them.
- **Checked by numbers:** with the page scrolled through the closing, each key's place on the page is the same at
  every step, the bottom key's foot is on the roll's bottom edge throughout, and the top role's note goes down the
  page with the band while the bottom one does not move.


## 2026-12-07 — The Experience redesign is approved and merged; the meter says only its figure

- **Approved.** The owner is satisfied with the pinned roll as built in the four entries above; after a review and
  a tidy of the code it was merged into `main`. It is not released: the live site changes only with the next
  release.
- **The meter's hint is gone** (the owner, to make the meter smaller): the words beside the figure ("play a note or
  scroll to bring the colour in", "every note and every scroll adds a little", "nearly there…") are removed in
  both languages. The meter is its bar and "n% in colour". With the staff's hint gone as well, nothing on the page
  now says in words how colour is earned; the page shows it.

## 2026-12-07 — The accent is a flamingo pink

The rose the page's highlights turn to at full colour (`--bloom-accent`, and `--bloom-hi`, the same colour for the
stage) was the prototype's `#d03e68`. The owner asked for a warmer pink that fits the background wash, and four
were tried on the page before one stayed:

- `#d43f56`, the same rose turned towards red: did not match the theme.
- `#dd87d9`, an orchid the owner picked: "looks weird" on the page, and too light to read small.
- `#e0607c`, the wash's own rose deepened: "too blue".
- **`#ee6a77`, a flamingo pink** (the owner's word), with almost no blue in it: the one in use.

It is lighter than the prototype's rose, about 2.9 to 1 against the paper where that was 4.4, so small labels in it
(section numerals, "Now playing", the selected chip's name) are fainter than they were; a deeper shade would no
longer be flamingo. The seal's vermilion, the wash and the petals are not changed.

## 2026-12-07 — No rule above a movement's heading; a smaller name in the hero

From the owner:

- **The rule above each movement's heading is gone** (Experience, Works, Notes share one heading, so all three),
  with the 16 px of room that stood under it. The space between sections parts them.
- **The hero's name is a bit smaller**, to try: about 15% (11.5% of the window's width instead of 13.5%, between
  60 and 180 px instead of 68 and 210; 166 px on a 1440 px window, where it was 194). The description under it and
  the seal beside it keep their sizes and places.

## 2026-12-07 — Works rows stand on one baseline; the hero staff gathers to the middle

From the owner:

- **A works row stands on the title's baseline.** The number, the title, the incipit and the year were centred
  against the title and its tags together, so no two of them lined up. Now all four share the title's baseline: the
  incipit's bottom line is on it, and its staff is as tall as the title's capitals (the `cap` unit of the title's
  size; 0.63 em where a browser does not know it). The drawing's box is the staff alone, with notes above and below
  drawn outside it. The incipit therefore scales with the title: 32 px tall at the title's largest, 20 px at a
  900 px window, where it used to be about 25. On a phone it stays under the title, sized as before.
- **The hero's description sits lower** (about 20 px on a desktop), away from the name's descenders and closer to
  the middle of the room above the staff.
- **The hero staff's contents are smaller and gathered to the middle**, to try, leaving empty staff at both ends:
  a staff space is at most 19 px (was 22), the noteheads stand at 40–76% of the width (were 30–75%) and the clef
  about 16% in (was 5%). Between 640 and 1000 px the noteheads keep at least their old distance so the labels do
  not meet. Phones are unchanged. The lines used to be held fast from the left edge to the time signature; now
  they are held only from the clef to the time signature (`Str.heldFrom`), so the empty lines on the left swing
  when strummed, like those on the right.

## 2026-12-07 — Spacing is measured in capitals; the Coda's third line; "Hi" set large

From the owner, who is setting the page's spacing by the type itself:

- **A works row is measured in the title's capitals.** One capital from the rule above to the top of the title's
  capitals; one from the tags' baseline to the rule below; a lowercase o of the title between the title's baseline
  and the tags' capitals. A browser places lines by their boxes, not by their letters, so the two faces' measures
  (ascent, descent, capital height, lowercase o, descender) are written down in `tokens.css`, read from the fonts,
  and the paddings are worked out from them. An open row keeps the same top; its description follows the tags.
- **Between sections: two capitals of a movement's heading**, from the end of one section to the top of the next
  one's first capitals, everywhere (it was 280 px between Experience and Works, 160 between Works and Notes, and
  more before the Coda). Sections no longer add room at their own end. I took "two capital letters" to mean the
  heading's own capitals (78 px on a desktop), not the works titles' (65 px). A shortcut to a section now lands with
  the section's top at the header's foot, since the heading would otherwise land under the header.
- **The Coda's invitation.** More room between its lines (line height 1.1, was 1); no full stop, in Chinese too; the
  last line was tried upright and went back to italics; it stands a little closer to the line above (the lines are
  blocks with their own heights now, not one paragraph with breaks). The links stand a lowercase o of the
  invitation below the foot of the g in "together". The footer came 22 px closer, to give back some of the height.
- **The bio's greeting is set large**, the whole "Hi" (你好 in Chinese) rather than the first letter. It is its own
  dictionary entry (`notes.bioOpen`), and the first paragraph carries on from the comma.
- **A role's job title is a bit smaller** (the owner): about 15%, 24.5 px on a desktop where it was 29, 19 px at
  its smallest where it was 21. It still stands above the points under it (20 px).
- **A role's company name is a bit smaller too** (what the owner meant by "job titles"; the job title's new size
  stays): about 14%, 86 px on a desktop where it was 101, 40 px at its smallest where it was 46.
- **The bio's "Hi" is in an ornamental italic** (Fraunces italic at weight 300, the owner's choice), with room at its right.
  The owner found the two large letters wrong upright, still wrong in the italic of the page's own face, and
  pointed out that a large initial is usually in a very stylised face. An engraver's script (Pinyon Script) was
  tried and thrown out: too wide and "messy". Two sheets of faces were then set side by side on the page for the
  owner to choose from: six tidy ones (Playfair Display italic, Cinzel Decorative, a blackletter, Fraunces italic,
  Bodoni Moda italic, Italiana), then Fraunces italic in four weights after the owner asked for a lighter cut of
  it, with twelve more stylised ones; the owner chose Fraunces at 300. It is a third face on the page and a new
  download (15 kB, one weight, latin only, fetched at build time and served from our own origin like
  the other two; a face is drawn, not coded, so there is nothing to write by hand). It is for this greeting and
  nothing else: if a second use appears, ask first. In Chinese 你好 is in the system's brush-written face (Kaiti)
  instead, upright, three times the text's size because two characters are far wider than "Hi".

## 2026-12-07 — A fourth piece: Clair de lune; compound time

The owner added Debussy's Clair de lune (a MIDI of the full score with its rubato written in as tempo changes;
3:55 as recorded, played as it is), and then made it the piece the page opens with, first in the programme, ahead
of the Chopin étude. It is two files, `clair.mid` and `clair.ts`, and nothing else.
Two things the converter did not know, which the piece needed:

- **Compound time.** The piece is in 9/8. A beat was always a quarter note of the file's grid, which would have
  cut each group of three quavers in two for a touch, and beamed them in twos in the works' incipits. In 6/8, 9/8
  and 12/8 a beat is now a dotted crotchet (204 beats in the piece rather than 263), and the incipit beams by it.
  The file changes between 9/8 and 6/8 later on; both are counted in the same dotted crotchets, and only the first
  signature is written on the staff.
- **An opening rest.** Bars were counted from the piece's first note, which here comes a quaver after its bar
  line. `rest=<quarter notes>` on the opening's import says how far, and bars are counted from the bar line.
- The staff's four notes are the melody's (A♭ F E♭ F): both hands begin in the treble, so the right hand is taken
  from B♭4 up (`split=70`). Its marking is "Andante ♩. = 54": Debussy wrote "Andante très expressif" and no
  metronome mark; the full marking runs into the notes on a phone, and 54 is the file's own average.

## 2026-12-06 — The piano loads only the recordings the pieces use

A friend's iPhone could not open the page: Safari reported that "a problem repeatedly occurred". The likely cause
was memory. Turning sound on loaded the whole Splendid Grand Piano, 226 recordings that decode to about 537 MB of
audio, more than iOS lets a tab hold. Safari killed the tab, reloaded it, and the remembered sound setting loaded
the piano again at the next tap. Now only what the pieces need is loaded, and only as much of each recording as is
ever heard: 96 recordings, about 136 MB. This is not yet confirmed on an iPhone.

- **No fortissimo layer.** Velocities 101–127 are about 3 notes in 1000 across the four pieces; they play on the
  layer below.
- **A recording within a semitone.** In each layer, only the recordings within one semitone of a note the pieces
  play at that loudness are loaded, and a note is pitch-shifted at most one semitone. Allowing two semitones would
  bring it to about 150 MB, if phones still struggle.
- **Each recording cut where its notes stop.** The recordings run up to 12 s, but a note sounds for its hold plus a
  0.5 s release, and one shifted up a semitone runs through its recording about 6% faster. Each decoded recording
  is cut a little after the furthest any note played on it reaches, with a short fade (`audio/instruments/trim.ts`):
  242 MB down to 136 MB, with nothing heard lost. No recording is cut shorter than a struck key of the bottom bar
  needs. The cut is worked out for the full set; in the first seconds, while only the small subset is here, a long
  note shifted further than a semitone can end early.
- **Worked out at build time, from the pieces themselves.** The MIDI plugin's `?played` form lists every pitch and
  velocity a piece plays and the longest it is held; `src/content/pieces/index.ts` gathers them, slowing holds by
  each piece's stretch (the étude's longest is 6.7 s), and `core/piano.ts` picks the recordings and how much of
  each to keep, allowing for the transport's ±4% velocity spread. Adding a piece is still two files: what it plays is counted
  automatically. The bottom bar's keys (velocity 80, C3–C6) fall within a semitone of what the pieces load.
- Each layer is its own `smplr` instance, loaded one after another, so recordings two layers share (ppp is pp's,
  filtered) are fetched and decoded once.
- **Not mono.** The recordings are wide, spaced-microphone stereo: left and right are barely alike (correlation
  about 0 in the middle of the keyboard, negative at the top), so adding them together would hollow the sound out.
  If phones need yet less memory, keeping one channel on phones would halve it again at the cost of width.

## 2026-12-08 — Analytics keeps campaign tags and referrers

The owner wants to see which shared links bring visitors, so Umami now receives a page address's `utm_*` query
parameters. A boot script ahead of the tracker (`analyticsBootScript` in `platform/telemetry.ts`, named by the
tracker's `data-before-send`) trims every report: the page address keeps its path and `utm_*` parameters and loses
every other parameter and the fragment; the referrer keeps its site and path and loses its query and fragment, as
it did before. Umami reads the campaign from the page address, so stripping the whole query string
(`data-exclude-search`, the setting until now) had hidden every campaign.

## 2026-12-08 — Umami receives the visitor's address, through an edge function

Every visit, the owner's own included, was placed in Ashburn, Virginia. The collector was a plain Netlify rewrite,
so Umami saw Netlify's server connect, not the visitor; and since Umami's collector is behind Cloudflare, which names
whoever connects as the client, the address headers Netlify adds were outranked. The owner wants real visitor
addresses, so locations are right and visitors on the same browser are not merged into one.

`/stats/api/send` is now the edge function `netlify/edge-functions/stats-send.ts`. It passes the tracker's request
on to `gateway.umami.is/api/send` with the address the visitor connected from (Netlify's `context.ip`) in
`x-umami-client-ip`, the header Umami Cloud reads before any other (Umami's `src/lib/ip.ts`), and in
`X-Forwarded-For`. It forwards only the tracker's `x-umami-*` headers, `Content-Type` and `User-Agent`, and sets
the address header last, so a visitor cannot choose their own. The tracker script itself is still a plain rewrite.
Umami uses the address for the visit's country, region and city and, with the browser, to tell visitors apart; it
says it does not store the address. Visits recorded before this keep Ashburn.

## 2026-12-15 — The Experience roll skips idle months

Long gaps made the roles hard to find. The roll now leaves just enough room to separate neighbouring notes when
the rows fold together. The owner found the original double bar too easy to miss among the ruler lines.
A jagged seam with pairs of stitches now crosses the roll in each gap, like two pieces of paper sewn together.
The owner later found it too dark (2026-12-16): the tear is now as faint as the ruler's lines, the stitches a touch
darker.
The ruler, playhead and music skip the same months, so the roles keep their dates and lengths. The roll stops at the newest role's end, or today if it is still going.

## 2026-12-15 — Colour while reading and shortcuts to earlier roles

- The owner wants brief visits to show colour early. A quadratic curve replaces the flat doubling. The first
  notes, seconds of reading and scrolling earn up to three times their usual colour. By 64% the bonus stops
  growing, so the rest fills at the original pace. Works is about 42–49% down the page on a typical phone
  or desktop, worth roughly 60–65% colour before time and notes. The bottom still earns full colour.
  The shared frame loop pauses while the tab is hidden.
- A role that has slipped completely behind the keyboard leaves a clickable logo with a left pointer on its row.
  The pointer follows the role onto its chip as rows fold together, keeping the notes on the last row clear.
  Roles ahead of the visible stretch get no badge.

## 2026-12-15 — How much of Experience visitors explore

The owner wants to know whether visitors turn the roll themselves and how many roles they spend time on.
The existing `movement` event records reaching the section. Two events add detail, counted per page view.

- `experience-use` fires once per method. `scroll` covers a drag, swipe, trackpad or wheel moving the roll at least
  8 px. `select` covers role controls, `badge` the offscreen badges, `keyboard` the roll's arrow keys and `play`
  starting “Play through”. The initial position, layout changes and automatic glides do not count as scrolling.
- `experience-view` fires once per role after at least 20% of its bullets by area stay in view for two continuous
  seconds in a visible tab. Switching roles, leaving the bullets or starting playback resets that time. A pause
  is evidence the text was available to read. It cannot establish that someone read it.
  `id` is the role, `via` is the last navigation method (also `initial` or `after-play`), and `depth` is the
  number of distinct roles viewed so far (`1` through `5`, then `6+`). Comparing counts at `1` and `5` shows how
  many page views that included one role reached all five. Repeats and language switches do not add to depth.

## 2026-12-15 — Colour at each quarter

To see how much colour reaches visitors on short visits, record each quarter of the displayed meter once per
page load. A jump counts every threshold it crosses. Keep `colour-full` at 100% so earlier visits remain
comparable. Time, scrolling and music all contribute, so use `movement` to measure section reach separately.

## 2026-12-15 — Project interest, musical controls and navigation

The owner wants to measure deliberate interactions and section reach without periodic time milestones.

- Count a `work-view` once per project per load when at least half its expanded description stays visible for
  two continuous seconds. Include Compass on arrival. Closing, switching, scrolling away or hiding the tab resets
  the wait. Each project link activation records its id immediately and keeps the existing outbound category.
- Count `piano-play` once per input method per load. Keyboard shortcuts and focused key activation use
  `keyboard`. Clicks, taps and sweeps use `pointer`. Record the first hidden tune per load. Never send notes or keys.
- Sound changes identify the hero, header, piano or play button. Play-through starts identify the bar or Coda,
  piece and site sound setting. Skip previews, scrolling, hovers and pauses. The device volume is unknown.
- Record each section jump from the staff, header or Notes, including the staff's canvas and accessible links.
  This distinguishes a chosen destination from sections that pass by on the way.

## 2026-12-16 — Experience bullets say what was hard, under a lead-in

The owner rewrote the five roles' bullets. Each opens with what it was about ("Managing concurrent state:") and goes
on in full sentences, with the reasoning as well as the result. They are longer, so the lead-in is set semi-bold to let
a card be skimmed, and the text is folded under it (next entry). A bullet is therefore a `{ lead, text }`
pair in the dictionaries. The Chinese was written to match, by the rules of 2026-12-06, and is a draft for the owner to
revise. Tags keep their order: tools first, then topics.

## 2026-12-16 — A role's points are folded to their lead-ins

The new bullets made Rundoo's card about 1,800 px tall on a phone, and every role shared that height. The owner asked
to try them collapsed, liked it, and chose to have each role's first point open. Each point is a line with its lead-in;
the card is about 875 px on a phone and 710 px on a desktop (675 and 600 with every point closed).

- **A native `<details>`** (`components/experience/RolePoint.astro`), not the works catalogue's button and script: it
  needs no script, and browsers that support it open a point when a search of the page finds its text.
- **Any number open**, where the catalogue keeps one. These sit close together, and closing the one above would pull
  the line just pressed up the page, under the pinned bar on a phone.
- **The section follows the role showing** (the owner's request), where it used to keep the tallest role's height: with
  points left open in one role, a shorter one stood over a long blank. The open points are remembered, so only the
  height changes. `features/roll/fit.ts` glides it, and waits for the page to stop before giving room back: going on
  from the foot of a long role also scrolls up to the next one's start.
- **No colon** after a lead-in, now that it stands alone.
- **The cost**: figures such as "83%" are out of sight until a point is opened, so a skimmer sees what the work was
  about and not what came of it, beyond the headline figure and the first point. The open one also shows that the
  others open. If more should show, put the result in the lead-in.
- **Analytics**: `experience-view` still means two seconds with a role's list in sight, which is now its
  lead-ins and first point. Views from before and after are not quite the same measure. Opening a point is not
  recorded.

## 2026-12-27 — The language of `/` is decided in an edge function, and the seal is a link

The owner asked whether a visitor could get stuck in Chinese. The seal always switched the page, but the choice did not
always last: on the live site 20 of 32 requests to `/` from a Chinese browser with the cookie for English were still
sent to `/zh/`. A Netlify redirect rule with a `Language` condition honours the cookie when it works the answer out, but
the answer is then cached, and the cached one was given to visitors whose cookie said otherwise.

- **Still a redirect, from `/` only.** Weighed against always opening in English (an extra click for Chinese readers)
  and a "中文版" prompt (more on the page). `/zh/` never redirects, so either page can be linked to.
- **An edge function** (`netlify/edge-functions/language.ts`) replaces the rule. It runs before Netlify's cache, at the
  cost of one short run per visit to `/`; if it fails, the English page is served. The cookie keeps its name,
  `nf_lang`, so choices already made still count.
- **The seal is a link** to `/?lang=en` or `/?lang=zh`, where it was a button that did nothing without script. A plain
  link to `/` would not do: with no cookie saved, a Chinese browser would be sent straight back. With script, a click
  still switches in place.

## 2026-12-27 — Mini-LLM is No. 1 in the catalogue

The owner asked for Mini-LLM at the top, so that it is the row open to begin with. Its description covers what the
project is meant to become, as those of the other ongoing works do, not only what is built so far.
