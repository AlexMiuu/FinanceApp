import { describe, it, expect } from 'vitest';
import copy from '../public-pages.json';
import { countLabel, fill } from '../plural';

const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1].replace(/(Lei|Count)$/, '')).sort();

describe('public copy', () => {
  it('has both languages for every key, with the same values to fill in', () => {
    for (const [key, v] of Object.entries(copy)) {
      expect(v.en, key).toBeTruthy();
      expect(v.ro, key).toBeTruthy();
      expect(names(v.ro), key).toEqual(names(v.en));
    }
  });
  it('says the unit the Romanian way', () => {
    expect(countLabel(1, 'leu', 'ro')).toBe('1 leu');
    expect(countLabel(16, 'leu', 'ro')).toBe('16 lei');
    expect(countLabel(580, 'leu', 'ro')).toBe('580 de lei');
    expect(countLabel(1620, 'leu', 'ro', '1 620')).toBe('1 620 de lei');
    expect(countLabel(101, 'leu', 'ro')).toBe('101 lei');
    expect(countLabel(580, 'leu', 'en')).toBe('580 lei');
    expect(countLabel(1, 'month', 'en')).toBe('1 month');
    expect(countLabel(24, 'month', 'ro')).toBe('24 de luni');
  });
  it('fills placeholders', () => {
    expect(fill(copy['end.waiting'].ro, { netLei: countLabel(4680, 'leu', 'ro', '4 680') })).toBe('4 680 de lei așteaptă un plan.');
  });
});
