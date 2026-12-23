// Random household tests: random made-up households, from a 90-year-old couple
// with nothing saved to a working couple with millions and six assets, through
// the whole path the app takes: the schema, the engine, the screens' rows and
// the audit workbook. Each run checks what must hold for any plan.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import { COVERED_TOLERANCE } from '../../src/engine/project/runPath';
import type { PlanInputs, Result } from '../../src/engine/types';
import { planValue } from '../../src/engine/config/read';
import { readyToRun } from '../../src/state/readiness';
import type { PlanDraft } from '../../src/state/draft';
import { drawdownRows, incomeRows, moneyIn, moneyOut } from '../../src/ui/charts/data';
import { auditSource } from '../../src/ui/export/auditFile';
import { auditSheets, SHEETS } from '../../src/ui/export/auditWorkbook';
import { writeXlsx, type Cell } from '../../src/ui/export/xlsx';
import { randomPlan } from './helpers/randomPlan';

const cfg = loadConfig();
const TODAY = new Date('2026-06-01T00:00:00Z');
const RUNS = Number(process.env.RANDOM_HOUSEHOLD_RUNS ?? 40);
/** A cent, for sums of many rounded-free floats. */
const CENT = 0.01;

function ready(plan: PlanInputs): PlanInputs {
  const r = readyToRun(plan as unknown as PlanDraft, cfg);
  if (!r.ready) {
    throw new Error(`the generated plan is not ready: ${JSON.stringify(r.missing)}`);
  }
  return r.inputs;
}

/** Every number anywhere in `v` is finite. */
function nonFinite(v: unknown, path = ''): string[] {
  if (typeof v === 'number') return Number.isFinite(v) ? [] : [path];
  if (Array.isArray(v)) return v.flatMap((x, i) => nonFinite(x, `${path}[${i}]`));
  if (v && typeof v === 'object') {
    return Object.entries(v).flatMap(([k, x]) => nonFinite(x, `${path}.${k}`));
  }
  return [];
}

const num = (c: Cell): number => {
  if (typeof c === 'number') return c;
  if (c && typeof c === 'object' && typeof c.v === 'number') return c.v;
  return NaN;
};

function run(plan: PlanInputs): { inputs: PlanInputs; result: Result } {
  const inputs = ready(plan);
  return { inputs, result: runPlan(inputs, { revision: 1, appVersion: 'test', today: TODAY }) };
}

// Each plan takes up to about 100 ms to run with all three strategies.
const TIMEOUT = 30_000 + RUNS * 300;

