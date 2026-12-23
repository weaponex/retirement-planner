// What if (design: What if, WI1 to WI6, WI11): the plan run once as entered
// and once for each of three stress tests, each combining two of the five
// stresses, each summed up as whether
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
import type { PlanInputs, StressTestId, StressTestOutcome } from '../types';
import { makeDeflator, normalizeInputs } from '../units';

/** The three stress tests, in the order shown (WI11). */
export const STRESS_TEST_IDS: readonly Exclude<StressTestId, 'plan'>[] = [
  'stagflation',
  'bad_timing',
  'lifestyle_creep',
];

/** The stress test's sizes (WI9), from `planning.stress.*`, editable in Settings. */
export interface StressSizes {
  /** Taken off every asset class's return, every year. */
  lowerReturn: number;
  /** How much everything invested falls in the year of the first retirement. */
  marketFall: number;
  /** Inflation every year of the plan. */
  inflation: number;
  /** Years added to the last survivor's life expectancy target (WI2, changed 2026-12-23). */
  extraYears: number;
  /** How much higher retirement living costs are. */
  spendingIncrease: number;
  /** The age the insured dies at in the Early death test (Stage EV, EV12). */
  earlyDeathAge: number;
}

export function stressSizes(cfg: Config): StressSizes {
  return {
    lowerReturn: planValue(cfg, 'planning.stress.lower_return'),
    marketFall: planValue(cfg, 'planning.stress.market_fall'),
    inflation: planValue(cfg, 'planning.stress.inflation'),
    extraYears: Math.round(planValue(cfg, 'planning.stress.extra_years')),
    spendingIncrease: planValue(cfg, 'planning.stress.spending_increase'),
    earlyDeathAge: Math.round(planValue(cfg, 'planning.stress.early_death_age')),
  };
}

/** What the Early death test needs of a plan; a draft fits too, so the screens use it as well. */
export interface EarlyDeathPlan {
  planStartYear: number | null;
  spouses: readonly {
    birthYear: number | null;
    birthMonth?: number | null;
    lifeExpectancyTarget: number | null;
  }[];
  futureEvents?: readonly ({ kind: string } & Record<string, unknown>)[] | undefined;
}

/**
 * Who dies early in the Early death test (EV12): `run` with the spouse, `skip`
 * with the reason a notice gives, or undefined when the test doesn't apply (one
 * person, no single-life or joint first-death policy, or none in force at the age).
 * The policy with the largest amount decides; on a tie the older spouse's, then list order.
 */
export function earlyDeath(
  plan: EarlyDeathPlan,
  age: number,
):
  | { run: 0 | 1 }
  | { skip: 'at_or_below_current_age' | 'at_or_after_planned_death'; spouse: 0 | 1 }
  | undefined {
  const sp = plan.spouses;
  if (sp.length !== 2) return undefined;
  const by = (i: 0 | 1) => [sp[i]!.birthYear ?? 0, sp[i]!.birthMonth ?? 0] as const;
  const [y0, m0] = by(0);
  const [y1, m1] = by(1);
  const older: 0 | 1 = y1 < y0 || (y1 === y0 && m1 < m0) ? 1 : 0;
  let best: { who: 0 | 1; amount: number } | undefined;
  for (const e of plan.futureEvents ?? []) {
    if (e.kind !== 'life_insurance') continue;
    const insured = e.insured;
    let who: 0 | 1;
    if (insured === 0 || insured === 1) who = insured;
    else if (insured === 'joint_first') who = older;
    else continue;
    const endAge = typeof e.endAge === 'number' ? e.endAge : Infinity;
    if (!(age < endAge)) continue;
    const amount = typeof e.amount === 'number' ? e.amount : 0;
    if (
      !best ||
      amount > best.amount ||
      (amount === best.amount && who === older && best.who !== older)
    ) {
      best = { who, amount };
    }
  }
  if (!best) return undefined;
  const s = sp[best.who]!;
  if (
    plan.planStartYear !== null &&
    s.birthYear !== null &&
    age <= plan.planStartYear - s.birthYear
  )
    return { skip: 'at_or_below_current_age', spouse: best.who };
  if (s.lifeExpectancyTarget !== null && age >= s.lifeExpectancyTarget)
    return { skip: 'at_or_after_planned_death', spouse: best.who };
  return { run: best.who };
}

/**
 * The plan with the last survivor living `years` longer (WI2, changed 2026-12-23): the first
 * death stays where it was entered, so a policy that pays at it still pays, and the money must
 * last `years` more. On deaths in the same year, the younger spouse lives longer.
 */
export function longerLife(plan: PlanInputs, years: number): PlanInputs {
  const deathYear = plan.spouses.map((s) => s.birthYear + s.lifeExpectancyTarget);
  let last = 0;
  if (plan.spouses.length === 2) {
    const [a, b] = plan.spouses;
    if (deathYear[1]! > deathYear[0]!) last = 1;
    else if (deathYear[1] === deathYear[0]) {
      last =
        b!.birthYear > a.birthYear || (b!.birthYear === a.birthYear && b!.birthMonth > a.birthMonth)
          ? 1
          : 0;
    }
  }
  return {
    ...plan,
    spouses: plan.spouses.map((s, i) =>
      i === last ? { ...s, lifeExpectancyTarget: s.lifeExpectancyTarget + years } : s,
    ),
  } as PlanInputs;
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
  id: StressTestId,
  plan: PlanInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  returnsFor?: (base: ClassReturns, yearIndex: number) => ClassReturns,
): StressTestOutcome {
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

/**
 * The plan as entered and the three stress tests (WI1, WI11):
 * stagflation, lower returns with higher inflation; bad timing, a market
 * fall at retirement with a longer life; lifestyle creep, higher spending
 * with a longer life.
 */
export function runStressTests(
  plan: PlanInputs,
  configFor: ConfigFor,
  jurisdiction: Jurisdiction,
  /** The tax year of the bundled inflation value, for the override. */
  inflationYear: number,
): StressTestOutcome[] {
  const cfg = configFor(plan);
  const size = stressSizes(cfg);
  const decline = declineYearIndex(plan);
  const longer = longerLife(plan, size.extraYears);
  const shock = withInflation(plan, size.inflation, inflationYear);
  const early = earlyDeath(plan, size.earlyDeathAge);
  const died =
    early && 'run' in early
      ? ({
          ...plan,
          spouses: plan.spouses.map((s, i) =>
            i === early.run ? { ...s, lifeExpectancyTarget: size.earlyDeathAge } : s,
          ),
        } as PlanInputs)
      : undefined;
  return [
    outcome('plan', plan, cfg, jurisdiction),
    outcome('stagflation', shock, configFor(shock), jurisdiction, (b) =>
      shifted(b, -size.lowerReturn),
    ),
    outcome('bad_timing', longer, cfg, jurisdiction, (b, i) =>
      i === decline ? flat(-size.marketFall) : b,
    ),
    outcome(
      'lifestyle_creep',
      scaleRetirementSpending(longer, 1 + size.spendingIncrease),
      cfg,
      jurisdiction,
    ),
    ...(died ? [outcome('early_death', died, cfg, jurisdiction)] : []),
  ];
}
