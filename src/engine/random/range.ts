// The range of outcomes (Stage R; design: Range of outcomes, R1 to R10): the
// user's plan run many times with random yearly returns and random death
// ages, summed up as the chance spending is covered to the end and
// percentiles of savings and the legacy, in today's dollars.
import type { Config } from '../config/load';
import type { Jurisdiction } from '../jurisdiction/types';
import type { ClassReturns } from '../invest/returns';
import { runPath } from '../project/runPath';
import { estateFactor } from '../results/compare';
import { variants } from '../simulate/variants';
import type { PlanInputs, RangeResult, RangeYear } from '../types';
import { makeDeflator, normalizeInputs } from '../units';
import { drawDeathAge, mortality } from './lifespans';
import { drawReturns, returnModel } from './returns';
import { makeRng, runSeed, type Rng } from './rng';

/** The percentiles shown (R7). */
const P10 = 0.1;
const P25 = 0.25;
const MEDIAN = 0.5;
const P75 = 0.75;
const P90 = 0.9;

interface RunOutcome {
  covered: boolean;
  firstShortfallYear?: number;
  legacyToday: number;
  /** Total savings at each year's end, in today's dollars, by calendar year. */
  savings: Map<number, number>;
}

/** The nearest-rank percentile of sorted values (p from 0 to 1). */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.max(1, Math.ceil(p * sorted.length));
  return sorted[Math.min(sorted.length, rank) - 1]!;
}

/** One random run: draw the death ages, then each year's returns as the year is solved. */
export function randomRun(
  plan: PlanInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  seed: number,
): RunOutcome {
  const rng = makeRng(seed);
  const q = mortality(cfg);
  // R4: the drawn death age replaces the entered one for this run.
  const spouses = plan.spouses.map((sp) => ({
    ...sp,
    lifeExpectancyTarget: drawDeathAge(q, rng, sp.sexAtBirth, sp.birthYear, plan.planStartYear),
  }));
  return runWith({ ...plan, spouses } as PlanInputs, cfg, jurisdiction, rng);
}

/**
 * Runs `plan` as given (its death ages already set), with each year's returns
 * drawn from `rng`, or the fixed returns without one (a check: R8).
 */
export function runWith(
  plan: PlanInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  rng: Rng | undefined,
): RunOutcome {
  const inputs = normalizeInputs(plan, cfg);
  const deflator = makeDeflator(cfg);
  const model = returnModel(cfg, inputs.investing);
  const drawn: ClassReturns[] = [];
  const returnsFor = (yearIndex: number): ClassReturns => {
    while (drawn.length <= yearIndex) drawn.push(drawReturns(model, rng!));
    return drawn[yearIndex]!;
  };
  const savings = new Map<number, number>();
  let lastIndex = 0;
  const { summary } = runPath(inputs, cfg, jurisdiction, variants(inputs).user, 'summary', {
    ...(rng && { returnsFor }),
    onRow: (row, yearIndex) => {
      const total = Object.values(row.balancesEndNom).reduce((s, v) => s + v, 0);
      // Year-end balances are in the next year's dollars (AR2-R1).
      savings.set(row.year, total / deflator(yearIndex + 1));
      lastIndex = yearIndex;
    },
  });
  return {
    covered: summary.spendingCovered,
    ...(summary.firstShortfallYear !== undefined && {
      firstShortfallYear: summary.firstShortfallYear,
    }),
    legacyToday: summary.afterTaxLegacyNom / estateFactor(deflator, lastIndex),
    savings,
  };
}

/** Sums up runs into the range (R6, R7). */
export function summarize(outcomes: RunOutcome[]): RangeResult {
  const covered = outcomes.filter((o) => o.covered).length;
  const years = [...new Set(outcomes.flatMap((o) => [...o.savings.keys()]))].sort((a, b) => a - b);
  const savingsByYear: RangeYear[] = years.map((year) => {
    const v = outcomes
      .flatMap((o) => (o.savings.has(year) ? [o.savings.get(year)!] : []))
      .sort((a, b) => a - b);
    return {
      year,
      runs: v.length,
      p10: percentile(v, P10),
      p25: percentile(v, P25),
      p50: percentile(v, MEDIAN),
      p75: percentile(v, P75),
      p90: percentile(v, P90),
    };
  });
  const legacy = outcomes.map((o) => o.legacyToday).sort((a, b) => a - b);
  const short = outcomes
    .flatMap((o) => (o.firstShortfallYear === undefined ? [] : [o.firstShortfallYear]))
    .sort((a, b) => a - b);
  return {
    runs: outcomes.length,
    covered,
    successPct: outcomes.length === 0 ? 0 : (100 * covered) / outcomes.length,
    savingsByYear,
    legacy: {
      p10: percentile(legacy, P10),
      p50: percentile(legacy, MEDIAN),
      p90: percentile(legacy, P90),
    },
    ...(short.length > 0 && { typicalShortfallYear: percentile(short, MEDIAN) }),
  };
}

/** The whole range: `runs` random runs from `seed` (R5). */
export function runRange(
  plan: PlanInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  runs: number,
  seed: number,
): RangeResult {
  const outcomes: RunOutcome[] = [];
  for (let k = 0; k < runs; k++)
    outcomes.push(randomRun(plan, cfg, jurisdiction, runSeed(seed, k)));
  return summarize(outcomes);
}
