// The range of outcomes (Stage R; design: Range of outcomes, R8): the seeded
// draws, the correlated returns, the mortality tables against FP Canada's
// published ages, a run without random draws against the main plan, and the
// summary by hand.
import { describe, expect, it } from 'vitest';
import { ASSET_CLASSES, type AssetClass } from '../../src/engine/config/keys';
import type { Config } from '../../src/engine/config/load';
import { planObject, planValue } from '../../src/engine/config/read';
import { runPlan, runRange } from '../../src/engine/index';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { drawDeathAge, mortality, survivalAge, type Sex } from '../../src/engine/random/lifespans';
import { percentile, runWith, summarize } from '../../src/engine/random/range';
import { cholesky, drawReturns, returnModel } from '../../src/engine/random/returns';
import { makeRng, runSeed } from '../../src/engine/random/rng';
import { makeDeflator } from '../../src/engine/units';
import { couplePlan, planConfig } from './helpers/couplePlan';

const cfg = planConfig();
const TODAY = new Date('2026-06-01T00:00:00Z');
const corr = planObject<Record<AssetClass, Record<AssetClass, number>>>(
  cfg,
  'planning.random.correlation',
);
const vol = planObject<Record<AssetClass, number>>(cfg, 'planning.random.volatility');

describe('the seeded generator', () => {
  it('gives the same sequence for the same seed, and different runs differ', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    const xs = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(xs);
    expect(runSeed(42, 0)).not.toBe(runSeed(42, 1));
  });

  it('draws standard normals', () => {
    const rng = makeRng(7);
    const n = 40_000;
    const z = Array.from({ length: n }, () => rng.normal());
    const mean = z.reduce((s, x) => s + x, 0) / n;
    const sd = Math.sqrt(z.reduce((s, x) => s + (x - mean) ** 2, 0) / n);
    expect(Math.abs(mean)).toBeLessThan(0.02);
    expect(Math.abs(sd - 1)).toBeLessThan(0.02);
  });
});

describe('the correlation table (R9)', () => {
  it('is complete, symmetric, 1 on the diagonal and positive definite', () => {
    for (const a of ASSET_CLASSES) {
      expect(corr[a][a]).toBe(1);
      for (const b of ASSET_CLASSES) expect(corr[a][b]).toBe(corr[b][a]);
    }
    const m = ASSET_CLASSES.map((a) => ASSET_CLASSES.map((b) => corr[a][b]));
    const l = cholesky(m);
    m.forEach((row, i) =>
      row.forEach((v, j) => {
        const back = l[i]!.reduce((s, x, k) => s + x * l[j]![k]!, 0);
        expect(back).toBeCloseTo(v, 12);
      }),
    );
  });
});

describe('the random returns (R10)', () => {
  const investing = couplePlan().investing;
  const model = returnModel(cfg, investing);
  const rng = makeRng(11);
  const n = 30_000;
  const draws = Array.from({ length: n }, () => drawReturns(model, rng));
  const logs = (c: AssetClass) => draws.map((d) => Math.log(1 + d[c].total + model.fee));

  it('compound to the main plan’s return for each class', () => {
    for (const c of ASSET_CLASSES) {
      const mean = logs(c).reduce((s, x) => s + x, 0) / n;
      const g = planValue(cfg, `market.${c}.geometric_return`);
      expect(Math.abs(Math.exp(mean) - 1 - g)).toBeLessThan(0.004);
    }
  });

  it('have the table’s volatility and correlations', () => {
    const stats = ASSET_CLASSES.map((c) => {
      const xs = draws.map((d) => d[c].total);
      const m = xs.reduce((s, x) => s + x, 0) / n;
      const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / n);
      return { xs, m, sd };
    });
    ASSET_CLASSES.forEach((c, i) => {
      expect(Math.abs(stats[i]!.sd - vol[c]) / vol[c]).toBeLessThan(0.05);
      ASSET_CLASSES.forEach((d, j) => {
        if (j <= i) return;
        const a = stats[i]!;
        const b = stats[j]!;
        const cov = a.xs.reduce((s, x, k) => s + (x - a.m) * (b.xs[k]! - b.m), 0) / n;
        expect(Math.abs(cov / (a.sd * b.sd) - corr[c][d])).toBeLessThan(0.03);
      });
    });
  });
});

