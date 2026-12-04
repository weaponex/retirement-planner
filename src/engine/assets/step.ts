// The asset module's yearly calls (design decision A1; Assets in the year).
// Only this folder changes `PlanState.ownedAssets`. The year solver calls
// `startOfYear` in `prepareYear` after the first-death transfers, `loanMonths`
// after the withdrawal solve (Stage D), `endOfYear` after the price returns,
// `yearRecord` for the row and, in the second death year, `atSecondDeath`.
import { MONTHS_PER_YEAR } from '../constants';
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
import { renewedPayment, yearSchedule } from './mortgage';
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
  loanStartNom: 0,
  loanBaseInterestNom: 0,
  loanLimitNom: 0,
  loanPayoffNom: 0,
  loanDrawnNom: 0,
  loanRepaidNom: 0,
  loanInterestNom: 0,
  loanInterestPaidNom: 0,
  loanDeductibleInterestNom: 0,
});

/** The plan-start state of each asset: held if owned now, else waiting for its purchase. */
export function initialAssets(inputs: NormalizedInputs): OwnedAssetState[] {
  return inputs.ownedAssets.map((a) => {
    const held = a.valueNom !== undefined;
    return {
      id: a.id,
      kind: a.kind,
      ownerShares: [...a.ownerShares] as [number, number],
      growthRate: a.growthRate,
      ...(a.otherUse !== undefined && { otherUse: a.otherUse }),
      held,
      valueNom: a.valueNom ?? 0,
      costNom: a.costNom ?? 0,
      mortgageBalanceNom: a.mortgage?.balanceNom ?? 0,
      rateMonthly: a.mortgage?.rateMonthly ?? 0,
      paymentMonthlyNom: a.mortgage?.paymentMonthlyNom ?? 0,
      renewals: a.mortgage?.renewals ?? [],
      // A loan already owing at the start (D18); a future purchase starts with none.
      loanBalanceNom: held ? (a.borrowing?.balanceNom ?? 0) : 0,
      loanInvestNom: held ? (a.borrowing?.investNom ?? 0) : 0,
    };
  });
}

/** Shares with a dead spouse's passed to the survivor. */
function survivorShares(shares: [number, number], alive: [boolean, boolean]): [number, number] {
  const [a0, a1] = alive;
  if (a0 === a1) return shares;
  const total = shares[0] + shares[1];
  return a0 ? [total, 0] : [0, total];
}

/** After the first death, the deceased's shares pass to the survivor at cost. */
function handOver(asset: OwnedAssetState, alive: [boolean, boolean]): OwnedAssetState {
  const [a0, a1] = alive;
  if (a0 === a1) return asset;
  const total = asset.ownerShares[0] + asset.ownerShares[1];
  return { ...asset, ownerShares: a0 ? [total, 0] : [0, total] };
}

/**
 * This year's renewals (D6): from January 1, the new rate, and a payment that
 * pays the balance off over the time it had left. Past renewals are dropped.
 */
function renew(a: OwnedAssetState, year: number): OwnedAssetState {
  if (a.renewals.length === 0 || a.renewals[0]!.year > year) return a;
  let { rateMonthly, paymentMonthlyNom } = a;
  for (const r of a.renewals) {
    if (r.year !== year) continue;
    if (a.mortgageBalanceNom > 0) {
      paymentMonthlyNom = renewedPayment(
        a.mortgageBalanceNom,
        rateMonthly,
        paymentMonthlyNom,
        r.rateMonthly,
      );
      rateMonthly = r.rateMonthly;
    }
  }
  return {
    ...a,
    rateMonthly,
    paymentMonthlyNom,
    renewals: a.renewals.filter((r) => r.year > year),
  };
}

/**
 * Whether the property's loan can lend this year: a HELOC always; a reverse
 * mortgage once the youngest living owner has reached its age (D5).
 */
