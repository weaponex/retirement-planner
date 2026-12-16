// What if (WI1 to WI6, WI11): the plan and three stress tests, each one run.
import { describe, expect, it } from 'vitest';
import { runPlan, runStressTests } from '../../src/engine/index';
import {
  declineYearIndex,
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
  const longer = (p: PlanInputs) =>
    ({
      ...p,
      spouses: p.spouses.map((x) => ({
        ...x,
        lifeExpectancyTarget: x.lifeExpectancyTarget + EXTRA_YEARS,
      })),
    }) as PlanInputs;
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
      }),
    ).toEqual({
      stagflation: 'Returns 2% lower and inflation 4%',
      bad_timing: '25% fall at retirement and 1 year longer',
      lifestyle_creep: 'Spending 10% higher and 1 year longer',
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
