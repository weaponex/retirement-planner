// What if (WI1 to WI6): the plan and five stress scenarios, each one run.
import { describe, expect, it } from 'vitest';
import { runPlan, runScenarios } from '../../src/engine/index';
import { declineYearIndex, scaleRetirementSpending } from '../../src/engine/scenarios/scenarios';
import { scenarioNames } from '../../src/ui/charts/ScenarioChart';

/** The bundled stress test sizes (WI9). */
const EXTRA_YEARS = 5;
const SPENDING_FACTOR = 1.15;
import type { PlanInputs, ScenarioId, ScenarioOutcome } from '../../src/engine/types';
import { whatIfFailures } from '../../src/ui/results/WhatIf';
import { couplePlan } from './helpers/couplePlan';

const TODAY = new Date(2026, 10, 24);
const byId = (out: ScenarioOutcome[]) =>
  Object.fromEntries(out.map((o) => [o.id, o])) as Record<ScenarioId, ScenarioOutcome>;
const legacyOf = (plan: PlanInputs) =>
  runPlan(plan, { revision: 1, appVersion: 't', today: TODAY }).goals.legacy.afterTaxLegacyToday;

describe('runScenarios', () => {
  const plan = couplePlan();
  const out = runScenarios(plan);
  const s = byId(out);

  it('runs the plan first, then the five scenarios in order (WI2)', () => {
    expect(out.map((o) => o.id)).toEqual([
      'plan',
      'lower_return',
      'market_decline',
      'inflation',
      'longevity',
      'spending',
    ]);
  });

  it('gives the plan the same outcome as the main result', () => {
    const r = runPlan(plan, { revision: 1, appVersion: 't', today: TODAY });
    expect(s.plan.legacyToday).toBeCloseTo(r.goals.legacy.afterTaxLegacyToday, 6);
    expect(s.plan.covered).toBe(r.goals.spending.met);
    expect(s.plan.totalShortfallToday).toBeCloseTo(r.goals.spending.totalShortfallToday, 6);
    expect(s.plan.savings.map((p) => p.year)).toEqual(r.plan.rows.map((x) => x.year));
  });

  it('leaves less with each stress than with the plan', () => {
    // Longevity is left out: a plan whose income is above its spending keeps saving
    // in the extra years, so it can leave more.
    for (const id of ['lower_return', 'market_decline', 'inflation', 'spending'] as const) {
      expect(s[id].legacyToday).toBeLessThan(s.plan.legacyToday);
    }
  });

  it('runs the inflation shock as the plan with inflation set to 3.5%', () => {
    const shocked: PlanInputs = {
      ...plan,
      ruleOverrides: { 'market.inflation': { value: 0.035, defaultTaxYear: 2026 } },
    };
    expect(s.inflation.legacyToday).toBeCloseTo(legacyOf(shocked), 6);
  });

  it('adds five years to each person (longevity)', () => {
    const lastYear = (o: ScenarioOutcome) => o.savings.at(-1)!.year;
    expect(lastYear(s.longevity)).toBe(lastYear(s.plan) + EXTRA_YEARS);
  });

  it('scales retirement spending by 15%, as a plan with those amounts', () => {
    expect(s.spending.legacyToday).toBeCloseTo(
      legacyOf(scaleRetirementSpending(plan, SPENDING_FACTOR)),
      6,
    );
  });

  it('cuts savings in the decline year only', () => {
    // Both retired at the start: the decline falls in the first year.
    expect(declineYearIndex(plan)).toBe(0);
    expect(s.market_decline.savings[0]!.savingsToday).toBeLessThan(s.plan.savings[0]!.savingsToday);
  });
});

describe('stress test sizes from Settings (WI9)', () => {
  it('runs with a rule override, and the names follow it', () => {
    const plan = couplePlan();
    const harder: PlanInputs = {
      ...plan,
      ruleOverrides: {
        'planning.stress.lower_return': { value: 0.02, defaultTaxYear: 2026 },
        'planning.stress.extra_years': { value: 7, defaultTaxYear: 2026 },
      },
    };
    const a = byId(runScenarios(plan));
    const b = byId(runScenarios(harder));
    expect(b.lower_return.legacyToday).toBeLessThan(a.lower_return.legacyToday);
    expect(b.longevity.savings.at(-1)!.year).toBe(a.plan.savings.at(-1)!.year + 7);
    // The other runs don't change.
    expect(b.spending.legacyToday).toBeCloseTo(a.spending.legacyToday, 6);
    expect(
      scenarioNames({
        lowerReturn: 0.02,
        marketFall: 0.25,
        inflation: 0.04,
        extraYears: 1,
        spendingIncrease: 0.1,
      }),
    ).toMatchObject({
      lower_return: 'Returns 2% lower',
      market_decline: '25% fall at retirement',
      inflation: 'Inflation 4%',
      longevity: '1 year longer',
      spending: 'Spending 10% higher',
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
      id: 'spending',
      covered,
      legacyToday,
      totalShortfallToday: 0,
      savings: [],
      ...(covered ? {} : { firstShortfallYear: 2041 }),
    }) as ScenarioOutcome;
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
