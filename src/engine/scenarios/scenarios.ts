// What if (design: What if, WI1 to WI6): the user's plan run once as entered
// and once for each of five stress scenarios, each summed up as whether
// spending is covered, the first short year, the total shortfall, the
// after-tax legacy and total savings by year, in that run's today's dollars.
import { ASSET_CLASSES } from '../config/keys';
import type { Config } from '../config/load';
import { planValue } from '../config/read';
import { classReturns, type ClassReturns } from '../invest/returns';
import type { Jurisdiction } from '../jurisdiction/types';
import { runPath } from '../project/runPath';
import { estateFactor } from '../results/compare';
import { variants } from '../simulate/variants';
import type { PlanInputs, ScenarioId, ScenarioOutcome } from '../types';
import { makeDeflator, normalizeInputs } from '../units';

/** The five scenarios, in the order shown (WI2). */
export const SCENARIO_IDS: readonly Exclude<ScenarioId, 'plan'>[] = [
  'lower_return',
  'market_decline',
  'inflation',
  'longevity',
  'spending',
];

/** The stress test's sizes (WI9), from `planning.stress.*`, editable in Settings. */
export interface StressSizes {
  /** Taken off every asset class's return, every year. */
  lowerReturn: number;
  /** How much everything invested falls in the year of the first retirement. */
  marketFall: number;
  /** Inflation every year of the plan. */
  inflation: number;
  /** Years added to each person's life expectancy target. */
  extraYears: number;
  /** How much higher retirement living costs are. */
  spendingIncrease: number;
}

export function stressSizes(cfg: Config): StressSizes {
  return {
    lowerReturn: planValue(cfg, 'planning.stress.lower_return'),
    marketFall: planValue(cfg, 'planning.stress.market_fall'),
    inflation: planValue(cfg, 'planning.stress.inflation'),
    extraYears: Math.round(planValue(cfg, 'planning.stress.extra_years')),
    spendingIncrease: planValue(cfg, 'planning.stress.spending_increase'),
  };
}

/** Builds the plan's config, with its rule overrides, for a set of inputs. */
export type ConfigFor = (plan: PlanInputs) => Config;

/** The year index the decline falls in: the first retirement, or the first year if everyone has retired. */
export function declineYearIndex(plan: PlanInputs): number {
  const first = Math.min(...plan.spouses.map((s) => s.retirementYear));
  return Math.max(0, first - plan.planStartYear);
}

/** Every retirement living cost times `k` (as the Results spending slider does, RA3). */
export function scaleRetirementSpending(plan: PlanInputs, k: number): PlanInputs {
  const s = plan.spending;
  return {
    ...plan,
    spending: {
      ...s,
      monthlyTotalToday: s.monthlyTotalToday * k,
      categories: Object.fromEntries(
        Object.entries(s.categories).map(([id, c]) => [
          id,
          {
            ...c,
            monthlyToday: c.monthlyToday * k,
            ...(c.laterOverrideToday && {
              laterOverrideToday: c.laterOverrideToday.map((v) => (v === null ? null : v * k)) as [
                number | null,
                number | null,
              ],
            }),
          },
        ]),
      ),
      ...(s.groupsMonthlyToday && {
        groupsMonthlyToday: Object.fromEntries(
          Object.entries(s.groupsMonthlyToday).map(([id, v]) => [id, v * k]),
        ),
      }),
    },
  };
}

/** The plan with inflation set to `rate`, as a rule override (it also sets today's dollars). */
export function withInflation(plan: PlanInputs, rate: number, defaultTaxYear: number): PlanInputs {
  return {
    ...plan,
    ruleOverrides: {
      ...(plan.ruleOverrides ?? {}),
      'market.inflation': { value: rate, defaultTaxYear },
    },
  };
}

/** Runs `plan` once with each year's returns from `returnsFor`, summed up for What if. */
export function outcome(
  id: ScenarioId,
  plan: PlanInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  returnsFor?: (base: ClassReturns, yearIndex: number) => ClassReturns,
): ScenarioOutcome {
  const inputs = normalizeInputs(plan, cfg);
  const deflator = makeDeflator(cfg);
  const base = classReturns(cfg, inputs.investing);
  const savings: { year: number; savingsToday: number }[] = [];
  let lastIndex = 0;
  const { summary } = runPath(inputs, cfg, jurisdiction, variants(inputs).user, 'summary', {
    ...(returnsFor && { returnsFor: (i: number) => returnsFor(base, i) }),
    onRow: (row, yearIndex) => {
      const total = Object.values(row.balancesEndNom).reduce((s, v) => s + v, 0);
      // Year-end balances are in the next year's dollars (AR2-R1).
      savings.push({ year: row.year, savingsToday: total / deflator(yearIndex + 1) });
      lastIndex = yearIndex;
    },
  });
  return {
    id,
    covered: summary.spendingCovered,
    ...(summary.firstShortfallYear !== undefined && {
      firstShortfallYear: summary.firstShortfallYear,
    }),
    totalShortfallToday: summary.totalShortfallToday,
    legacyToday: summary.afterTaxLegacyNom / estateFactor(deflator, lastIndex),
    savings,
  };
}

const shifted = (base: ClassReturns, by: number): ClassReturns =>
  Object.fromEntries(ASSET_CLASSES.map((c) => [c, { total: base[c].total + by }])) as ClassReturns;

const flat = (total: number): ClassReturns =>
  Object.fromEntries(ASSET_CLASSES.map((c) => [c, { total }])) as ClassReturns;

/** The plan as entered and the five scenarios (WI1, WI2). */
export function runScenarios(
  plan: PlanInputs,
  configFor: ConfigFor,
  jurisdiction: Jurisdiction,
  /** The tax year of the bundled inflation value, for the override. */
  inflationYear: number,
): ScenarioOutcome[] {
  const cfg = configFor(plan);
  const size = stressSizes(cfg);
  const decline = declineYearIndex(plan);
  const longer = {
    ...plan,
    spouses: plan.spouses.map((s) => ({
      ...s,
      lifeExpectancyTarget: s.lifeExpectancyTarget + size.extraYears,
    })),
  } as PlanInputs;
  const shock = withInflation(plan, size.inflation, inflationYear);
  return [
    outcome('plan', plan, cfg, jurisdiction),
    outcome('lower_return', plan, cfg, jurisdiction, (b) => shifted(b, -size.lowerReturn)),
    outcome('market_decline', plan, cfg, jurisdiction, (b, i) =>
      i === decline ? flat(-size.marketFall) : b,
    ),
    outcome('inflation', shock, configFor(shock), jurisdiction),
    outcome('longevity', longer, cfg, jurisdiction),
    outcome(
      'spending',
      scaleRetirementSpending(plan, 1 + size.spendingIncrease),
      cfg,
      jurisdiction,
    ),
  ];
}
