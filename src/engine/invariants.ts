// Runtime invariants, checked every year of every run (design: Verification,
// G10). Each compares within INVARIANT_TOLERANCE. A failure throws an
// EngineIntegrityError carrying the year, variant, check and both states.
import { INVARIANT_TOLERANCE } from './constants';
import { ASSET_CLASSES } from './config/keys';
import type { IntegrityFailure, PlanState, YearContext, YearRow } from './types';

export class EngineIntegrityError extends Error implements IntegrityFailure {
  readonly year: number;
  readonly variantId: string;
  readonly check: string;
  readonly before: PlanState;
  readonly after: PlanState;
  constructor(failure: IntegrityFailure) {
    super(
      `Engine integrity check failed in ${failure.year} (${failure.variantId}): ${failure.check}`,
    );
    this.name = 'EngineIntegrityError';
    this.year = failure.year;
    this.variantId = failure.variantId;
    this.check = failure.check;
    this.before = failure.before;
    this.after = failure.after;
  }
}

export interface YearChecks {
  variantId: string;
  /** Each RRIF/LIF's minimum and maximum this year. */
  limits: Record<string, { min: number; max: number }>;
  /** TFSA room at the start of the year (after the January 1 addition), by spouse. */
  tfsaRoomStart: [number, number];
  /** TFSA contributions and deposits this year, by spouse. */
  tfsaIn: [number, number];
}

const close = (a: number, b: number) => Math.abs(a - b) <= INVARIANT_TOLERANCE;

