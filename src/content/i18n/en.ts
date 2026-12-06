// English dictionary: the source of truth for every word a visitor reads, organised by where it appears.
// zh.ts must match its shape exactly (the type checker enforces it).
//
// - `{name}` marks a placeholder filled by t(key, { name }) (content/i18n/index.ts).
// - Arrays are lists (role bullets, topics); zh may differ in wording but keeps the same items.
// - Dates are never written here: they are formatted with Intl for the current language (./dates.ts); only the
//   patterns that join them ("{from} — now") live under `dates`.
// - Italian markings, company, tool and piece names stay untranslated (docs/design.md § Language), so they are
//   either here verbatim in both languages or kept as data in experience.ts / works.ts.

export const en = {
  site: {
    name: 'Andy Yang',
    title: 'Andy Yang — Opus',
    description: 'Computer Science at the University of Waterloo. Backend systems, full-stack, and agentic AI.',
    home: 'Andy Yang — back to the top',
    skip: 'Skip to the music',
  },
  nav: {
    label: 'Movements',
    staff: 'Sections',
  },
  movements: {
    overture: 'Overture',
    experience: 'Experience',
    works: 'Works',
    notes: 'Notes',
    coda: 'Coda',
  },
  /** The short labels the staff draws on narrow screens. */
  movementsShort: {
    experience: 'Exp.',
    works: 'Works',
    notes: 'Notes',
    coda: 'Coda',
  },
  /** Section headings, where they differ from the nav label. */
  headings: {
    experience: 'Experience',
    works: 'Works',
    notes: 'Programme notes',
  },
  /** Tempo markings beside each heading and in the header. Italian is never translated. */
  marks: {
    overture: '',
    experience: 'Allegro, sempre crescendo',
    works: 'Études & projects',
    notes: 'Cantabile',
    coda: 'Fine',
  },
  switch: {
    // The seal shows where a click goes: 杨 on the English page, A on the Chinese one (docs/design.md § Language).
    glyph: '杨',
    label: '切换到中文',
    title: '中文',
  },
  sound: {
    off: 'Sound is off',
    turnOn: '· turn on',
    on: 'Sound on',
    cta: 'Turn the sound on',
    offHint: 'The sound is off — the switch is top right.',
    title: 'Muted — like playing from the bottom of the sea',
  },
  meter: {
    mono: 'Monochrome',
    full: 'In full colour',
    pct: '{n}% in colour',
    tip: {
      start: 'play a note or scroll to bring the colour in',
      startShort: 'play or scroll to colour it',
      more: 'every note and every scroll adds a little',
      moreShort: 'playing and scrolling add more',
      near: 'nearly there — keep playing, keep scrolling',
      nearShort: 'nearly there',
    },
  },
  hint: {
    hover: 'Rest the cursor on the staff and it plays {piece}.',
    tap: 'Tap the staff and it plays {piece}.',
    idle: 'This page begins in monochrome. Play something — strum the staff, press a key.',
  },
  dates: {
    range: '{from} — {to}',
    /** Both ends in the same year: the year is written once. */
    rangeSameYear: '{fromMonth} — {to}',
    since: '{from} — now',
    sinceMonth: 'since {month}',
    yearNow: '{year} — now',
  },
  places: {
    beijing: 'Beijing',
    toronto: 'Toronto',
    sanMateo: 'San Mateo, CA',
  },
  roll: {
    playThrough: 'Play through',
    stop: 'Stop',
    hint: 'Drag, swipe or two-finger scroll the roll sideways · ← → · it turns like a music box',
    now: 'Now · {date}',
    internship: 'Internship',
    nowPlaying: 'Now playing',
    of: 'No. {n} of {total}',
    roles: 'Roles',
    prev: 'Previous role',
    next: 'Next role',
    timeline: 'Work timeline. Scroll sideways, drag, or use the left and right arrow keys.',
  },
  experience: {
    roles: {
      chase: {
        role: 'Full-Stack Engineer',
        bullets: ['First co-op: full-stack engineering across frontend and backend.'],
        topics: ['Full-stack'],
        stat: 'No. 1',
        statNote: 'the first co-op term',
      },
      sgcc: {
        role: 'Software Engineer · Big Data Center',
        bullets: [
          'Built a RAG chatbot with live web retrieval, fusing BM25 and vector search with reciprocal rank fusion.',
          'Designed hierarchical chunking with small-to-big retrieval — fine-grained matching, broad context.',
          'Wrote a concurrent scraping engine on thread pools for low-latency retrieval.',
        ],
        topics: ['Vector search'],
        stat: 'RAG',
        statNote: 'hybrid retrieval over the live web — BM25 and vectors, fused',
      },
      tencent: {
        role: 'Backend Engineer · WeChat Search',
        bullets: [
          'Implemented a Last-Finishing-Child critical path algorithm in C++ to pinpoint bottlenecks in RPC traces.',
          'Engineered a memory-efficient streaming aggregation pipeline over millions of daily traces.',
          'Correlated distributed logs to rebuild traces and compute request-level metrics for BI.',
        ],
        topics: ['Distributed tracing', 'Streaming'],
        stat: 'Millions',
        statNote: 'of RPC traces aggregated every day',
      },
      bitgo: {
        role: 'Software Engineer · Web Experience',
        bullets: [
          'Engineered an agentic design-to-code pipeline so designers can ship production-ready components without drift.',
          'Authored 500+ Playwright / Vitest visual tests and reconciled components against Figma.',
          'Containerized baseline generation, enabling Linux CI runners and cutting job latency by over 75%.',
        ],
        topics: [],
        stat: '75%',
        statNote: 'less CI latency on visual-test jobs, plus 500+ tests written',
      },
      rundoo: {
        role: 'Software Engineer · AI Team',
        bullets: [
          'Designed and led an agentic engineering harness; a five-person team shipped 10+ features in under two weeks.',
          'Architected its orchestration engine: coding and specialist review agents on deterministic workflows.',
          'Built a modular agentic evals framework with criterion-level binary judging and automated triage agents.',
          'Redesigned a production agent in Go for a model-agnostic architecture.',
        ],
        topics: ['Agent orchestration', 'Evals'],
        stat: '10+',
        statNote: 'features shipped by a five-person team in under two weeks',
      },
    },
  },
  works: {
    view: 'View on GitHub ↗',
    no: 'No. {n}',
    items: {
      asl: {
        title: 'Real-Time ASL Translator',
        desc: 'A real-time, continuous sign language translation system: MediaPipe skeletal extraction feeding stacked PyTorch LSTMs for fast offline inference, with a local T5 transformer correcting ASL gloss into natural English.',
        topics: [],
      },
      opus: {
        title: 'Opus (Portfolio Website)',
        desc: "This site: a portfolio written as a musical score that starts in ink, plays when touched and gains colour as it is played. An opus is a numbered work in a composer's catalogue, and each release here gets its number. Built with coding agents inside a very light harness kept in the repo: a one-page guide, nine rules, and one check command that enforces them.",
        topics: ['Agent harness'],
      },
      rolefill: {
        title: 'Rolefill',
        desc: 'A local-first Chrome extension that fills job applications from form semantics — labels, accessibility metadata, autocomplete tokens — and lets you review every field before you submit. An application copilot, not a mass-apply bot.',
        topics: ['Chrome extension'],
      },
      portfolio: {
        title: 'Portfolio website (prev)',
        desc: 'The site before this one: my personal corner of the web and digital sandbox, built with React and Tailwind. Opus is its next movement.',
        topics: [],
      },
      signl: {
        title: 'SiGnL',
        desc: 'Static ASL alphabet translation built for Hack the North 2022, using a fine-tuned YOLO detector for real-time gesture classification with integrated text-to-speech.',
        topics: [],
      },
      snakeai: {
        title: 'snakeAI',
        desc: 'Training an AI to play Snake. The agent toggles between training and play modes — an early excuse to learn PyTorch properly.',
        topics: [],
      },
    },
  },
  notes: {
    bio: [
      "Hi, and welcome to my little corner of the internet! I'm Andy, a fourth-year Computer Science student at the University of Waterloo. Over six internship terms I've worked on everything from large-scale distributed systems and search infrastructure to full-stack applications and autonomous AI agents.",
      'What I enjoy most is the engineering behind complex systems: how the parts play together, where the abstractions break down, and the trade-offs that keep the whole thing reliable and fast. Lately that has taken me to where traditional software engineering meets AI, building agentic systems and learning how the models underneath them work. Give me an unfamiliar area and something interesting to build in it, and I am happy.',
      "Away from the keyboard (the computer one) I'm usually at the other one: I play the piano, with some violin and guitar on the side, which is how this page ended up as a score. Otherwise it's music, games, badminton, and late-night walks :D",
    ],
    /** The last paragraph ends by pointing to the Coda: the words before the link, the link, and what follows it. */
    bioLast:
      "Have a wander, and play something while you're here. Like me, this site is forever under construction, so it may sound different next time. If anything catches your eye, or you just want to chat, I'd love to hear from you! You can find my contact",
    bioLink: 'below',
    bioEnd: '.',
    studies: 'Studies',
    school: 'University of Waterloo',
    schoolSeal: 'University of Waterloo seal',
    degree: 'Bachelor of Computer Science,',
    coop: 'co-op',
    expected: '· expected',
    ensemble: 'Ensemble',
    languages: 'Languages',
    languagesList: 'C++, Python, Go, TypeScript, JavaScript, SQL',
    libraries: 'Libraries',
    librariesList: 'PyTorch, React, Redux, Express, OpenCV, MediaPipe',
    tools: 'Tools',
    toolsList: 'Docker, Linux, MCP, Playwright, Vitest, Figma, MongoDB, ClickHouse, MySQL',
  },
  coda: {
    lines: ["Let's play", 'something', 'together.'],
    links: {
      github: 'GitHub',
      linkedin: 'LinkedIn',
      resume: 'Résumé',
    },
    /** The line under the links: one of these, chosen afresh at each visit. */
    closing: ['Spring will be here soon.', "Let's go on a journey!", 'Did it reach you?'],
  },
  bar: {
    underHands: 'Under your hands',
    nowPlaying: 'Now playing',
    nowUnder: 'Now under your hands: {piece}',
    closeLid: 'Close the lid',
    openLid: 'Open the lid',
    programme: 'Programme — what the page plays',
    choose: 'Choose the piece',
    play: 'Play',
    again: 'Again!',
    keyboard: 'Piano keyboard',
    region: 'Keyboard and programme',
    playPiece: 'Play {piece}',
    pausePiece: 'Pause {piece}',
    hiddenTune: 'K. 265 — you know the one. ✿',
  },
  footer: {
    fine: 'Fine',
    copyright: '© 2026 Andy Yang',
    opus: 'Op.',
  },
  notFound: {
    title: 'Not found',
    body: 'This page is not in the score.',
    home: 'Back to the beginning',
  },
} as const;
