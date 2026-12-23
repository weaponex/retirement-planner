// Stage HC (HCR-4): whatever the years and growth, a home rented out and then sold is taxed on
// exactly its growth since the move, never tax-free, and every year passes the engine's checks.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { runPlan } from '../../src/engine/index';
import type { PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { samplePlan } from '../../src/state/samplePlan';

const TODAY = new Date('2026-06-01T00:00:00Z');
const cfg = loadConfig();
const draft = samplePlan(cfg, TODAY);

describe('a home rented out, then sold', () => {
  it('is taxed on its growth since the move', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2027, max: 2040 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 0, max: 8 }),
        fc.integer({ min: 0, max: 5_000 }),
        fc.boolean(),
        (move, years, costPct, rent, paysRent) => {
          const home = {
            ...draft.ownedAssets[0]!,
            rentOut: { when: { year: move }, rentMonthlyToday: rent },
            sale: { year: move + years },
            sellingCostPct: costPct / 100,
            housingAfter: paysRent ? { rentMonthlyToday: 1_500 } : { none: true },
          };
          const r = readyToRun(
            { ...draft, futureEvents: [], ownedAssets: [home] } as unknown as PlanDraft,
            cfg,
          );
          if (!r.ready) throw new Error(r.missing.map((m) => m.message).join('; '));
          // The engine's own checks throw or are reported on a failure.
          const out = runPlan(r.inputs, { revision: 1, appVersion: 'test', today: TODAY });
          const at = (y: number) => out.plan.rows.find((x) => x.year === y)!.ownedAssets['home-1']!;
          const sold = at(move + years);
          expect(at(move).gainNom).toBe(0);
          expect(sold.gainNom).toBeCloseTo(
            sold.saleNom * (1 - costPct / 100) - at(move).startNom,
            3,
          );
          for (const x of out.plan.rows) {
            expect(x.housingRentNom > 0).toBe(paysRent && x.year >= move);
          }
        },
      ),
      { numRuns: 25 },
    );
  }, 30_000);
});
