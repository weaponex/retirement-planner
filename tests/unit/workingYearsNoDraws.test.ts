// While every living spouse works, savings pay only for a purchase (design A28).
// The engine is run directly, so a plan over its working-years budget (A26),
// which the screens would refuse, can be checked too.
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs, YearRow } from '../../src/engine/types';
import { couplePlan } from './helpers/couplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });
const draws = (r: YearRow) => Object.values(r.accounts).reduce((s, a) => s + a.drawsNom, 0);

/** A made-up couple both working to 2035 and 2037, with $300k saved in RRSPs and TFSAs. */
function working(livingMonthly: number): PlanInputs {
  const base = couplePlan();
  const p = couplePlan({
    spouses: [
      { ...base.spouses[0], birthYear: 1975, retirementYear: 2035, grossPayToday: 70_000 },
      { ...base.spouses[1], birthYear: 1977, retirementYear: 2037, grossPayToday: 60_000 },
    ],
  });
  return {
    ...p,
    accounts: p.accounts.map((a) => ({
      ...a,
      balanceToday: a.type === 'rrsp' || a.type === 'tfsa' ? 75_000 : a.balanceToday,
      annualContributionToday: 0,
    })),
    spending: { ...p.spending, workingMonthlyToday: livingMonthly },
  };
}

/** A cottage bought in `year` for `price` today, with no mortgage. */
function cottage(year: number, price: number): PlanInputs['ownedAssets'][number] {
  return {
    id: 'cottage-1',
    kind: 'cottage',
    name: 'Cottage',
    owner: 'joint',
    owned: { purchaseYear: year, priceToday: price },
    growth: { mode: 'inflation' },
  };
}

describe('no savings for living costs while working (A28)', () => {
  it('leaves a working year’s gap not covered instead of drawing savings', () => {
    const rows = run(working(12_000)).plan.rows;
    for (const r of rows.filter((x) => x.year < 2035)) {
      expect(draws(r), `${r.year}`).toBe(0);
      expect(r.shortfallNom, `${r.year}`).toBeGreaterThan(0);
      expect(r.purchaseShortfallNom).toBe(0);
    }
  });

  it('draws as before from the first retirement on', () => {
    const rows = run(working(12_000)).plan.rows;
    const retired = rows.find((r) => r.year === 2035)!;
    expect(draws(retired)).toBeGreaterThan(0);
  });

  it('saves the surplus when income covers the year', () => {
    const r = run(working(4_000)).plan.rows[0]!;
    expect(draws(r)).toBe(0);
    expect(r.shortfallNom).toBe(0);
    expect(r.surplusNom).toBeGreaterThan(0);
  });

  it('still pays a purchase from savings while working', () => {
    const p = { ...working(4_000), ownedAssets: [cottage(2028, 100_000)] };
    const r = run(p).plan.rows.find((x) => x.year === 2028)!;
    expect(draws(r)).toBeGreaterThan(0);
    expect(r.purchaseShortfallNom).toBe(0);
    expect(r.shortfallNom).toBe(0);
  });

  it('leaves out a purchase savings cannot raise, and leaves the living gap not covered (PU1)', () => {
    const plan = working(12_000);
    const broke: PlanInputs = {
      ...plan,
      // Nothing saved: no balances and no non-registered positions.
      accounts: plan.accounts.map((a) => {
        const empty = { ...a, balanceToday: 0 };
        delete empty.positions;
        return empty;
      }),
      ownedAssets: [cottage(2027, 50_000)],
    };
    const r = run(broke).plan.rows.find((x) => x.year === 2027)!;
    // The price grows with inflation to the purchase year.
    expect(r.events.leftOutNom['cottage-1']).toBeCloseTo(50_000 * 1.021, 0);
    expect(r.purchaseShortfallNom).toBe(0);
    expect(r.shortfallNom).toBeGreaterThan(0);
  });
});
