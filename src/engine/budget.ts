// The working-years budget (design A26): while both spouses (or the one
// person) work, what the
// plan spends and saves from income must fit in that income. Worked out for
// the plan's first year, in today's dollars, with the engine's own steps: the
// first year's state, its asset amounts and its fixed income, so it cannot
// disagree with the projection.
import { startOfYear as assetsStartOfYear } from './assets/step';
import type { Config } from './config/load';
import { MONTHS_PER_YEAR } from './constants';
import { ontario } from './jurisdiction/ontario';
import { initialState } from './project/initialState';
import { variants } from './simulate/variants';
import { fixedIncome } from './solver/yearSolve';
import type { NormalizedInputs, YearContext } from './types';
import { makeDeflator } from './units';

export interface WorkingBudget {
  /** Pay after income tax, CPP and EI, both spouses. */
  payToday: number;
  /** Rent, and any CPP, OAS or workplace pension already paid (before the tax on them). */
  otherIncomeToday: number;
  /** Living costs while working, for the year. */
  livingToday: number;
  /** Asset costs, other expenses, mortgage and loan payments, and vehicle replacement. */
  assetCostsToday: number;
  /** Every account's yearly contribution from pay, DC pensions included. */
  contributionsToday: number;
  /** Income less living costs, asset costs and contributions; below 0 is over budget. */
  leftToday: number;
}

/**
 * The first year's budget while both spouses work, or undefined when either
 * has retired by the plan's first year (from then on savings may fill the gap).
 */
export function workingBudget(inputs: NormalizedInputs, cfg: Config): WorkingBudget | undefined {
  const ctx: YearContext = {
    yearIndex: 0,
    deflator: makeDeflator(cfg),
    cfg,
    jurisdiction: ontario,
  };
  const state0 = initialState(inputs, ctx, variants(inputs).user);
  // Everyone in the plan: one person's own working years count too (Stage S).
  const people = state0.spouses.filter((_, i) => inputs.spouses[i]!.present);
  if (!people.every((s) => s.alive && s.working)) return undefined;
  const { state, amounts } = assetsStartOfYear(state0, inputs, ctx);
  const fixed = fixedIncome(state, inputs, ctx);
  let rent = 0;
  for (const a of Object.values(amounts.perAsset)) rent += a.rentNom;
  const payToday = fixed[0].pay + fixed[1].pay;
  const otherIncomeToday =
    rent +
    fixed.reduce(
      (s, f) => s + f.cpp + f.oas + f.gis + f.gains + f.db + f.survivorCpp + f.survivorDb,
      0,
    );
  const livingToday = inputs.spending.workingMonthlyNom * MONTHS_PER_YEAR;
  // Purchases are left out: savings or a new mortgage may pay for them.
  const assetCostsToday = amounts.cashOutNom - amounts.purchaseCashNom;
  const contributionsToday = inputs.accounts.reduce((s, a) => s + a.annualContributionNom, 0);
  return {
    payToday,
    otherIncomeToday,
    livingToday,
    assetCostsToday,
    contributionsToday,
    leftToday: payToday + otherIncomeToday - livingToday - assetCostsToday - contributionsToday,
  };
}
