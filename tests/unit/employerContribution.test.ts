// A DC pension's employer contribution (design A27): it goes into the pension
// while the owner works, but is not paid from pay.
import { describe, expect, it } from 'vitest';
import { firstYearBudget, runPlan } from '../../src/engine/index';
import type { AccountInput, PlanInputs } from '../../src/engine/types';
import { chartRows } from '../../src/engine/simulate/simulate';
import type { PlanDraft } from '../../src/state/draft';
import { planSchema } from '../../src/state/persistence/planSchema';
import { readyToRun } from '../../src/state/readiness';
import { couplePlan } from './helpers/couplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');

const dc = (over: Partial<AccountInput> = {}): AccountInput => ({
  id: 'lira-1-9',
  owner: 1,
  type: 'lira',
  balanceToday: 0,
  annualContributionToday: 3_000,
  employerContributionToday: 5_000,
  conversionAge: 65,
  dcPension: true,
  ...over,
});

/** A made-up couple; spouse 2 works to 2035 with a DC pension. */
function plan(account: AccountInput = dc()): PlanInputs {
  const base = couplePlan();
  const p = couplePlan({
    spouses: [
      { ...base.spouses[0], birthYear: 1975, retirementYear: 2040, grossPayToday: 90_000 },
      { ...base.spouses[1], birthYear: 1977, retirementYear: 2035, grossPayToday: 90_000 },
    ],
  });
  return {
    ...p,
    accounts: [...p.accounts, account],
    spending: { ...p.spending, workingMonthlyToday: 4_000 },
  };
}

const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

describe('employer DC contributions (A27)', () => {
  it('go into the pension but are not paid from pay', () => {
    const row = run(plan()).plan.rows[0]!;
    expect(row.accounts['lira-1-9']!.contributionsNom).toBeCloseTo(8_000, 6);
    expect(row.employerContributionsNom).toBeCloseTo(5_000, 6);
    const own = Object.values(row.accounts).reduce((s, a) => s + a.contributionsNom, 0) - 5_000;
    expect(chartRows([row])[0]!.contributionsNom).toBeCloseTo(own, 6);
  });

  it('leave the household as well off as with no employer money, plus the pension', () => {
    const withEmployer = run(plan()).plan.rows[0]!;
    const without = run(plan(dc({ employerContributionToday: 0 }))).plan.rows[0]!;
    expect(withEmployer.afterTaxCashNom).toBeCloseTo(without.afterTaxCashNom, 6);
    expect(withEmployer.shortfallNom).toBeCloseTo(without.shortfallNom, 6);
    expect(withEmployer.accounts['lira-1-9']!.endNom).toBeGreaterThan(
      without.accounts['lira-1-9']!.endNom + 4_999,
    );
  });

  it('do not count against the working-years budget', () => {
    const a = firstYearBudget(plan())!;
    const b = firstYearBudget(plan(dc({ employerContributionToday: 0 })))!;
    expect(a.contributionsToday).toBe(b.contributionsToday);
    expect(a.leftToday).toBe(b.leftToday);
  });

  it('stop when the owner retires', () => {
    const rows = run(plan()).plan.rows;
    expect(rows.find((r) => r.year === 2034)!.employerContributionsNom).toBeGreaterThan(0);
    expect(rows.find((r) => r.year === 2035)!.employerContributionsNom).toBe(0);
  });

  it('stop, and go nowhere else, once the pension is a LIF', () => {
    // Born 1977, the pension becomes a LIF at 55 (2032) while the owner still works.
    const rows = run(plan(dc({ conversionAge: 55 }))).plan.rows;
    const y = rows.find((r) => r.year === 2033)!;
    expect(y.employerContributionsNom).toBe(0);
    expect(y.accounts['lira-1-9']!.contributionsNom).toBe(0);
    // The owner's own contribution still goes to their non-registered account.
    const nonreg = Object.entries(y.accounts).find(([id]) => id.startsWith('nonreg-1-'))!;
    expect(nonreg[1].contributionsNom).toBeCloseTo(3_000 * 1.021 ** 7, 0);
  });

  it('belong to a DC pension only; empty means none', () => {
    const p = plan();
    const rrsp = p.accounts.find((a) => a.type === 'rrsp')!;
    const bad = {
      ...p,
      accounts: p.accounts.map((a) => (a === rrsp ? { ...a, employerContributionToday: 1 } : a)),
    };
    expect(planSchema.safeParse(bad).success).toBe(false);
    const empty = {
      ...p,
      accounts: p.accounts.map((a) =>
        a.id === 'lira-1-9' ? { ...a, employerContributionToday: null } : a,
      ),
    };
    expect(readyToRun(empty as unknown as PlanDraft).ready).toBe(true);
  });
});
