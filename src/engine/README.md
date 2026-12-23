# Engine

## Overview

The calculation engine: pure TypeScript with no screen or store code. This folder holds the
engine-wide settings (`constants.ts`), the data contracts (`types.ts`) from the design's
[Data contracts](../../docs/designs/retirement-planner.md#data-contracts), the dollar conversions
(`units.ts`) and the runtime invariants (`invariants.ts`). The subfolders load the rule values,
compute tax, model accounts, benefits and investments, choose withdrawals, solve each year and run
a whole plan, run the variants and build the screens' `Result`. `index.ts` is the entry point the
Worker calls.

## Interface

- `constants.ts`: engine settings, not rule values:
  - `COVERED_TOLERANCE` (a year counts as covered when under $0.01 short);
  - `MONTHS_PER_YEAR`, `SOLVER_PRECISION`, `SOLVER_MAX_STEPS` (40: enough to narrow $10 billion
    to $0.01);
  - `SPLIT_STEP`, `MAX_SPLIT_PASSES` (3), `SPLIT_TIE_TOLERANCE`;
  - `INVARIANT_TOLERANCE`, `WEIGHT_SUM_TOLERANCE`;
  - `CONFIG_YEAR_MIN`, `CONFIG_YEAR_MAX`, `MAX_FEE` (fee-level schema bound), `OVERRIDE_RANGES`
    (rule-override ranges by unit);
  - `BENEFIT_REFERENCE_AGE` (65: the age the CPP estimate and OAS base refer to);
  - Stage A: `MORTGAGE_COMPOUNDINGS_PER_YEAR` (2: Canadian fixed-rate mortgages),
    `NON_CAPITAL_LOSS_YEARS` (20: how long a rental loss carries forward), `MAX_OWNED_ASSETS`
    (6, A3).
- `types.ts`:
  - `YearContext { yearIndex, deflator, cfg, jurisdiction }`, passed to every function that reads
    or indexes rule values;
  - `TaxableIncome`; the plan contracts (`PlanInputs` and its parts, `RuleOverrides`);
    `NormalizedInputs` (every `…Today` field as `…Nom`);
  - the engine state: `PlanState`, `AccountState`, `PositionState`, `SpouseYearState`,
    `SplitChoice`, `Draw`, `Variant`, `Death`, `YearInProgress`, `IntegrityFailure`;
  - the owned assets (Stage A): `OwnedAssetInput`, `NormalizedOwnedAsset`, `AssetEvent`,
    `OwnedAssetState` (in `PlanState.ownedAssets`; `PlanState.purchaseDebtNom` stays 0 since Stage PU),
    `AssetYearAmounts` and the row's `OwnedAssetYear`; each spouse's `nonCapitalLosses`;
  - borrowing against property (Stage D): `PropertyLoanInput` (`borrowing` on a home, cottage
    or rental), `MortgageRenewal` (`renewals` on a mortgage), their normalized forms, the
    state's `loanBalanceNom` and `renewals`, and the loan fields of `OwnedAssetYear`,
    `EstateYear.propertyLoansNom` and `YearRow` (`borrowedNom`, `loanRepaidNom`,
    `loanExtraInterestNom`);
  - the results: `YearRow` (with `AccountYear`, `SpouseYear` and `EstateYear`), `PlanSummary`,
    `StrategyResult`; for the screens, `Result`, `Comparison`, `Tips`, `Tip`, `EngineError` and
    `Warning` (with `WarningCode` and `WarningUnit`);
  - the id unions, including `EngineAccountType` (adds `rrif` and `lif`).
- `units.ts`: `TodayDollars` and `FutureDollars` (branded), `makeDeflator(cfg)`,
  `normalizeInputs(inputs, cfg)` (also resolves gross pay, the CPP estimate at its start
  age, the year of arrival, group spending amounts, living costs while working, and each owned
  asset: its growth rate, new mortgages at the purchase year's dollars and its events, sorted by
  year with sales before purchases, A2; a loan's monthly rate and opening year, and each mortgage's
  renewals, Stage D; each spouse's care period, and a sale "when care starts" in the year
  `nobodyHomeYear(inputs)` gives, Stage C), `toDisplay(rows, deflator)`.
- `index.ts`: `runPlan(inputs, { revision, appVersion, today }): Result` (overrides applied,
  config rebased, inputs normalized, then `simulate` and the `results` functions);
  `runTips(inputs, result): Tips` (the computed tips, from `warnings/tips.ts`); `runStressTests(inputs):
  StressTestOutcome[]` (What if, from `stressTests/`: the plan, the three stress tests of WI11, and Early death when it applies, EV12); `engineError(error, revision,
  appVersion): EngineError`; and the re-exports `loadConfig`, `applyRuleOverrides`,
  `configStatus`, `configDefaults`, `normalizeInputs`, `toDisplay`.
- `index.ts` also has `firstYearBudget(inputs)`, the first year's working budget (A26) from
  `budget.ts`'s `workingBudget`.
- `units.ts` also has the timing rules the screens share with the engine: `resolveWhen`,
  `purchaseTiming`, `downsizeTiming`, `downsizeLimits` (PU4) and `policyTerm` (EV21).
- `invariants.ts`: `EngineIntegrityError`, `failedChecks(next, row, checks)`,
  `checkYear(prev, next, row, ctx, checks)`.
- Subfolders:
  - [config](./config/README.md): the key list, schema, loading, rebasing, rule overrides and
    typed reads of rule values.
  - [jurisdiction](./jurisdiction/README.md): federal tax and the `Jurisdiction` interface
    (Ontario tax and LIF values).
  - [tax](./tax/README.md): `personalTax`, table arithmetic and pension splitting.
  - [benefits](./benefits/README.md): CPP, OAS, DB and survivor benefits.
  - [accounts](./accounts/README.md): RRSP/RRIF, LIRA/LIF, TFSA and non-registered rules.
  - [invest](./invest/README.md): returns, the growth-to-safety shape, placement and rebalancing.
  - [assets](./assets/README.md): owned assets (Stage A): homes, cottages, rentals, vehicles and
    other assets, with their mortgages, events and sale gains; HELOCs, reverse mortgages and
    mortgage renewals (Stage D).
  - [withdraw](./withdraw/README.md): the withdrawal strategies and the surplus.
  - [solver](./solver/README.md): one household year, working or retired.
  - [project](./project/README.md): a whole plan (`runPath`).
  - [simulate](./simulate/README.md): the user's plan, the strategies and the baseline.
  - [results](./results/README.md): the goals, comparisons, year-one sale tax and estate figures.
  - [stressTests](./stressTests/README.md): the plan, three stress tests (WI11) and Early death (EV12).
  - [warnings](./warnings/README.md): the warnings and notices (`ORDER` in
    `definitions.ts` lists them) and their computed tips.

## Invariants

- `[constants.ts header]` This is the only engine file exempt from the no-magic-numbers lint
  rule. Rule values never appear here; they come from `config/`.
- `[types.ts header]` Money fields ending in `Today` are in today's dollars; fields ending in
  `Nom` are in future dollars.
- `[types.ts:YearContext]` `yearIndex` is 0 in the plan's start year. `deflator(t)` is
  (1 + inflation)^t. `cfg` has rule overrides applied and is rebased to the plan start.
- `[units.ts]` Today's dollars are valued at January 1 of the plan's start year, so
  `normalizeInputs` changes names, not amounts; indexing happens later through the deflator. DB
  amounts with `fixed` or `none` indexing are nominal already.
- `[units.ts:padSpouses]` A one-person plan (Stage S) is padded to two slots: slot 1 is
  `present: false`, dead the year before the plan starts, age 0, owning nothing. There is no
  first death, so no transfer, computed survivor benefit or survivor percentage; survivor income
  already being paid is `survivorIncome` on slot 0.
- `[budget.ts]` The working-years budget (A26) applies while everyone present works: both
  spouses, or the one person.
- `[units.ts:toDisplay]` Row *i* is year index *i*; every `…Nom` field (and the per-account
  `withdrawals`) is divided by `deflator(i)` and renamed `…Today`; year-end balances
  (`balancesEndNom`, each account's `endNom`, each asset's `endNom` and `mortgageEndNom`) use
  `deflator(i + 1)` (AR2-R1).
- Run order (design: Config contract): `applyRuleOverrides`, then `rebaseConfig`, then
  `normalizeInputs`.
- `[invariants.ts]` Every year of every run is checked within `INVARIANT_TOLERANCE`: spending met
  or a shortfall recorded, each account's identity, the household identity (with pay, asset cash
  in and out, and contributions), each purchase paid in full or left out (`checkLeftOut`, PU1), each asset's and each mortgage's
  identity (a mortgage never below 0; an asset not held holds $0), no negative holding, RRIF/LIF
  limits, and TFSA room. Stage D adds what is borrowed and repaid to the spending check and the
  household identity, and checks each loan: start + interest − paid + drawn − repaid − paid at a
  sale = end, and no draw above the limit.
