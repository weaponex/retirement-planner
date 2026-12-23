// One recalculation's runs (design file 36): the user's plan in full detail,
// the other two strategies with the rows the Withdrawals chart needs, and the
// placement baseline as a summary. Everything here is in future dollars.
import type { Config } from '../config/load';
import type { Jurisdiction } from '../jurisdiction/types';
import { assetCash } from '../assets/step';
import { runPath, type PathResult } from '../project/runPath';
import type {
  IncomeBySourceNom,
  NormalizedInputs,
  PlanSummary,
  StrategyResult,
  YearRow,
} from '../types';
import { variants } from './variants';

export interface Simulation {
  plan: PathResult & { variantId: string };
  /** One per strategy, in `STRATEGY_ORDER`. */
  strategies: StrategyResult[];
  baseline: PlanSummary;
}

/** Which source an account's withdrawals count under, from its id's type prefix. */
function sourceOf(accountId: string): 'registered' | 'nonreg' | 'tfsa' {
  const type = accountId.split('-')[0];
  if (type === 'tfsa') return 'tfsa';
  if (type === 'nonreg') return 'nonreg';
  return 'registered'; // rrsp (RRSP/RRIF) and lira (LIRA/LIF)
}

/**
 * The Withdrawals chart's rows: money in by source, and where it went (tax, the
 * spending need, asset costs, purchases, contributions, savings) or the
 * shortfall. Money in + borrowed (for a purchase, and against property) = the
 * uses − the shortfall: the household identity (invariants.ts). Asset costs
 * include a HELOC's interest and repayments (Stage D).
 */
export function chartRows(rows: YearRow[]): StrategyResult['rows'] {
  return rows.map((r) => {
    const income: IncomeBySourceNom = {
      work: 0,
      db: 0,
      cpp: 0,
      oas: 0,
      gis: 0,
      registered: 0,
      nonreg: 0,
      tfsa: 0,
      rent: 0,
      sales: 0,
    };
    // Owned assets (Stage A): gross rent, sale proceeds after payoff, costs and purchases.
    let assetCostsNom = 0;
    let purchasesNom = 0;
    let propertyLoanInterestNom = 0;
    let propertyLoanRepaidNom = 0;
    for (const a of Object.values(r.ownedAssets ?? {})) {
      const cash = assetCash(a);
      income.rent += cash.rentNom;
      income.sales += cash.salesNom;
      assetCostsNom += cash.costsNom;
      purchasesNom += a.purchaseCashNom;
      propertyLoanInterestNom += a.loanInterestPaidNom;
      propertyLoanRepaidNom += a.loanRepaidNom;
    }
    let taxNom = 0;
    let clawbackNom = 0;
    for (const sp of r.spouse) {
      income.work += sp.payNom;
      income.db += sp.dbNom;
      income.cpp += sp.cppNom;
      income.oas += sp.oasNom;
      income.gis += sp.gisNom + sp.gainsNom;
      for (const [id, amount] of Object.entries(sp.withdrawals)) income[sourceOf(id)] += amount;
      taxNom += sp.taxNom;
      clawbackNom += sp.clawbackNom;
    }
    let savedToTfsaNom = 0;
    let savedToNonregNom = 0;
    let contributionsNom = 0;
    for (const [id, a] of Object.entries(r.accounts)) {
      if (sourceOf(id) === 'tfsa') savedToTfsaNom += a.depositsNom;
      if (sourceOf(id) === 'nonreg') savedToNonregNom += a.depositsNom;
      contributionsNom += a.contributionsNom;
    }
    // Contributions from pay: the employers' DC contributions are not (A27).
    contributionsNom -= r.employerContributionsNom;
    return {
      year: r.year,
      incomeBySourceNom: income,
      taxNom,
      clawbackNom,
      savedToTfsaNom,
      spendNeedNom: r.spendNeedNom,
      careNom: r.careNom,
      assetCostsNom,
      propertyLoanInterestNom,
      propertyLoanRepaidNom,
      purchasesNom,
      propertyLoanNom: r.borrowedNom - r.events.helocDrawnNom,
      eventHelocNom: r.events.helocDrawnNom,
      contributionsNom,
      savedToNonregNom,
      shortfallNom: r.shortfallNom,
      eventMoneyInNom: r.events.moneyInNom,
      insurancePayoutNom: r.events.payoutToSpouseNom,
      premiumsNom: r.events.premiumsNom,
      eventCostsNom: r.events.costsPaidNom,
      leftOutNom: r.events.unaffordableNom,
      eventInterestBorrowedNom: r.events.interestBorrowedNom,
    };
  });
}

export function simulate(
  inputs: NormalizedInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
): Simulation {
  const v = variants(inputs);
  const plan = runPath(inputs, cfg, jurisdiction, v.user, 'full');
  const strategies = v.strategies.map((variant): StrategyResult => {
    const run = variant === v.user ? plan : runPath(inputs, cfg, jurisdiction, variant, 'full');
    return { strategyId: variant.strategyId, summary: run.summary, rows: chartRows(run.rows) };
  });
  const baseline =
    v.baseline === v.user
      ? plan.summary
      : runPath(inputs, cfg, jurisdiction, v.baseline, 'summary').summary;
  return { plan: { ...plan, variantId: v.user.id }, strategies, baseline };
}
