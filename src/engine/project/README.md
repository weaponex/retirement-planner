# project

## Overview

Runs a whole plan at fixed returns: the first year's state, the spending need, the first-death
transfer, the final return and estate, and `runPath`, which solves every year, working or
retired, with the year solver (A5) and adds up the summary. Future dollars only, except `runPath`'s today's-dollar totals, which divide
by the deflator as plain numbers (M5).

## Interface

- `initialState.ts`: `initialState(inputs, ctx, variant)` (also the owned assets, no carried
  non-capital losses and no purchase debt); `yearMix(inputs, year, ctx)`; `accountYearMix` and
  `mixOfFor(inputs, year, ctx)` (each account's mix this year, AR-S3).
- `spendingNeed.ts`: `phaseIndex`, `monthlyNeed`, `spendingNeed(inputs, state, ctx)`: before the
  first retirement, 12 × `workingMonthlyNom` at the year's dollars (A5); during care, × the
  survivor share or 0 (C2).
- `care.ts` (Stage C): `inCare(inputs, o, year)` (the `care.years` years ending with the death
  year), `careCostNom(inputs, state, ctx)` (12 × each living spouse's monthly cost in care, at the
  year's dollars) and `usualShareInCare(inputs, state)` (C2).
- `death.ts`: `deaths(inputs)` (first death first); `transferAccounts(state, from, to)`;
  `firstDeathTransfer(state)`; `finalReturn(deceased, endState, yearIncome, yearTax, ctx,
  assetGainsNom?)`; `estate(endState, finalReturnTaxNom, property, ctx)`;
  `secondDeath(endState, taxed, inputs, ctx)`, which applies the same-year rollover when both die
  in one year and returns the row's `estate`.
- `runPath.ts`: `runPath(inputs, cfg, jurisdiction, variant, detail, options?): { rows, summary }`
  (`options.returnsFor(yearIndex)` gives a stress test's returns for each year through
  `YearContext.returns`, and `options.onRow` sees each row); a
  `WarningScan` reads each row as it is made and fills `summary.warningFacts`.

## Invariants

- `[initialState.ts]` Registered accounts and TFSAs are placed by the preset; non-registered
  accounts keep their entered positions until the first rebalance. Every spouse gets a
  non-registered account, so a surplus always has a home. An account already past its conversion
  age starts converted, opened the year before.
- `[runPath.ts]` Rows run from the plan start to the second death. The second death year's row
  carries the final return and the estate (`row.estate`, all 0 in other years); lifetime tax
  includes the final-return tax and probate; `afterTaxLegacyNom` is the estate's, and
  `legacyIsPreTax` is `false`.
- `[death.ts]` The final return is one return (T10): the deceased's income after the split plus
  every RRSP, RRIF, LIRA and LIF balance and the deemed non-registered gains (after the carried
  loss) and the owned assets' deemed gains, taxed once; the year's tax is subtracted. The estate
  is balances + property − mortgages − purchase debt (0 since Stage PU) − final-return tax −
  probate; probate
  follows the Estate Administration Tax Act (A12): non-registered balances + property −
  real-property mortgages.
- `[initialState.ts]` A slot that is not present (one person, Stage S) gets no account; its
  death never triggers `firstDeathTransfer`, and the one person's death is the second death.
- `[death.ts]` Accounts keep their id and change owner; a LIRA passes as an RRSP and a LIF as a
  RRIF (design A20: Reg. 909 lets the spouse move them, unlocked); the deceased's carried capital
  loss and non-capital losses are dropped; the TFSA transfer uses no room.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{runPath,death,spendingNeed}.test.ts`;
  `tests/property/{determinism,symmetry,zeroTax}.test.ts`. `runPath.test.ts` logs the time of a
  40-year run against the 45 ms budget (SR1-M3).

## Future plans (Stage EV)

- `runPath` counts a year short with `isShortYear` (EV8), and at the second death adds life
  insurance paid to a beneficiary to the after-tax legacy, outside probate (`death.ts`,
  `secondDeath(…, beneficiaryNom)`, EV10).
