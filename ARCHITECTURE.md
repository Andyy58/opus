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
| `features/` | One folder per thing on the page (header, staff, roll, works, notes, coda, keyboard, meter) | all of the above |
| `components/`, `layouts/`, `pages/` | Astro markup; loads features as client scripts | all of the above |

Two further rules:

- **Features do not import each other.** They share state through signals (below). A feature can be deleted without
  touching another.
- **Other layers see `audio/` only through `@/audio`** (its `index.ts`), never its internals.

`tools/` holds build-time code (the MIDI converter and its Vite plugin). `scripts/` holds the repo checks.
`reference/` is the frozen prototype. None of them is imported by `src/`.

## Signals

`core/signal.ts` is a ~30-line observable value: `get()`, `set()`, `subscribe()`. Shared state is a handful of named
signals — language, theme, colour (`bloom`), sound on/off, transport state. Features subscribe; nothing polls.

## Music

All sound comes from one engine, so every source behaves the same.

```
content/pieces/<id>.mid + <id>.ts ──(tools/midi, build time)──▶ compact note data
core/score.ts      decode notes, group them into steps (chords)
core/transport.ts  one shared position per piece; decides what sounds next and when   ← pure, tested
audio/engine.ts    the AudioContext, master chain, reverb, unlock on first gesture
audio/instrument.ts  interface Instrument { load(); noteOn(pitch, velocity, when, duration); allOff() }
audio/instruments/   synth.ts (instant, no download) · sampled.ts (lazy, real piano samples)
audio/music.ts     the facade every feature uses
```

- **One position.** Real-time playback, a touch, a scroll tick and the sound-on "taste" all advance the same position
  in the current piece. Rules for pacing (never faster than written, and the rest) are in docs/design.md § Music and
  are implemented once, in `core/transport.ts`.
- **`music`** exposes `next()`, `play()`, `stop()`, `hover()`, `taste()`, `use(pieceId)`, a state signal, and
  `onNote()` for anything that draws notes. Features call nothing else to make sound.
- **Instruments are swappable.** The engine talks to the `Instrument` interface only. The synth plays immediately;
  the sampled piano loads after the first gesture and replaces it when ready. A different sound library is a new file
  in `audio/instruments/` and one line in the engine.
- **Adding a piece** is dropping `<id>.mid` and `<id>.ts` (titles in both languages, composer, tempo marking, key
  signature, optional start offset and tempo stretch) into `src/content/pieces/`. The registry finds it; the Vite
  plugin converts the MIDI at build time (sustain pedal folded into note lengths, leading silence trimmed); each
  piece is its own lazily loaded chunk. The browser never parses MIDI.
- **Scheduling** uses the audio clock with a short look-ahead. The look-ahead timer in `audio/scheduler.ts` is the one
  permitted interval in the codebase.

## Frame loop

`platform/frame.ts` owns the only `requestAnimationFrame`. Layers and features register a callback and, optionally,
the element they draw into. The loop skips callbacks whose element is off screen, stops entirely when the tab is hidden
or nothing is awake, and hands each callback a clamped `dt`. Scroll and pointer handlers only record input; work happens
in the frame.

## Languages

- `content/i18n/en.ts` is the source of truth; `zh.ts` must have the same shape (the type system enforces it).
  All prose — interface text and content alike — lives there. Data files (`experience.ts`, `works.ts`) hold only what
  is not language: dates, links, tags, logos.
- Astro prerenders `/` (English) and `/zh/` (Chinese) from the same components, so both are real pages for crawlers
  and direct links. Elements carry `data-i18n="key"`.
- `platform/i18n.ts` switches in place: swap the marked text, set `<html lang>`, update the URL without loading,
  remember the choice. Music and colour continue. The swap runs inside a view transition (docs/design.md § Motion).
- Dates and numbers are formatted with `Intl` for the current language, not written into the dictionaries.

## Themes

`styles/tokens.css` is the only place colours are defined: semantic tokens (`--paper`, `--ink`, `--accent`, …) for
light, and a `[data-theme="dark"]` block that overrides them. Components and canvases use tokens only
(`@/platform/theme` reads them for canvas code and re-reads when the theme changes). Colour that arrives as the page
blooms is mixed in CSS from `--bloom` (0–1). A component that must differ between themes does so through its own
tokens, not through theme checks in code.

## Telemetry

`platform/telemetry.ts` exposes `track(event, props)` and `reportError(err)` with a typed list of events and a
pluggable sink. The default sink does nothing. A provider is one small sink file; nothing else imports a vendor.

## Performance

Do these always; do not go further without a measurement.

- One frame loop; no work for off-screen or idle layers; nothing animates while the tab is hidden.
- Canvas backing stores capped at device-pixel-ratio 2; resize through `ResizeObserver`, not per frame.
- Animate `transform` and `opacity`; never animate layout properties. Read layout once per frame, then write.
- Scroll and pointer listeners are passive and do no work themselves.
- Audio is scheduled on the audio clock; voices are capped; finished nodes are released.
- Fonts are self-hosted and subset; Chinese uses system faces. Pieces and piano samples load after the first
  gesture, not with the page.
- Reduced-motion and save-data preferences are honoured.

## Testing

Vitest, Node environment, no DOM. Tests cover behaviour that would be costly to get wrong and is pure enough to test
cheaply: the transport's pacing and shared position, MIDI conversion, colour accounting, dictionary-driven formatting.
One test per behaviour. No tests of markup, styling, or call sequences; no browser or end-to-end tests. Visual and
audible behaviour is checked by running the site.

## Build and deploy

`pnpm build` produces `dist/`. Netlify builds from `main` (production) and from pull requests (previews);
`netlify.toml` holds the build settings, cache and security headers, and per-language 404s. CI runs `pnpm check` and
the build on every push. The opus number in `src/content/site.ts` is the version shown in the footer ("Op. 01").
