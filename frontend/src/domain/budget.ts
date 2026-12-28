import { type Bani, lei } from './money';
import type { CategoryKey } from './categories';
import { type ISODate, addDays, dayOfMonth, daysInMonth, eachDay, monthStart, nextMonday, weekDates } from './calendar';

export interface Expense {
  id: string;
  date: ISODate;
  name: string;
  category: CategoryKey;
  /** Full amount that left the account of whoever paid. */
  amount: Bani;
  /** Split in half with the partner. Default false. */
  shared?: boolean;
  /** Who paid. Default 'me'. Only matters when shared. */
  paidBy?: 'me' | 'partner';
  /** Marked as settled in Shared. */
  settled?: boolean;
  source?: 'typed' | 'statement';
}
export interface Income { id: string; date: ISODate; name: string; amount: Bani }
export interface LimitStep { from: ISODate; perDay: Bani }

/* ---------- what counts toward MY limit ---------- */

/** A shared expense counts half toward each person. The payer takes the odd bani. */
export function ownShare(e: Expense): Bani {
  if (!e.shared) return e.amount;
  const payerShare = Math.ceil(e.amount / 2);
  return (e.paidBy ?? 'me') === 'me' ? payerShare : e.amount - payerShare;
}
export const daySpent = (xs: Expense[], d: ISODate): Bani => xs.filter(e => e.date === d).reduce((t, e) => t + ownShare(e), 0);

/** The limit that applied on a given day. History is the list of changes, oldest first. Past days keep their old limit. */
export function limitOn(history: LimitStep[], d: ISODate): Bani {
  let cur = history[0].perDay;
  for (const s of history) if (s.from <= d) cur = s.perDay;
  return cur;
}

/* ---------- Home: the one number ---------- */

export const leftToday = (xs: Expense[], h: LimitStep[], today: ISODate): Bani => limitOn(h, today) - daySpent(xs, today);

/** The big number. Under the limit: whole lei left, rounded down. Over: whole lei over, rounded up. */
export function heroNumber(left: Bani): { whole: number; over: boolean } {
  return left >= 0 ? { whole: Math.floor(left / 100), over: false } : { whole: Math.ceil(-left / 100), over: true };
}

/* ---------- the week ---------- */

export interface DayCell { date: ISODate; spent: Bani; limit: Bani; /** limit minus spent; negative when over */ left: Bani; state: 'past' | 'today' | 'future'; over: boolean }
export interface WeekView {
  days: DayCell[];
  /** "Left this week": the weekly pot = every day's limit this week minus what was spent so far. */
  potLeft: Bani;
  /** The equation printed under the week number: saved earlier + left today + the limit of each later day. */
  equation: { savedEarlier: Bani; leftToday: Bani; laterDays: number; laterTotal: Bani };
  /** Days from Monday through today that stayed at or under the limit, and how many days have happened. */
  daysUnder: number;
  daysElapsed: number;
}
export function weekView(xs: Expense[], h: LimitStep[], today: ISODate): WeekView {
  const days: DayCell[] = weekDates(today).map(date => {
    const spent = date > today ? 0 : daySpent(xs, date);
    const limit = limitOn(h, date);
    return { date, spent, limit, left: limit - spent, state: date < today ? 'past' : date === today ? 'today' : 'future', over: date <= today && spent > limit };
  });
  const sumOf = (f: (d: DayCell) => Bani, pick: (d: DayCell) => boolean) => days.filter(pick).reduce((t, d) => t + f(d), 0);
  const savedEarlier = sumOf(d => d.limit - d.spent, d => d.state === 'past');
  const t = days.find(d => d.state === 'today')!;
  const later = days.filter(d => d.state === 'future');
  const laterTotal = later.reduce((s, d) => s + d.limit, 0);
  const leftT = t.limit - t.spent;
  const elapsed = days.filter(d => d.state !== 'future');
  return {
    days,
    potLeft: savedEarlier + leftT + laterTotal,
    equation: { savedEarlier, leftToday: leftT, laterDays: later.length, laterTotal },
    daysUnder: elapsed.filter(d => !d.over).length,
    daysElapsed: elapsed.length,
  };
}
/* ---------- the shared week ---------- */

export interface SharedDayCell extends DayCell { mine: Bani; partner: Bani }
export interface SharedWeekView {
  days: SharedDayCell[];
  potLeft: Bani;
  daysUnder: number;
  daysElapsed: number;
}
/** The week as two people: both daily totals stacked against twice my limit. `partnerDaily` holds the
 *  partner's own daily totals, never their entries (OPEN-QUESTIONS #1). */
