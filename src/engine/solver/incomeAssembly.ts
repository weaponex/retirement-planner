// Builds one spouse's TaxableIncome for the year (design file 26's filling
// rule): DB at any age and RRIF/LIF payments from the pension-credit age go to
// `pensionEligible`; RRSP and LIRA withdrawals and RRIF/LIF below that age go
// to `otherOrdinary`. No account pays interest or dividends (A29). Capital gains are the year's realized gains
// after same-year losses and any carried-forward loss.
import { netGains } from '../accounts/nonRegistered';
import type { Draw, TaxableIncome } from '../types';

export interface FixedIncome {
  cpp: number;
  oas: number;
  /** GIS (Stage G): reported, then deducted, so not taxed. */
  gis: number;
  /** Ontario GAINS (Stage G): not income for tax. */
  gains: number;
  /** The income for GIS that `gis` and `gains` used. */
  gisIncome: number;
  /** DB lifetime and bridge payments. */
  db: number;
  /** CPP survivor benefit. */
  survivorCpp: number;
  /** DB survivor shares. */
  survivorDb: number;
  /** After-tax pay of a spouse still working: cash; the pay itself is taxed in `workingTax`. */
  pay: number;
}

export const noFixedIncome = (): FixedIncome => ({
  cpp: 0,
  oas: 0,
  gis: 0,
  gains: 0,
  gisIncome: 0,
  db: 0,
  survivorCpp: 0,
  survivorDb: 0,
  pay: 0,
});

/**
 * `draws` are this spouse's draws, already typed by the owner's age
 * (`registeredDraw`), so no rule value is read here;
 * `realizedGains` is the rebalance's realized gain for this spouse, to which
 * the draws' own gains are added before the carried-forward loss is applied.
 */
export function assembleIncome(
  spouse: { carriedLossNom: number; nonCapitalLosses?: { amountNom: number }[] },
  fixed: FixedIncome,
  draws: Draw[],
  realizedGains: number,
  operatingIncome = 0,
): TaxableIncome {
  let pensionEligible = fixed.db + fixed.survivorDb;
  // A rental's operating income (may be negative) is ordinary income, never split.
  let otherOrdinary = operatingIncome;
  let gains = realizedGains;
  for (const d of draws) {
    if (d.incomeType === 'pensionEligible') pensionEligible += d.amountNom;
    else if (d.incomeType === 'otherOrdinary') otherOrdinary += d.amountNom;
    gains += d.realizedGainNom;
  }
  return {
    pensionEligible,
    oas: fixed.oas,
    gis: fixed.gis,
    cpp: fixed.cpp + fixed.survivorCpp,
    otherOrdinary,
    eligibleDividends: 0,
    foreignDividends: 0,
    capitalGains: netGains(gains, spouse.carriedLossNom).taxableGain,
    lossDeductionNom: (spouse.nonCapitalLosses ?? []).reduce((s, l) => s + l.amountNom, 0),
  };
}

/** Pension income this spouse could split: DB at any age, RRIF/LIF from the split age. */
export function splitEligible(
  fixed: FixedIncome,
  draws: Draw[],
  accountTypes: ReadonlyMap<string, string>,
  age: number,
  splitAge: number,
): number {
  const rrifLif =
    age >= splitAge
      ? draws
          .filter((d) => {
            const t = accountTypes.get(d.accountId);
            return t === 'rrif' || t === 'lif';
          })
          .reduce((s, d) => s + d.amountNom, 0)
      : 0;
  return fixed.db + fixed.survivorDb + rrifLif;
}
