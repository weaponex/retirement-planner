# assets

## Overview

Owned assets (Stage A; design: Assets): a home, cottage, rental, vehicle or other asset, each
with an owner, a value, an optional mortgage and events (buy, sell, downsize, sell at the first
death). Asset state changes only in this folder (A1). The year solver calls `startOfYear` before
the withdrawal solve and `endOfYear` after it; the second death reads `atSecondDeath`. Future
dollars only.

## Interface

- `kinds.ts`: `KINDS` (per kind: `principalResidence`, `personalUse`, `incomeProducing`, `noTax`,
  `realProperty`), `ASSET_KINDS`, `isPersonalUse(kind, otherUse?)`.
- `mortgage.ts`: `monthlyRate(rate)` (`(1 + rate/2)^(1/6) − 1`, compounded twice a year);
  `loanMonthlyRate(rate, kind)` (a vehicle loan: `rate ÷ 12`, compounded monthly, A14);
  `yearSchedule(balance, rateMonthly, payment)`: 12 payments, the last capped at what is owed.
- `tax.ts`: `gainOnSale(asset, proceedsNom)`: 0 for a principal residence, a vehicle or a
  personal-use asset sold at a loss; otherwise proceeds less cost.
- `step.ts`:
  - `initialAssets(inputs)`: the assets held at the plan start;
  - `startOfYear(state, inputs, ctx) → { state, amounts }`: the first-death handover, the year's
    events (sales before purchases), then the mortgage schedule, rent and costs at the year's
    dollars; `amounts` (`AssetYearAmounts`) carries the cash in and out, each spouse's rent and
    sale gains, and each owner's sale proceeds;
  - `endOfYear(state, amounts)`: growth on each held asset;
  - `yearRecord(state, amounts)`: the row's `OwnedAssetYear` list;
  - `atSecondDeath(assets)`: deemed gains, property value, real-property mortgages and all
    mortgages, for the final return and the estate.

## Invariants

- `[step.ts]` Per asset each year: start + purchase + growth − sale = end. Per mortgage: start +
  new + interest − payments − payoff = end, never below 0. A sold asset, or one not yet bought,
  holds $0.
- `[step.ts]` Joint assets are owned half each; on the first death the survivor takes the
  deceased's share. A "sell at first death" asset is sold on January 1 of the year after the
  first death, if that year is in the plan (A2).
- `[step.ts]` A sale repays the asset's mortgage from the proceeds; a vehicle's yearly
  replacement cost is a cost, not a purchase (A10).
- The probate base (Ontario, A12) is non-registered balances + property − real-property
  mortgages; `atSecondDeath` reports the parts.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{assetsMortgage,assetsTax,assetsStep}.test.ts`,
  `tests/property/assets.test.ts`, `tests/reference/referencePlanAssets.test.ts`.
