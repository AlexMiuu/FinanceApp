/**
 * Shared: the arithmetic the Shared screen shows, kept out of components (handoff rule 1).
 *
 * The server decides money (splits, balances, what each person put into a goal). This module only
 * shapes what it returns for reading: periods for the contribution log, the bars inside a period,
 * and the totals under the chart. Money stays integer bani.
 */
import type { Bani } from './money';
import { addDays, daysInMonth, monthStart, weekStart, type ISODate } from './calendar';

export type Period = 'week' | 'month' | 'year';

/** [from, to): `to` is the first day after the period. */
export interface PeriodRange {
  from: ISODate;
  to: ISODate;
}

/** One bar of the chart: a day (week, month) or a month (year). */
export interface Bucket {
  key: ISODate;
  from: ISODate;
  to: ISODate;
}

/** A contribution as the log chart needs it: when (local date), whose, and what it did to the goal. */
export interface LoggedContribution {
  on: ISODate;
  mine: boolean;
  /** Positive into the goal, negative out of it. A reversal carries the opposite of what it cancels. */
  signed: Bani;
}

/** Money in and out for one bar, per person. All four are magnitudes (never negative). */
export interface BucketTotal extends Bucket {
  mineIn: Bani;
  mineOut: Bani;
  partnerIn: Bani;
  partnerOut: Bani;
}

export interface PeriodSummary {
  mineNet: Bani;
  partnerNet: Bani;
  totalIn: Bani;
  totalOut: Bani;
  entries: number;
}

const yearOf = (d: ISODate): number => Number(d.slice(0, 4));
const monthOf = (d: ISODate): number => Number(d.slice(5, 7));
const pad = (n: number): string => String(n).padStart(2, '0');

function addMonths(d: ISODate, months: number): ISODate {
  const index = yearOf(d) * 12 + monthOf(d) - 1 + months;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}-01`;
}

/** The period containing `anchor`. Weeks run Monday to Sunday (SPEC: the user's week). */
export function periodRange(period: Period, anchor: ISODate): PeriodRange {
  switch (period) {
    case 'week': {
      const from = weekStart(anchor);
      return { from, to: addDays(from, 7) };
    }
    case 'month': {
      const from = monthStart(anchor);
      return { from, to: addMonths(from, 1) };
    }
    case 'year': {
      const from = `${yearOf(anchor)}-01-01`;
      return { from, to: `${yearOf(anchor) + 1}-01-01` };
    }
  }
}

/** The first day of the period `steps` before (negative) or after (positive) the one holding `anchor`. */
export function shiftPeriod(period: Period, anchor: ISODate, steps: number): ISODate {
  const { from } = periodRange(period, anchor);
  switch (period) {
    case 'week':
      return addDays(from, 7 * steps);
    case 'month':
      return addMonths(from, steps);
    case 'year':
      return `${yearOf(from) + steps}-01-01`;
  }
}

/** The bars of a period: seven days, every day of the month, or twelve months. */
export function periodBuckets(period: Period, anchor: ISODate): Bucket[] {
  const { from } = periodRange(period, anchor);
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const start = addMonths(from, i);
      return { key: start, from: start, to: addMonths(start, 1) };
    });
  }
  const days = period === 'week' ? 7 : daysInMonth(from);
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(from, i);
    return { key: day, from: day, to: addDays(day, 1) };
  });
}

export const isCurrentPeriod = (period: Period, anchor: ISODate, today: ISODate): boolean =>
  periodRange(period, anchor).from === periodRange(period, today).from;

/** Contributions within one range, [from, to). */
export const within = <T extends { on: ISODate }>(entries: T[], range: PeriodRange): T[] =>
  entries.filter((e) => e.on >= range.from && e.on < range.to);

export function bucketTotals(entries: LoggedContribution[], buckets: Bucket[]): BucketTotal[] {
  return buckets.map((bucket) => {
    const total: BucketTotal = { ...bucket, mineIn: 0, mineOut: 0, partnerIn: 0, partnerOut: 0 };
    for (const e of within(entries, bucket)) {
      if (e.mine) {
        if (e.signed >= 0) total.mineIn += e.signed;
        else total.mineOut -= e.signed;
      } else if (e.signed >= 0) total.partnerIn += e.signed;
      else total.partnerOut -= e.signed;
    }
    return total;
  });
}

/** The tallest bar in either direction, so one scale fits the chart. Never 0. */
export function chartScale(totals: BucketTotal[]): Bani {
  let max = 0;
  for (const t of totals) max = Math.max(max, t.mineIn + t.partnerIn, t.mineOut + t.partnerOut);
  return max > 0 ? max : 1;
}

export function periodSummary(entries: LoggedContribution[]): PeriodSummary {
  const summary: PeriodSummary = { mineNet: 0, partnerNet: 0, totalIn: 0, totalOut: 0, entries: entries.length };
  for (const e of entries) {
    if (e.mine) summary.mineNet += e.signed;
    else summary.partnerNet += e.signed;
    if (e.signed >= 0) summary.totalIn += e.signed;
    else summary.totalOut -= e.signed;
  }
  return summary;
}

/** The calendar date an instant falls on in a time zone ('YYYY-MM-DD'). Argali counts in Romanian time. */
export function localDateOf(instant: string, timeZone = 'Europe/Bucharest'): ISODate {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(instant));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** 6 000 basis points → 60 (per cent), for saying a split out loud. */
export const percentOf = (bp: number): number => Math.round(bp / 100);

/** A goal's progress: what is in it, and each person's part, as shares of the target (0–1 each, together at most 1). */
export function goalShares(target: Bani, mine: Bani, partners: Bani): { mine: number; partner: number; rest: number } {
  if (target <= 0) return { mine: 0, partner: 0, rest: 1 };
  const m = Math.max(0, Math.min(1, mine / target));
  const p = Math.max(0, Math.min(1 - m, partners / target));
  return { mine: m, partner: p, rest: Math.max(0, 1 - m - p) };
}

/**
 * What each person's part of an expense would be at a split, before it is proposed. The same
 * rounding as the server (SplitCalculator): the one who did not pay gets their share rounded down,
 * the payer takes the odd bani.
 */
export function previewSplit(amount: Bani, myShareBp: number, iPaid: boolean): { mine: Bani; partner: Bani } {
  if (amount <= 0) return { mine: 0, partner: 0 };
  const bp = Math.max(0, Math.min(10_000, myShareBp));
  if (iPaid) {
    const partner = Math.floor((amount * (10_000 - bp)) / 10_000);
    return { mine: amount - partner, partner };
  }
  const mine = Math.floor((amount * bp) / 10_000);
  return { mine, partner: amount - mine };
}

/** The split stepper moves in 5 % steps and stays within 0–100 %. */
export const stepShare = (bp: number, direction: 1 | -1): number => Math.max(0, Math.min(10_000, bp + direction * 500));
