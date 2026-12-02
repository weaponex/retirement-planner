// The mortgage schedule (design: SA10; Assets in the year, step 1): monthly rate
// from half-yearly compounding, 12 payments a year, the last one capped.
import { describe, expect, it } from 'vitest';
import { loanMonthlyRate, monthlyRate, yearSchedule } from '../../src/engine/assets/mortgage';

describe('mortgage', () => {
  it('compounds half-yearly: $100,000 at 6% owes $493.86 interest in the first month', () => {
    // By hand: (1 + 0.06/2)^(1/6) − 1 = 1.03^(1/6) − 1 = 0.0049386; × 100,000 = 493.86.
    expect(100_000 * monthlyRate(0.06)).toBeCloseTo(493.86, 2);
  });

  it('a vehicle loan compounds monthly; every other kind half-yearly (A14)', () => {
    // By hand: 0.06 ÷ 12 = 0.005; × 20,000 = 100.00 interest in the first month.
    expect(20_000 * loanMonthlyRate(0.06, 'vehicle')).toBeCloseTo(100, 6);
    expect(loanMonthlyRate(0.06, 'home')).toBe(monthlyRate(0.06));
  });

  it('a year of $1,000 payments: interest + start − payments = end', () => {
    const r = monthlyRate(0.06);
    const s = yearSchedule(100_000, r, 1_000);
    expect(s.payments).toBe(12_000);
    expect(100_000 + s.interest - s.payments).toBeCloseTo(s.endBalance, 6);
    expect(s.interest).toBeGreaterThan(5_700);
    expect(s.interest).toBeLessThan(5_800);
  });

  it('pays off in its 12th year with the last payment capped at what is owed', () => {
    const r = monthlyRate(0.06);
    let balance = 100_000;
    let year = 0;
    let last = yearSchedule(balance, r, 1_000);
    while (balance > 0) {
      last = yearSchedule(balance, r, 1_000);
      balance = last.endBalance;
      year += 1;
    }
    // 139 payments: 11 full years and 7 months, the last $222.47.
    expect(year).toBe(12);
    expect(last.payments).toBeCloseTo(6_000 + 222.47, 2);
    expect(last.endBalance).toBe(0);
  });

  it('nothing owed, nothing paid', () => {
    expect(yearSchedule(0, monthlyRate(0.05), 900)).toEqual({
      interest: 0,
      payments: 0,
      endBalance: 0,
    });
  });
});
