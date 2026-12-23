// Purchases that can't be paid (Stage PU, PU1 to PU6), worked out on the
// borrowing reference plan's household (read only): Pat and Robin, a home with a
// reverse mortgage and a cottage with a HELOC, sold in 2038; savings run out in
// the 2030s.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/engine/config/load';
import { planValue } from '../../src/engine/config/read';
import { runPlan, runStressTests } from '../../src/engine/index';
import type { OwnedAssetInput, PlanInputs, YearRow } from '../../src/engine/types';

const TODAY = new Date('2026-06-01T00:00:00Z');
const base = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '..', 'fixtures', 'reference-plan-borrowing', 'inputs.json'),
    'utf8',
  ),
) as PlanInputs;
const inflation = planValue(loadConfig(), 'market.inflation');
const factor = (year: number) => (1 + inflation) ** (year - base.planStartYear);

const run = (extra: OwnedAssetInput[], change: Partial<PlanInputs> = {}) =>
  runPlan(
    { ...base, ...change, ownedAssets: [...(change.ownedAssets ?? base.ownedAssets), ...extra] },
    { revision: 1, appVersion: 'test', today: TODAY },
  );
const rowIn = (rows: YearRow[], year: number) => rows.find((r) => r.year === year)!;

/** A rental bought in `year`, with no closing costs. */
const rental = (
  year: number,
  price: number,
  more: Partial<OwnedAssetInput> = {},
): OwnedAssetInput => ({
  id: 'rental-1',
  kind: 'rental',
  name: 'Rental',
  owner: 1,
  owned: { purchaseYear: year, priceToday: price },
  growth: { mode: 'inflation' },
  buyingCostPct: 0,
  ...more,
});

/** The base plan's home, downsized in `year`. */
const downsizing = (year: number, toPriceToday: number): OwnedAssetInput[] =>
  base.ownedAssets.map((a) =>
    a.id === 'home-1' ? { ...a, downsize: { year, toPriceToday }, buyingCostPct: 0 } : a,
  );

const plain = run([]);

describe('a purchase savings can pay', () => {
  it('goes ahead, and nothing is left out', () => {
    const row = rowIn(run([rental(2028, 20_000)]).plan.rows, 2028);
    expect(row.ownedAssets['rental-1']!.purchaseNom).toBeCloseTo(20_000 * factor(2028), 6);
    expect(row.events.leftOutAssetIds).toEqual([]);
    expect(row.events.unaffordableNom).toBe(0);
    expect(row.events.helocDrawnNom).toBe(0);
  });
});

describe('a purchase a HELOC helps pay (PU2)', () => {
  const r = run([rental(2036, 20_000)]);
  const row = rowIn(r.plan.rows, 2036);

  it('draws the HELOC’s event part, never the reverse mortgage', () => {
    expect(row.events.leftOutAssetIds).toEqual([]);
    expect(row.ownedAssets['rental-1']!.endNom).toBeGreaterThan(0);
    expect(row.events.helocDrawnNom).toBeGreaterThan(0);
    expect(row.ownedAssets['cottage-1']!.eventDrawnNom).toBeCloseTo(row.events.helocDrawnNom, 6);
    expect(row.ownedAssets['home-1']!.eventDrawnNom).toBe(0);
    // A purchase is not a Future plans cost.
    expect(row.events.costsPaidNom).toBe(0);
    expect(row.purchaseShortfallNom).toBe(0);
  });

  it('counts a later year that borrows its interest as short (EV8)', () => {
    expect(rowIn(r.plan.rows, 2037).events.interestBorrowedNom).toBeGreaterThan(0);
    expect(r.goals.spending.shortYears).toContain(2037);
  });

  it('lets the rental’s owner deduct the interest (EV7)', () => {
    // The same loan for a cottage is not deductible.
    const asOther = run([rental(2036, 20_000, { id: 'cottage-2', kind: 'cottage' })]);
    const taxable = (x: typeof r) => rowIn(x.plan.rows, 2037).spouse[1].taxableIncomeNom;
    expect(taxable(r)).toBeLessThan(taxable(asOther));
  });

  it('never borrows on the property being bought', () => {
    const own = rental(2036, 900_000, {
      borrowing: { kind: 'heloc', rate: 0.06, limitPct: 0.65 },
    });
    const bought = rowIn(run([own]).plan.rows, 2036);
    expect(bought.events.leftOutAssetIds).toEqual(['rental-1']);
  });
});

