// Golden numbers below are the ones printed on the design screenshots (design/screens). If one fails, the
// implementation, not the design, is wrong, unless the design changed.
import { describe, it, expect } from 'vitest';
import {
  lei, formatLei, formatLeiWhole, formatSignedWhole, parseAmount, pressKey,
  nextMonday, weekStart, weekDates, suggestCategory, ownShare, daySpent, limitOn, leftToday, heroNumber, weekView, isGoodWeek,
  ghost, ghostBalance, accountBalance, settlement, projectMonth, monthLimit, scheduleLimit, applyPending, availableToPutAside, flagRows, importEffect, type Expense, sharedWeekView, duplicateOf,
} from '..';
import { TODAY, HISTORY, PERSONAL, SHARED, ACCOUNT_ANCHOR, STATEMENT, PARTNER_DAILY } from '../fixtures/november';

const N = ' ';

describe('money formatting', () => {
  it('groups thousands with a non-breaking space and drops empty decimals', () => {
    expect(formatLeiWhole(lei(1282))).toBe(`1${N}282`);
    expect(formatLei(lei(162))).toBe('162');
    expect(formatLei(lei(87.35))).toBe('87,35');
    expect(formatLei(lei(34.5))).toBe('34,50');
    expect(formatSignedWhole(lei(-16))).toBe('−16');
  });
  it('keypad: 5 integer digits, 2 decimals, one comma, no leading zeros', () => {
    let a = '';
    for (const k of '0045') a = pressKey(a, k);
    expect(a).toBe('45');
    for (const k of ',507') a = pressKey(a, k);
    expect(a).toBe('45,50');
    expect(pressKey('99999', '1')).toBe('99999');
    expect(pressKey('45,5', '⌫')).toBe('45,');
    expect(parseAmount('45,5')).toBe(4550);
    expect(parseAmount('0,')).toBe(0);
  });
});

describe('calendar', () => {
  it('weeks run Monday to Sunday and a change lands on the next Monday', () => {
    expect(weekStart(TODAY)).toBe('2026-11-09');
    expect(weekDates(TODAY)[6]).toBe('2026-11-15');
    expect(nextMonday(TODAY)).toBe('2026-11-16');
    expect(nextMonday('2026-11-16')).toBe('2026-11-23'); // on a Monday it is still a week away
  });
});

describe('category suggestion', () => {
  it('suggests from the name, null when unsure', () => {
    expect(suggestCategory('Mega Image')).toBe('food');
    expect(suggestCategory('bolt')).toBe('transport');
    expect(suggestCategory('Enel')).toBe('home');
    expect(suggestCategory('concert')).toBe('fun');
    expect(suggestCategory('Dentist')).toBe('health');
    expect(suggestCategory('xyz')).toBeNull();
  });
});

describe('Home', () => {
  it('left to spend today: 162 of 310 spent, 148 left', () => {
    expect(daySpent(PERSONAL, TODAY)).toBe(lei(162));
    expect(leftToday(PERSONAL, HISTORY, TODAY)).toBe(lei(148));
    expect(heroNumber(lei(148))).toEqual({ whole: 148, over: false });
  });
  it('over the limit shows how far over, rounded up', () => {
    const more = [...PERSONAL, { id: 'x', date: TODAY, name: 'Extra', category: 'food', amount: lei(200) } as Expense];
    expect(heroNumber(leftToday(more, HISTORY, TODAY))).toEqual({ whole: 52, over: true });
  });
  it('week: pot 1 282, equation 824 + 148 + 310, 5 of 6 days under', () => {
    const w = weekView(PERSONAL, HISTORY, TODAY);
    expect(w.potLeft).toBe(lei(1282));
    expect(w.equation).toEqual({ savedEarlier: lei(824), leftToday: lei(148), laterDays: 1, laterTotal: lei(310) });
    expect(w.daysUnder).toBe(5);
    expect(w.daysElapsed).toBe(6);
    expect(w.days.map(d => d.spent / 100)).toEqual([92, 64, 376, 66, 128, 162, 0]);
    expect(w.days.filter(d => d.over).map(d => d.date)).toEqual(['2026-11-11']);
    expect(isGoodWeek(w.daysUnder)).toBe(true);
  });
  it('account 4 230, ghost 5 043, 813 slipped away over 5 days', () => {
    const g = ghost(PERSONAL, HISTORY, TODAY);
    expect(g.lost).toBe(lei(813));
    expect(g.overDays).toHaveLength(5);
    expect(ghostBalance(accountBalance(ACCOUNT_ANCHOR, [], []), g)).toBe(lei(5043));
  });
  it('a new expense moves the account by its full amount; income adds', () => {
    const e: Expense = { id: 'n', date: TODAY, name: 'Lunch', category: 'food', amount: lei(45) };
    expect(accountBalance(ACCOUNT_ANCHOR, [e], [{ id: 'i', date: TODAY, name: 'Gift', amount: lei(500) }])).toBe(lei(4230 - 45 + 500));
  });
});

