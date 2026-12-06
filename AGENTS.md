# opus — guide for agents

Andy Yang's portfolio, written as a musical score: the page starts in ink and paper, makes music when
touched, and gains colour as it is played. Static site — Astro + TypeScript, no UI framework — deployed on Netlify.

This file is a map. The rules live in the documents below; read the one that covers what you are about to touch
before you touch it.

| Read this | When |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Before adding or moving any code: layers, the music engine, the frame loop, i18n, themes |
| [docs/design.md](docs/design.md) | Before changing anything a visitor can see, hear or feel |
| [docs/decisions.md](docs/decisions.md) | To learn why something is the way it is; add to it when something is decided, and rewrite an entry that is replaced |
| [docs/plans/](docs/plans/) | Larger pieces of work, with their progress logs |
| [docs/tech-debt.md](docs/tech-debt.md) | Known shortcuts; add one line when you take one |

## Commands

```
pnpm dev      # local site at http://localhost:4321 (English at /, Chinese at /zh/)
pnpm check    # types, lint, repo rules, tests — must pass before every commit
pnpm fix      # auto-fix formatting and lint
pnpm build    # production build into dist/
pnpm test     # behaviour tests only
```

When `pnpm check` fails, its message says what rule was broken and how to fix it. Fix the cause. Never weaken,
skip or delete a check to get past it; if a rule is wrong, say so and propose the change to the owner.

## Hard rules (all enforced by `pnpm check`)

1. **Imports only flow downward**, roughly `core → content → platform → audio / stage → features → components`;
   the exact table is ARCHITECTURE.md § Layers. Features never import each other; they talk through signals.
   `audio/` and `stage/` are imported only through `@/audio` and `@/stage`.
2. **All sound goes through `music`** (`@/audio`). Nothing outside `src/audio/` touches `AudioContext` or a sound library.
3. **One frame loop.** `requestAnimationFrame` is called only in `src/platform/frame.ts`; everything else subscribes.
   No polling timers.
4. **Every colour is a token.** No colour literals outside `src/styles/tokens.css`; canvases read tokens through
   `@/platform/theme`.
5. **Every word a visitor reads is in the dictionaries** (`src/content/i18n/`), in both languages. No user-facing
   string literals in components or features.
6. **A piece of music is two files**: `src/content/pieces/<id>.mid` and `<id>.ts`. Nothing else is needed to add one.
7. **Files stay small** (300 lines of code at most). Split by responsibility, not by line count.
8. **`core/` is pure**: no DOM, no `window`, no audio. If it needs the outside world, take it as an argument.
9. **Telemetry only through `@/platform/telemetry`**, recorded in `features/telemetry/`. Event properties are ids and
   enumerations only: nothing personal, no URLs, no free text. See ARCHITECTURE.md § Telemetry.

## Working agreements

- **Record decisions.** When a conversation with the owner settles a design or engineering question, add a dated
  entry to `docs/decisions.md` in the same change, and update `docs/design.md` or `ARCHITECTURE.md` if a rule changed.
  Keep the documents true: rewrite or remove what a new decision replaces rather than leaving both.
- **Look and listen before saying it works.** `pnpm check` cannot see or hear the page. After changing anything a
  visitor meets, run the built site and try it: at a desktop and a phone width, in both languages.
- **Offer rules to the harness.** If something the owner says, or a mistake you made, looks like it should be a
  standing rule or an enforced check, raise it with the owner and ask whether to add it. Do not add checks silently.
- **Tests describe behaviour.** A few tests on what the system does (the transport, MIDI conversion, colour
  accounting); none on how. No overlapping tests, no browser or end-to-end tests. See ARCHITECTURE.md § Testing.
- **Apply the common optimisations, skip the exotic ones.** See ARCHITECTURE.md § Performance.
- **New dependencies need a decision entry** saying why it was not written by hand. Prefer small, boring, well-known
  packages, wrapped behind an interface of ours.
- **Pictures are WebP** (enforced by `pnpm check`). Convert a PNG or JPEG before adding it (lossless for logos and
  flat art; `sharp`, which Astro installs, or `cwebp` will do) and show it with `<Image>` from `astro:assets`. SVG
  is for drawings. A PNG or JPEG that has to stay as it is goes in the `KEEP` list in `scripts/checks/pictures.mjs`
  with the reason, which is the owner's call: ask first.
- **Light theme first.** Dark tokens are stubbed; do not design dark mode in passing, but never assume a light page.
- **Accessibility where it is cheap**: semantic elements, keyboard reachability, visible focus, `lang` attributes,
  reduced motion respected. See docs/design.md § Accessibility.
- **Commits** are small and say what changed for a visitor or a maintainer. Bump the opus number
  (`src/content/site.ts`) only with a new major version, and only when the owner releases: the opus number is the
  major version (`v2.0.0` is Opus 02; `v1.3.0` is still Opus 01). A release is a published GitHub release, tagged
  `vX.Y.Z` and titled "Opus NN" (later ones in the same opus "Opus NN · vX.Y.Z"), and it is the only thing that
  deploys the site (ARCHITECTURE.md § Build and deploy): never push to the `release` branch.
