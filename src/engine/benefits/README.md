# benefits

## Overview

Government and workplace pension payments for one spouse and one year: CPP, OAS, GIS and Ontario
GAINS, defined-benefit pensions, and the survivor benefits that start after the first death. Formulas follow the
design's [Accounts](../../../docs/designs/retirement-planner.md#accounts) section; every
coefficient comes from config.

## Interface

- `residence.ts` (AR-H2, AR-H4): `cppAt65FromStart`, `cppAtStartFrom65` (the start-age
  adjustment both ways) and `residenceYears(birthYear, arrivedYear, cfg)` (years after
  `federal.oas.residence.from_age` by 65, capped at the full years).
- `cpp.ts`
  - `yearShare(startAge, age, birthMonth)`: 0 before the start year, (12 − birth month) ÷ 12 in
    it, 1 after. Shared by every benefit.
  - `cppAdjustment(startAge, ctx)`: lower per month before 65 (`federal.cpp.adjust.early_per_month`),
    higher per month after (`late_per_month`); the start age is clamped to
    `federal.cpp.start.earliest..latest`.
  - `cppFullYear(estimateAt65, startAge, ctx)`, `cppAt(estimateAt65, startAge, age, birthMonth, ctx)`.
- `oas.ts`: `oasFullYear(residenceYears, startAge, ctx)`, `oasAt(residenceYears, startAge, age,
  birthMonth, ctx)`, including the increase from `federal.oas.increase_age`, pro-rated in its
  first year.
- `gis.ts` (Stage G): `gisAndGains(case, ownIncome, combinedIncome, paidShare, ctx): { gis, gains }`
  for one of the cases `single`, `both_oas` and `spouse_no_oas`; `incomeForGis(income, ctx)`, the
  income for GIS from a year's return (OAS Act s. 2); `employmentExemption(pay, ctx)`.
- `db.ts`: `dbPayment(db, age, birthMonth, ctx, alive): { lifetime, bridge, total }`.
- `survivor.ts`: `survivorBenefits(deceased, survivor, ctx): { cpp, db }`; for one person
  (Stage S, S3) `paidSurvivorIncome(income, age, ownCpp, ctx): { cpp, db }`, the survivor
  income already being paid: CPP with inflation, the DB share by its indexing; and
  `capWithOwnCpp`, the one cap both use.
- `dbSurvivorBase(db, age, ctx)` (`db.ts`): the full-year pension a survivor's share is taken from.

## Invariants

- `[constants.ts:BENEFIT_REFERENCE_AGE]` The CPP estimate and the OAS base refer to age 65, set
  by the design's input and key definitions; start-age adjustments count months from there.
- Payments start the month after the start birthday; the first year is pro-rated.
- CPP and OAS grow with the deflator. A DB pension with `full` indexing grows with the deflator;
  `fixed` grows by `indexRate` from its start age; `none` stays flat.
- `[gis.ts]` GIS uses last year's income for GIS and is paid for the months OAS is paid; the
  top-up at its highest is worked out from the published cut-off (GS3). GAINS is paid only with
  GIS. Neither is taxed: GIS is in net income and deducted from taxable income.
- The DB bridge pays until the end-age birthday month (the end year pays birth month ÷ 12).
- `[survivor.ts]` While the survivor's own CPP is paid, the percentage part of the survivor benefit is reduced by the lesser of `federal.cpp.survivor.own_pension_offset` × it and × the survivor's own pension at 65 (CPP s. 58(2)); the deceased's pension is taken at 65 (s. 58(3)).
- `[survivor.ts]` The survivor's own CPP plus the survivor benefit never exceeds
  `federal.cpp.survivor.max_combined` (FR-M11).

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{cpp,oas,db,survivor,gis}.test.ts`.
