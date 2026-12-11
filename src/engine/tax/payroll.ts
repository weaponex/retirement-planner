// Pay while working, from gross pay (AR-H5, A8; design: Household). After-tax
// pay is gross pay less income tax and the employee's CPP, CPP2 and EI
// contributions. The enhanced CPP part (the first additional rate and CPP2) is
// deducted from income (line 22215); the base CPP part and EI premiums earn
// credits at the lowest federal and Ontario rates (lines 30800 and 31200; CRA
// T4127, factors K2 and K2P), with the other credits, before the Ontario surtax.
//
// A still-working spouse's other income (CPP, OAS, DB, draws, investment and
// asset income) is taxed as incomeTax(gross pay + that income) − incomeTax(gross
// pay), at the spouse's real age (A8).
import type { Config } from '../config/load';
import { amount, plain } from '../config/read';
import { incomeTotals } from '../jurisdiction/federal';
import { ontario } from '../jurisdiction/ontario';
import { makeDeflator } from '../units';
import type { TaxableIncome, YearContext } from '../types';
import { personalTax } from './personalTax';

/** A working age for the Household tab's estimate: no age amount, no pension credit. */
const WORKING_AGE = 50;
/** The step for the marginal rate. */
const STEP = 100;

export interface Payroll {
  cpp: number;
  cpp2: number;
  ei: number;
  /** The part of the CPP and CPP2 contributions deducted from income. */
  enhancedDeduction: number;
  /** The part that earns a credit (base CPP plus EI). */
  creditAmount: number;
}

/** The employee's CPP, CPP2 and EI contributions on a year's gross pay, in that year's dollars. */
export function payrollAt(gross: number, ctx: YearContext): Payroll {
  const ympe = amount(ctx, 'federal.payroll.cpp.ympe');
  const pensionable = Math.max(
    0,
    Math.min(gross, ympe) - amount(ctx, 'federal.payroll.cpp.basic_exemption'),
  );
  const rate = plain(ctx, 'federal.payroll.cpp.rate');
  const baseRate = plain(ctx, 'federal.payroll.cpp.base_rate');
  const cpp = pensionable * rate;
  const cpp2 =
    Math.max(0, Math.min(gross, amount(ctx, 'federal.payroll.cpp2.ceiling')) - ympe) *
    plain(ctx, 'federal.payroll.cpp2.rate');
  const ei =
    Math.min(gross, amount(ctx, 'federal.payroll.ei.max_insurable')) *
    plain(ctx, 'federal.payroll.ei.rate');
  const baseCpp = pensionable * baseRate;
  return { cpp, cpp2, ei, enhancedDeduction: cpp - baseCpp + cpp2, creditAmount: baseCpp + ei };
}

/** Plan-start payroll contributions. */
export function payroll(gross: number, cfg: Config): Payroll {
  return payrollAt(gross, startContext(cfg));
}

function startContext(cfg: Config): YearContext {
  return { yearIndex: 0, deflator: makeDeflator(cfg), cfg, jurisdiction: ontario };
}

export const NO_INCOME: TaxableIncome = {
  pensionEligible: 0,
  oas: 0,
  cpp: 0,
  otherOrdinary: 0,
  eligibleDividends: 0,
  foreignDividends: 0,
  capitalGains: 0,
};

/**
 * `other` with the gross pay added as employment income, less the enhanced CPP
 * deduction and `deduction`, the RRSP and pension contributions paid from the
 * pay (lines 20700 and 20800); the pay also earns the Canada employment amount.
 */
export function withPay(
  gross: number,
  other: TaxableIncome,
  ctx: YearContext,
  deduction = 0,
): TaxableIncome {
  const p = payrollAt(gross, ctx);
  const paid: TaxableIncome = {
    ...other,
    otherOrdinary: other.otherOrdinary + Math.max(0, gross - p.enhancedDeduction),
    payrollCreditNom: (other.payrollCreditNom ?? 0) + p.creditAmount,
    employmentIncomeNom: (other.employmentIncomeNom ?? 0) + gross,
  };
  if (deduction <= 0) return paid;
  // The deduction comes off income from every source, but not below 0: what
  // is left unused is not carried forward, and is not a non-capital loss.
  const used = Math.min(deduction, incomeTotals(paid, ctx).totalIncome);
  return { ...paid, otherOrdinary: paid.otherOrdinary - used };
}

export interface IncomeTax {
  /** Income tax, including any clawback, after the base CPP and EI credits. */
  total: number;
  clawback: number;
}

/** Income tax on gross pay plus other income, at `age`, in the year's dollars. */
export function incomeTax(
  gross: number,
  other: TaxableIncome,
  age: number,
  ctx: YearContext,
  deduction = 0,
): IncomeTax {
  const t = personalTax(withPay(gross, other, ctx, deduction), age, ctx.jurisdiction, ctx);
  return { total: t.total, clawback: t.clawback };
}

export interface WorkingTax {
  /** Tax on the other income: incomeTax(pay + other) − incomeTax(pay). */
  total: number;
  clawback: number;
  /** Line 26000, pay included. */
  taxableIncome: number;
  /** Tax on the pay alone (taken off the pay). */
  payTax: number;
  /** Pay after income tax and payroll contributions. */
  afterTaxPay: number;
}

/**
 * A still-working spouse's tax on their other income (A8). `deduction` is the
 * RRSP and pension contributions they pay from the pay this year.
 */
export function workingTax(
  gross: number,
  other: TaxableIncome,
  age: number,
  ctx: YearContext,
  deduction = 0,
): WorkingTax {
  const p = payrollAt(gross, ctx);
  const alone = incomeTax(gross, NO_INCOME, age, ctx, deduction);
  const both = incomeTax(gross, other, age, ctx, deduction);
  return {
    total: both.total - alone.total,
    clawback: both.clawback - alone.clawback,
    taxableIncome: incomeTotals(withPay(gross, other, ctx, deduction), ctx).taxableIncome,
    payTax: alone.total,
    afterTaxPay: Math.max(0, gross - alone.total - p.cpp - p.cpp2 - p.ei),
  };
}

/** The working marginal rate and after-tax pay from a year's gross pay (plan-start dollars; Household tab). */
export function payFromGross(
  gross: number,
  cfg: Config,
): { marginalRate: number; afterTax: number } {
  const ctx = startContext(cfg);
  const tax = incomeTax(gross, NO_INCOME, WORKING_AGE, ctx).total;
  const p = payrollAt(gross, ctx);
  // On the next dollar of taxable income, payroll held as it is (the rate an RRSP
  // deduction saves, as in the TurboTax reference).
  const next = incomeTax(gross, { ...NO_INCOME, otherOrdinary: STEP }, WORKING_AGE, ctx).total;
  const marginalRate = (next - tax) / STEP;
  return {
    marginalRate: Math.min(1, Math.max(0, marginalRate)),
    afterTax: Math.max(0, gross - tax - p.cpp - p.cpp2 - p.ei),
  };
}
