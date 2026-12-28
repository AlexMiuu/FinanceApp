/** Dates are ISO strings 'YYYY-MM-DD' in the user's local calendar. Weeks run Monday to Sunday. */
export type ISODate = string;

const toUTC = (d: ISODate): Date => new Date(d + 'T00:00:00Z');
const toISO = (d: Date): ISODate => d.toISOString().slice(0, 10);

export const addDays = (d: ISODate, n: number): ISODate => {
  const x = toUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return toISO(x);
};
/** 0 = Monday ... 6 = Sunday */
export const weekdayIndex = (d: ISODate): number => (toUTC(d).getUTCDay() + 6) % 7;
export const weekStart = (d: ISODate): ISODate => addDays(d, -weekdayIndex(d));
export const weekDates = (d: ISODate): ISODate[] => Array.from({ length: 7 }, (_, i) => addDays(weekStart(d), i));
/** The next Monday strictly after d. On a Monday it is seven days away: a limit change is never "now". */
export const nextMonday = (d: ISODate): ISODate => addDays(weekStart(d), 7);
export const monthStart = (d: ISODate): ISODate => d.slice(0, 8) + '01';
export const dayOfMonth = (d: ISODate): number => Number(d.slice(8, 10));
export const daysInMonth = (d: ISODate): number => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).getUTCDate();
export const eachDay = (from: ISODate, to: ISODate): ISODate[] => {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
export const diffDays = (a: ISODate, b: ISODate): number => Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86400000);
