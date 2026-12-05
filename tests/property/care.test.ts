// Long-term care (Stage C, C7): in every year, the need is the usual need of the
// same plan without care, kept at the C2 share, plus the care costs, which are
// claimed on exactly one living return; and medical expenses never raise a
// return's tax.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { runPlan } from '../../src/engine/index';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { personalTax } from '../../src/engine/tax/personalTax';
import type { CareInput, PlanInputs, TaxableIncome } from '../../src/engine/types';
import { context } from '../unit/taxContext';
import { randomPlan } from './helpers/randomPlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const run = (p: PlanInputs) => runPlan(p, { revision: 1, appVersion: 'test', today: TODAY });

const care: fc.Arbitrary<CareInput> = fc.record({
  years: fc.integer({ min: 1, max: 15 }),
  monthlyToday: fc.integer({ min: 0, max: 12_000 }),
});

const TIMEOUT = 60_000;

describe('long-term care (C7)', { timeout: TIMEOUT }, () => {
  it('the need is the usual need at the C2 share plus the care costs', () => {
    fc.assert(
      fc.property(randomPlan, fc.option(care), fc.option(care), (p, c0, c1) => {
        const cares = [c0, c1];
        const spouses = p.spouses.map((s, i) =>
          cares[i] ? { ...s, care: cares[i]! } : s,
        ) as PlanInputs['spouses'];
        const before = run(p).plan.rows;
        const after = run({ ...p, spouses }).plan.rows;
        const death = p.spouses.map((s) => s.birthYear + s.lifeExpectancyTarget);
        after.forEach((row, k) => {
          const living = p.spouses.map((_, i) => i).filter((i) => row.year <= death[i]!);
          const inCare = (i: number) => cares[i] !== null && row.year > death[i]! - cares[i]!.years;
          const atHome = living.filter((i) => !inCare(i));
          const share =
            living.length > 0 && atHome.length === 0
              ? 0
              : living.length === 2 && atHome.length === 1
                ? p.estate.survivorPct / 100
                : 1;
          const usual = before[k]!.spendNeedNom;
          expect(row.spendNeedNom).toBeCloseTo(usual * share + row.careNom, 4);
          const claimed = row.spouse.map((s) => s.medicalExpensesNom).filter((m) => m > 0);
          if (row.careNom > 0) expect(claimed).toEqual([row.careNom]);
          else expect(claimed).toEqual([]);
        });
      }),
      { numRuns: 25 },
    );
  });

  it('medical expenses never raise a return’s tax', () => {
    const income: fc.Arbitrary<TaxableIncome> = fc.record({
      pensionEligible: fc.integer({ min: 0, max: 200_000 }),
      oas: fc.integer({ min: 0, max: 10_000 }),
      cpp: fc.integer({ min: 0, max: 20_000 }),
      otherOrdinary: fc.integer({ min: -20_000, max: 150_000 }),
      eligibleDividends: fc.constant(0),
      foreignDividends: fc.constant(0),
      capitalGains: fc.integer({ min: 0, max: 100_000 }),
    });
    fc.assert(
      fc.property(
        income,
        fc.integer({ min: 0, max: 150_000 }),
        fc.integer({ min: 60, max: 100 }),
        (inc, medical, age) => {
          const ctx = context();
          const without = personalTax(inc, age, ontario, ctx).total;
          const withIt = personalTax({ ...inc, medicalExpensesNom: medical }, age, ontario, ctx);
          expect(withIt.total).toBeLessThanOrEqual(without + 1e-9);
        },
      ),
      { numRuns: 200 },
    );
  });
});
