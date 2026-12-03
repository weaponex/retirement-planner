// The asset module's yearly calls (design decision A1; Assets in the year).
// Only this folder changes `PlanState.ownedAssets`. The year solver calls
// `startOfYear` in `prepareYear` after the first-death transfers, `endOfYear`
// after the price returns, `yearRecord` for the row and, in the second death
// year, `atSecondDeath`.
import type {
  AssetAmounts,
  AssetYearAmounts,
  NormalizedInputs,
  NormalizedOwnedAsset,
  OwnedAssetState,
  OwnedAssetYear,
  Owner,
  PlanState,
  YearContext,
} from '../types';
import { KINDS } from './kinds';
import { yearSchedule } from './mortgage';
import { gainOnSale } from './tax';

const zeroAmounts = (): AssetAmounts => ({
  startNom: 0,
  purchaseNom: 0,
  saleNom: 0,
  rentNom: 0,
  costsNom: 0,
  otherExpensesNom: 0,
  replacementNom: 0,
  mortgageStartNom: 0,
  mortgageNewNom: 0,
  mortgagePaymentsNom: 0,
  mortgageInterestNom: 0,
  mortgagePayoffNom: 0,
  mortgageEndNom: 0,
  purchaseCashNom: 0,
  saleProceedsNom: 0,
  gainNom: 0,
  operatingIncomeNom: 0,
});

/** The plan-start state of each asset: held if owned now, else waiting for its purchase. */
export function initialAssets(inputs: NormalizedInputs): OwnedAssetState[] {
  return inputs.ownedAssets.map((a) => ({
    id: a.id,
    kind: a.kind,
    ownerShares: [...a.ownerShares] as [number, number],
    growthRate: a.growthRate,
    ...(a.otherUse !== undefined && { otherUse: a.otherUse }),
    held: a.valueNom !== undefined,
    valueNom: a.valueNom ?? 0,
    costNom: a.costNom ?? 0,
    mortgageBalanceNom: a.mortgage?.balanceNom ?? 0,
    rateMonthly: a.mortgage?.rateMonthly ?? 0,
    paymentMonthlyNom: a.mortgage?.paymentMonthlyNom ?? 0,
  }));
}

/** After the first death, the deceased's shares pass to the survivor at cost. */
function handOver(asset: OwnedAssetState, alive: [boolean, boolean]): OwnedAssetState {
  const [a0, a1] = alive;
  if (a0 === a1) return asset;
  const total = asset.ownerShares[0] + asset.ownerShares[1];
  return { ...asset, ownerShares: a0 ? [total, 0] : [0, total] };
}

export interface StartOfYear {
  state: PlanState;
  amounts: AssetYearAmounts;
}

/**
 * January 1: the handover, this year's events (sales before purchases, as
 * listed), then each held asset's rent, costs, other expenses, vehicle
 * replacement and mortgage schedule for the year, × this year's inflation
 * factor. A sale pays off its mortgage; a purchase starts its new mortgage.
 * A sale's selling costs come off its proceeds and its gain; a purchase's
 * closing costs are paid with it and added to its original cost (A30).
 */
