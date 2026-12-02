// A fixed-rate mortgage, compounded half-yearly, paid monthly (design: Assets in
// the year, step 1; config/SOURCES.md, "Mortgage interest compounding").
import { MONTHS_PER_YEAR, MORTGAGE_COMPOUNDINGS_PER_YEAR } from '../constants';

/** The monthly rate for a yearly rate compounded half-yearly: (1 + rate/2)^(1/6) − 1. */
export function monthlyRate(rate: number): number {
  const perPeriod = MONTHS_PER_YEAR / MORTGAGE_COMPOUNDINGS_PER_YEAR;
  return (1 + rate / MORTGAGE_COMPOUNDINGS_PER_YEAR) ** (1 / perPeriod) - 1;
}

/**
 * The monthly rate of an asset's loan: a vehicle loan compounds monthly (rate ÷ 12,
 * as car loans are quoted; A14); a mortgage compounds half-yearly.
 */
export function loanMonthlyRate(rate: number, kind: string): number {
  return kind === 'vehicle' ? rate / MONTHS_PER_YEAR : monthlyRate(rate);
}

export interface YearSchedule {
  interest: number;
  payments: number;
  endBalance: number;
}

/** One year's 12 monthly payments; the last one is capped at what is owed. */
export function yearSchedule(balance: number, rateMonthly: number, payment: number): YearSchedule {
  let b = Math.max(0, balance);
  let interest = 0;
  let payments = 0;
  for (let m = 0; m < MONTHS_PER_YEAR && b > 0; m++) {
    const i = b * rateMonthly;
    const pay = Math.min(payment, b + i);
    interest += i;
    payments += pay;
    b = b + i - pay;
  }
  return { interest, payments, endBalance: Math.max(0, b) };
}
