// Gaps the random household tests found (tests/property/randomHouseholds.test.ts),
// each now fixed. A new gap is added here as `it.fails` stating the behaviour
// the app should have; when it is fixed the `.fails` comes out.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import type { PlanInputs } from '../../src/engine/types';
import type { PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { createPlanStore } from '../../src/state/store';
import { couplePlan, homeAsset } from './helpers/couplePlan';
import { completePlan } from './helpers/draftPlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const cfg = loadConfig();

function run(plan: PlanInputs) {
  const r = readyToRun(plan as unknown as PlanDraft, cfg);
  expect(r.ready, JSON.stringify(!r.ready && r.missing)).toBe(true);
  return runPlan(plan, { revision: 1, appVersion: 'test', today: TODAY });
}

describe('known gaps', () => {
  // F1 (fixed): a LIRA or LIF left to a spouse is no longer locked in (Reg. 909,
  // Schedule 3 s. 11, Schedule 1.1 s. 14), so a survivor under the LIF table's
  // first age (41) has an RRSP or RRIF and the engine runs.
  it('F1: runs a plan whose locked-in account passes to a survivor under 41', () => {
    const base = couplePlan();
    const plan = couplePlan({
      spouses: [
        // Owns the LIRA; dies in 2027.
        { ...base.spouses[0], lifeExpectancyTarget: 66 },
        { ...base.spouses[1], birthYear: 1990, retirementYear: 2026 },
      ],
    });
    const result = run(plan);
    const lira = plan.accounts.find((a) => a.type === 'lira')!;
    const after = result.plan.rows.find((r) => r.year === 2028)!;
    expect(after.accounts[lira.id]).toBeDefined();
  });

  // F2 (fixed): a home sold for less than its mortgage showed negative "Sales".
  // The mortgage paid beyond the price is now an asset cost; the year balances.
  it('F2: never shows negative sales when a home sells for less than its mortgage', () => {
    const home = {
      ...homeAsset(100_000),
      growth: { mode: 'fixed' as const, rate: -0.05 },
      mortgage: { balanceNom: 150_000, rate: 0.05, paymentMonthlyNom: 1_200 },
      sale: { year: 2027 },
    };
    const result = run(couplePlan({ ownedAssets: [home] }));
    const homeId = Object.keys(result.plan.rows[0]!.ownedAssets ?? {})[0]!;
    const sold = result.plan.rows.find((r) => r.year === 2027)!;
    const a = sold.ownedAssets![homeId]!;
    expect(a.saleProceedsNom, 'the sale is under water').toBeLessThan(0);
    for (const s of result.strategies) {
      for (const r of s.rows) expect(r.incomeBySourceNom.sales).toBeGreaterThanOrEqual(0);
      const y = s.rows.find((r) => r.year === 2027)!;
      expect(y.assetCostsNom).toBeGreaterThanOrEqual(-a.saleProceedsNom);
    }
  });

  // F3 (fixed): an account saved without its own mix (a plan file written by
  // hand or before AR-S3) uses the plan's mix. Turning on "Use this mix for
  // every account" on it left the other accounts on their own mixes.
  it('F3: gives every account the shared mix when the shared account has no mix of its own', () => {
    const store = createPlanStore({
      cfg,
      now: () => TODAY,
      initial: completePlan(),
      connect: () => ({ run() {}, dispose() {} }),
    });
    const s = () => store.getState();
    s().addAccount('tfsa', 1);
    s().chooseAccountMix('tfsa-1-1', 'growth');
    s().shareAccountMix('rrsp-0-1', true);
    const mixOf = (id: string) => {
      const a = s().inputs.accounts.find((x) => x.id === id)!;
      return a.mix ?? s().inputs.investing.mix;
    };
    expect(mixOf('tfsa-1-1')).toEqual(mixOf('rrsp-0-1'));
  });
});
