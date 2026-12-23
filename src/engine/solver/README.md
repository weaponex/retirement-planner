# solver

## Overview

One household year, working or retired (A5), following the design's
[year solver](../../../docs/designs/retirement-planner.md#the-year-solver): the first-death
transfer, the start-of-year step, the owned assets' start of year, the rebalance, fixed income
and pay, required draws, the withdrawal solve with the two-pass pension split, the surplus,
contributions, price returns, the assets' end of year, and the invariants. Everything
here is in future dollars; the `TodayDollars` type may not be imported (lint).

## Interface

- `bisect.ts`: `bisect(f, lo, hi): { x, converged }` for a rising `f`; returns the feasible end.
- `startOfYear.ts`: `startOfYear(state, ctx)` (conversions, the LIRA unlock, TFSA room);
  `deathYear`, `firstRetirementYear`, `lastYear`, `spouseForYear`, `nextAccountId`.
- `incomeAssembly.ts`: `FixedIncome`; `assembleIncome(spouse, fixed, draws, realizedGains,
  operatingIncome?)` (a rental's operating income, which may be negative, is
  ordinary income; the spouse's carried non-capital losses become `lossDeductionNom`);
  `splitEligible(...)`; `noFixedIncome`.
- `yearSolve.ts`
  - `solveYear(state, inputs, ctx, variant, options?)`: a `SolvedYear`, `{ nextState, row,
    endState, taxed }`: the end-of-year state and each spouse's income after the split with the tax
    settled on it, which the final return reads. `noEstate()` fills `row.estate`. Throws
    `EngineIntegrityError` if the solve does not converge or an invariant fails. `options.fixedSplit` solves once at that split (tests); `options.ignoreRebalanceGains` treats the rebalance's gains as zero (the year-one sale tax, `gainsFor`).
  - Helpers: `prepareYear` (also runs the assets' `startOfYear` and drops losses older than
    `NON_CAPITAL_LOSS_YEARS`), `grossPayFor`, `fixedIncome` (a working spouse's pay after tax,
    from `workingTax`), `fixedTotal`, `plannedContributions`, `updateLosses`,
    `gainsFor`, `applyPriceReturns`, `advance`.

## Invariants

- The order within a year is the design's, with two choices made here: the first-death transfer
  runs before the conversions, so the survivor's age drives them. No account pays a yield (A29),
  so the year's whole return is applied after the draws and deposits (step 7); stage 3 decision
  S6's crediting of sheltered yields no longer applies.
- Two splits whose household tax differs by less than `SPLIT_TIE_TOLERANCE` are a tie, settled by
  the tie rule (stage 3 decision S5).
- A RRIF has no maximum; a LIF's limits are fixed at the start of the year.
- W is found by bisection between 0 and everything available, to `SOLVER_PRECISION` in at most
  `SOLVER_MAX_STEPS` steps. If everything is not enough, everything is drawn and the shortfall
  recorded.
- Stage D: once the withdrawal solve is done, the year's gap (what is still short after
  purchases and future costs, offered only when not every living spouse works, A28) or its money left over
  goes to the assets' `loanMonths`. What it borrows is `borrowedNom`; what it can't cover stays
  `shortfallNom`; what is left after repaying HELOCs is saved as before.
- The split is solved at last year's choice (no split in the first year), then searched and
  re-solved while the best split changes, up to `MAX_SPLIT_PASSES` (3) solves.
- Stage C (C1, C4): the need includes the year's long-term care costs (`careCostNom`, also
  `row.careNom`); `evaluate` puts them as `medicalExpensesNom` on the living spouse's return that
  gives the lower household tax, and the row records each return's claim.
- The solve's target is the spending need + the assets' cash out + contributions; cash in
  includes pay after tax and the assets' cash in (rent, sale proceeds).
- Stage PU: a purchase is judged like a future cost (EV6), and before them. What savings can't pay
  of it is offered to the HELOCs; if it still can't be paid in full, `solveYear` works the year out
  again without it (`events.leftOutAssetIds`, `leftOutNom`). A downsize is left out whole.
  `purchaseShortfallNom` and `purchaseDebtNom` stay 0, so the reference files keep their columns.
- Stage HC: a home stays as it is, not rented out, in a year the plan can't pay for the next one
  (HC4). With no home held, the rent entered is part of the year's cash out (`housingRentNom`).
- A spouse still working is taxed on their other income as `incomeTax(pay + other) −
  incomeTax(pay)` (A8) and left out of splitting (C2). Contributions come from working, living
  spouses after the price return: a TFSA within its room, the rest to non-registered.
- One person (Stage S): `fixedIncome` adds `paidSurvivorIncome` as CPP and eligible pension
  income; the split is never searched, as slot 1 is never alive. `startOfYear` gives the
  absent slot age 0.
- A surplus from sale money goes to the sellers by their proceeds; the rest goes by the blended
  shares, with rent counted as fixed income.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{bisect,yearSolve,startOfYear}.test.ts`; `tests/property/solver.test.ts`.

## Future plans (Stage EV)

- `solveYear` judges the year's event costs in list order: each that savings and HELOC room can pay
  in full is kept, the rest are left out (`leftOutIds`, `unaffordableNom`) and the year is solved
  again without them (EV6). `yearEvents` gathers the year's money in, premiums (part of the need),
  payouts and costs; `EventsYear` reports them on `YearRow.events`.
- Taxable money in is ordinary income for its recipient; tax-free money and payouts are saved like a
  surplus, in the recipient's accounts.
