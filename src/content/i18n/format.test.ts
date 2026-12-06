// Dictionary-driven formatting: placeholders, and dates written once in the data and formatted per language.
import { describe, expect, it } from 'vitest';
import { formatDate, translate } from './index';

describe('formatting', () => {
  it('fills placeholders from the dictionary pattern of each language', () => {
    expect(translate('en', 'roll.of', { n: 2, total: 5 })).toBe('No. 2 of 5');
    expect(translate('zh', 'meter.pct', { n: 38 })).toBe('已上色 38%');
  });

  it('writes a range with the year once when both ends share it, and in full when they do not', () => {
    expect(formatDate('en', 'range:2024-05/2024-09')).toBe('May — Sep 2024');
    expect(formatDate('en', 'range:2022-09/2028-04')).toBe('Sep 2022 — Apr 2028');
    expect(formatDate('zh', 'range:2025-01/2025-04')).toBe('2025年1月 — 4月');
    expect(formatDate('zh', 'since:2026-09')).toBe('2026年9月至今');
  });
});
