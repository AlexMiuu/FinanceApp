import { describe, it, expect } from 'vitest';
import { lei } from '../money';
import {
  bucketTotals,
  chartScale,
  goalShares,
  isCurrentPeriod,
  localDateOf,
  percentOf,
  previewSplit,
  stepShare,
  periodBuckets,
  periodRange,
  periodSummary,
  shiftPeriod,
  within,
  type LoggedContribution,
} from '../sharing';

describe('periods', () => {
  it('a week runs Monday to Sunday', () => {
    expect(periodRange('week', '2026-12-31')).toEqual({ from: '2026-12-28', to: '2027-01-04' });
    expect(periodBuckets('week', '2026-12-31').map((b) => b.key)).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
  });
  it('a month has a bar per day, a year a bar per month', () => {
    expect(periodRange('month', '2027-02-14')).toEqual({ from: '2027-02-01', to: '2027-03-01' });
    expect(periodBuckets('month', '2027-02-14')).toHaveLength(28);
    expect(periodBuckets('month', '2028-02-01')).toHaveLength(29);
    const year = periodBuckets('year', '2026-06-30');
    expect(year).toHaveLength(12);
    expect(year[11]).toEqual({ key: '2026-12-01', from: '2026-12-01', to: '2027-01-01' });
  });
  it('steps back and forward across year ends', () => {
    expect(shiftPeriod('month', '2027-01-15', -1)).toBe('2026-12-01');
    expect(shiftPeriod('month', '2026-12-15', 1)).toBe('2027-01-01');
    expect(shiftPeriod('week', '2026-12-31', 1)).toBe('2027-01-04');
    expect(shiftPeriod('year', '2026-12-31', -2)).toBe('2024-01-01');
  });
  it('knows the current period', () => {
    expect(isCurrentPeriod('month', '2026-12-01', '2026-12-28')).toBe(true);
    expect(isCurrentPeriod('week', '2026-12-21', '2026-12-28')).toBe(false);
  });
});

describe('the contribution chart', () => {
  const log: LoggedContribution[] = [
    { on: '2026-12-28', mine: true, signed: lei(600) },
    { on: '2026-12-28', mine: false, signed: lei(500) },
    { on: '2026-12-30', mine: true, signed: lei(-100) },
    { on: '2027-01-02', mine: false, signed: lei(-50) },
    { on: '2027-01-05', mine: true, signed: lei(999) },
  ];

  it('adds money in and money out per person per bar', () => {
    const totals = bucketTotals(log, periodBuckets('week', '2026-12-28'));
    expect(totals[0]).toMatchObject({ mineIn: lei(600), partnerIn: lei(500), mineOut: 0, partnerOut: 0 });
    expect(totals[2]).toMatchObject({ mineOut: lei(100) });
    expect(totals[5]).toMatchObject({ partnerOut: lei(50) });
    expect(totals.reduce((s, t) => s + t.mineIn, 0)).toBe(lei(600));
    expect(chartScale(totals)).toBe(lei(1100));
    expect(chartScale([])).toBe(1);
  });

  it('sums the period: each person net, all in, all out', () => {
    const inWeek = within(log, periodRange('week', '2026-12-28'));
    expect(inWeek).toHaveLength(4);
    expect(periodSummary(inWeek)).toEqual({
      mineNet: lei(500), partnerNet: lei(450), totalIn: lei(1100), totalOut: lei(150), entries: 4,
    });
  });
});

describe('helpers', () => {
  it('reads an instant in Romanian time', () => {
    // 22:30 UTC on the 31st is already 1 January in Bucharest (UTC+2).
    expect(localDateOf('2026-12-31T22:30:00Z')).toBe('2027-01-01');
    expect(localDateOf('2026-12-31T21:30:00Z')).toBe('2026-12-31');
  });
  it('says basis points as whole per cent', () => {
    expect(percentOf(4000)).toBe(40);
    expect(percentOf(3333)).toBe(33);
  });
  it('splits a goal bar into each person and what is left, never past the target', () => {
    expect(goalShares(lei(3000), lei(600), lei(500))).toEqual({ mine: 0.2, partner: 500 / 3000, rest: 1 - 0.2 - 500 / 3000 });
    const full = goalShares(lei(100), lei(80), lei(80));
    expect(full.mine).toBe(0.8);
    expect(full.partner).toBeCloseTo(0.2, 10);
    expect(full.rest).toBeCloseTo(0, 10);
    expect(goalShares(0, 0, 0)).toEqual({ mine: 0, partner: 0, rest: 1 });
  });
  it('previews a split the way the server will round it', () => {
    // 45,01 lei, halves: the payer takes the odd ban
    expect(previewSplit(4501, 5000, true)).toEqual({ mine: 2251, partner: 2250 });
    expect(previewSplit(4501, 5000, false)).toEqual({ mine: 2250, partner: 2251 });
    expect(previewSplit(lei(3000), 4000, true)).toEqual({ mine: lei(1200), partner: lei(1800) });
    expect(previewSplit(0, 5000, true)).toEqual({ mine: 0, partner: 0 });
    expect(stepShare(9800, 1)).toBe(10_000);
    expect(stepShare(300, -1)).toBe(0);
  });
});
