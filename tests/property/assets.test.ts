// Property tests for owned assets (design: Assets verification, Stage A).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ontario } from '../../src/engine/jurisdiction/ontario';
import { runPath } from '../../src/engine/project/runPath';
import type { OwnedAssetInput, PlanInputs, Variant, YearRow } from '../../src/engine/types';
import { couplePlan, homeAsset, normalized, planConfig } from '../unit/helpers/couplePlan';

const variant: Variant = {
  id: 'v',
  strategyId: 'registered_last',
  presetId: 'bonds_sheltered_first',
};
const run = (plan: PlanInputs) => runPath(normalized(plan), planConfig(), ontario, variant, 'full');

/** A row without its asset and estate fields. */
function cashSide(r: YearRow) {
  const { ownedAssets: _a, estate: _e, ...rest } = r;
  void _a;
  void _e;
  return rest;
}

describe('owned assets', () => {
  it('an asset that is only held (no costs, rent, mortgage or events) changes only the estate', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 2_000_000 }),
        fc.constantFrom<OwnedAssetInput['growth']['mode']>('inflation', 'fixed'),
        (value, mode) => {
          const held: OwnedAssetInput = {
            ...homeAsset(value),
            id: 'other-1',
            kind: 'other',
            otherUse: 'personal',
            growth: mode === 'inflation' ? { mode } : { mode, rate: 0.01 },
          };
          const a = run(couplePlan());
          const b = run(couplePlan({ ownedAssets: [held] }));
          expect(b.rows.map(cashSide)).toEqual(a.rows.map(cashSide));
          expect(b.summary.afterTaxLegacyNom).toBeGreaterThanOrEqual(
            a.summary.afterTaxLegacyNom - 1,
          );
        },
      ),
      { numRuns: 4 },
    );
  });

  it('the home never adds a taxable gain, sold or held to the end', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100_000, max: 3_000_000 }),
        fc.integer({ min: 2027, max: 2050 }),
        (value, saleYear) => {
          const home = { ...homeAsset(value), sale: { year: saleYear } };
          const r = run(couplePlan({ ownedAssets: [home] }));
          for (const row of r.rows) expect(row.ownedAssets['home-1']!.gainNom).toBe(0);
          const kept = run(couplePlan({ ownedAssets: [homeAsset(value)] }));
          const plain = run(couplePlan());
          expect(kept.rows.at(-1)!.estate.deemedGainsNom).toBeCloseTo(
            plain.rows.at(-1)!.estate.deemedGainsNom,
            6,
          );
        },
      ),
      { numRuns: 4 },
    );
  });

  it('the solve converges in a sale year, whatever the sale (after-tax cash rises with W)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 3_000_000 }),
        fc.integer({ min: 0, max: 2_000_000 }),
        fc.integer({ min: 1_000, max: 15_000 }),
        (value, cost, monthly) => {
          const cottage: OwnedAssetInput = {
            id: 'cottage-1',
            kind: 'cottage',
            name: 'Cottage',
            owner: 1,
            owned: 'now',
            valueToday: value,
            originalCostPaidNom: cost,
            growth: { mode: 'inflation' },
            sale: { year: 2030 },
          };
          const plan = couplePlan({
            ownedAssets: [cottage],
            spending: { ...couplePlan().spending, monthlyTotalToday: monthly },
          });
          expect(() => run(plan)).not.toThrow();
        },
      ),
      { numRuns: 6 },
    );
  });

  it('swapping the spouses with their sole-owned assets leaves the totals unchanged', () => {
    // Distinct death years, so no same-year tie rule applies.
    const base = couplePlan({
      accounts: couplePlan().accounts.filter((a) => a.type !== 'lira'),
      ownedAssets: [
        {
          id: 'cottage-1',
          kind: 'cottage',
          name: 'Cottage',
          owner: 0,
          owned: 'now',
          valueToday: 400_000,
          originalCostPaidNom: 150_000,
          growth: { mode: 'inflation' },
          costs: { propertyTaxYearToday: 3_000 },
          sale: { year: 2035 },
        },
      ],
    });
    const flip = (o: 0 | 1): 0 | 1 => (o === 0 ? 1 : 0);
    const swapped: PlanInputs = {
      ...base,
      spouses: [base.spouses[1], base.spouses[0]],
      accounts: base.accounts.map((a) => ({
        ...a,
        owner: flip(a.owner),
        id: `${a.type}-${flip(a.owner)}-1`,
      })),
      ownedAssets: base.ownedAssets.map((a) => ({
        ...a,
        owner: a.owner === 'joint' ? 'joint' : flip(a.owner),
      })),
    };
    const a = run(base).summary;
    const b = run(swapped).summary;
    // Within 0.1%: the account order inside a year differs, so cents differ and compound.
    expect(Math.abs(b.lifetimeTaxNom - a.lifetimeTaxNom)).toBeLessThan(0.001 * a.lifetimeTaxNom);
    expect(Math.abs(b.afterTaxLegacyNom - a.afterTaxLegacyNom)).toBeLessThan(
      0.001 * a.afterTaxLegacyNom,
    );
  });
});
