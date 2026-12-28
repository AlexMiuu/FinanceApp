/** The sample month used in every design screenshot. Today is Saturday 14 Nov 2026, the daily limit is 310 lei.
 *  Use this as the dev/mock seed so the app can be compared screen by screen with design/screens. */
import type { Expense, LimitStep, Income } from '../budget';
import { lei } from '../money';
import type { CategoryKey } from '../categories';
import type { StatementRow } from '../importing';

export const TODAY = '2026-11-14';
export const HISTORY: LimitStep[] = [{ from: '2026-11-01', perDay: lei(310) }];
export const ACCOUNT_ANCHOR = lei(4230);
export const SALARY: Income = { id: 'inc-1', date: '2026-11-10', name: 'Salary', amount: lei(7400) };

const raw: Array<[number, string, CategoryKey, number]> = [
  [1, 'Kaufland', 'food', 214], [1, 'Cinema', 'fun', 64], [2, 'Bus pass', 'transport', 80], [2, 'Lunch', 'food', 38], [2, 'Winter tyres', 'transport', 620],
  [3, 'Coffee', 'food', 14], [3, 'Fuel', 'transport', 150], [3, 'Pharmacy', 'health', 47], [3, 'Groceries', 'food', 96],
  [4, 'Lunch', 'food', 42], [4, 'Birthday gift', 'other', 180], [4, 'Taxi', 'transport', 31],
  [5, 'Electricity', 'home', 240], [5, 'Lunch', 'food', 36],
  [6, 'Coffee', 'food', 14], [6, 'Concert tickets', 'fun', 320], [6, 'Dinner out', 'fun', 128],
  [7, 'Mega Image', 'food', 156], [7, 'Shoes', 'other', 249],
  [8, 'Brunch', 'fun', 92], [8, 'IKEA', 'home', 290],
  [9, 'Coffee', 'food', 14], [9, 'Lunch', 'food', 38], [9, 'Groceries', 'food', 40],
  [10, 'Lunch', 'food', 36], [10, 'Bolt', 'transport', 28],
  [11, 'Dentist', 'health', 280], [11, 'Lunch', 'food', 38], [11, 'Groceries', 'food', 58],
  [12, 'Coffee', 'food', 14], [12, 'Lunch', 'food', 34], [12, 'Bolt', 'transport', 18],
  [13, 'Lunch', 'food', 42], [13, 'Drinks', 'fun', 86],
  [14, 'Coffee', 'food', 14], [14, 'Mega Image', 'food', 92], [14, 'Bolt', 'transport', 18], [14, 'Lunch', 'food', 38],
];
const iso = (d: number) => `2026-11-${String(d).padStart(2, '0')}`;
export const PERSONAL: Expense[] = raw.map(([d, name, category, v], i) => ({ id: 'e' + (i + 1), date: iso(d), name, category, amount: lei(v), source: 'typed' as const }));

/** The shared list on the Shared screen. Totals: you paid 454, Mihai paid 178, fair share 316, Mihai owes you 138. */
export const SHARED: Expense[] = [
  { id: 's1', date: iso(5), name: 'Electricity', category: 'home', amount: lei(240), shared: true, paidBy: 'me' },
  { id: 's2', date: iso(6), name: 'Internet', category: 'home', amount: lei(60), shared: true, paidBy: 'partner' },
  { id: 's3', date: iso(1), name: 'Kaufland', category: 'food', amount: lei(214), shared: true, paidBy: 'me' },
  { id: 's4', date: iso(8), name: 'Cleaning supplies', category: 'home', amount: lei(118), shared: true, paidBy: 'partner' },
];

/** The partner's own daily totals for the week of 9 Nov, which only the shared week view uses.
 *  Read off design screenshot 02: combined with mine they give 248 left today and a 2 452 pot. */
export const PARTNER_DAILY: Record<string, number> = {
  [iso(9)]: lei(140), [iso(10)]: lei(90), [iso(11)]: lei(260), [iso(12)]: lei(120), [iso(13)]: lei(180), [iso(14)]: lei(210),
};

/** The sample bank statement offered by "Try with a sample statement". */
const r = (i: number, d: number, rawText: string, name: string, category: CategoryKey, v: number, extra: Partial<StatementRow> = {}): StatementRow =>
  ({ id: 'r' + i, date: iso(d), raw: rawText, name, category, amount: Math.round(v * 100), on: true, ...extra });
export const STATEMENT: StatementRow[] = [
  r(1, 14, 'POS FARMACIA TEI 0218 CLUJ', 'Farmacia Tei', 'health', 34.5),
  r(2, 13, 'POS STARBUCKS IULIUS CLUJ', 'Starbucks', 'food', 19.9),
  r(3, 12, 'POS KAUFLAND 1140 CLUJ-NAPOCA', 'Kaufland', 'food', 87.35),
  r(4, 12, 'NETFLIX.COM AMSTERDAM', 'Netflix', 'fun', 55.99),
  r(5, 11, 'POS DENTAL MED SRL', 'Dental Med', 'health', 280, { flag: 'dup', on: false }),
  r(6, 10, 'OMV PETROM 0457', 'OMV fuel', 'transport', 150),
  r(7, 10, 'INCASARE SALARIU NOIEMBRIE', 'Salary', 'other', 7400, { flag: 'in', on: false, credit: true }),
  r(8, 8, 'EMAG.RO BUCURESTI', 'eMAG', 'other', 129.99),
];
