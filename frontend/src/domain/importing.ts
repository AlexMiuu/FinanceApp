import type { Bani } from './money';
import { type CategoryKey, suggestCategory } from './categories';
import { type ISODate, diffDays } from './calendar';
import { type Expense, type LimitStep, ghost, leftToday } from './budget';

export interface StatementRow {
  id: string;
  date: ISODate;
  /** Raw bank text, shown small under the name. */
  raw: string;
  /** Cleaned merchant name, editable by the user. */
  name: string;
  category: CategoryKey;
  amount: Bani;
  credit?: boolean;
  /** 'in': money in, left out and disabled. 'dup': looks like an expense already typed, left out but can be ticked. */
  flag?: 'in' | 'dup';
  on: boolean;
}

/** The typed expense a statement row appears to repeat: same amount, within one day. */
export function duplicateOf(row: StatementRow, typed: Expense[]): Expense | undefined {
  return typed.find(e => e.source !== 'statement' && e.amount === row.amount && Math.abs(diffDays(e.date, row.date)) <= 1);
}

/** PROPOSED rule (the prototype hard-codes its sample): a debit with the same amount within one day of a typed
 *  expense is a likely duplicate. Credits are never expenses. Both start unticked. */
export function flagRows(rows: StatementRow[], typed: Expense[]): StatementRow[] {
  return rows.map(r => {
    if (r.credit) return { ...r, flag: 'in' as const, on: false };
    return duplicateOf(r, typed) ? { ...r, flag: 'dup' as const, on: false } : { ...r, category: r.category || suggestCategory(r.name) || 'other', on: true };
  });
}

/** The line above the import button: what Home and the ghost balance look like if the ticked rows are added. */
export function importEffect(xs: Expense[], h: LimitStep[], today: ISODate, rows: StatementRow[]) {
  const added: Expense[] = rows.filter(r => r.on && !r.credit).map(r => ({ id: 'imp-' + r.id, date: r.date, name: r.name, category: r.category, amount: r.amount, source: 'statement' as const }));
  const after = [...xs, ...added];
  const g0 = ghost(xs, h, today), g1 = ghost(after, h, today);
  return { count: added.length, total: added.reduce((t, e) => t + e.amount, 0), leftTodayAfter: leftToday(after, h, today), ghostLostAfter: g1.lost, ghostDelta: g1.lost - g0.lost, expenses: added };
}
