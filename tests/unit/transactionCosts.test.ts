// Selling and buying costs on owned assets (design A30): a share of the price
// the user enters. Selling costs come off the proceeds and the capital gain;
// buying costs are paid with the purchase and added to its original cost.
import { describe, expect, it } from 'vitest';
import { startOfYear } from '../../src/engine/assets/step';
import { initialState } from '../../src/engine/project/initialState';
import type { OwnedAssetInput, PlanInputs, PlanState, Variant } from '../../src/engine/types';
import type { PlanDraft } from '../../src/state/draft';
import { readyToRun } from '../../src/state/readiness';
import { couplePlan, homeAsset, normalized, planConfig, yearContext } from './helpers/couplePlan';

const variant: Variant = {
  id: 'v',
  strategyId: 'registered_last',
  presetId: 'bonds_sheltered_first',
};
const cfg = planConfig();

function yearOf(asset: OwnedAssetInput, year: number, valueNom?: number) {
  const inputs = normalized(couplePlan({ ownedAssets: [asset] }));
  const state0 = initialState(inputs, yearContext(0, cfg), variant);
  const state: PlanState = {
    ...state0,
    year,
    yearIndex: year - 2026,
    ownedAssets:
      valueNom === undefined ? state0.ownedAssets : [{ ...state0.ownedAssets[0]!, valueNom }],
  };
  const ctx = yearContext(year - 2026, cfg);
  return { ...startOfYear(state, inputs, ctx), f: ctx.deflator(year - 2026) };
}

/** A made-up cottage bought for $200k, worth $500k today, with a $100k mortgage. */
const cottage: OwnedAssetInput = {
  id: 'cottage-1',
  kind: 'cottage',
  name: 'Cottage',
  owner: 0,
  owned: 'now',
  valueToday: 500_000,
  originalCostPaidNom: 200_000,
  growth: { mode: 'inflation' },
  mortgage: { balanceNom: 100_000, rate: 0.05, paymentMonthlyNom: 1_000 },
  sale: { year: 2026 },
};

describe('selling and buying costs (A30)', () => {
  it('takes selling costs off the proceeds and the gain', () => {
    const plain = yearOf(cottage, 2026).amounts.perAsset['cottage-1']!;
    const r = yearOf({ ...cottage, sellingCostPct: 0.05 }, 2026).amounts.perAsset['cottage-1']!;
    expect(r.saleNom).toBe(plain.saleNom);
    expect(r.saleProceedsNom).toBeCloseTo(plain.saleProceedsNom - 0.05 * 500_000, 6);
    expect(r.gainNom).toBeCloseTo(500_000 * 0.95 - 200_000, 6);
  });

  it('applies selling costs to a home sale with no gain to reduce', () => {
    const home = { ...homeAsset(800_000), sale: { year: 2026 }, sellingCostPct: 0.04 };
    const r = yearOf(home, 2026).amounts.perAsset['home-1']!;
    expect(r.saleProceedsNom).toBeCloseTo(800_000 * 0.96, 6);
    expect(r.gainNom).toBe(0);
  });

  it('pays buying costs with a purchase and adds them to its original cost', () => {
    const bought: OwnedAssetInput = {
      ...cottage,
      owned: {
        purchaseYear: 2028,
        priceToday: 300_000,
        mortgage: { balanceToday: 100_000, rate: 0.05, paymentMonthlyToday: 1_000 },
      },
      buyingCostPct: 0.03,
    };
    delete bought.valueToday;
    delete bought.originalCostPaidNom;
    delete bought.mortgage;
    delete bought.sale;
    const { amounts, state, f } = yearOf(bought, 2028);
    const a = amounts.perAsset['cottage-1']!;
    expect(a.purchaseNom).toBeCloseTo(300_000 * f, 6);
    expect(a.purchaseCashNom).toBeCloseTo(300_000 * f * 1.03 - 100_000 * f, 6);
    expect(state.ownedAssets[0]!.valueNom).toBeCloseTo(300_000 * f, 6);
    expect(state.ownedAssets[0]!.costNom).toBeCloseTo(300_000 * f * 1.03, 6);
  });

  it('charges both on a downsize: selling the old home and buying the new one', () => {
    const home: OwnedAssetInput = {
      ...homeAsset(800_000),
      downsize: { year: 2030, toPriceToday: 500_000 },
      sellingCostPct: 0.05,
      buyingCostPct: 0.02,
    };
    const { amounts, f } = yearOf(home, 2030, 900_000);
    const a = amounts.perAsset['home-1']!;
    expect(a.saleProceedsNom).toBeCloseTo(900_000 * 0.95, 6);
    expect(a.purchaseCashNom).toBeCloseTo(500_000 * f * 1.02, 6);
  });

  it('treats an empty cost as none and refuses one on a vehicle', () => {
    const base = couplePlan();
    const withNull = {
      ...base,
      ownedAssets: [{ ...homeAsset(800_000), sale: { year: 2030 }, sellingCostPct: null }],
    } as unknown as PlanDraft;
    expect(readyToRun(withNull).ready).toBe(true);
    const vehicle = {
      ...base,
      ownedAssets: [
        {
          id: 'vehicle-1',
          kind: 'vehicle',
          name: 'Vehicle',
          owner: 'joint',
          owned: 'now',
          valueToday: 30_000,
          growth: { mode: 'fixed', rate: -0.15 },
          replacement: { priceToday: 40_000, everyYears: 10 },
          sellingCostPct: 0.05,
        },
      ],
    } as unknown as PlanInputs;
    const r = readyToRun(vehicle as unknown as PlanDraft);
    expect(r.ready).toBe(false);
  });
});
