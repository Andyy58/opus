// Site-wide facts that are not language: the owner, the opus (release) number, outbound links.
// Words a visitor reads live in ./i18n, not here (ARCHITECTURE.md § Languages).
import type { Dict } from './i18n';

export type LinkId = keyof Dict['coda']['links'];
export type MovementId = keyof Dict['movements'];

/**
 * The five movements in page order. Roman numerals are notation, not words, so they live here; `markLang` is set
 * where the tempo marking is Italian (marked with lang="it" so it is never treated as English or Chinese).
 */
export const movements: ReadonlyArray<{ readonly id: MovementId; readonly numeral: string; readonly markLang?: 'it' }> =
  [
    { id: 'overture', numeral: 'I' },
    { id: 'experience', numeral: 'II', markLang: 'it' },
    { id: 'works', numeral: 'III' },
    { id: 'notes', numeral: 'IV', markLang: 'it' },
    { id: 'coda', numeral: 'V', markLang: 'it' },
  ];

export const site = {
  name: 'Andy Yang',
  /** The release number shown in the footer as "Op. 01". Bumped only when the owner releases (AGENTS.md). */
  opus: 1,
  url: 'https://azyyang.dev',
  /** Outbound links, in the order the Coda shows them; each label is `coda.links.<id>`. */
  links: [
    { id: 'github', href: 'https://github.com/Andyy58' },
    { id: 'linkedin', href: 'https://linkedin.com/in/andyy58/' },
    // public/resume.pdf: replace that file to update it.
    { id: 'resume', href: '/resume.pdf' },
  ] as ReadonlyArray<{ readonly id: LinkId; readonly href: string }>,
} as const;

/**
 * Analytics (ARCHITECTURE.md § Telemetry): Umami Cloud, served first-party through the /stats/* rewrites in
 * netlify.toml and counted only on the production domain. The website id is public by design.
 */
export const analytics = {
  websiteId: '0d4dda0b-2b36-4d0d-9d86-605a6f625b85',
  /** The tracker script, proxied from cloud.umami.is. */
  script: '/stats/script.js',
  /** Where the tracker sends (it appends /api/send), proxied to Umami's collector. */
  host: `${site.url}/stats`,
  /** Only visits on these hostnames count, so previews and localhost never do. */
  domains: 'azyyang.dev',
} as const;

/** The LinkedIn address, linked from the bio as well as the Coda. */
export const linkedin = 'https://linkedin.com/in/andyy58/';

/** The degree in the Studies card: first and (expected) last month. */
export const studies = { start: '2022-09', end: '2028-04' } as const;

/** "01", "02", …: the opus number as printed. */
export const opusNumber = (n: number = site.opus): string => String(n).padStart(2, '0');
