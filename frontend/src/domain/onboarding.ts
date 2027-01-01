/** The plan a visitor makes on the landing page, and the first-day setup that follows sign up. */
import { lei, type Bani } from './money';
import type { ISODate } from './calendar';

export const JOB_KEYS = ['home', 'food', 'transport', 'fun', 'savings'] as const;
export type JobKey = (typeof JOB_KEYS)[number];
export type Split = Record<JobKey, Bani>;
export const EMPTY_SPLIT: Split = { home: 0, food: 0, transport: 0, fun: 0, savings: 0 };

export function splitStatus(net: Bani, split: Split): { used: Bani; left: Bani; over: boolean } {
  const used = JOB_KEYS.reduce((a, k) => a + split[k], 0);
  return { used, left: net - used, over: used > net };
}

/** How much one square stands for. Keeps the grid readable for any salary. */
export function squareUnit(net: Bani): Bani {
  const n = net / 100;
  return lei(n <= 6000 ? 100 : n <= 15000 ? 250 : n <= 40000 ? 500 : Math.ceil(n / 40000) * 500);
}

/** One entry per square: the job that owns its midpoint, 'none', or 'over' (at most 20 extra squares). */
export function planSquares(net: Bani, split: Split): Array<JobKey | 'none' | 'over'> {
  if (net <= 0) return [];
  const unit = squareUnit(net);
  const out: Array<JobKey | 'none' | 'over'> = [];
  for (let i = 0; i < Math.ceil(net / unit); i += 1) {
    const mid = i * unit + Math.min(unit, net - i * unit) / 2;
    let upto = 0;
    let owner: JobKey | 'none' = 'none';
    for (const k of JOB_KEYS) { upto += split[k]; if (mid < upto) { owner = k; break; } }
    out.push(owner);
  }
  const { left } = splitStatus(net, split);
  if (left < 0) for (let i = 0; i < Math.min(20, Math.ceil(-left / unit)); i += 1) out.push('over');
  return out;
}

/** Plus and minus on a job row. Plus takes exactly what is left when that is less than one square. */
export function stepJob(net: Bani, split: Split, job: JobKey, direction: 1 | -1): Split {
  const unit = squareUnit(net);
  const { left } = splitStatus(net, split);
  const add = left > 0 && left < unit ? left : unit;
  const next = direction === 1 ? split[job] + add : split[job] - unit;
  return { ...split, [job]: Math.max(0, Math.min(lei(999999), next)) };
}

/** Whole months needed, or null when nothing is put aside or the goal has no price. */
export function monthsToGoal(price: Bani, perMonth: Bani): number | null {
  return price > 0 && perMonth > 0 ? Math.ceil(price / perMonth) : null;
}

/** 'YYYY-MM' that is `months` months after the month of `today`. */
export function goalMonth(today: ISODate, months: number): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1 + months;
  return `${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`;
}

export const SETUP_LIMIT_MIN = lei(10);
/** Same ceiling as Goals (LIMIT_MAX in budget.ts). */
export const SETUP_LIMIT_MAX = lei(2000);

/** (net − rent and bills − savings) / 30, rounded down to 10 lei. 100 lei when no salary was given. */
export function suggestedDailyLimit(net: Bani, split: Split): Bani {
  if (net <= 0) return lei(100);
  const perDay = (net - split.home - split.savings) / 30;
  const tens = Math.floor(perDay / lei(10)) * lei(10);
  return Math.min(SETUP_LIMIT_MAX, Math.max(SETUP_LIMIT_MIN, tens));
}

export const PASSWORD_MIN = 10;
export const isEmail = (s: string): boolean => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

export type FormError = 'error.email' | 'error.passwordShort' | 'error.signinEmpty' | 'error.code' | 'error.limit' | 'error.bank';

export const signupError = (email: string, password: string): FormError | null =>
  !isEmail(email) ? 'error.email' : password.length < PASSWORD_MIN ? 'error.passwordShort' : null;
export const signinError = (email: string, password: string): FormError | null =>
  !isEmail(email) || !password ? 'error.signinEmpty' : null;
export const codeError = (code: string): FormError | null => (/^\d{6}$/.test(code) ? null : 'error.code');
/** bank is the raw field text: empty is an error, "0" is fine. */
export const setupError = (limit: Bani, bank: string): FormError | null =>
  limit < SETUP_LIMIT_MIN ? 'error.limit' : bank.trim() === '' ? 'error.bank' : null;
