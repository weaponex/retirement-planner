// What if (WI1 to WI6, WI11): the plan and three stress tests, each one run.
import { describe, expect, it } from 'vitest';
import { runPlan, runStressTests } from '../../src/engine/index';
import {
  declineYearIndex,
  earlyDeath,
  longerLife,
  scaleRetirementSpending,
} from '../../src/engine/stressTests/stressTests';
import { stressTestCombos } from '../../src/ui/charts/StressTestChart';

/** The bundled stress test sizes (WI9). */
const EXTRA_YEARS = 5;
const SPENDING_FACTOR = 1.15;
import type { PlanInputs, StressTestId, StressTestOutcome } from '../../src/engine/types';
import { whatIfFailures } from '../../src/ui/results/WhatIf';
import { couplePlan } from './helpers/couplePlan';

const TODAY = new Date(2026, 10, 24);
const byId = (out: StressTestOutcome[]) =>
  Object.fromEntries(out.map((o) => [o.id, o])) as Record<StressTestId, StressTestOutcome>;
const legacyOf = (plan: PlanInputs) =>
  runPlan(plan, { revision: 1, appVersion: 't', today: TODAY }).goals.legacy.afterTaxLegacyToday;

describe('runStressTests', () => {
  const plan = couplePlan();
  const out = runStressTests(plan);
  const s = byId(out);
  const longer = (p: PlanInputs) => longerLife(p, EXTRA_YEARS);
  const lastYear = (o: StressTestOutcome) => o.savings.at(-1)!.year;

  it('runs the plan first, then the three stress tests in order (WI11)', () => {
    expect(out.map((o) => o.id)).toEqual(['plan', 'stagflation', 'bad_timing', 'lifestyle_creep']);
  });

  it('gives the plan the same outcome as the main result', () => {
    const r = runPlan(plan, { revision: 1, appVersion: 't', today: TODAY });
    expect(s.plan.legacyToday).toBeCloseTo(r.goals.legacy.afterTaxLegacyToday, 6);
    expect(s.plan.covered).toBe(r.goals.spending.met);
    expect(s.plan.totalShortfallToday).toBeCloseTo(r.goals.spending.totalShortfallToday, 6);
    expect(s.plan.savings.map((p) => p.year)).toEqual(r.plan.rows.map((x) => x.year));
  });

  it('runs stagflation at 3.5% inflation with lower returns: less than inflation alone', () => {
    const shocked: PlanInputs = {
      ...plan,
      ruleOverrides: { 'market.inflation': { value: 0.035, defaultTaxYear: 2026 } },
    };
    expect(s.stagflation.legacyToday).toBeLessThan(legacyOf(shocked));
    expect(lastYear(s.stagflation)).toBe(lastYear(s.plan));
  });

  it('runs bad timing five years longer, with savings cut in the decline year', () => {
    // Both retired at the start: the decline falls in the first year.
    expect(declineYearIndex(plan)).toBe(0);
    expect(lastYear(s.bad_timing)).toBe(lastYear(s.plan) + EXTRA_YEARS);
    expect(s.bad_timing.savings[0]!.savingsToday).toBeLessThan(s.plan.savings[0]!.savingsToday);
  });

  it('runs lifestyle creep as a longer plan with 15% higher retirement spending', () => {
    expect(lastYear(s.lifestyle_creep)).toBe(lastYear(s.plan) + EXTRA_YEARS);
    expect(s.lifestyle_creep.legacyToday).toBeCloseTo(
      legacyOf(scaleRetirementSpending(longer(plan), SPENDING_FACTOR)),
      6,
    );
  });
});

