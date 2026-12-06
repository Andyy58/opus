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

TBD by the owner.
