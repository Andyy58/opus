// Work experience: what is not language. Prose (role, bullets, topics, the headline stat) lives in the dictionaries
// under `experience.roles.<id>`; place names under `places.<key>`. Oldest first, as the piano roll reads.
import type { Dict, YearMonth } from './i18n';

export type RoleId = keyof Dict['experience']['roles'];
export type PlaceKey = keyof Dict['places'];

export interface Role {
  readonly id: RoleId;
  /** Organisation name; never translated (docs/design.md § Language). */
  readonly org: string;
  readonly start: YearMonth;
  /** Last month worked; absent while the role is current. */
  readonly end?: YearMonth;
  /** Length as the owner counts it, in months (shown with Intl); absent while the role is current. */
  readonly months?: number;
  readonly place?: PlaceKey;
  /** File stem of a logo in src/assets/logos/ (e.g. 'rundoo' → rundoo.png); without one the initial is shown. */
  readonly logo?: string;
  readonly internship: boolean;
  /** Tool and technique names, shown before the role's translated topics. */
  readonly tags: readonly string[];
  /**
   * Where the piano roll draws the role: `row` 0 is the top row (the newest role), and the nudges shift the start
   * and end of its bar by fractions of a month so neighbouring bars do not touch (values from the prototype).
   */
  readonly roll: { readonly row: number; readonly startNudge?: number; readonly endNudge?: number };
}

export const roles: readonly Role[] = [
  {
    id: 'chase',
    logo: 'chase',
    org: 'Chase Auto',
    start: '2024-05',
    end: '2024-09',
    months: 4,
    internship: true,
    tags: [],
    roll: { row: 4 },
  },
  {
    id: 'sgcc',
    logo: 'sgcc',
    org: 'SGCC',
    start: '2025-01',
    end: '2025-04',
    months: 4,
    place: 'beijing',
    internship: true,
    tags: ['Python', 'RAG', 'BM25'],
    roll: { row: 3, endNudge: 0.3 },
  },
  {
    id: 'tencent',
    logo: 'tencent',
    org: 'Tencent',
    start: '2025-04',
    end: '2025-11',
    months: 8,
    place: 'beijing',
    internship: true,
    tags: ['C++'],
    roll: { row: 2, startNudge: 0.45, endNudge: 0.6 },
  },
  {
    id: 'bitgo',
    logo: 'bitgo',
    org: 'BitGo',
    start: '2026-05',
    end: '2026-08',
    months: 4,
    place: 'toronto',
    internship: true,
    tags: ['Figma Code Connect', 'MCP', 'Playwright', 'Vitest', 'Docker'],
    roll: { row: 1, endNudge: 0.8 },
  },
  {
    id: 'rundoo',
    org: 'Rundoo',
    start: '2026-09',
    place: 'sanMateo',
    logo: 'rundoo',
    internship: true,
    tags: ['Go'],
    roll: { row: 0 },
  },
];

/**
 * The span of the roll: it starts a little before the first role and runs to "now", slightly past the start of the
 * current month so the open-ended bar has room to breathe. Nudges are fractions of a month, as in the prototype.
 */
export const rollSpan = {
  start: '2024-05' as YearMonth,
  startNudge: -0.45,
  now: '2026-12' as YearMonth,
  nowNudge: 0.15,
  rows: 5,
} as const;