describe('stress test sizes from Settings (WI9)', () => {
  it('runs with a rule override, and the combinations name it', () => {
    const plan = couplePlan();
    const harder: PlanInputs = {
      ...plan,
      ruleOverrides: {
        'planning.stress.lower_return': { value: 0.02, defaultTaxYear: 2026 },
        'planning.stress.extra_years': { value: 7, defaultTaxYear: 2026 },
      },
    };
    const a = byId(runStressTests(plan));
    const b = byId(runStressTests(harder));
    expect(b.stagflation.legacyToday).toBeLessThan(a.stagflation.legacyToday);
    expect(b.bad_timing.savings.at(-1)!.year).toBe(a.plan.savings.at(-1)!.year + 7);
    expect(b.lifestyle_creep.savings.at(-1)!.year).toBe(a.plan.savings.at(-1)!.year + 7);
    expect(
      stressTestCombos({
        lowerReturn: 0.02,
        marketFall: 0.25,
        inflation: 0.04,
        extraYears: 1,
        spendingIncrease: 0.1,
        earlyDeathAge: 72,
      }),
    ).toEqual({
      stagflation: 'Returns 2% lower and inflation 4%',
      bad_timing: '25% fall at retirement and 1 year longer',
      lifestyle_creep: 'Spending 10% higher and 1 year longer',
      early_death: 'Death at 72',
    });
  });
});

describe('declineYearIndex', () => {
  it('is the year of the first retirement after the start', () => {
    const p = couplePlan();
    const later = {
      ...p,
      spouses: [
        { ...p.spouses[0], retirementYear: 2031 },
        { ...p.spouses[1], retirementYear: 2029 },
      ],
    } as PlanInputs;
    expect(declineYearIndex(later)).toBe(3);
  });
});

describe('scaleRetirementSpending', () => {
  it('scales categories, groups and later-years amounts, not living costs while working', () => {
    const p = couplePlan();
    const base: PlanInputs = {
      ...p,
      spending: {
        ...p.spending,
        monthlyTotalToday: 4000,
        categories: { groceries: { monthlyToday: 800, laterOverrideToday: [600, null] } },
        groupsMonthlyToday: { home: 1000 },
        workingMonthlyToday: 5000,
      },
    };
    const sp = scaleRetirementSpending(base, 1.5).spending;
    expect(sp.monthlyTotalToday).toBe(6000);
    expect(sp.categories.groceries).toEqual({
      monthlyToday: 1200,
      laterOverrideToday: [900, null],
    });
    expect(sp.groupsMonthlyToday).toEqual({ home: 1500 });
    expect(sp.workingMonthlyToday).toBe(5000);
  });
});

describe('whatIfFailures (WI7)', () => {
  const o = (covered: boolean, legacyToday: number) =>
    ({
      id: 'lifestyle_creep',
      covered,
      legacyToday,
      totalShortfallToday: 0,
      savings: [],
      ...(covered ? {} : { firstShortfallYear: 2041 }),
    }) as StressTestOutcome;
  it('passes when spending is covered and the legacy meets the goal', () => {
    expect(whatIfFailures(o(true, 300_000), 250_000)).toEqual([]);
    expect(whatIfFailures(o(true, 0), 0)).toEqual([]);
  });
  it('names each reason it fails', () => {
    expect(whatIfFailures(o(false, 200_000), 250_000)).toEqual([
      'short from 2041',
      'legacy $50k below goal',
    ]);
  });
});

