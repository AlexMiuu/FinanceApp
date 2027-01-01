// The expected values are the ones printed on design/screens/public. If one fails, fix the code, not the number.
import { describe, it, expect } from 'vitest';
import { lei } from '../money';
import { salaryFromGross, salaryFromNet, isBelowFullTime } from '../salary';
import { EMPTY_SPLIT, splitStatus, squareUnit, planSquares, stepJob, monthsToGoal, goalMonth, suggestedDailyLimit, signupError, signinError, codeError, setupError } from '../onboarding';

const plan = { home: lei(1800), food: lei(900), transport: lei(300), fun: lei(500), savings: lei(600) };
const net = lei(4680);

describe('salary', () => {
  it('8 000 gross is 4 680 take-home', () => {
    expect(salaryFromGross(lei(8000))).toEqual({ gross: lei(8000), cas: lei(2000), cass: lei(800), incomeTax: lei(520), net });
  });
  it('the minimum wage, 4 325 gross, is 2 699', () => {
    expect(salaryFromGross(lei(4325)).net).toBe(lei(2699));
    expect(salaryFromNet(lei(2699)).gross).toBe(lei(4325));
  });
  it('2 000 gross, below the minimum, is 1 256 and flagged', () => {
    const s = salaryFromGross(lei(2000));
    expect([s.cas, s.cass, s.incomeTax, s.net]).toEqual([lei(500), lei(200), lei(44), lei(1256)]);
    expect(isBelowFullTime('gross', lei(2000))).toBe(true);
    expect(isBelowFullTime('gross', lei(4325))).toBe(false);
    expect(isBelowFullTime('net', lei(2698))).toBe(true);
  });
  it('take-home goes back to the same gross', () => {
    expect(salaryFromNet(net).gross).toBe(lei(8000));
    for (let n = 2699; n <= 20000; n += 137) expect(salaryFromNet(lei(n)).net).toBeGreaterThanOrEqual(lei(n));
  });
  it('nothing typed is all zeros', () => {
    expect(salaryFromGross(0).net).toBe(0);
    expect(salaryFromNet(0).gross).toBe(0);
  });
});

describe('plan', () => {
  it('580 lei has no job yet; rent of 4 000 puts it 1 620 over', () => {
    expect(splitStatus(net, plan)).toEqual({ used: lei(4100), left: lei(580), over: false });
    expect(splitStatus(net, { ...plan, home: lei(4000) }).left).toBe(lei(-1620));
  });
  it('one square is 100 lei up to 6 000, the last one smaller', () => {
    expect(squareUnit(net)).toBe(lei(100));
    const sq = planSquares(net, plan);
    expect(sq).toHaveLength(47);
    expect(sq.filter(s => s === 'home')).toHaveLength(18);
    expect(sq.filter(s => s === 'none')).toHaveLength(6);
    expect(planSquares(net, { ...plan, home: lei(9000) }).filter(s => s === 'over')).toHaveLength(20);
  });
  it('plus takes the remainder when less than a square is left', () => {
    const almost = { ...EMPTY_SPLIT, home: lei(4600) };
    expect(stepJob(net, almost, 'food', 1).food).toBe(lei(80));
    expect(stepJob(net, EMPTY_SPLIT, 'food', -1).food).toBe(0);
  });
  it('a 3 000 lei holiday at 600 a month lands in May 2027', () => {
    expect(monthsToGoal(lei(3000), lei(600))).toBe(5);
    expect(goalMonth('2026-12-23', 5)).toBe('2027-05');
    expect(goalMonth('2026-12-23', 1)).toBe('2027-01');
    expect(goalMonth('2026-11-14', 13)).toBe('2027-12');
    expect(monthsToGoal(lei(3000), 0)).toBeNull();
  });
});

describe('first day', () => {
  it('suggests 70 with the plan, 150 without a split, 100 without a salary', () => {
    expect(suggestedDailyLimit(net, plan)).toBe(lei(70));
    expect(suggestedDailyLimit(net, EMPTY_SPLIT)).toBe(lei(150));
    expect(suggestedDailyLimit(0, EMPTY_SPLIT)).toBe(lei(100));
  });
  it('stays between 10 and 2 000', () => {
    expect(suggestedDailyLimit(net, { ...plan, home: lei(5000) })).toBe(lei(10));
    expect(suggestedDailyLimit(lei(200000), EMPTY_SPLIT)).toBe(lei(2000));
  });
  it('validates the forms', () => {
    expect(signupError('ana@', 'parola-lunga-1')).toBe('error.email');
    expect(signupError('ana@exemplu.ro', 'scurt')).toBe('error.passwordShort');
    expect(signupError('ana@exemplu.ro', 'parola-lunga-1')).toBeNull();
    expect(signinError('ana@exemplu.ro', '')).toBe('error.signinEmpty');
    expect(codeError('12345')).toBe('error.code');
    expect(codeError('123456')).toBeNull();
    expect(setupError(lei(5), '100')).toBe('error.limit');
    expect(setupError(lei(70), '')).toBe('error.bank');
    expect(setupError(lei(70), '0')).toBeNull();
  });
});
