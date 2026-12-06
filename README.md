# opus

Andy Yang's portfolio, written as a musical score: ink on paper that makes music when touched and gains colour as
it is played. A static, two-language site (English at `/`, Chinese at `/zh/`) built with Astro and TypeScript, no UI
framework, deployed on Netlify.

## Commands

Requires Node 22.23.4 or newer (`.nvmrc` pins 24) and pnpm.

```
pnpm install
pnpm dev      # http://localhost:4321
pnpm check    # types, lint, repo rules, tests: must pass before every commit
pnpm fix      # auto-fix formatting and lint
pnpm build    # production build into dist/
pnpm test     # behaviour tests only
```

## Rules

How the code is organised and the rules every change follows are in [AGENTS.md](AGENTS.md), which links to
[ARCHITECTURE.md](ARCHITECTURE.md) and [docs/design.md](docs/design.md). `pnpm check` enforces the hard rules and says
how to fix what it finds.

## Adding a piece of music

Drop two files into `src/content/pieces/`: `<id>.mid` and `<id>.ts` (titles in both languages, composer, tempo
marking, key signature). Nothing else is needed; see ARCHITECTURE.md § Music.

## Licence

- **Code** — the engine, canvas effects, components, build setup and tooling — is under the [MIT licence](LICENSE).
- **Content is not.** The biography and experience text, the name, the favicon mark and the visual design are
  © Andy Yang, all rights reserved: learn from the code, but do not republish the site as your own portfolio.
- **Third-party material keeps its own terms** and is not relicensed here: company logos and the University of
  Waterloo seal (their owners' trademarks), the pixel-art duet, the MIDI performances, and the piano samples
  (the Splendid Grand Piano samples are public domain; `smplr`, which plays them, is MIT).