export function sharedWeekView(xs: Expense[], h: LimitStep[], today: ISODate, partnerDaily: Record<ISODate, Bani>): SharedWeekView {
  const days: SharedDayCell[] = weekView(xs, h, today).days.map(d => {
    const partner = d.state === 'future' ? 0 : partnerDaily[d.date] ?? 0;
    const spent = d.spent + partner;
    const limit = d.limit * 2;
    return { ...d, mine: d.spent, partner, spent, limit, left: limit - spent, over: d.state !== 'future' && spent > limit };
  });
  const elapsed = days.filter(d => d.state !== 'future');
  return { days, potLeft: days.reduce((t, d) => t + d.left, 0), daysUnder: elapsed.filter(d => !d.over).length, daysElapsed: elapsed.length };
}

/** A good week is five or more days under the limit out of seven. It is stamped on Sunday night. */
export const GOOD_WEEK_DAYS = 5;
export const isGoodWeek = (daysUnder: number): boolean => daysUnder >= GOOD_WEEK_DAYS;

/* ---------- ghost balance ---------- */

export interface Ghost {
  /** Days this month that went over the limit, and by how much. */
  overDays: Array<{ date: ISODate; over: Bani }>;
  /** Total spent above the limit this month. This is what "slipped away". */
  lost: Bani;
  /** Money kept under the limit on finished days (today excluded). Goals can put it aside. */
  kept: Bani;
  keptDays: number;
}
export function ghost(xs: Expense[], h: LimitStep[], today: ISODate): Ghost {
  const days = eachDay(monthStart(today), today);
  const overDays = days.map(date => ({ date, over: daySpent(xs, date) - limitOn(h, date) })).filter(d => d.over > 0);
  const finished = days.filter(d => d < today && daySpent(xs, d) <= limitOn(h, d));
  return {
    overDays,
    lost: overDays.reduce((t, d) => t + d.over, 0),
    kept: finished.reduce((t, d) => t + limitOn(h, d) - daySpent(xs, d), 0),
    keptDays: finished.length,
  };
}
/** Ghost balance = real account plus what slipped away. Always shown with "Not your money". */
export const ghostBalance = (account: Bani, g: Ghost): Bani => account + g.lost;

/** The account is typed once ("what your bank shows today"), then moved by every expense and income after that. */
export function accountBalance(anchor: Bani, expensesSince: Expense[], incomeSince: Income[]): Bani {
  const out = expensesSince.filter(e => (e.paidBy ?? 'me') === 'me').reduce((t, e) => t + e.amount, 0);
  return anchor - out + incomeSince.reduce((t, i) => t + i.amount, 0);
}

/* ---------- Shared with a partner ---------- */

export interface Settlement { paidByMe: Bani; paidByPartner: Bani; total: Bani; fairShare: Bani; /** positive: partner owes you; negative: you owe partner */ owes: Bani }
export function settlement(xs: Expense[]): Settlement {
  const open = xs.filter(e => e.shared && !e.settled);
  const me = open.filter(e => (e.paidBy ?? 'me') === 'me').reduce((t, e) => t + e.amount, 0);
  const them = open.filter(e => e.paidBy === 'partner').reduce((t, e) => t + e.amount, 0);
  return { paidByMe: me, paidByPartner: them, total: me + them, fairShare: Math.round((me + them) / 2), owes: Math.round((me - them) / 2) };
}

/* ---------- Insights ---------- */

/** On pace for: spent so far scaled to the whole month. A guess, always labelled as one. */
export const projectMonth = (spentSoFar: Bani, today: ISODate): Bani => Math.round((spentSoFar / dayOfMonth(today)) * daysInMonth(today));
export const monthLimit = (h: LimitStep[], today: ISODate): Bani => {
  const first = monthStart(today);
  return eachDay(first, addDays(first, daysInMonth(today) - 1)).reduce((t, d) => t + limitOn(h, d), 0);
};

/* ---------- Goals: the daily limit changes once a week, on Monday ---------- */

export const LIMIT_MIN = lei(50);
export const LIMIT_MAX = lei(2000);
export const LIMIT_STEP = lei(10);
export interface PendingLimit { perDay: Bani; from: ISODate }

export type ScheduleResult =
  | { ok: true; pending: PendingLimit | null; effective: ISODate }
  | { ok: false; reason: 'out-of-range' };

/** Draft equal to the current limit clears any pending change ("Next week stays at 310 lei a day").
 *  Otherwise it replaces the single pending change, effective next Monday. One slot means one change a week. */
export function scheduleLimit(current: Bani, draft: Bani, today: ISODate): ScheduleResult {
  if (draft < LIMIT_MIN || draft > LIMIT_MAX) return { ok: false, reason: 'out-of-range' };
  const from = nextMonday(today);
  return { ok: true, pending: draft === current ? null : { perDay: draft, from }, effective: from };
}
/** Run when a Monday arrives (server side). Past days keep their old limit because history only appends. */
export const applyPending = (h: LimitStep[], p: PendingLimit | null): LimitStep[] => (p ? [...h, { from: p.from, perDay: p.perDay }] : h);

/** Money put aside for a target comes from what was kept under the limit. It does not count as spending. */
export const availableToPutAside = (kept: Bani, alreadyPut: Bani): Bani => Math.max(0, kept - alreadyPut);