function loanOpen(
  a: OwnedAssetState,
  input: NormalizedOwnedAsset,
  inputs: NormalizedInputs,
  state: PlanState,
): boolean {
  const b = input.borrowing;
  if (!b || !KINDS[a.kind].canBorrow) return false;
  if (b.kind === 'heloc') return true;
  const owners = ([0, 1] as Owner[]).filter((o) => a.ownerShares[o] > 0 && state.spouses[o].alive);
  if (owners.length === 0) return false;
  const youngest = Math.max(...owners.map((o) => inputs.spouses[o].birthYear));
  return state.year - youngest >= b.fromAge;
}

export interface StartOfYear {
  state: PlanState;
  amounts: AssetYearAmounts;
}

/**
 * January 1: the handover, this year's events (sales before purchases, as
 * listed), then each held asset's renewals, rent, costs, other expenses,
 * vehicle replacement and mortgage schedule for the year, × this year's
 * inflation factor. A sale pays off its mortgage and then its HELOC or reverse
 * mortgage (D14); a purchase starts its new mortgage with no property loan.
 * A sale's selling costs come off its proceeds and its gain; a purchase's
 * closing costs are paid with it and added to its original cost (A30). Each
 * property loan's limit is set, and a HELOC's interest on the January 1
 * balance is a cost of the year (D2, D19).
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
      loanStartNom: h.held ? h.loanBalanceNom + h.loanInvestNom : 0,
    };
  }

  const bySpouse: AssetYearAmounts['bySpouse'] = [
    { operatingIncomeNom: 0, gainsNom: 0, interestDeductionNom: 0 },
    { operatingIncomeNom: 0, gainsNom: 0, interestDeductionNom: 0 },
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
      // The sale repays the mortgage, then the whole HELOC, spending and investment parts (D14, D21).
      const owed = a.loanBalanceNom + a.loanInvestNom;
      const proceeds = a.valueNom - a.mortgageBalanceNom - owed - sellingCost;
      const gain = gainOnSale(a, a.valueNom - sellingCost);
      amt.saleNom += a.valueNom;
      amt.mortgagePayoffNom += a.mortgageBalanceNom;
      amt.loanPayoffNom += owed;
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
        renewals: [],
        loanBalanceNom: 0,
        loanInvestNom: 0,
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
        renewals: loan?.renewals ?? [],
        loanBalanceNom: 0,
        loanInvestNom: 0,
      });
    }
  }

  const f = ctx.deflator(ctx.yearIndex);
  let cashInNom = 0;
  let cashOutNom = 0;
  let purchaseCashNom = 0;
  for (const held of [...assets.values()]) {
    const amt = perAsset[held.id]!;
    const input = byId.get(held.id);
    if (held.held && input) {
      const a = renew(held, state.year);
      if (a !== held) assets.set(a.id, a);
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
      const b = input.borrowing;
      if (b && KINDS[a.kind].canBorrow) {
        amt.loanLimitNom = loanOpen(a, input, inputs, state) ? b.limitPct * a.valueNom : 0;
        // A HELOC's interest on the January 1 balance is paid monthly (D19). The spending
        // part's is never deducted (D13); the investment part's is, by whoever owns the
        // investments, the survivor after a death (D20, D22).
        if (b.kind === 'heloc') {
          const yearly = b.rateMonthly * MONTHS_PER_YEAR;
          amt.loanBaseInterestNom = (a.loanBalanceNom + a.loanInvestNom) * yearly;
          amt.loanDeductibleInterestNom = a.loanInvestNom * yearly;
          const shares = survivorShares(b.investShares, alive);
          for (const o of [0, 1] as Owner[])
            bySpouse[o].interestDeductionNom += shares[o] * amt.loanDeductibleInterestNom;
        }
      }
    }
    cashInNom += amt.rentNom + amt.saleProceedsNom;
    cashOutNom +=
      amt.costsNom +
      amt.otherExpensesNom +
      amt.mortgagePaymentsNom +
      amt.purchaseCashNom +
      amt.replacementNom +
      amt.loanBaseInterestNom;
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

export interface LoanMonths {
  state: PlanState;
  amounts: AssetYearAmounts;
  /** Drawn on the loans this year (money in). */
  borrowedNom: number;
  /** HELOCs repaid from money left over. */
  repaidNom: number;
  /** HELOC interest beyond the January 1 balance's (negative when repaying saved some). */
  extraInterestNom: number;
  /** What the loans could not cover. */
  shortfallNom: number;
  /** Money left after repaying HELOCs, to be saved. */
  surplusNom: number;
}