export function startOfYear(
  state: PlanState,
  inputs: NormalizedInputs,
  ctx: YearContext,
): StartOfYear {
  const alive: [boolean, boolean] = [state.spouses[0].alive, state.spouses[1].alive];
  const byId = new Map<string, NormalizedOwnedAsset>(inputs.ownedAssets.map((a) => [a.id, a]));
  const perAsset: Record<string, AssetAmounts> = {};
  const assets = new Map<string, OwnedAssetState>();
  for (const a of state.ownedAssets) {
    const h = handOver(a, alive);
    assets.set(h.id, h);
    perAsset[h.id] = {
      ...zeroAmounts(),
      startNom: h.held ? h.valueNom : 0,
      mortgageStartNom: h.held ? h.mortgageBalanceNom : 0,
    };
  }

  const bySpouse: AssetYearAmounts['bySpouse'] = [
    { operatingIncomeNom: 0, gainsNom: 0 },
    { operatingIncomeNom: 0, gainsNom: 0 },
  ];
  const saleProceedsByOwner: [number, number] = [0, 0];
  const events = inputs.assetEvents.filter((e) => e.year === state.year);

  for (const e of events) {
    const a = assets.get(e.assetId);
    const amt = perAsset[e.assetId];
    if (!a || !amt) continue;
    if (e.kind === 'sale') {
      if (!a.held) continue;
      const sellingCost = a.valueNom * (e.costPct ?? 0);
      const proceeds = a.valueNom - a.mortgageBalanceNom - sellingCost;
      const gain = gainOnSale(a, a.valueNom - sellingCost);
      amt.saleNom += a.valueNom;
      amt.mortgagePayoffNom += a.mortgageBalanceNom;
      amt.saleProceedsNom += proceeds;
      amt.gainNom += gain;
      for (const o of [0, 1] as Owner[]) {
        bySpouse[o].gainsNom += a.ownerShares[o] * gain;
        saleProceedsByOwner[o] += a.ownerShares[o] * proceeds;
      }
      assets.set(a.id, {
        ...a,
        held: false,
        valueNom: 0,
        costNom: 0,
        mortgageBalanceNom: 0,
        rateMonthly: 0,
        paymentMonthlyNom: 0,
      });
    } else {
      const price = e.priceNom ?? 0;
      const closing = price * (e.costPct ?? 0);
      const loan = e.newMortgage;
      amt.purchaseNom += price;
      amt.mortgageNewNom += loan?.balanceNom ?? 0;
      amt.purchaseCashNom += price + closing - (loan?.balanceNom ?? 0);
      assets.set(a.id, {
        ...a,
        held: true,
        valueNom: price,
        costNom: price + closing,
        mortgageBalanceNom: loan?.balanceNom ?? 0,
        rateMonthly: loan?.rateMonthly ?? 0,
        paymentMonthlyNom: loan?.paymentMonthlyNom ?? 0,
      });
    }
  }

  const f = ctx.deflator(ctx.yearIndex);
  let cashInNom = 0;
  let cashOutNom = 0;
  let purchaseCashNom = 0;
  for (const a of assets.values()) {
    const amt = perAsset[a.id]!;
    const input = byId.get(a.id);
    if (a.held && input) {
      amt.rentNom = input.rentYearNom * f;
      amt.costsNom = input.costsYearNom * f;
      amt.otherExpensesNom = input.otherExpensesYearNom * f;
      amt.replacementNom = input.replacementYearNom * f;
      const s = yearSchedule(a.mortgageBalanceNom, a.rateMonthly, a.paymentMonthlyNom);
      amt.mortgageInterestNom = s.interest;
      amt.mortgagePaymentsNom = s.payments;
      amt.mortgageEndNom = s.endBalance;
      if (KINDS[a.kind].incomeProducing) {
        amt.operatingIncomeNom =
          amt.rentNom - amt.costsNom - amt.otherExpensesNom - amt.mortgageInterestNom;
        for (const o of [0, 1] as Owner[])
          bySpouse[o].operatingIncomeNom += a.ownerShares[o] * amt.operatingIncomeNom;
      }
    }
    cashInNom += amt.rentNom + amt.saleProceedsNom;
    cashOutNom +=
      amt.costsNom +
      amt.otherExpensesNom +
      amt.mortgagePaymentsNom +
      amt.purchaseCashNom +
      amt.replacementNom;
    purchaseCashNom += amt.purchaseCashNom;
  }

  return {
    state: { ...state, ownedAssets: state.ownedAssets.map((a) => assets.get(a.id)!) },
    amounts: {
      events,
      perAsset,
      bySpouse,
      cashInNom,
      cashOutNom,
      purchaseCashNom,
      saleProceedsByOwner,
    },
  };
}

