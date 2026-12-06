// Site-wide facts that are not language: the owner, the opus (release) number, outbound links.
// Words a visitor reads live in ./i18n, not here (ARCHITECTURE.md § Languages).

export const site = {
  name: 'Andy Yang',
  /** The release number shown in the footer as "Op. 01". Bumped only when the owner releases (AGENTS.md). */
  opus: 1,
  url: 'https://azyyang.dev',
  /** Filled in at M1/M4; kept as a typed list so the Coda can render whatever is here. */
  links: [] as ReadonlyArray<{ readonly id: string; readonly href: string }>,
} as const;

/** "01", "02", …: the opus number as printed. */
export const opusNumber = (n: number = site.opus): string => String(n).padStart(2, '0');
