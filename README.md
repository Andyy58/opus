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

## An agent-first repository

Most of this code is written by AI coding agents, directed and reviewed by the owner. The repository is set up so
that an agent arriving with no context can find the rules, follow them, and be stopped when it does not. That setup —
a light harness, after OpenAI's [harness engineering](https://openai.com/index/harness-engineering/) write-up — has
three parts:

- **A map, not a manual.** [AGENTS.md](AGENTS.md) is about sixty lines: the commands, nine hard rules, and pointers
  to where the detail lives. [ARCHITECTURE.md](ARCHITECTURE.md) explains how the code is layered and why;
  [docs/design.md](docs/design.md) holds what the site should look, sound and feel like.
- **The repository is the record.** Decisions are written down as they are made
  ([docs/decisions.md](docs/decisions.md)), larger work follows a checked-in plan with a progress log
  ([docs/plans/](docs/plans/)), and shortcuts are listed in [docs/tech-debt.md](docs/tech-debt.md). Nothing an agent
  needs lives only in a chat.
- **Rules are enforced, not remembered.** `pnpm check` runs the type checker, lint rules, a few repository checks and
  the tests. It fails a change that, for example, imports across layers the wrong way, touches `AudioContext` outside
  the audio layer, starts its own animation loop, hard-codes a colour or a visitor-facing string, or adds a piece of
  music without its metadata. Every failure message says how to fix the problem and where the rule is explained, so
  the check teaches as it blocks. CI runs the same command.

Humans are welcome to work the same way: read AGENTS.md, run `pnpm check`.

## Adding a piece of music

Drop two files into `src/content/pieces/`: `<id>.mid` and `<id>.ts` (titles in both languages, composer, tempo
marking, key signature, and its opening bars, imported as in the pieces already there). Nothing else is needed; see
ARCHITECTURE.md § Music. A touch plays one beat of the piece,
and beats are read from the MIDI's own quarter-note grid, so a file written out against a grid plays best.

## Deploying

The site goes live when a GitHub release is published (tag `vX.Y.Z`, titled "Opus NN"): a workflow checks that tag and moves the
`release` branch to it, and Netlify deploys `release` with the settings in `netlify.toml`. In the Netlify dashboard
the production branch is `release` and branch deploys are off; nothing else is configured there. Analytics
(Umami Cloud) are proxied through the site's own domain and count only on the production hostname, so previews and
local builds send nothing. The content-security policy is written into each page by Astro (`astro.config.ts`).

## Licence

- **Code** — the engine, canvas effects, components, build setup and tooling — is under the [MIT licence](LICENSE).
- **Content is not.** The biography and experience text, the name, the favicon mark and the visual design are
  © Andy Yang, all rights reserved: learn from the code, but do not republish the site as your own portfolio.
- **Third-party material keeps its own terms** and is not relicensed here: company logos, the GitHub and LinkedIn
  marks and the University of Waterloo seal (their owners' trademarks), the pixel-art duet, the MIDI performances, and the piano samples
  (the Splendid Grand Piano samples are public domain; `smplr`, which plays them, is MIT).
