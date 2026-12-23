# assets

## Overview

Owned assets (Stage A; design: Assets): a home, cottage, rental, vehicle or other asset, each
with an owner, a value, an optional mortgage and events (buy, sell, downsize, sell at the first
death). A home, cottage or rental can carry one HELOC or reverse mortgage, drawn when savings
fall short (Stage D; design: Borrowing against property). Asset state changes only in this
folder (A1). The year solver calls `startOfYear` before
the withdrawal solve and `endOfYear` after it; the second death reads `atSecondDeath`. Future
dollars only.

## Interface

- `kinds.ts`: `KINDS` (per kind: `principalResidence`, `personalUse`, `incomeProducing`, `noTax`,
  `realProperty`, `canBorrow`), `ASSET_KINDS`, `isPersonalUse(kind, otherUse?)`.
- `mortgage.ts`: `monthlyRate(rate)` (`(1 + rate/2)^(1/6) − 1`, compounded twice a year);
  `loanMonthlyRate(rate, kind)` (a vehicle loan: `rate ÷ 12`, compounded monthly, A14);
  `yearSchedule(balance, rateMonthly, payment)`: 12 payments, the last capped at what is owed;
  Stage D: `helocMonthlyRate(rate)` (`rate ÷ 12`), `monthsLeft(balance, rateMonthly, payment)`
  and `renewedPayment(balance, oldRateMonthly, payment, newRateMonthly)` (D6).
- `tax.ts`: `gainOnSale(asset, proceedsNom)`: 0 for a principal residence, a vehicle or a
  personal-use asset sold at a loss; otherwise proceeds less cost.
- `step.ts`:
  - `initialAssets(inputs)`: the assets held at the plan start;
  - `startOfYear(state, inputs, ctx, excluded?) → { state, amounts }`: the first-death handover, the year's
    events (sales before purchases), then the mortgage schedule, rent and costs at the year's
    dollars; `amounts` (`AssetYearAmounts`) carries the cash in and out, each spouse's rent and
    sale gains, and each owner's sale proceeds, and the purchases in the order they are judged
    (PU6); `excluded` names the future costs and properties left out of the year;
  - `loanMonths(state, amounts, inputs, gapNom, surplusNom)` (Stage D, D19): the year's gap or
    money left over spread over 12 months; each month charges interest on the opening balance,
    draws HELOCs then reverse mortgages up to their limits, or repays HELOCs; returns what was
    borrowed, repaid and charged beyond the January 1 interest, and what is still short or left;
  - `endOfYear(state, amounts)`: growth on each held asset;
  - `yearRecord(state, amounts)`: the row's `OwnedAssetYear` list;
  - `atSecondDeath(assets)`: deemed gains, property value, real-property mortgages (with what
    is owed on loans) and all mortgages, and `propertyLoansNom`, for the final return and the
    estate.
- `assetCash(year)`: an asset year's rent, sales and costs as cash, for the income chart and the
  audit workbook. The result types `StartOfYear`, `LoanMonths` and `AtSecondDeath` are beside the
  functions that return them.

## Invariants

- `[step.ts]` Per asset each year: start + purchase + growth − sale = end. Per mortgage: start +
  new + interest − payments − payoff = end, never below 0. A sold asset, or one not yet bought,
  holds $0.
- `[step.ts]` Joint assets are owned half each; on the first death the survivor takes the
  deceased's share. A "sell at first death" asset is sold on January 1 of the year after the
  first death, if that year is in the plan (A2).
- `[step.ts]` A sale repays the asset's mortgage from the proceeds; a vehicle's yearly
  replacement cost is a cost, not a purchase (A10).
- `[step.ts]` Stage D: a loan's limit is `limitPct` × the value on January 1; a reverse mortgage
  opens when the youngest living owner reaches `fromAge`. A HELOC's interest on the January 1
  balance is a cost in `cashOutNom`; a reverse mortgage's is added to what is owed. A draw
  never takes what is owed above the limit. A sale repays the loan after the mortgage; a first
  death changes nothing (D14, D15). A renewal keeps the mortgage's end date (D6).
- `[step.ts]` A HELOC's part borrowed to invest (`loanInvestNom`, D20 to D23) is interest only: its
  interest is paid with the rest and goes to `bySpouse[o].interestDeductionNom` for whoever owns
  the investments (the survivor after a death), which the solver takes off operating income. It
  takes room under the limit, is never repaid from money left over, and a sale repays it.
- The probate base (Ontario, A12) is non-registered balances + property − real-property
  mortgages; `atSecondDeath` reports the parts.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{assetsMortgage,assetsTax,assetsStep}.test.ts`,
  `tests/property/assets.test.ts`, `tests/property/borrowing.test.ts`,
  `tests/reference/referencePlanAssets.test.ts`, `tests/reference/referencePlanBorrowing.test.ts`.

## Future plans (Stage EV)

- `startOfYear` applies renovations (value and, on a cottage or rental, tax cost) and inherited
  properties, and leaves out a renovation on a property not held (`noYearIds`).
- `loanMonths` draws event costs on HELOCs after living costs each month: the tied property's HELOC
  first, never the investment part or a reverse mortgage. Each HELOC keeps its event part apart, and
  a deductible part per rental; repayments come off the parts in proportion, and a sale repays them
  all. Interest on a rental's deductible part is deducted by its owners (EV7).
- Only this folder changes asset state; the solver passes it the event gaps.

## Changes to the home (Stage HC)

- `startOfYear` turns a home into a rental on its `rent_out` event, after the year's sales and before
  its purchases (HC2): the state's kind becomes `rental` and its tax cost its value that day (HC7), and
  no money moves. Always read the kind from the state, never from the inputs. If the home bought that
  year is left out, the current one isn't rented out (HC4).
- With a downsize, a sale is the later sale of the new home, with its own selling costs (HC1).
- While no home is held and a living spouse is at home, the rent of the home left last
  (`housingAfter`) is part of `cashOutNom`, and is `housingRentNom` alone (HC5).
- Tests: `tests/unit/homeChanges.test.ts`, `tests/reference/referencePlanHome.test.ts`.
