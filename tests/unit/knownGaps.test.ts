// Known gaps the scenario pressure tests found (tests/property/scenarios.test.ts).
// Each test states the behaviour the app should have and is marked `fails`
// while the gap is open: when the gap is fixed the test starts failing here,
// and the `.fails` and the generator's exclusion come out together.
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
  // F1: the Ontario LIF maximum table starts at 41. A LIRA or LIF left to a
  // survivor younger than that has no maximum, and the engine stops with an
  // error, while the plan passes every check on the screens.
  it.fails('F1: runs a plan whose locked-in account passes to a survivor under 41', () => {
    const base = couplePlan();
    const plan = couplePlan({
      spouses: [
        // Owns the LIRA; dies in 2027.
        { ...base.spouses[0], lifeExpectancyTarget: 66 },
        { ...base.spouses[1], birthYear: 1990, retirementYear: 2026 },
      ],
    });
    expect(() => run(plan)).not.toThrow();
  });

  // F2: a home sold for less than its mortgage shows negative "Sales" income
  // (the mortgage payoff beyond the price). The year still balances, but the
  // chart's Sales band and the breakdown's Sales line go below zero.
  it.fails('F2: never shows negative sales when a home sells for less than its mortgage', () => {
    const home = {
      ...homeAsset(100_000),
      growth: { mode: 'fixed' as const, rate: -0.05 },
      mortgage: { balanceNom: 150_000, rate: 0.05, paymentMonthlyNom: 1_200 },
      sale: { year: 2027 },
    };
    const result = run(couplePlan({ ownedAssets: [home] }));
    for (const s of result.strategies) {
      for (const r of s.rows) expect(r.incomeBySourceNom.sales).toBeGreaterThanOrEqual(0);
    }
  });

  // F3: an account saved without its own mix (a plan file written by hand or
  // before AR-S3) uses the plan's mix. Turning on "Use this mix for every
  // account" on it leaves the other accounts on their own mixes.
  it.fails(
    'F3: gives every account the shared mix when the shared account has no mix of its own',
    () => {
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
    },
  );
});