/** The checks that fail, by name (empty when the year is sound). */
export function failedChecks(next: PlanState, row: YearRow, checks: YearChecks): string[] {
  const failed: string[] = [];
  const tol = INVARIANT_TOLERANCE;

  // Paid from pay: every contribution but the employers' (A27).
  const contributions =
    Object.values(row.accounts).reduce((s, a) => s + a.contributionsNom, 0) -
    row.employerContributionsNom;

  // Spending: after-tax cash meets the need, asset costs and contributions, or a shortfall is recorded.
  // Stage D: borrowing against property is money in; HELOC repayments and the
  // interest beyond the January 1 balance's are uses.
  if (
    row.afterTaxCashNom + row.shortfallNom + row.purchaseShortfallNom + row.borrowedNom <
    row.spendNeedNom +
      row.assetCashOutNom +
      contributions +
      row.loanRepaidNom +
      row.loanExtraInterestNom +
      row.events.costsPaidNom -
      tol
  ) {
    failed.push('spending need');
  }

  // Each account: start + contributions + deposits + return − draws = end (no yield, A29).
  for (const [id, a] of Object.entries(row.accounts)) {
    const end = a.startNom + a.contributionsNom + a.depositsNom + a.priceReturnNom - a.drawsNom;
    if (!close(end, a.endNom)) failed.push(`account identity ${id}`);
    if (!close(row.balancesEndNom[id] ?? NaN, a.endNom)) failed.push(`balancesEndNom ${id}`);
  }

  // The household.
  const fixed = row.spouse.reduce(
    (s, p) => s + p.cppNom + p.oasNom + p.gisNom + p.gainsNom + p.dbNom,
    0,
  );
  const pay = row.spouse.reduce((s, p) => s + p.payNom, 0);
  const tax = row.spouse.reduce((s, p) => s + p.taxNom, 0);
  const deposits = Object.values(row.accounts).reduce((s, a) => s + a.depositsNom, 0);
  const draws = Object.values(row.accounts).reduce((s, a) => s + a.drawsNom, 0);
  // draws + fixed + pay after tax + asset cash in − tax − deposits
  // − contributions − (asset cash out − purchase shortfall) = need − shortfall (Stage A);
  // + borrowed − HELOC repaid − extra HELOC interest (Stage D).
  const lhs =
    draws +
    fixed +
    pay +
    row.assetCashInNom -
    tax -
    deposits -
    contributions -
    (row.assetCashOutNom - row.purchaseShortfallNom) +
    row.borrowedNom -
    row.loanRepaidNom -
    row.loanExtraInterestNom +
    // Stage EV: money in and payouts to a spouse are cash; event costs paid are uses.
    row.events.moneyInNom +
    row.events.payoutToSpouseNom -
    row.events.costsPaidNom;
  if (!close(lhs, row.spendNeedNom - row.shortfallNom)) failed.push('household identity');

  // Each owned asset and its mortgage.
  for (const [id, a] of Object.entries(row.ownedAssets)) {
    const inflow = a.purchaseNom + a.inheritedNom + a.improvementNom;
    if (!close(a.startNom + inflow + a.growthNom - a.saleNom, a.endNom))
      failed.push(`asset identity ${id}`);
    const m =
      a.mortgageStartNom +
      a.mortgageNewNom +
      a.mortgageInterestNom -
      a.mortgagePaymentsNom -
      a.mortgagePayoffNom;
    if (!close(m, a.mortgageEndNom) || a.mortgageEndNom < -tol)
      failed.push(`mortgage identity ${id}`);
    if (a.endNom < -tol) failed.push(`negative asset ${id}`);
    // The property loan (Stage D): start + interest − interest paid + drawn − repaid − payoff = end.
    const added = a.loanInterestNom - a.loanInterestPaidNom;
    const loan = a.loanStartNom + added + a.loanDrawnNom - a.loanRepaidNom - a.loanPayoffNom;
    if (!close(loan, a.loanEndNom) || a.loanEndNom < -tol) failed.push(`loan identity ${id}`);
    // A draw never takes what is owed above the limit; interest alone may (D2).
    if (a.loanDrawnNom > tol && a.loanEndNom > a.loanLimitNom + added + tol)
      failed.push(`loan limit ${id}`);
  }
  // Stage HC: rent for a place to live only with no home held; a home earns no rent, and once
  // rented out it follows a rental's rules.
  if (row.housingRentNom > tol && next.ownedAssets.some((a) => a.held && a.kind === 'home'))
    failed.push('housing rent with a home');
  for (const a of next.ownedAssets) {
    const y = row.ownedAssets[a.id];
    if (!y || !a.held) continue;
    const net = y.rentNom - y.costsNom - y.otherExpensesNom - y.mortgageInterestNom;
    if (!close(y.operatingIncomeNom, a.kind === 'rental' ? net : 0))
      failed.push(`operating income ${a.id}`);
    if (a.kind === 'home' && y.rentNom > tol) failed.push(`rent on a home ${a.id}`);
  }
  for (const a of next.ownedAssets) {
    if (!a.held && (Math.abs(a.valueNom) > tol || Math.abs(a.mortgageBalanceNom) > tol))
      failed.push(`asset not held ${a.id}`);
  }

  // No negative balance or original cost.
  for (const a of next.accounts) {
    for (const cls of ASSET_CLASSES) {
      const p = a.holdings[cls];
      if (p.valueNom < -tol || p.costNom < -tol) failed.push(`negative holding ${a.id} ${cls}`);
    }
  }

  // RRIF and LIF draws within their minimums and maximums.
  for (const [id, { min, max }] of Object.entries(checks.limits)) {
    const drawn = row.accounts[id]?.drawsNom ?? 0;
    if (drawn < min - tol) failed.push(`minimum ${id}`);
    if (drawn > max + tol) failed.push(`maximum ${id}`);
  }

  // TFSA contributions within room.
  for (const i of [0, 1] as const) {
    if (checks.tfsaIn[i] > checks.tfsaRoomStart[i] + tol) failed.push(`TFSA room spouse ${i + 1}`);
  }
  return failed;
}

/**
 * A judged year (PU1): every purchase kept is paid in full, and a property left
 * out is neither bought nor sold.
 */
export function checkLeftOut(
  prev: PlanState,
  next: PlanState,
  row: YearRow,
  variantId: string,
): void {
  const failed = row.events.leftOutAssetIds.filter((id) => {
    const a = row.ownedAssets[id];
    return a !== undefined && a.purchaseNom + a.saleNom > INVARIANT_TOLERANCE;
  });
  if (row.purchaseShortfallNom > 0 || failed.length > 0) {
    throw new EngineIntegrityError({
      year: row.year,
      variantId,
      check: ['purchase not paid in full or left out', ...failed].join('; '),
      before: prev,
      after: next,
    });
  }
}

/** Throws EngineIntegrityError on the first failed check. */
export function checkYear(
  prev: PlanState,
  next: PlanState,
  row: YearRow,
  _ctx: YearContext,
  checks: YearChecks,
): void {
  const failed = failedChecks(next, row, checks);
  if (failed.length > 0) {
    throw new EngineIntegrityError({
      year: row.year,
      variantId: checks.variantId,
      check: failed.join('; '),
      before: prev,
      after: next,
    });
  }
}
