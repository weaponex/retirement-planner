// Every account's return is growth that stays in the account, whatever the
// mix (design A29): no dividends or interest, no withholding, and a
// non-registered gain is taxed only when it is sold.
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import { couplePlan } from './helpers/couplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

/** A made-up couple both working, $100k in each account, spending well inside their pay. */
function working(): PlanInputs {
  const base = couplePlan();
  const p = couplePlan({
    spouses: [
      { ...base.spouses[0], birthYear: 1975, retirementYear: 2035, grossPayToday: 90_000 },
      { ...base.spouses[1], birthYear: 1977, retirementYear: 2037, grossPayToday: 80_000 },
    ],
  });
  return {
    ...p,
    accounts: p.accounts.map((a) => {
      const b = { ...a, balanceToday: 100_000, annualContributionToday: 0 };
      delete b.positions;
      return b;
    }),
    spending: { ...p.spending, workingMonthlyToday: 4_000 },
  };
}

describe('every return is growth (A29)', () => {
  it('pays no dividends or interest and withholds nothing in any account', () => {
    for (const r of run(working()).plan.rows) {
      expect(r.cashYieldNom).toBe(0);
      for (const a of Object.values(r.accounts)) {
        expect(a.reinvestedYieldNom).toBe(0);
        expect(a.withholdingNom).toBe(0);
      }
    }
  });

  it('taxes no investment income while working and nothing is sold', () => {
    const r = run(working()).plan.rows[0]!;
    expect(Object.values(r.accounts).every((a) => a.drawsNom === 0)).toBe(true);
    for (const sp of r.spouse) {
      expect(sp.realizedGainsNom).toBe(0);
      expect(sp.taxNom).toBe(0);
    }
  });

  it('grows each account by its whole return', () => {
    const r = run(working()).plan.rows[0]!;
    for (const a of Object.values(r.accounts)) {
      if (a.startNom === 0 || a.drawsNom !== 0) continue;
      expect(a.endNom).toBeCloseTo(
        a.startNom + a.priceReturnNom + a.contributionsNom + a.depositsNom,
        6,
      );
      expect(a.priceReturnNom).toBeGreaterThan(0);
    }
  });
});
