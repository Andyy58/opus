// Chinese dictionary. `satisfies Dict` makes a missing or extra key a type error, so the two languages cannot
// drift apart. First pass is rough and awaits the owner's review (docs/tech-debt.md).
import type { Dict } from './index';

export const zh = {
  site: {
    name: 'Andy Yang',
    title: 'Andy Yang — 作品集',
    description: '滑铁卢大学计算机科学。后端系统、全栈与智能体 AI。',
    home: 'Andy Yang — 回到顶部',
  },
  nav: {
    label: '乐章',
  },
  movements: {
    overture: '序曲',
    experience: '经历',
    works: '作品',
    notes: '札记',
    coda: '尾声',
  },
  switch: {
    glyph: 'A',
    label: 'Switch to English',
    title: 'English',
  },
  footer: {
    fine: 'Fine',
    copyright: '© 2026 Andy Yang',
    opus: 'Op.',
  },
  notFound: {
    title: '未找到',
    body: '乐谱里没有这一页。',
    home: '回到开头',
  },
} as const satisfies Dict;
