// English dictionary: the source of truth for every word a visitor reads. zh.ts must match its shape exactly
// (the type checker enforces it). Italian markings such as "Fine" are never translated (docs/design.md § The idea).

export const en = {
  site: {
    name: 'Andy Yang',
    title: 'Andy Yang — Opus',
    description: 'Computer Science at the University of Waterloo. Backend systems, full-stack, and agentic AI.',
    home: 'Andy Yang — back to the top',
  },
  nav: {
    label: 'Movements',
  },
  movements: {
    overture: 'Overture',
    experience: 'Experience',
    works: 'Works',
    notes: 'Notes',
    coda: 'Coda',
  },
  switch: {
    // The seal shows where a click goes: 杨 on the English page, A on the Chinese one (docs/design.md § Language).
    glyph: '杨',
    label: '切换到中文',
    title: '中文',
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