describe('Early death (Stage EV, EV12)', () => {
  const policy = (insured: unknown, amount: number, endAge?: number) => ({
    id: `ev-${amount}`,
    kind: 'life_insurance',
    insured,
    amount,
    premiumYear: 500,
    ...(endAge !== undefined && { endAge }),
  });
  const withPolicies = (...p: ReturnType<typeof policy>[]) =>
    ({ ...couplePlan(), futureEvents: p }) as unknown as PlanInputs;

  it('runs for a single-life or joint first-death policy, not otherwise', () => {
    expect(earlyDeath(couplePlan(), 70)).toBeUndefined();
    expect(earlyDeath(withPolicies(policy(1, 100_000)), 70)).toEqual({ run: 1 });
    // A joint first-death policy: the older spouse (born 1961).
    expect(earlyDeath(withPolicies(policy('joint_first', 100_000)), 70)).toEqual({ run: 0 });
    expect(earlyDeath(withPolicies(policy('joint_second', 100_000)), 70)).toBeUndefined();
    const single = { ...withPolicies(policy(0, 100_000)), spouses: [couplePlan().spouses[0]] };
    expect(earlyDeath(single as unknown as PlanInputs, 70)).toBeUndefined();
  });

  it('takes the largest policy in force at the age; on a tie the older spouse', () => {
    expect(earlyDeath(withPolicies(policy(0, 300_000, 68), policy(1, 200_000)), 70)).toEqual({
      run: 1,
    });
    expect(earlyDeath(withPolicies(policy(1, 200_000), policy(0, 200_000)), 70)).toEqual({
      run: 0,
    });
    // A term policy ending at 70 is not in force at 70.
    expect(earlyDeath(withPolicies(policy(0, 100_000, 70)), 70)).toBeUndefined();
  });

  it('is skipped at or below the insured’s age now, or at or after the planned death', () => {
    expect(earlyDeath(withPolicies(policy(0, 100_000)), 65)).toEqual({
      skip: 'at_or_below_current_age',
      spouse: 0,
    });
    expect(earlyDeath(withPolicies(policy(0, 100_000)), 92)).toEqual({
      skip: 'at_or_after_planned_death',
      spouse: 0,
    });
  });

  it('adds a fourth run after the three, and a notice when skipped', () => {
    const plan = withPolicies(policy(1, 250_000));
    const out = runStressTests(plan);
    expect(out.map((o) => o.id)).toEqual([
      'plan',
      'stagflation',
      'bad_timing',
      'lifestyle_creep',
      'early_death',
    ]);
    const s = byId(out);
    expect(s.early_death.legacyToday).not.toBeCloseTo(s.plan.legacyToday, 0);
    const skipped = {
      ...plan,
      ruleOverrides: { 'planning.stress.early_death_age': { value: 60, defaultTaxYear: 2026 } },
    } as PlanInputs;
    expect(runStressTests(skipped).map((o) => o.id)).not.toContain('early_death');
    const warnings = runPlan(skipped, { revision: 1, appVersion: 't', today: TODAY }).warnings;
    expect(warnings.find((w) => w.code === 'early_death_skipped')?.text).toBe(
      'The Early death stress test is skipped because Sam is already 60 or older.',
    );
  });
});

describe('longer life (WI2, changed 2026-12-23)', () => {
  it('adds the years to the last survivor only, so a first death stays as entered', () => {
    const plan = couplePlan();
    // Spouse 0 dies in 2053 (1961 + 92), spouse 1 in 2058 (1963 + 95).
    const l = longerLife(plan, 5);
    expect(l.spouses.map((x) => x.lifeExpectancyTarget)).toEqual([92, 100]);
    // Deaths in the same year: the younger spouse lives longer.
    const same = {
      ...plan,
      spouses: [plan.spouses[0], { ...plan.spouses[1]!, lifeExpectancyTarget: 90 }],
    } as PlanInputs;
    expect(longerLife(same, 5).spouses.map((x) => x.lifeExpectancyTarget)).toEqual([92, 95]);
  });

  it('keeps a term policy paying at an early first death in bad timing', () => {
    // Spouse 1 (63 now) dies at 64, covered to 65; spouse 0 gets the payout.
    const base = couplePlan();
    const plan = {
      ...base,
      spouses: [base.spouses[0], { ...base.spouses[1]!, lifeExpectancyTarget: 64 }],
      futureEvents: [
        {
          id: 'ev-1',
          kind: 'life_insurance',
          insured: 1,
          amount: 500_000,
          premiumYear: 0,
          endAge: 65,
        },
      ],
    } as unknown as PlanInputs;
    const without = { ...plan, futureEvents: [] } as unknown as PlanInputs;
    const a = byId(runStressTests(plan));
    const b = byId(runStressTests(without));
    expect(a.bad_timing.legacyToday).toBeGreaterThan(b.bad_timing.legacyToday + 100_000);
    expect(a.lifestyle_creep.legacyToday).toBeGreaterThan(b.lifestyle_creep.legacyToday + 100_000);
  });
});
