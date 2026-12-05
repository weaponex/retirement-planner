// The range of outcomes (Stage R, R8) over random plans: it always runs, its
// counts and percentiles are in order, and fewer runs remain as the years go on.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { runRange } from '../../src/engine/index';
import { randomPlan } from './helpers/randomPlan';

const RUNS = 12;
const TIMEOUT = 120_000;

describe('the range of outcomes (R8)', { timeout: TIMEOUT }, () => {
  it('has ordered percentiles, a success count within the runs, and runs that only end', () => {
    fc.assert(
      fc.property(randomPlan, fc.integer({ min: 0, max: 2 ** 31 }), (p, seed) => {
        const r = runRange(p, RUNS, seed);
        expect(r.runs).toBe(RUNS);
        expect(r.covered).toBeGreaterThanOrEqual(0);
        expect(r.covered).toBeLessThanOrEqual(RUNS);
        expect(r.successPct).toBeCloseTo((100 * r.covered) / RUNS, 9);
        let before = RUNS;
        for (const y of r.savingsByYear) {
          expect(y.p10).toBeLessThanOrEqual(y.p25);
          expect(y.p25).toBeLessThanOrEqual(y.p50);
          expect(y.p50).toBeLessThanOrEqual(y.p75);
          expect(y.p75).toBeLessThanOrEqual(y.p90);
          expect(y.runs).toBeLessThanOrEqual(before);
          before = y.runs;
        }
        expect(r.savingsByYear[0]?.runs).toBe(RUNS);
        expect(r.legacy.p10).toBeLessThanOrEqual(r.legacy.p50);
        expect(r.legacy.p50).toBeLessThanOrEqual(r.legacy.p90);
        expect(r.typicalShortfallYear === undefined).toBe(r.covered === RUNS);
      }),
      { numRuns: 15 },
    );
  });
});
