# Architecture

A static, two-language, single-page site. Astro renders the markup at build time; plain TypeScript modules bring it
to life in the browser. There is no UI framework and no backend.

## Layers

Code lives in `src/`, in layers. A layer may import only from the layers listed for it. `pnpm check` enforces this.

| Layer | What it holds | May import |
| --- | --- | --- |
| `core/` | Pure logic and types: score decoding, the transport, colour accounting, string physics, signals | nothing |
| `content/` | Words and data: dictionaries, experience, works, pieces, site config | `core` |
| `platform/` | The browser, wrapped once: frame loop, theme tokens, i18n runtime, preferences, telemetry | `core`, `content` |
| `audio/` | The only owner of `AudioContext`: engine, instruments, the `music` facade | `core`, `content`, `platform` |
| `stage/` | Canvas layers: wash, petals, ripples, strings | `core`, `platform` |
| `features/` | One folder per behaviour on the page (header, reveal, sound, play, staff, roll, works, coda, meter, bar, telemetry) | all of the above |
| `components/`, `layouts/`, `pages/` | Astro markup; loads features as client scripts | all of the above |

Two further rules:

- **Features do not import each other.** They share state through signals (below). A feature can be deleted without
  touching another.
- **Other layers see `audio/` only through `@/audio`, and `stage/` only through `@/stage`** (each one's `index.ts`),
  never their internals. What is inside can then be reorganised without touching a feature, and each layer keeps
  one place where its rules hold (who may make sound; who owns a canvas and when it is drawn).

`tools/` holds build-time code (the MIDI converter and its Vite plugin). `scripts/` holds the repo checks.
Neither is imported by `src/`.

## Signals

`core/signal.ts` is a ~30-line observable value: `get()`, `set()`, `subscribe()`. Shared state is a handful of named
signals — language, theme, colour (`bloom`), sound on/off, transport state, and whether the page is in the Coda
(`inCoda` in `platform/place.ts`: the copyright line is showing; the Coda feature starts it, and the bottom bar's
lid and the stage's petals and water follow it too). Features
subscribe; nothing polls.

## Music

All sound comes from one engine, so every source behaves the same.

```
content/pieces/<id>.mid + <id>.ts ──(tools/midi, build time)──▶ compact notes + where each beat begins
                                                                 + every pitch and velocity it plays
core/score.ts      decode the notes; a score is its notes, its beats and a beat's usual length
core/transport.ts  one shared position per piece; decides what sounds next and when   ← pure, tested
core/piano.ts      which piano recordings the pieces' notes need, and how much   ← pure, tested
audio/engine.ts    the AudioContext, master chain, reverb, unlock on first gesture
audio/instrument.ts  interface Instrument { load(); noteOn(pitch, velocity, when, duration); allOff(when?, fade?) }
audio/instruments/   synth.ts (instant, no download) · sampled.ts (lazy, only the samples the pieces need, trimmed)
audio/scheduler.ts   the look-ahead timer
audio/music.ts     the facade every feature uses
```

- **One position.** A touch, real-time playback and the sound-on "taste" all move the same position in the current
  piece. The rules for what a touch plays are docs/design.md § Music; they are implemented once, in
  `core/transport.ts`, and nowhere else.
- **Two ways of playing.** `next()` plays one beat in its written rhythm; called again while that beat sounds, the
  following beat joins it at its written time, one beat deep (`wait: false` declines; `turning: true` is for
  streams of touches from scrolling or cranking, which count only near the end of the beat). `play(from)`, `hover()`
  and `taste()` play in real time until stopped, and a stop rewinds to the first note not yet heard.
- **`music`** exposes those, `stop()`, `use(pieceId)`, `strike(pitch)` (one key by itself, outside the piece),
  `warm()` (fetch the current piece's notes), `setSound(on, from)`, the signals `soundOn`, `playStarted`, `state` and `piano`, and `onNote()` for
  anything that draws notes. Features call nothing else to make sound.
- **Instruments are swappable.** The engine talks to the `Instrument` interface only. The synth plays immediately;
  the sampled piano loads when sound is first turned on and replaces it when ready. A different sound library is a
  new file in `audio/instruments/` and one line in `music.ts`.
- **Adding a piece** is dropping `<id>.mid` and `<id>.ts` (titles in both languages, composer, tempo marking, key
  signature, optional start offset and tempo stretch, and the right hand's first bars, imported from
  `./<id>.mid?from=<start>&opening`, which the staff's noteheads and the works' incipits are written from) into
  `src/content/pieces/`. The registry finds it; the Vite
  plugin converts the MIDI at build time (sustain pedal folded into note lengths, leading silence trimmed, a beat
  marked at each quarter note of the file's own grid); each piece is its own lazily loaded chunk. The browser
  never parses MIDI.
- **Scheduling** uses the audio clock with a short look-ahead. The look-ahead timer in `audio/scheduler.ts` is the one
  permitted interval in the codebase.

## Frame loop

`platform/frame.ts` owns the only `requestAnimationFrame`. Layers and features register a callback and, optionally,
the element they draw into. The loop skips callbacks whose element is off screen, stops entirely when the tab is hidden
or nothing is awake, and hands each callback a clamped `dt`. Scroll and pointer handlers only record input; work happens
in the frame. A layer unregisters when it has nothing to draw and registers again when it wakes; the loop remembers
whether its element was on screen, so it draws in the frame it woke in.

## Languages

- `content/i18n/en.ts` is the source of truth; `zh.ts` must have the same shape (the type system enforces it).
  All prose — interface text and content alike — lives there. Data files (`experience.ts`, `works.ts`) hold only what
  is not language: dates, links, tags, logos.
- Astro prerenders `/` (English) and `/zh/` (Chinese) from the same components, so both are real pages for crawlers
  and direct links. Elements carry `data-i18n="key"`.
- `platform/i18n.ts` switches in place: swap the marked text, set `<html lang>`, update the URL without loading,
  remember the choice. Music and colour continue. The swap runs inside a view transition (docs/design.md § Motion).
- `/` opens in the language the visitor chose before (the `nf_lang` cookie), else the browser's first language. The edge
  function `netlify/edge-functions/language.ts` decides, before Netlify's cache, and sends Chinese to `/zh/`. `/zh/`
  never redirects. `/?lang=en` and `/?lang=zh` make a choice by address: the seal is a link to one of them, so it works
  without script, and either can be shared. They need Netlify; the local site ignores them.
- An answer that depends on a cookie or on the browser's language must never come from a shared cache: decide it in an
  edge function without a `cache` setting, not in a Netlify redirect rule.
- Dates and numbers are formatted with `Intl` for the current language, not written into the dictionaries.

## Themes

`styles/tokens.css` is the only place colours are defined: semantic tokens (`--paper`, `--ink`, `--accent`, …) for
light, and a `[data-theme="dark"]` block that overrides them. Components and canvases use tokens only
(`@/platform/theme` reads them for canvas code and re-reads when the theme changes). Colour that arrives as the page
blooms is mixed in CSS from `--bloom` (0–1). A component that must differ between themes does so through its own
tokens, not through theme checks in code.

## Performance

Do these always; do not go further without a measurement.

- One frame loop; no work for off-screen or idle layers; nothing animates while the tab is hidden.
- Canvas backing stores capped at device-pixel-ratio 2; resize through `ResizeObserver`, not per frame.
- Animate `transform` and `opacity`; never animate layout properties. Read layout once per frame, then write. A
  fixed-position thing that must move with another (the meter with the lid) may follow a custom property, as long
  as nothing in the page's flow is sized by it.
- Scroll and pointer listeners are passive and do no work themselves.
- The page's colour is published in whole percents (`src/stage/bloom.ts`). `--bloom` is a custom property on the
  root, so each change restyles the whole document (3.3 ms measured, about a thousand elements) and wakes every
  layer that follows the colour; published every frame, that was the cost of scrolling a fresh page.
- Whatever runs without end (the sound switch's ring, the "now playing" bars, the wash) only moves and fades, so it
  is never painted again while it runs.
- What must keep exactly with the scrolling page (a pinned thing that closes as the page moves, and whatever stands
  against its edge) is placed by the page's own scrolling: sticky positioning and clipping, never a size or position
  written by script each frame, which trails the page. Script may move layers inside it (`will-change: transform`
  on the few things that move). The Experience roll is the example: `components/sections/Experience.astro`. Its
  one exception is recorded in docs/tech-debt.md: where the role's card is cut off under the bar is still written
  by script.
- Audio is scheduled on the audio clock; voices are capped; finished nodes are released.
- Fonts are self-hosted and subset; Chinese uses system faces. A piece's notes load at the
  visitor's first movement and the piano samples when sound is turned on, not with the page.
- Reduced-motion and save-data preferences are honoured.

## Testing

Vitest, Node environment, no DOM. Tests cover behaviour that would be costly to get wrong and is pure enough to test
cheaply: the transport's beats and shared position, MIDI conversion, colour accounting, dictionary-driven formatting,
what an analytics report keeps of an address, which language `/` opens in.
One test per behaviour. No tests of markup, styling, or call sequences; no browser or end-to-end tests. Visual and
audible behaviour is checked by running the site.

Vitest keeps transformed modules on disk (`node_modules/.vitest-cache`), keyed by each file's own content. A
plugin whose output depends on more than that must opt out, as the MIDI plugin does; otherwise a change to the
plugin is tested against stale output. If a test result makes no sense after changing build-time code, delete that
folder.

## Telemetry

Anonymous, cookieless counts of how the page is used, through Umami Cloud (decided in docs/decisions.md).

- **One module.** `platform/telemetry.ts` is the only code that knows an analytics provider exists: `track(event,
  props)` over the typed `Events` list, `reportError(error)`, and a swappable sink (no-op by default; the tracker sink
  hands events to the provider's global when it is present and drops them silently when it is not). Nothing else may
  touch the provider's global (eslint enforces it).
- **Observed centrally.** `features/telemetry/` watches music, language, colour, roll and control signals, plus
  section intersections, expanded work rows, link activations and uncaught errors. Role bullets and project
  descriptions share one rule for timing a continuous pause while the text and the tab are visible.
  Other features never call `track()`.
- **Loading.** `layouts/Base.astro` adds the tracker in production builds only, `defer`, from `/stats/script.js`;
  `netlify.toml` proxies that path to Umami, and the collector (`/stats/api/send`) is the edge function
  `netlify/edge-functions/stats-send.ts`, which passes each report on to Umami with the visitor's address in
  `x-umami-client-ip` (a rewrite would hand Umami Netlify's address instead). The browser talks only to our
  domain. The script counts only on the production hostname (previews and localhost send nothing) and honours Do
  Not Track. A boot script before the tracker (`analyticsBootScript`, the tracker's `data-before-send`) trims what
  is sent: of the page address's query only the campaign tags (`utm_*`) stay, the referrer keeps its site and path
  without its query, and fragments are never sent. Settings live in `content/site.ts` (`analytics`).
- **Privacy.** No cookies, no storage, no identifiers of our own, no personal data in events. Umami receives the
  visitor's address, which it uses for location and to tell visitors apart, as it would without a proxy. Event properties are ids and enumerations
  (a movement id, a link category such as `github`) — never a URL, never text a visitor typed. The one exception is an
  error's message, cut to about 80 characters with addresses removed, each message once, at most three a page view.
- **Netlify's Real User Monitoring** is the one thing outside this: a feature of the host, switched on in the Netlify
  dashboard, not our code. Netlify adds a small script to the deployed page that measures Web Vitals (how fast the
  page loads and responds) and reports them to a Netlify host, without cookies. The content-security policy allows
  that host (`connect-src` in `astro.config.ts`); to stop it, disable the feature in Netlify and remove the host.
- **Adding an event.** Add it to `Events` in `platform/telemetry.ts` with id/enum-only properties, record it in
  `features/telemetry/` from a signal or DOM observation, list it with its reason in the decisions entry, and check
  it on a production build with a stub (`window.umami = { track: (...a) => log.push(a) }`).

## Build and deploy

`pnpm build` produces `dist/`. The site changes only when the owner publishes a GitHub release: the release workflow
(`.github/workflows/release.yml`) runs the checks on the release's tag (`vX.Y.Z`; the release is titled "Opus NN") and moves the `release` branch to
it, and Netlify, whose production branch is `release`, builds and publishes that commit. Nobody pushes to `release`
by hand, and pushes to `main` deploy nothing. Running the workflow by hand with an earlier tag puts that release
back. `netlify.toml` holds the build settings, cache and security headers, and per-language 404s. The content-security
policy is Astro's (`security.csp` in `astro.config.ts`): a `<meta>` in each page with hashes of its bundled scripts
and styles, everything same-origin except the piano samples' host and the collector of Netlify's Real User Monitoring. An inline script written with `is:inline` must
add its own hash with `scriptHash()` from `layouts/csp.ts`, or the browser will refuse it. CI runs `pnpm check` and
the build on every push. The opus number in `src/content/site.ts` is the version shown in the footer ("Op. 01"); it is the release's major
version, so it changes only with `vN.0.0`.
