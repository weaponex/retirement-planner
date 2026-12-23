// The working-years budget (design A26): while both spouses work, living
// costs, asset costs and contributions must fit in the year's income.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { firstYearBudget, runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import type { PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { anyPlan, randomPlan } from '../property/helpers/randomPlan';
import { couplePlan, homeAsset, START_YEAR } from './helpers/couplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const ready = (p: PlanInputs) => readyToRun(p as unknown as PlanDraft);

/** A made-up working couple: $30k and $80k gross, $20k a year into RRSPs and TFSAs. */
function workingCouple(livingMonthly: number, contribution = 5_000): PlanInputs {
  const base = couplePlan();
  const plan = couplePlan({
    spouses: [
      { ...base.spouses[0], birthYear: 1990, retirementYear: 2055, grossPayToday: 30_000 },
      { ...base.spouses[1], birthYear: 1988, retirementYear: 2053, grossPayToday: 80_000 },
    ],
  });
  return {
    ...plan,
    accounts: plan.accounts.map((a) =>
      a.type === 'rrsp' || a.type === 'tfsa' ? { ...a, annualContributionToday: contribution } : a,
    ),
    spending: { ...plan.spending, workingMonthlyToday: livingMonthly },
  };
}

describe('working-years budget (A26)', () => {
  it('stops a plan whose working years spend and save more than the income', () => {
    const plan = workingCouple(5_800);
    const b = firstYearBudget(plan)!;
    expect(b.leftToday).toBeLessThan(0);
    const r = ready(plan);
    expect(r.ready).toBe(false);
    const item = !r.ready ? r.missing[0]! : undefined;
    expect(item?.path).toBe('spending.workingMonthlyToday');
    expect(item?.message).toContain('Lower them by');
  });

  it('runs once living costs come down by the gap', () => {
    const b = firstYearBudget(workingCouple(5_800))!;
    const fits = workingCouple(Math.floor(5_800 + b.leftToday / 12) - 1);
    expect(firstYearBudget(fits)!.leftToday).toBeGreaterThanOrEqual(0);
    expect(ready(fits).ready).toBe(true);
  });

  it('counts asset costs and every contribution', () => {
    const home = { ...homeAsset(500_000), costs: { propertyTaxYearToday: 5_000 } };
    const plan = { ...workingCouple(3_000), ownedAssets: [home] };
    const b = firstYearBudget(plan)!;
    expect(b.assetCostsToday).toBeCloseTo(5_000, 6);
    expect(b.contributionsToday).toBe(
      plan.accounts.reduce((s, a) => s + a.annualContributionToday, 0),
    );
    expect(b.leftToday).toBeCloseTo(
      b.payToday + b.otherIncomeToday - b.livingToday - b.assetCostsToday - b.contributionsToday,
      6,
    );
  });

  it('leaves out a first-year sale for less than its mortgage, which the row counts as a cost (F2)', () => {
    const home = {
      ...homeAsset(5_000),
      costs: { propertyTaxYearToday: 1 },
      mortgage: { balanceNom: 6_000, rate: 0, paymentMonthlyNom: 71 },
      sale: { year: START_YEAR },
    };
    const plan = { ...workingCouple(3_000), ownedAssets: [home] };
    const b = firstYearBudget(plan)!;
    expect(b.assetCostsToday).toBe(0);
    const row = runPlan(plan, { revision: 1, appVersion: 'test', today: TODAY }).strategies[0]!
      .rows[0]!;
    expect(row.incomeBySourceNom.sales).toBe(0);
    expect(row.assetCostsNom).toBeGreaterThan(0);
  });

  it('applies to one person while they work (Stage S)', () => {
    const plan = workingCouple(5_000);
    const one: PlanInputs = {
      ...plan,
      spouses: [plan.spouses[1]!],
      accounts: plan.accounts
        .filter((a) => a.owner === 1)
        .map((a) => ({ ...a, owner: 0 as const, id: a.id.replace('-1-', '-0-') })),
    };
    const b = firstYearBudget(one)!;
    expect(b).toBeDefined();
    expect(b.leftToday).toBeLessThan(0);
    const r = ready(one);
    const item = !r.ready ? r.missing[0] : undefined;
    expect(item?.message).toContain('while you work');
  });

  it('does not apply once either spouse has retired', () => {
    const plan = workingCouple(20_000);
    const oneRetired: PlanInputs = {
      ...plan,
      spouses: [{ ...plan.spouses[0], retirementYear: START_YEAR }, plan.spouses[1]!],
    };
    expect(firstYearBudget(oneRetired)).toBeUndefined();
  });

  it('agrees with the engine’s first year: pay, asset costs and contributions', () => {
    fc.assert(
      fc.property(randomPlan, (p) => {
        const b = firstYearBudget(p);
        if (!b) return;
        const result = runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });
        const row = result.strategies[0]!.rows[0]!;
        const tol = 0.01;
        expect(Math.abs(row.incomeBySourceNom.work - b.payToday)).toBeLessThan(tol);
        expect(Math.abs(row.contributionsNom - b.contributionsToday)).toBeLessThan(tol);
        // The budget leaves sales, purchases and downsizes out (A26). The guard reads the
        // plan, not the row: an underwater sale shows no sales on the row and
        // its unpaid mortgage as an asset cost (F2).
        const event = p.ownedAssets.some(
          (a) =>
            (a.sale && 'year' in a.sale && a.sale.year === p.planStartYear) ||
            // A downsize is a sale and a purchase in one.
            a.downsize?.year === p.planStartYear ||
            (a.owned !== 'now' &&
              'purchaseYear' in a.owned &&
              a.owned.purchaseYear === p.planStartYear),
        );
        if (!event) {
          expect(Math.abs(row.assetCostsNom - b.assetCostsToday)).toBeLessThan(tol);
        }
        expect(Math.abs(row.spendNeedNom - b.livingToday)).toBeLessThan(tol);
      }),
      { numRuns: 25 },
    );
  });

  it('is what readiness checks, for any plan', () => {
    fc.assert(
      fc.property(anyPlan, (p) => {
        const b = firstYearBudget(p);
        const r = ready(p);
        const over = b !== undefined && b.leftToday < -1;
        const flagged =
          !r.ready && r.missing.some((m) => m.path === 'spending.workingMonthlyToday');
        expect(flagged).toBe(over);
      }),
      { numRuns: 100 },
    );
  });
});
