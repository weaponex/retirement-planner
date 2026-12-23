// Deaths and the estate (design: The year solver, steps 1 and 8; Death and
// estate). The first-death transfer applies the year after the first death; in
// the second death year the final return and the estate are worked out on the
// end-of-year balances.
import { ASSET_CLASSES } from '../config/keys';
import { accountValue } from '../invest/rebalance';
import { atSecondDeath, type AtSecondDeath } from '../assets/step';
import { personalTax } from '../tax/personalTax';
import type {
  AccountState,
  Death,
  EstateYear,
  NormalizedInputs,
  Owner,
  PlanState,
  TaxableIncome,
  YearContext,
} from '../types';
import { deathYear } from '../solver/startOfYear';

/** Each spouse's death, in year order (the first death first; spouse 1 first on the same year). */
export function deaths(inputs: NormalizedInputs): [Death, Death] {
  return ([0, 1] as Owner[])
    .map((spouse) => ({ spouse, year: deathYear(inputs, spouse) }))
    .sort((a, b) => a.year - b.year || a.spouse - b.spouse) as [Death, Death];
}

/**
 * Every account of `from` keeps its id and passes to `to` (the
 * non-registered account at its original cost; the TFSA as successor holder,
 * using none of `to`'s room). `from`'s carried-forward loss is dropped.
 * A LIRA or LIF is no longer locked in: the spouse may move it to an RRSP or
 * RRIF (Reg. 909, Schedule 3 s. 11 and Schedule 1.1 s. 14), so a LIRA passes
 * as an RRSP with its conversion age and a LIF as a RRIF opened the same year.
 */
export function transferAccounts(state: PlanState, from: Owner, to: Owner): PlanState {
  const spouses = state.spouses.map((s, i) =>
    i === from ? { ...s, carriedLossNom: 0, nonCapitalLosses: [] } : s,
  ) as PlanState['spouses'];
  return {
    ...state,
    spouses,
    accounts: state.accounts.map((a) => (a.owner === from ? unlocked({ ...a, owner: to }) : a)),
  };
}

/** A LIRA as an RRSP, a LIF as a RRIF; any other account as it is. */
function unlocked(a: AccountState): AccountState {
  if (a.type !== 'lira' && a.type !== 'lif') return a;
  const out: AccountState = { ...a, type: a.type === 'lira' ? 'rrsp' : 'rrif' };
  delete out.lifUnlock50;
  delete out.lifPrevEarningsNom;
  return out;
}

/**
 * Applied the year after the first death. From then on the survivor's age
 * drives minimums and conversion; `openedYear` is kept. The deceased's
 * CPP, OAS and DB stop and the survivor benefits start because the deceased
 * is no longer alive.
 */
export function firstDeathTransfer(state: PlanState): PlanState {
  const deceased = ([0, 1] as Owner[]).find((o) => !state.spouses[o].alive);
  if (deceased === undefined) return state;
  return transferAccounts(state, deceased, deceased === 0 ? 1 : 0);
}

const REGISTERED = new Set(['rrsp', 'rrif', 'lira', 'lif']);

export type FinalReturn = Pick<
  EstateYear,
  'deemedRegisteredNom' | 'deemedGainsNom' | 'finalReturnTaxNom'
>;

/**
 * The final return (T10): the deceased's income for the year (after any split)
 * plus the deemed income, taxed once with `personalTax`, the clawback
 * recomputed. Deemed income is every RRSP, RRIF, LIRA and LIF balance, as
 * `otherOrdinary`, and the deemed sale of every non-registered position, after
 * the carried-forward loss (a net deemed loss is not used). The final-return
 * tax is that tax minus the tax the year already settled for the deceased.
 */
