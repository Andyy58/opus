// English dictionary: the source of truth for every word a visitor reads, organised by where it appears.
// zh.ts must match its shape exactly (the type checker enforces it).
//
// - `{name}` marks a placeholder filled by t(key, { name }) (content/i18n/index.ts).
// - Arrays are lists (role bullets, topics); zh may differ in wording but keeps the same items. A role's bullet is a
//   lead-in, which is all that shows until it is opened (so no colon), and the text under it.
// - Dates are never written here: they are formatted with Intl for the current language (./dates.ts); only the
//   patterns that join them ("{from} — now") live under `dates`.
// - Italian markings, company, tool and piece names stay untranslated (docs/design.md § Language), so they are
//   either here verbatim in both languages or kept as data in experience.ts / works.ts.

export const en = {
  site: {
    name: 'Andy Yang',
    title: 'Andy Yang — Opus',
    description: 'Computer Science at UWaterloo. Backend, distributed systems, full-stack, agentic AI & ML.',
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
    offHint: 'The sound is off. The switch is at the top right.',
    title: 'Muted — like playing from the bottom of the sea',
  },
  meter: {
    mono: 'Monochrome',
    full: 'In full colour',
    pct: '{n}% in colour',
    wash: 'Background colour',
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
    mississauga: 'Mississauga, ON',
    beijing: 'Beijing, China',
    toronto: 'Toronto, ON',
    sanMateo: 'San Mateo, CA',
  },
  roll: {
    playThrough: 'Play through',
    stop: 'Stop',
    now: 'Now · {date}',
    internship: 'Internship',
    nowPlaying: 'Now playing',
    of: 'No. {n} of {total}',
    roles: 'Roles',
    prev: 'Previous role',
    next: 'Next role',
    before: 'Previous',
    after: 'Next',
    jumpBack: 'Jump back to {org}',
    timeline: 'Work timeline. Scroll sideways, drag, or use the left and right arrow keys.',
  },
  experience: {
    roles: {
      chase: {
        role: 'Full-Stack Engineer',
        bullets: [
          {
            lead: 'Building a search platform from scratch',
            text: 'Designed and implemented a full-stack internal search application spanning database architecture, backend services and frontend interfaces, enabling employees to efficiently search and filter thousands of automotive parts and products.',
          },
          {
            lead: 'Improving search relevance',
            text: 'Developed custom relevance ranking using dynamic SQL queries, phrase matching and full-text search to support more flexible product discovery.',
          },
          {
            lead: 'Streamlining data ingestion',
            text: 'Implemented WebSocket-based streaming for large dataset uploads, reducing HTTP request overhead while providing real-time progress feedback throughout ingestion.',
          },
          {
            lead: 'Building customer-facing applications',
            text: 'Built a separate customer-facing application and integrated Microsoft SSO for authentication.',
          },
        ],
        topics: ['Full-Stack Development', 'Backend Development', 'Full-Text Search'],
        stat: '1,000s',
        statNote: 'of searchable parts and products',
      },
      sgcc: {
        role: 'Software Engineer · Big Data Center',
        bullets: [
          {
            lead: 'Unifying diverse information sources',
            text: 'Built an end-to-end Python RAG chatbot combining scheduled Scrapy-based indexing of internal websites with concurrent search-engine queries and live webpage scraping. Unified retrieval across persistent internal indexes and temporary indexes populated in response to user queries.',
          },
          {
            lead: 'Preserving context in precise retrieval',
            text: 'Found that full-page matching favored longer, less relevant documents, while retrieving smaller chunks discarded important surrounding information. Designed hierarchical chunking and small-to-big retrieval, using smaller chunks for precise matching and their parent chunks for broader context during answer generation.',
          },
          {
            lead: 'Weighing retrieval quality against latency',
            text: 'Implemented hybrid BM25/vector search using Elasticsearch, Milvus and Reciprocal Rank Fusion (RRF). Although hybrid retrieval offered modest improvements, generating embeddings for live webpage content introduced substantial latency. Ultimately retained BM25 as the more practical solution for real-time retrieval.',
          },
          {
            lead: 'Improving search coverage and relevance',
            text: "Used conversation-aware query rewriting and decomposition to improve search coverage for complex questions. Introduced fuzzy deduplication to prevent near-identical content from cross-posted webpages from consuming the model's limited context budget.",
          },
        ],
        topics: ['Information Retrieval', 'RAG', 'Hybrid Search', 'Concurrent Processing'],
        stat: 'RAG',
        statNote: 'balancing retrieval precision, context and latency',
      },
      tencent: {
        role: 'Backend Engineer · WeChat Search',
        bullets: [
          {
            lead: 'Identifying distributed latency bottlenecks',
            text: 'Reconstructed distributed RPC traces by correlating caller- and callee-side span records across machines. Designed a recursive C++ critical-path algorithm that inferred sequential dependencies from how RPC intervals overlapped, distinguishing latency-critical calls from parallel work that did not determine completion time.',
          },
          {
            lead: 'Scaling under resource constraints',
            text: 'Found that aggregating traces node-by-node required retaining entire datasets in memory, exceeding container limits. Redesigned the pipeline to process traces incrementally and maintain cumulative aggregation state, supporting aggregation of millions of daily RPC traces. Migrated serialization from JSON to Protobuf to reduce payload sizes.',
          },
          {
            lead: 'Reconstructing complex execution patterns',
            text: 'Directly averaging traces produced misleading call orderings because requests followed different execution paths. Reconstructed service dependencies using frequency-weighted graphs rather than averaging execution positions, resolving conflicting orderings by removing weaker cyclic edges.',
          },
          {
            lead: 'Making performance data actionable',
            text: 'Designed visualizations and dynamic critical-path filtering to distinguish widespread bottlenecks from those specific to less frequent execution scenarios. Iteratively refined the aggregation model against real trace data, balancing faithful representation of execution behavior with meaningful, readable performance insights.',
          },
        ],
        topics: [
          'Distributed Systems',
          'Distributed Tracing',
          'Streaming',
          'Graph Algorithms',
          'Performance Engineering',
        ],
        stat: 'Millions',
        statNote: 'of RPC traces processed every day',
      },
      bitgo: {
        role: 'Software Engineer · Web Experience',
        bullets: [
          {
            lead: 'Bridging design and engineering',
            text: 'Built an agentic design-to-code workflow using Figma Code Connect, MCP and custom agent skills. Rather than generating components from visual designs alone, grounded agents in existing implementations, design tokens and repository conventions, enabling designers to independently deliver production-ready components.',
          },
          {
            lead: 'Enabling safe automated refactoring',
            text: 'Recognized that changing reusable components could introduce unintended regressions across numerous call sites. Built an AST-based impact analysis tool that identified affected call sites and enabled agents to establish visual regression coverage before making changes, distinguishing intentional updates from unexpected regressions.',
          },
          {
            lead: 'Maintaining design-code consistency',
            text: 'Established structural mappings between Figma designs and React components, reconciled existing implementations with their designs, and expanded visual regression coverage from approximately 50 to 500+ tests. Contributed to extracting shared UI components into a reusable internal package.',
          },
          {
            lead: 'Making CI faster and more reliable',
            text: 'Containerized visual regression baseline generation with Docker to ensure consistent rendering across development and CI environments. This enabled migration to self-hosted Linux runners and reduced CI job latency by over 75%.',
          },
        ],
        topics: ['AST Analysis', 'CI/CD'],
        stat: '75%+',
        statNote: 'lower CI job latency, with visual tests grown from about 50 to 500+',
      },
      rundoo: {
        role: 'Software Engineer · AI Team',
        bullets: [
          {
            lead: 'Ensuring transactional correctness',
            text: 'Designed and built a Go/PostgreSQL hardware ordering and fulfillment system from scratch to address recurring hardware losses. Used unique purchase keys and atomic batch writes to prevent duplicate orders on retries, alongside serializable transactions and row locks to prevent concurrent over-allocation.',
          },
          {
            lead: 'Managing concurrent state',
            text: 'Built shared carts supporting concurrent updates. Rather than enforcing strict synchronization between checkout and live cart state, designed snapshot-based checkout around what the customer actually reviewed. Implemented replay-safe payment webhooks to ensure consistent order creation and cart cleanup.',
          },
          {
            lead: 'Building reliable search infrastructure',
            text: 'Extended an internal MCP server with resilient data ingestion and synchronization pipelines across multiple services. Resolved search disruptions caused by concurrent index rebuilds using PostgreSQL advisory locks and atomic table swaps, keeping 2.37M indexed segments searchable throughout rebuilds.',
          },
          {
            lead: 'Designing codebases for agents',
            text: 'Led development of an agent-first engineering harness that enabled a five-person team to deliver 10+ features in under two weeks. Questioned whether conventions designed for human readability were equally beneficial for coding agents, prioritizing architectural invariants over rigid implementation rules. Enforced those invariants through automated verification and disclosed context progressively, leaving low-level decisions to the agents.',
          },
          {
            lead: 'Balancing determinism and autonomy',
            text: 'Replaced unreliable long-horizon prompt-driven workflows with a hybrid of deterministic orchestration and autonomous implementation. Mandatory specialist reviews proved costly and overly rigid; adopting agent-selected independent reviewers alongside prompt-cache optimizations reduced benchmark cost by 83% and runtime by 51%.',
          },
          {
            lead: 'Building and evaluating model-agnostic agents',
            text: 'Treated model providers purely as inference endpoints, with application-owned memory management, web retrieval and context compaction. Initially pursued replacing LLM judges with cheap, non-autoregressive decision models, but their reasoning limitations motivated a hybrid approach calibrated against human verdicts. Established evaluation boundaries that isolated agent capabilities from downstream execution failures, and built multi-agent root cause analysis to distinguish agent mistakes, tool defects and inaccurate judgments.',
          },
        ],
        topics: [
          'Concurrency Control',
          'Backend Architecture',
          'Data Infrastructure',
          'Agentic AI',
          'Multi-Agent Systems',
          'LLM Evaluation',
          'Prompt Caching',
        ],
        stat: '10+',
        statNote: 'features delivered by a five-person team in under two weeks',
      },
    },
  },
  works: {
    view: 'View on GitHub ↗',
    no: 'No. {n}',
    items: {
      minillm: {
        title: 'Mini-LLM',
        desc: 'An LLM inference engine that serves concurrent requests through continuous batching, per-step scheduling and a paged KV cache. Built from scratch on PyTorch tensors, with the transformer (attention, RoPE, RMSNorm), weight loading, prefill/decode and sampling all written by hand. It starts with Qwen3, with more models to follow.',
        topics: ['LLM inference', 'Model serving'],
      },
      compass: {
        title: 'Compass',
        desc: "A code intelligence engine that gives coding agents a type-resolved map of a Go codebase over MCP, kept fresh by incremental re-indexing. Search fuses BM25 and vector embeddings, then ranks by personalized PageRank over a call and interface graph that text search can't see, evaluated on SWE-bench Go tasks.",
        topics: ['Code intelligence', 'Agent tooling'],
      },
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
    /** The greeting the bio opens with, set large; the first paragraph carries on from it. */
    bioOpen: 'Hi',
    bio: [
      ", and welcome to my little corner of the internet! I'm Andy, a fourth-year Computer Science student at the University of Waterloo. Over six internship terms I've worked on everything from large-scale distributed systems and search infrastructure to full-stack applications and autonomous AI agents.",
      "What I enjoy most is the engineering behind complex systems: how the parts play together, where the abstractions break down, and the trade-offs that keep the whole thing reliable and fast. Lately that's taken me to where traditional software engineering meets AI, building agentic systems and learning how the models underneath them work. Give me an unfamiliar area and something interesting to build in it, and I'm happy.",
      "Away from the keyboard (the computer one) I'm usually at the other one: I play the piano, with some violin and guitar on the side, which is how this page ended up as a score. Otherwise it's music, games, badminton, and late-night walks :D",
    ],
    /** The last paragraph ends by pointing to the Coda: the words before the link, the link, and what follows it. */
    bioLast:
      "Have a wander, and play something while you're here. Like me, this site is forever under construction, so it may sound different next time. If anything catches your eye, or you just want to chat, I'd love to hear from you! You can find my contact details",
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
    languagesList: 'Go, Python, C++, TypeScript, JavaScript, SQL',
    libraries: 'Libraries & frameworks',
    librariesList: 'PyTorch, React, Redux, Express, Node.js, Scrapy, OpenCV, MediaPipe',
    databases: 'Databases & search',
    databasesList: 'Elasticsearch, Milvus, ClickHouse, MongoDB, Microsoft SQL Server, MySQL',
    tools: 'Tools & infrastructure',
    toolsList: 'Docker, Linux, Git, MCP, Playwright, Vitest, Figma, CI/CD',
    systems: 'Software & systems',
    systemsList:
      'Backend Engineering, Distributed Systems, Full-Stack Development, Systems Design, Infrastructure Engineering, Concurrency, RPC, Performance Optimization, Observability',
    ai: 'AI & ML',
    aiList:
      'Agentic AI, Multi-Agent Systems, Agent Orchestration, AI Infrastructure, LLM Evaluation, Context Engineering, Prompt Caching, Machine Learning, RAG, Information Retrieval',
  },
  coda: {
    lines: ["Let's play", 'something', 'together'],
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