- `[types.ts:AccountInput.id]` Has the form `<type>-<owner>-<n>`; ids are kept when an RRSP
  converts or an account changes owner.
- `types.ts` declares shapes only. The validation ranges in the design's Data contracts are
  in `src/state/persistence/planSchema.ts`.
- `[eslint.config.js]` No file under `src/engine` may import from `ui/` or `state/`, and
  `solver/`, `project/` and `simulate/` may not import `TodayDollars`.

## Side Effects

- None. `invariants.ts` throws `EngineIntegrityError` on a failed check; nothing else has effects.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/{units,invariants}.test.ts`; the property tests in `tests/property/`.

## Future plans (Stage EV)

- `types.ts`: `When` (a sale's timing) and `EventWhen` (`{ year }` or `{ age, spouse }`);
  `FutureEventInput` (renovation, inheritance in cash, life insurance, extra cost, extra money in);
  `CashEvent`, `EventCost`, `EventsYear` and `YearRow.events`; the HELOC's event parts on
  `OwnedAssetState` (`loanEventNom`, `loanEventDeductibleNom` by rental).
- `units.ts`: `resolveWhen` turns a timing into a year; `normalizeEvents` gives each event's
  cash by year, in list order, with premiums and payouts from `policyEvents` (EV9, EV10).
- `constants.ts`: `MAX_FUTURE_EVENTS` (20 a scenario) and `isShortYear`, the one short-year
  check (a shortfall, or interest the HELOC lent on the event part, EV8), used by `runPath`,
  `compare`, the warnings and the tips.
- Event costs are all or nothing: one that savings and HELOC room can't pay in full is left out and
  its year solved again (EV6). The fifth reference plan, `tests/fixtures/reference-plan-events/`,
  checks every event kind year by year (EV17).
