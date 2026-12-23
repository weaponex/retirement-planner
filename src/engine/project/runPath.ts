// One run of the plan at fixed returns (design file 34; Result definitions).
// Builds one YearContext per year, runs every year through the year solver to
// the second death, files the final return and works out the estate
// in the second death year, and adds up the summary.
import type { Config } from '../config/load';
import type { Jurisdiction } from '../jurisdiction/types';
import type { NormalizedInputs, PlanSummary, Variant, YearContext, YearRow } from '../types';
import { makeDeflator } from '../units';
import { lastYear } from '../solver/startOfYear';
import { solveYear } from '../solver/yearSolve';
import { secondDeath } from './death';
import { initialState } from './initialState';
import { COVERED_TOLERANCE, isShortYear } from '../constants';
import type { ClassReturns } from '../invest/returns';
import { factsOf, WarningScan } from '../warnings/evaluate';

export interface PathResult {
  /** Every year's row with `detail: 'full'`; empty with `'summary'`. */
  rows: YearRow[];
  summary: PlanSummary;
}

export { COVERED_TOLERANCE };

/** Stage R: random returns by year index, and a callback for each row as it is made. */
export interface PathOptions {
  returnsFor?: (yearIndex: number) => ClassReturns;
  onRow?: (row: YearRow, yearIndex: number) => void;
}

export function runPath(
  inputs: NormalizedInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
  variant: Variant,
  detail: 'full' | 'summary',
  options: PathOptions = {},
): PathResult {
  const deflator = makeDeflator(cfg);
  const ctxFor = (yearIndex: number): YearContext => ({
    yearIndex,
    deflator,
    cfg,
    jurisdiction,
    ...(options.returnsFor && { returns: options.returnsFor(yearIndex) }),
  });
  const end = lastYear(inputs);

  let state = initialState(inputs, ctxFor(0), variant);
  const rows: YearRow[] = [];
  let lifetimeTaxNom = 0;
  let lifetimeTaxToday = 0;
  let payTaxNom = 0;
  let payTaxToday = 0;
  let totalShortfallNom = 0;
  let totalShortfallToday = 0;
  let firstShortfallYear: number | undefined;
  let clawbackYears = 0;
  let savedToTfsaNom = 0;
  let lastRow: YearRow | undefined;
  // Every run's warnings, read one row at a time (M1).
  const scan = new WarningScan(inputs, cfg);

  while (state.year <= end) {
    const ctx = ctxFor(state.yearIndex);
    // Every year, working or retired, runs through the year solver (A5).
    const solved = solveYear(state, inputs, ctx, variant);
    const { nextState } = solved;
    // Step 8: the final return and the estate, in the second death year.
    const row: YearRow =
      state.year === end
        ? {
            ...solved.row,
            estate: secondDeath(
              solved.endState,
              solved.taxed,
              inputs,
              ctx,
              solved.row.events.payoutToBeneficiaryNom,
            ),
          }
        : solved.row;
    // Today's-dollar totals: each year's amount ÷ that year's deflator (M5).
    // Lifetime tax includes the final-return tax and probate.
    const f = deflator(state.yearIndex);
    const tax =
      row.spouse[0].taxNom +
      row.spouse[1].taxNom +
      row.estate.finalReturnTaxNom +
      row.estate.probateNom;
    lifetimeTaxNom += tax;
    lifetimeTaxToday += tax / f;
    payTaxNom += solved.payTaxNom;
    payTaxToday += solved.payTaxNom / f;
    // A short year (Stage EV, isShortYear); the total counts money the plan could not
    // provide: spending not covered and Future plans costs left out (EV6).
    if (isShortYear(row)) {
      const missed = row.shortfallNom + row.events.unaffordableNom;
      totalShortfallNom += missed;
      totalShortfallToday += missed / f;
      firstShortfallYear ??= row.year;
    }
    if (row.spouse[0].clawbackNom > 0 || row.spouse[1].clawbackNom > 0) clawbackYears += 1;
    for (const [id, a] of Object.entries(row.accounts)) {
      if (state.accounts.find((x) => x.id === id)?.type === 'tfsa') savedToTfsaNom += a.depositsNom;
    }
    scan.add(row);
    options.onRow?.(row, state.yearIndex);
    if (detail === 'full') rows.push(row);
    lastRow = row;
    state = nextState;
  }

  return {
    rows,
    summary: {
      spendingCovered: firstShortfallYear === undefined,
      ...(firstShortfallYear !== undefined && { firstShortfallYear }),
      totalShortfallNom,
      totalShortfallToday,
      lifetimeTaxNom,
      lifetimeTaxToday,
      payTaxNom,
      payTaxToday,
      afterTaxLegacyNom: lastRow?.estate.afterTaxLegacyNom ?? 0,
      legacyIsPreTax: false,
      clawbackYears,
      savedToTfsaNom,
      warningFacts: factsOf(scan.finish(firstShortfallYear === undefined)),
    },
  };
}