interface Loan {
  id: string;
  heloc: boolean;
  /** Owed for investments (D20): charged interest, never drawn or repaid here. */
  investNom: number;
  rateMonthly: number;
  limitNom: number;
  startNom: number;
  balanceNom: number;
  drawnNom: number;
  repaidNom: number;
  interestNom: number;
}

/**
 * The year's property loans, month by month (D1, D3, D4, D19). The year's gap
 * (what the accounts could not cover) or its money left over is spread evenly
 * over 12 months. Each month, interest is charged on the opening balance: a
 * HELOC's is paid that month (the January 1 balance's is already a cost of the
 * year; interest on what was drawn since is borrowed with the month's gap, and
 * interest saved by repaying adds to the month's spare cash); a reverse
 * mortgage's is added to its balance. A short month draws HELOCs first, then
 * reverse mortgages, each in list order and each up to its limit; a month with
 * spare cash repays HELOCs first, in list order. Totals are worked out from
 * the parts, so a year with no loan activity returns its gap and surplus
 * exactly.
 */
export function loanMonths(
  state: PlanState,
  amounts: AssetYearAmounts,
  inputs: NormalizedInputs,
  gapNom: number,
  surplusNom: number,
): LoanMonths {
  const byId = new Map(inputs.ownedAssets.map((a) => [a.id, a]));
  const loans: Loan[] = [];
  for (const a of state.ownedAssets) {
    const b = byId.get(a.id)?.borrowing;
    if (!a.held || !b || !KINDS[a.kind].canBorrow) continue;
    loans.push({
      id: a.id,
      heloc: b.kind === 'heloc',
      investNom: a.loanInvestNom,
      rateMonthly: b.rateMonthly,
      limitNom: amounts.perAsset[a.id]?.loanLimitNom ?? 0,
      startNom: a.loanBalanceNom,
      balanceNom: a.loanBalanceNom,
      drawnNom: 0,
      repaidNom: 0,
      interestNom: 0,
    });
  }
  const none = { borrowedNom: 0, repaidNom: 0, extraInterestNom: 0 };
  if (loans.length === 0) {
    return { state, amounts, ...none, shortfallNom: gapNom, surplusNom };
  }
  const ordered = [...loans.filter((l) => l.heloc), ...loans.filter((l) => !l.heloc)];
  const gapMonth = gapNom / MONTHS_PER_YEAR;
  const spareMonth = surplusNom / MONTHS_PER_YEAR;
  let extra = 0;
  for (let m = 0; m < MONTHS_PER_YEAR; m++) {
    let extraMonth = 0;
    for (const l of loans) {
      const interest = (l.balanceNom + l.investNom) * l.rateMonthly;
      l.interestNom += interest;
      if (l.heloc) extraMonth += (l.balanceNom - l.startNom) * l.rateMonthly;
      else l.balanceNom += interest;
    }
    extra += extraMonth;
    const net = spareMonth - gapMonth - extraMonth;
    if (net < 0) {
      let need = -net;
      for (const l of ordered) {
        // The investment part takes up room under the one limit (D23).
        const d = Math.min(Math.max(0, l.limitNom - l.balanceNom - l.investNom), need);
        l.balanceNom += d;
        l.drawnNom += d;
        need -= d;
      }
    } else {
      let spare = net;
      for (const l of ordered) {
        if (!l.heloc) continue;
        const r = Math.min(l.balanceNom, spare);
        l.balanceNom -= r;
        l.repaidNom += r;
        spare -= r;
      }
    }
  }
  const borrowedNom = loans.reduce((s, l) => s + l.drawnNom, 0);
  const repaidNom = loans.reduce((s, l) => s + l.repaidNom, 0);
  // Cash in + borrowed + shortfall = uses + extra interest + repaid + surplus (the household identity).
  const shortfallNom = Math.max(0, gapNom - surplusNom + extra + repaidNom - borrowedNom);
  const leftNom = Math.max(0, surplusNom - gapNom - extra - repaidNom + borrowedNom);

  const perAsset = { ...amounts.perAsset };
  const loanById = new Map(loans.map((l) => [l.id, l]));
  for (const l of loans) {
    perAsset[l.id] = {
      ...perAsset[l.id]!,
      loanDrawnNom: l.drawnNom,
      loanRepaidNom: l.repaidNom,
      loanInterestNom: l.interestNom,
      loanInterestPaidNom: l.heloc ? l.interestNom : 0,
    };
  }
  return {
    state: {
      ...state,
      ownedAssets: state.ownedAssets.map((a) => {
        const l = loanById.get(a.id);
        return l ? { ...a, loanBalanceNom: l.balanceNom } : a;
      }),
    },
    amounts: { ...amounts, perAsset },
    borrowedNom,
    repaidNom,
    extraInterestNom: extra,
    shortfallNom,
    surplusNom: leftNom,
  };
}