/**
 * A year's money from an asset for the income rows: rent and the sale's cash
 * as money in; costs, other expenses, mortgage payments and the replacement as
 * money out. A sale for less than its mortgage pays the rest of the mortgage,
 * so that rest is a cost, not negative sales (F2).
 */
export function assetCash(a: OwnedAssetYear): {
  rentNom: number;
  salesNom: number;
  costsNom: number;
} {
  return {
    rentNom: a.rentNom,
    salesNom: Math.max(0, a.saleProceedsNom),
    costsNom:
      a.costsNom +
      a.otherExpensesNom +
      a.mortgagePaymentsNom +
      a.replacementNom +
      Math.max(0, -a.saleProceedsNom),
  };
}

/** After the price returns: each held asset grows at its rate (never below $0); mortgages reach their end balance. */
export function endOfYear(state: PlanState, amounts: AssetYearAmounts): PlanState {
  return {
    ...state,
    ownedAssets: state.ownedAssets.map((a) => {
      if (!a.held) return a;
      const end = amounts.perAsset[a.id]?.mortgageEndNom ?? a.mortgageBalanceNom;
      return {
        ...a,
        valueNom: Math.max(0, a.valueNom * (1 + a.growthRate)),
        mortgageBalanceNom: end,
      };
    }),
  };
}

/** The row's record per asset, from the end-of-year state and the year's amounts. */
export function yearRecord(
  state: PlanState,
  amounts: AssetYearAmounts,
): Record<string, OwnedAssetYear> {
  const out: Record<string, OwnedAssetYear> = {};
  for (const a of state.ownedAssets) {
    const m = amounts.perAsset[a.id] ?? zeroAmounts();
    const endNom = a.held ? a.valueNom : 0;
    out[a.id] = {
      startNom: m.startNom,
      purchaseNom: m.purchaseNom,
      growthNom: endNom - m.startNom - m.purchaseNom + m.saleNom,
      saleNom: m.saleNom,
      endNom,
      rentNom: m.rentNom,
      costsNom: m.costsNom,
      otherExpensesNom: m.otherExpensesNom,
      replacementNom: m.replacementNom,
      mortgageStartNom: m.mortgageStartNom,
      mortgageNewNom: m.mortgageNewNom,
      mortgagePaymentsNom: m.mortgagePaymentsNom,
      mortgageInterestNom: m.mortgageInterestNom,
      mortgagePayoffNom: m.mortgagePayoffNom,
      mortgageEndNom: a.held ? a.mortgageBalanceNom : 0,
      purchaseCashNom: m.purchaseCashNom,
      saleProceedsNom: m.saleProceedsNom,
      operatingIncomeNom: m.operatingIncomeNom,
      gainNom: m.gainNom,
      ownerShare0: a.ownerShares[0],
      ownerShare1: a.ownerShares[1],
    };
  }
  return out;
}

export interface AtSecondDeath {
  /** Deemed gains on every asset still held, under the sale rules (may be negative). */
  deemedGainsNom: number;
  /** Gross end-of-year value of the assets still held. */
  propertyNom: number;
  /** Mortgages on real property (every asset except vehicles). */
  realPropertyMortgagesNom: number;
  mortgagesNom: number;
}

/** Every asset still held is deemed sold at its end-of-year value (the home's gain is 0). */
export function atSecondDeath(assets: OwnedAssetState[]): AtSecondDeath {
  const out: AtSecondDeath = {
    deemedGainsNom: 0,
    propertyNom: 0,
    realPropertyMortgagesNom: 0,
    mortgagesNom: 0,
  };
  for (const a of assets) {
    if (!a.held) continue;
    out.deemedGainsNom += gainOnSale(a, a.valueNom);
    out.propertyNom += a.valueNom;
    out.mortgagesNom += a.mortgageBalanceNom;
    if (KINDS[a.kind].realProperty) out.realPropertyMortgagesNom += a.mortgageBalanceNom;
  }
  return out;
}
