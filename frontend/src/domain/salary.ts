/**
 * Romanian salary tax for one full-time job, no dependants, age 26 or over. Only taxes: no costs are assumed.
 * Rates checked 23 Dec 2026, valid to 30 June 2027 (HG 146/2026, OUG 89/2025, OUG 54/2026).
 * Payroll works in whole lei, so inputs are rounded to whole lei and every result is a whole number of lei in bani.
 */
import { lei, type Bani } from './money';

export const TAX_RULES = {
  checkedOn: '2026-12-23',
  validUntil: '2027-06-30',
  minimumGross: 4325,
  /** Part of the minimum wage that is not taxed, only when gross is exactly the minimum. */
  nonTaxableAtMinimum: 200,
  /** Personal deduction at or below the minimum gross: 20% of it. */
  deduction: 865,
  /** Above the minimum the deduction falls by 0.5% of the minimum for every started 50 lei. */
  deductionStep: 21.625,
  deductionRange: 2000,
  cas: 0.25,
  cass: 0.1,
  incomeTax: 0.1,
  /** Below the full-time minimum the figures are only rough: part-time rules apply. */
  minimumNet: 2699,
} as const;

export interface SalaryBreakdown { gross: Bani; cas: Bani; cass: Bani; incomeTax: Bani; net: Bani }

const round = (x: number): number => Math.floor(x + 0.5 + 1e-9);

function compute(g: number): { cas: number; cass: number; tax: number; net: number } {
  if (!(g > 0)) return { cas: 0, cass: 0, tax: 0, net: 0 };
  const R = TAX_RULES, M = R.minimumGross;
  const base = g - (g === M ? R.nonTaxableAtMinimum : 0);
  const cas = round(base * R.cas), cass = round(base * R.cass);
  let ded = 0;
  if (g <= M) ded = R.deduction;
  else if (g <= M + R.deductionRange) ded = Math.max(0, round(R.deduction - Math.ceil((g - M) / 50) * R.deductionStep));
  const tax = round(Math.max(0, base - cas - cass - ded) * R.incomeTax);
  return { cas, cass, tax, net: g - cas - cass - tax };
}

export function salaryFromGross(gross: Bani): SalaryBreakdown {
  const g = Math.max(0, Math.round(gross / 100));
  const t = compute(g);
  return { gross: lei(g), cas: lei(t.cas), cass: lei(t.cass), incomeTax: lei(t.tax), net: lei(t.net) };
}

/** The gross behind a take-home: an exact match if one exists nearby, otherwise the smallest gross that reaches it. */
export function salaryFromNet(net: Bani): SalaryBreakdown {
  const n = Math.max(0, Math.round(net / 100));
  if (!n) return salaryFromGross(0);
  const M = TAX_RULES.minimumGross;
  let g = n < TAX_RULES.minimumNet ? n : Math.max(M, Math.floor(n * 1.5));
  while (compute(g).net < n) g += 1;
  for (let k = g; k < g + 250; k += 1) if (compute(k).net === n) return salaryFromGross(lei(k));
  return salaryFromGross(lei(g));
}

export const isBelowFullTime = (mode: 'gross' | 'net', typed: Bani): boolean =>
  typed > 0 && typed < lei(mode === 'gross' ? TAX_RULES.minimumGross : TAX_RULES.minimumNet);