export function finalReturn(
  deceased: Owner,
  endState: PlanState,
  yearIncome: TaxableIncome,
  yearTax: number,
  ctx: YearContext,
  assetGainsNom = 0,
): FinalReturn {
  let deemedRegisteredNom = 0;
  let rawGains = 0;
  for (const a of endState.accounts) {
    if (REGISTERED.has(a.type)) deemedRegisteredNom += accountValue(a);
    if (a.type === 'nonreg') {
      for (const cls of ASSET_CLASSES)
        rawGains += a.holdings[cls].valueNom - a.holdings[cls].costNom;
    }
  }
  // Owned assets are deemed sold too; rental and investment losses net against
  // gains before the carried-forward loss (Stage A).
  rawGains += assetGainsNom;
  const deemedGainsNom = Math.max(0, rawGains - endState.spouses[deceased].carriedLossNom);
  const full: TaxableIncome = {
    ...yearIncome,
    otherOrdinary: yearIncome.otherOrdinary + deemedRegisteredNom,
    capitalGains: yearIncome.capitalGains + deemedGainsNom,
  };
  const total = personalTax(full, endState.spouses[deceased].age, ctx.jurisdiction, ctx).total;
  return { deemedRegisteredNom, deemedGainsNom, finalReturnTaxNom: total - yearTax };
}

/**
 * The estate (O23, A12): probate applies to the non-registered balances and the
 * property passing through the estate, less mortgages on real property
 * (registered accounts and TFSAs name a beneficiary; the final-return tax is
 * not deducted). The after-tax legacy is every balance plus the property, less
 * the mortgages, the purchase debt, the final-return tax and probate.
 */
export function estate(
  endState: PlanState,
  finalReturnTaxNom: number,
  property: AtSecondDeath,
  ctx: YearContext,
): Pick<
  EstateYear,
  | 'propertyNom'
  | 'mortgagesNom'
  | 'purchaseDebtNom'
  | 'propertyLoansNom'
  | 'probateNom'
  | 'afterTaxLegacyNom'
> {
  let all = 0;
  let nonreg = 0;
  for (const a of endState.accounts) {
    const v = accountValue(a);
    all += v;
    if (a.type === 'nonreg') nonreg += v;
  }
  const probateNom = ctx.jurisdiction.probate(
    {
      nonRegisteredNom: nonreg,
      propertyNom: property.propertyNom,
      realPropertyMortgagesNom: property.realPropertyMortgagesNom,
    },
    ctx,
  );
  const purchaseDebtNom = endState.purchaseDebtNom;
  return {
    propertyNom: property.propertyNom,
    mortgagesNom: property.mortgagesNom,
    purchaseDebtNom,
    // HELOCs and reverse mortgages are debts on real property (D16): already
    // off the probate base through `realPropertyMortgagesNom`.
    propertyLoansNom: property.propertyLoansNom,
    probateNom,
    afterTaxLegacyNom:
      all +
      property.propertyNom -
      property.mortgagesNom -
      property.propertyLoansNom -
      purchaseDebtNom -
      finalReturnTaxNom -
      probateNom,
  };
}

/**
 * The second death year's estate fields. If both spouses die that year, the
 * first-death rollover moves the first one's accounts to the other first; the
 * deemed sale covers every asset still held.
 */
export function secondDeath(
  endState: PlanState,
  taxed: [{ income: TaxableIncome; tax: number }, { income: TaxableIncome; tax: number }],
  inputs: NormalizedInputs,
  ctx: YearContext,
  /** A life insurance payout to a named beneficiary: outside probate, added to the legacy (EV10). */
  beneficiaryNom = 0,
): EstateYear {
  const [first, second] = deaths(inputs);
  const state =
    first.year === second.year ? transferAccounts(endState, first.spouse, second.spouse) : endState;
  const deceased = second.spouse;
  const property = atSecondDeath(state.ownedAssets);
  const fr = finalReturn(
    deceased,
    state,
    taxed[deceased].income,
    taxed[deceased].tax,
    ctx,
    property.deemedGainsNom,
  );
  const e = estate(state, fr.finalReturnTaxNom, property, ctx);
  return { ...fr, ...e, afterTaxLegacyNom: e.afterTaxLegacyNom + beneficiaryNom };
}