describe('the mortality tables (R3)', () => {
  const q = mortality(cfg);
  it.each([
    ['M', 'male'],
    ['F', 'female'],
  ] as [Sex, string][])('reproduce FP Canada’s 25%% ages within a year (%s)', (sex, key) => {
    const table = planObject<Record<string, number>>(cfg, `planning.life_expectancy.${key}`);
    for (const [age, expected] of Object.entries(table)) {
      expect(Math.abs(survivalAge(q, sex, Number(age), 2026, 0.25) - expected)).toBeLessThanOrEqual(
        1,
      );
    }
  });

  it('draws death ages with the table’s odds', () => {
    const rng = makeRng(3);
    const n = 8_000;
    const ages = Array.from({ length: n }, () => drawDeathAge(q, rng, 'M', 1961, 2026));
    const at = survivalAge(q, 'M', 65, 2026, 0.25);
    const past = ages.filter((a) => a > at).length / n;
    // About a quarter are still alive after the 25% age (the age itself has q of the rest).
    expect(past).toBeGreaterThan(0.17);
    expect(past).toBeLessThan(0.27);
    expect(Math.min(...ages)).toBeGreaterThanOrEqual(65);
  });
});

describe('a run (R8)', () => {
  const plan = couplePlan();

  it('without random draws gives the main plan', () => {
    const main = runPlan(plan, { revision: 1, appVersion: 't', today: TODAY });
    const run = runWith(plan, cfg, ontario, undefined);
    const deflator = makeDeflator(cfg);
    expect(run.covered).toBe(main.plan.summary.spendingCovered);
    main.plan.rows.forEach((r, i) => {
      const total = Object.values(r.balancesEndNom).reduce((s, v) => s + v, 0);
      // Year-end balances, in the next year's dollars (AR2-R1).
      expect(run.savings.get(r.year)).toBeCloseTo(total / deflator(i + 1), 6);
    });
    expect(run.legacyToday).toBeCloseTo(main.goals.legacy.afterTaxLegacyToday, 4);
  });

  it('with no volatility gives exactly the run without draws', () => {
    const key = 'planning.random.volatility';
    const entry = cfg.entries.get(key)!;
    const zero = Object.fromEntries(ASSET_CLASSES.map((c) => [c, 0]));
    const still: Config = {
      ...cfg,
      entries: new Map(cfg.entries).set(key, { ...entry, value: zero }),
    };
    const drawn = runWith(plan, still, ontario, makeRng(5));
    const fixed = runWith(plan, cfg, ontario, undefined);
    expect([...drawn.savings.values()]).toEqual(
      [...fixed.savings.values()].map((x) => expect.closeTo(x, 6)),
    );
    expect(drawn.legacyToday).toBeCloseTo(fixed.legacyToday, 6);
  });

  it('gives the same range for the same seed', () => {
    expect(runRange(plan, 4, 99)).toEqual(runRange(plan, 4, 99));
  });
});

describe('summarize (R6, R7)', () => {
  it('counts covered runs and takes nearest-rank percentiles of the runs alive each year', () => {
    const run = (
      covered: boolean,
      legacy: number,
      savings: [number, number][],
      short?: number,
    ) => ({
      covered,
      legacyToday: legacy,
      savings: new Map(savings),
      ...(short !== undefined && { firstShortfallYear: short }),
    });
    const r = summarize([
      run(true, 300, [
        [2026, 10],
        [2027, 20],
      ]),
      run(false, 100, [[2026, 30]], 2027),
      run(true, 200, [
        [2026, 20],
        [2027, 40],
      ]),
      run(
        false,
        0,
        [
          [2026, 40],
          [2027, 0],
        ],
        2030,
      ),
    ]);
    expect([r.runs, r.covered, r.successPct]).toEqual([4, 2, 50]);
    expect(r.savingsByYear[0]).toEqual({
      year: 2026,
      runs: 4,
      p10: 10,
      p25: 10,
      p50: 20,
      p75: 30,
      p90: 40,
    });
    expect(r.savingsByYear[1]).toMatchObject({ year: 2027, runs: 3, p10: 0, p50: 20, p90: 40 });
    expect(r.legacy).toEqual({ p10: 0, p50: 100, p90: 300 });
    expect(r.typicalShortfallYear).toBe(2027);
    expect(percentile([], 0.5)).toBe(0);
  });
});