describe('Shared', () => {
  it('you paid 454, Mihai paid 178, fair share 316, Mihai owes you 138', () => {
    expect(settlement(SHARED)).toEqual({ paidByMe: lei(454), paidByPartner: lei(178), total: lei(632), fairShare: lei(316), owes: lei(138) });
  });
  it('settled rows drop out; a shared expense counts half toward your limit', () => {
    expect(settlement(SHARED.map(e => ({ ...e, settled: true }))).owes).toBe(0);
    const e: Expense = { id: 'h', date: TODAY, name: 'Pizza', category: 'food', amount: lei(100), shared: true, paidBy: 'me' };
    expect(ownShare(e)).toBe(lei(50));
    expect(daySpent([e], TODAY)).toBe(lei(50));
    expect(ownShare({ ...e, amount: 101 })).toBe(51); // payer takes the odd bani
    expect(ownShare({ ...e, amount: 101, paidBy: 'partner' })).toBe(50);
  });
});

describe('Insights', () => {
  it('on pace for 8 548 lei by 30 Nov, 752 under the 9 300 limit', () => {
    const spent = PERSONAL.reduce((t, e) => t + e.amount, 0);
    expect(spent).toBe(lei(3989));
    expect(projectMonth(spent, TODAY)).toBe(854786); // 8 547,86, shown as 8 548
    expect(formatLeiWhole(projectMonth(spent, TODAY))).toBe(`8${N}548`);
    expect(monthLimit(HISTORY, TODAY)).toBe(lei(9300));
  });
});

describe('Goals: the limit changes next Monday, once a week', () => {
  it('schedules, clears, and rejects out of range', () => {
    expect(scheduleLimit(lei(310), lei(280), TODAY)).toEqual({ ok: true, pending: { perDay: lei(280), from: '2026-11-16' }, effective: '2026-11-16' });
    expect(scheduleLimit(lei(310), lei(310), TODAY)).toEqual({ ok: true, pending: null, effective: '2026-11-16' });
    expect(scheduleLimit(lei(310), lei(40), TODAY)).toEqual({ ok: false, reason: 'out-of-range' });
    expect(scheduleLimit(lei(310), lei(2001), TODAY).ok).toBe(false);
  });
  it('past days keep their old limit after the change applies', () => {
    const h = applyPending(HISTORY, { perDay: lei(280), from: '2026-11-16' });
    expect(limitOn(h, '2026-11-15')).toBe(lei(310));
    expect(limitOn(h, '2026-11-16')).toBe(lei(280));
  });
  it('kept money available to put aside', () => {
    const k = ghost(PERSONAL, HISTORY, TODAY).kept;
    expect(availableToPutAside(k, lei(100))).toBe(Math.max(0, k - lei(100)));
  });
});

describe('Import a statement', () => {
  it('credits and likely duplicates start unticked; the rest are ticked', () => {
    const rows = flagRows(STATEMENT.map(r => ({ ...r, flag: undefined, on: true })), PERSONAL);
    expect(rows.map(r => r.flag ?? null)).toEqual([null, null, null, null, 'dup', null, 'in', null]);
    expect(rows.filter(r => r.on)).toHaveLength(6);
  });
  it('6 ticked rows total 477,73; after a 200 lei overspend, today is 87 over and the ghost grows by 164', () => {
    const base: Expense[] = [...PERSONAL, { id: 'x', date: TODAY, name: 'Extra', category: 'food', amount: lei(200) }];
    const fx = importEffect(base, HISTORY, TODAY, STATEMENT);
    expect(fx.count).toBe(6);
    expect(fx.total).toBe(47773);
    expect(Math.ceil(-fx.leftTodayAfter / 100)).toBe(87);
    expect(Math.round(fx.ghostDelta / 100)).toBe(164);
  });
});

describe('the shared week', () => {
  const w = sharedWeekView(PERSONAL, HISTORY, TODAY, PARTNER_DAILY);
  it('matches the golden shared view: 372 of 620 today, 248 left, a 2 452 pot, 5 of 6 under', () => {
    const today = w.days.find(d => d.state === 'today')!;
    expect(today.spent).toBe(lei(372));
    expect(today.limit).toBe(lei(620));
    expect(today.left).toBe(lei(248));
    expect(today.mine).toBe(lei(162));
    expect(today.partner).toBe(lei(210));
    expect(w.potLeft).toBe(lei(2452));
    expect([w.daysUnder, w.daysElapsed]).toEqual([5, 6]);
  });
  it('gives no partner spend to a day that has not happened', () => {
    const sunday = sharedWeekView(PERSONAL, HISTORY, TODAY, { ...PARTNER_DAILY, '2026-11-15': lei(999) }).days[6];
    expect([sunday.partner, sunday.over]).toEqual([0, false]);
  });
});

describe('which typed expense a statement row repeats', () => {
  it('names the sample duplicate: Dentist, 280', () => {
    const row = STATEMENT.find(r => r.id === 'r5')!;
    expect(duplicateOf(row, PERSONAL)?.name).toBe('Dentist');
  });
});
