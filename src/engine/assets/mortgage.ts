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

/** A HELOC's monthly rate: rate ÷ 12, as lines of credit are quoted (Stage D, D19). */
export function helocMonthlyRate(rate: number): number {
  return rate / MONTHS_PER_YEAR;
}

/**
 * The months left on a mortgage: n = −ln(1 − i·B/P) / ln(1 + i), or B/P at a
 * zero rate (D6). Unbounded (Infinity) when the payment doesn't cover the interest.
 */
export function monthsLeft(balance: number, rateMonthly: number, payment: number): number {
  if (balance <= 0) return 0;
  if (rateMonthly === 0) return balance / payment;
  const x = 1 - (rateMonthly * balance) / payment;
  if (x <= 0) return Infinity;
  return -Math.log(x) / Math.log(1 + rateMonthly);
}

/**
 * The payment after a renewal, so the balance is paid off over the time it had
 * left at the old rate (D6). At the same rate, the payment is unchanged.
 */
export function renewedPayment(
  balance: number,
  oldRateMonthly: number,
  payment: number,
  newRateMonthly: number,
): number {
  const n = monthsLeft(balance, oldRateMonthly, payment);
  if (n === 0) return payment;
  if (!Number.isFinite(n)) return payment;
  if (newRateMonthly === 0) return balance / n;
  return (balance * newRateMonthly) / (1 - (1 + newRateMonthly) ** -n);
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