describe('a purchase that can’t be paid (PU1)', () => {
  const dear = rental(2030, 5_000_000, {
    rent: { monthlyToday: 9_000 },
    costs: { propertyTaxYearToday: 30_000 },
    sale: { year: 2040 },
  });
  const r = run([dear]);

  it('is left out, its year short, with what was missing', () => {
    const row = rowIn(r.plan.rows, 2030);
    expect(row.events.leftOutAssetIds).toEqual(['rental-1']);
    expect(row.events.leftOutIds).toEqual([]);
    expect(row.events.unaffordableNom).toBeGreaterThan(1_000_000);
    expect(row.events.leftOutNom['rental-1']).toBe(row.events.unaffordableNom);
    expect(row.purchaseShortfallNom).toBe(0);
    expect(r.goals.spending.shortYears).toContain(2030);
    expect(r.plan.summary.spendingCovered).toBe(false);
  });

  it('leaves every other figure as if it had never been planned: no rent, cost, sale or debt', () => {
    for (const row of r.plan.rows) {
      const same = rowIn(plain.plan.rows, row.year);
      const a = row.ownedAssets['rental-1']!;
      expect(a.endNom + a.rentNom + a.costsNom + a.saleNom + a.purchaseNom).toBe(0);
      expect(row.balancesEndNom).toEqual(same.balancesEndNom);
      expect(row.estate).toEqual(same.estate);
    }
    expect(r.estate.purchaseDebtToday).toBe(0);
  });

  it('gives a renovation planned on it no effect', () => {
    const later = run([dear], {
      futureEvents: [
        {
          id: 'ev-1',
          kind: 'renovation',
          assetId: 'rental-1',
          when: { year: 2032 },
          costToday: 10_000,
          addsToValueToday: 0,
        },
      ],
    });
    expect(rowIn(later.plan.rows, 2032).events.noYearIds).toEqual(['ev-1']);
    expect(rowIn(later.plan.rows, 2032).events.costsPaidNom).toBe(0);
  });
});

describe('a downsize (PU3)', () => {
  it('goes ahead when the sale pays for the new home', () => {
    const row = rowIn(run([], { ownedAssets: downsizing(2030, 200_000) }).plan.rows, 2030);
    expect(row.ownedAssets['home-1']!.saleNom).toBeGreaterThan(0);
    expect(row.events.leftOutAssetIds).toEqual([]);
  });

  it('is left out whole when it can’t be paid: the home stays, unchanged', () => {
    const r = run([], { ownedAssets: downsizing(2030, 9_000_000) });
    const row = rowIn(r.plan.rows, 2030);
    expect(row.events.leftOutAssetIds).toEqual(['home-1']);
    expect(r.goals.spending.shortYears).toContain(2030);
    for (const x of r.plan.rows) {
      expect(x.ownedAssets['home-1']).toEqual(rowIn(plain.plan.rows, x.year).ownedAssets['home-1']);
    }
  });

  it('has no effect on a home whose own purchase was left out', () => {
    const home = { ...rental(2030, 5_000_000), id: 'home-2', kind: 'home' as const };
    const others = base.ownedAssets.filter((a) => a.id !== 'home-1');
    const r = run([{ ...home, downsize: { year: 2034, toPriceToday: 1_000 } }], {
      ownedAssets: others,
    });
    expect(rowIn(r.plan.rows, 2030).events.leftOutAssetIds).toEqual(['home-2']);
    expect(rowIn(r.plan.rows, 2034).ownedAssets['home-2']!.purchaseNom).toBe(0);
    expect(rowIn(r.plan.rows, 2034).events.leftOutAssetIds).toEqual([]);
  });
});

describe('several costs in one year (PU5, PU6)', () => {
  it('sells the home even when another home bought that year is left out', () => {
    const selling = base.ownedAssets.map((a) =>
      a.id === 'home-1' ? { ...a, sale: { year: 2030 } } : a,
    );
    const dearer = { ...rental(2030, 9_000_000), id: 'home-2', kind: 'home' as const };
    const row = rowIn(run([dearer], { ownedAssets: selling }).plan.rows, 2030);
    expect(row.ownedAssets['home-1']!.saleNom).toBeGreaterThan(0);
    expect(row.events.leftOutAssetIds).toEqual(['home-2']);
    expect(row.ownedAssets['home-2']!.endNom).toBe(0);
  });

  it('judges purchases before other costs, and a downsize before other purchases', () => {
    // The rental can be paid only with the downsize's money, though it is listed first.
    const owned = [rental(2036, 150_000), ...downsizing(2036, 50_000)];
    expect(rowIn(run([rental(2036, 150_000)]).plan.rows, 2036).events.leftOutAssetIds).toEqual([
      'rental-1',
    ]);
    const row = rowIn(
      run([], {
        ownedAssets: owned,
        futureEvents: [
          {
            id: 'ev-1',
            kind: 'extra_cost',
            name: 'Boat',
            when: { year: 2036 },
            amountToday: 5_000_000,
          },
        ],
      }).plan.rows,
      2036,
    );
    expect(row.events.leftOutAssetIds).toEqual([]);
    expect(row.events.leftOutIds).toEqual(['ev-1']);
    expect(row.ownedAssets['rental-1']!.endNom).toBeGreaterThan(0);
  });
});

it('each stress test judges for itself', () => {
  // The dearest rental the plan itself can still pay for, to the nearest $1,000.
  const leftOut = (price: number) =>
    rowIn(run([rental(2028, price)]).plan.rows, 2028).events.leftOutAssetIds.length > 0;
  let low = 20_000;
  let high = 2_000_000;
  while (high - low > 1_000) {
    const mid = (low + high) / 2;
    if (leftOut(mid)) high = mid;
    else low = mid;
  }
  expect(leftOut(low)).toBe(false);
  // Higher inflation raises its price, and lower returns leave less to pay it with.
  const plan = { ...base, ownedAssets: [...base.ownedAssets, rental(2028, low)] };
  const test = runStressTests(plan).find((t) => t.id === 'stagflation')!;
  expect(test.covered).toBe(false);
  expect(test.firstShortfallYear).toBe(2028);
}, 60_000);
