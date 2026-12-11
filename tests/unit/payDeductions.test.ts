// RRSP and DC pension contributions from pay are deducted from the payer's
// income (lines 20700 and 20800), and pay earns the Canada employment amount
// (line 31260, federal only).
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planValue } from '../../src/engine/config/read';
import { runPlan } from '../../src/engine/index';
import { federalTaxParts } from '../../src/engine/jurisdiction/federal';
import { makeDeflator } from '../../src/engine/units';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { NO_INCOME, workingTax } from '../../src/engine/tax/payroll';
import type { PlanInputs, YearContext } from '../../src/engine/types';
import { couplePlan } from './helpers/couplePlan';

const cfg = loadConfig();
const ctx: YearContext = { yearIndex: 0, deflator: makeDeflator(cfg), cfg, jurisdiction: ontario };
const cea = planValue(cfg, 'federal.credits.employment.amount');

describe('the Canada employment amount', () => {
  it('is the lesser of employment income and the maximum, at the lowest federal rate', () => {
    const income = { ...NO_INCOME, otherOrdinary: 60_000 };
    const plain = federalTaxParts(income, 50, ctx);
    const worked = federalTaxParts({ ...income, employmentIncomeNom: 60_000 }, 50, ctx);
    const lowest = (worked.credits - plain.credits) / cea;
    expect(lowest).toBeGreaterThan(0.1);
    expect(lowest).toBeLessThan(0.2);
    const small = federalTaxParts({ ...income, employmentIncomeNom: 500 }, 50, ctx);
    expect((small.credits - plain.credits) / 500).toBeCloseTo(lowest, 10);
  });
});

describe('contributions from pay', () => {
  it('lowers taxable income by the deduction and the tax on the pay', () => {
    const none = workingTax(80_000, NO_INCOME, 50, ctx);
    const rrsp = workingTax(80_000, NO_INCOME, 50, ctx, 10_000);
    expect(none.taxableIncome - rrsp.taxableIncome).toBeCloseTo(10_000, 6);
    expect(rrsp.payTax).toBeLessThan(none.payTax);
    expect(rrsp.afterTaxPay - none.afterTaxPay).toBeCloseTo(none.payTax - rrsp.payTax, 6);
  });

  // Both still work in 2026; Alex's LIRA is a DC pension.
  const plan = (to: string): PlanInputs => {
    const p = couplePlan();
    p.spouses = [
      { ...p.spouses[0]!, birthYear: 1970, retirementYear: 2030, grossPayToday: 90_000 },
      { ...p.spouses[1]!, retirementYear: 2030, grossPayToday: 80_000 },
    ];
    p.accounts = p.accounts.map((a) => ({
      ...a,
      ...(a.id === 'lira-0-1' && { dcPension: true }),
      ...(a.id === to && { annualContributionToday: 10_000 }),
    }));
    return p;
  };
  const options = { revision: 1, appVersion: 't', today: new Date(2026, 5, 1) };
  const first = (to: string, o: 0 | 1) =>
    runPlan(plan(to), options).plan.rows[0]!.spouse[o].taxableIncomeNom;

  it('deducts an RRSP contribution, but not a TFSA one, in the projection', () => {
    expect(first('tfsa-1-1', 1) - first('rrsp-1-1', 1)).toBeCloseTo(10_000, 0);
  });

  it("deducts the owner's DC pension contribution", () => {
    expect(first('none', 0) - first('lira-0-1', 0)).toBeCloseTo(10_000, 0);
  });
});