/**
 * A year's money from an asset for the income rows: rent and the sale's cash
 * as money in; costs, other expenses, mortgage payments, the replacement and
 * a HELOC's interest and repayments as money out. A sale for less than what it
 * owes pays the rest, so that rest is a cost, not negative sales (F2).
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
      a.loanInterestPaidNom +
      a.loanRepaidNom +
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
      loanStartNom: m.loanStartNom,
      loanLimitNom: m.loanLimitNom,
      loanInterestNom: m.loanInterestNom,
      loanInterestPaidNom: m.loanInterestPaidNom,
      loanDrawnNom: m.loanDrawnNom,
      loanRepaidNom: m.loanRepaidNom,
      loanPayoffNom: m.loanPayoffNom,
      loanEndNom: a.held ? a.loanBalanceNom + a.loanInvestNom : 0,
      loanInvestEndNom: a.held ? a.loanInvestNom : 0,
      loanDeductibleInterestNom: m.loanDeductibleInterestNom,
    };
  }
  return out;
}

export interface AtSecondDeath {
  /** Deemed gains on every asset still held, under the sale rules (may be negative). */
  deemedGainsNom: number;
  /** Gross end-of-year value of the assets still held. */
  propertyNom: number;
  /** Mortgages and property loans on real property (every asset except vehicles; D16). */
  realPropertyMortgagesNom: number;
  mortgagesNom: number;
  /** HELOCs and reverse mortgages owed (D16). */
  propertyLoansNom: number;
}

/** Every asset still held is deemed sold at its end-of-year value (the home's gain is 0). */
export function atSecondDeath(assets: OwnedAssetState[]): AtSecondDeath {
  const out: AtSecondDeath = {
    deemedGainsNom: 0,
    propertyNom: 0,
    realPropertyMortgagesNom: 0,
    mortgagesNom: 0,
    propertyLoansNom: 0,
  };
  for (const a of assets) {
    if (!a.held) continue;
    out.deemedGainsNom += gainOnSale(a, a.valueNom);
    out.propertyNom += a.valueNom;
    out.mortgagesNom += a.mortgageBalanceNom;
    out.propertyLoansNom += a.loanBalanceNom + a.loanInvestNom;
    if (KINDS[a.kind].realProperty) {
      out.realPropertyMortgagesNom += a.mortgageBalanceNom + a.loanBalanceNom + a.loanInvestNom;
    }
  }
  return out;
}