describe('random households (random household tests)', { timeout: TIMEOUT }, () => {
  it('every generated plan passes the schema and readiness', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        ready(plan);
      }),
      { numRuns: RUNS * 5 },
    );
  });

  it('runs without error and every number in the result is finite', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { result } = run(plan);
        expect(nonFinite(result)).toEqual([]);
      }),
      { numRuns: RUNS },
    );
  });

  it('balances every year of every strategy: money in = uses − shortfall', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { result } = run(plan);
        for (const s of result.strategies) {
          for (const c of s.rows) {
            const inNom =
              Object.values(c.incomeBySourceNom).reduce((a, v) => a + v, 0) +
              c.propertyLoanNom +
              c.eventHelocNom;
            const uses =
              c.taxNom +
              c.spendNeedNom +
              c.assetCostsNom +
              c.purchasesNom +
              c.contributionsNom +
              c.savedToTfsaNom +
              c.savedToNonregNom;
            const gap = Math.abs(inNom - (uses - c.shortfallNom));
            expect(gap, `${s.strategyId} ${c.year}`).toBeLessThan(CENT * Math.max(1, uses / 1e6));
            expect(c.shortfallNom, `${s.strategyId} ${c.year} shortfall`).toBeGreaterThanOrEqual(
              -CENT,
            );
            for (const [k, v] of Object.entries(c.incomeBySourceNom)) {
              expect(v, `${s.strategyId} ${c.year} ${k}`).toBeGreaterThanOrEqual(-CENT);
            }
          }
        }
      }),
      { numRuns: RUNS },
    );
  });

  it('never lets an account go below zero, and draws come from what is there', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { result } = run(plan);
        for (const r of result.plan.rows) {
          for (const [id, a] of Object.entries(r.accounts)) {
            expect(a.startNom, `${r.year} ${id} start`).toBeGreaterThanOrEqual(-CENT);
            expect(a.endNom, `${r.year} ${id} end`).toBeGreaterThanOrEqual(-CENT);
            expect(a.drawsNom, `${r.year} ${id} draws`).toBeGreaterThanOrEqual(-CENT);
          }
        }
      }),
      { numRuns: RUNS },
    );
  });

  it('agrees with itself: the headline goal, the short years and the chart rows', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { inputs, result } = run(plan);
        const g = result.goals.spending;
        const chosen = result.strategies.find(
          (s) => s.strategyId === inputs.withdrawal.strategyId,
        )!;
        const short = chosen.rows
          // Living costs not covered, or a purchase or future cost left out (isShortYear, PU1).
          .filter(
            (r) =>
              Math.max(r.shortfallNom, r.leftOutNom, r.eventInterestBorrowedNom) >
              COVERED_TOLERANCE,
          )
          .map((r) => r.year);
        expect(g.shortYears).toEqual(short);
        expect(g.met).toBe(short.length === 0);
        expect(g.firstShortfallYear).toBe(short[0]);
        expect(g.yearsCovered + g.shortYears.length).toBe(g.yearsTotal);
        expect(g.totalShortfallToday).toBeGreaterThanOrEqual(0);
        if (g.met) expect(g.totalShortfallToday).toBeLessThan(CENT * result.plan.rows.length);
        // The plan's rows are the chosen strategy's rows.
        expect(result.plan.rows.map((r) => r.year)).toEqual(chosen.rows.map((r) => r.year));
        // The plan runs from the start year to the second death, one row a year.
        const years = result.plan.rows.map((r) => r.year);
        expect(years[0]).toBe(inputs.planStartYear);
        years.forEach((y, i) => expect(y).toBe(inputs.planStartYear + i));
        const legacy = result.goals.legacy;
        if (inputs.estate.legacyGoalToday === 0) expect(legacy.status).toBe('no_goal');
        else
          expect(legacy.status).toBe(
            legacy.afterTaxLegacyToday >= inputs.estate.legacyGoalToday ? 'met' : 'missed',
          );
      }),
      { numRuns: RUNS },
    );
  });

  it('shows on screen rows that balance: in + not covered = out, in today’s dollars', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { inputs, result } = run(plan);
        const inflation = planValue(cfg, 'market.inflation');
        const toToday = (n: number, y: number) => n / (1 + inflation) ** (y - inputs.planStartYear);
        for (const s of result.strategies) {
          for (const r of incomeRows(s.rows, toToday)) {
            const scale = Math.max(1, moneyOut(r) / 1e6);
            expect(Math.abs(moneyIn(r) + r.shortfall - moneyOut(r))).toBeLessThan(CENT * scale);
          }
        }
        for (const d of drawdownRows(result.plan.rows, toToday)) {
          for (const g of Object.values(d.groups)) {
            expect(g.start).toBeGreaterThanOrEqual(-CENT);
            expect(g.end).toBeGreaterThanOrEqual(-CENT);
          }
        }
      }),
      { numRuns: RUNS },
    );
  });

  it('builds an audit workbook whose years balance and whose accounts roll forward', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const { inputs, result } = run(plan);
        const src = auditSource(inputs, result, ['Alex', 'Sam'], {
          appVersion: 'test',
          now: TODAY,
        });
        const sheets = auditSheets(src);
        expect(sheets.map((s) => s.name)).toEqual(expect.arrayContaining(Object.values(SHEETS)));
        const years = sheets.find((s) => s.name === SHEETS.years)!;
        const head = years.rows[0]!.map((c) => (c && typeof c === 'object' ? c.v : c));
        const [i, s, o, need, again] = [
          'Total in',
          'Not covered (shortfall)',
          'Total out',
          'Spending need',
          'Spending need, worked out here',
        ].map((n) => head.indexOf(n));
        for (const row of years.rows.slice(1, 1 + result.plan.rows.length)) {
          const scale = Math.max(1, num(row[o!]!) / 1e6);
          expect(Math.abs(num(row[i!]!) + num(row[s!]!) - num(row[o!]!))).toBeLessThan(
            CENT * scale,
          );
          expect(Math.abs(num(row[need!]!) - num(row[again!]!))).toBeLessThan(CENT * scale);
        }
        const acc = sheets.find((x) => x.name === SHEETS.accounts)!;
        const ah = acc.rows[0]!.map((c) => (c && typeof c === 'object' ? c.v : c));
        const [end, rolled] = ['December 31 balance (engine)', 'Balance worked out here'].map((n) =>
          ah.indexOf(n),
        );
        for (const row of acc.rows.slice(1)) {
          const scale = Math.max(1, Math.abs(num(row[end!]!)) / 1e6);
          expect(Math.abs(num(row[end!]!) - num(row[rolled!]!))).toBeLessThan(CENT * scale);
        }
        const bytes = writeXlsx(sheets);
        expect(bytes.byteLength).toBeGreaterThan(1000);
      }),
      { numRuns: Math.max(5, Math.round(RUNS / 2)) },
    );
  });

  it('gives the same result for the same plan, and after an export round trip', () => {
    fc.assert(
      fc.property(randomPlan, (plan) => {
        const a = run(plan).result;
        const b = run(JSON.parse(JSON.stringify(plan)) as PlanInputs).result;
        expect(b).toEqual(a);
      }),
      { numRuns: Math.max(5, Math.round(RUNS / 4)) },
    );
  });
});
