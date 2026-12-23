# state

## Overview

The plan store and everything the screens need to edit a plan (design file 42;
[Components and data flow](../../docs/designs/retirement-planner.md#components-and-data-flow)).
The store holds the plan being edited, raises a revision on every change, and 500 ms after the
last change sends a ready plan to the engine Worker. A reply for an older revision is dropped.

## Interface

- `draft.ts`: `PlanDraft` (`PlanInputs` with empty numbers allowed while typing); `getAt`,
  `setAt`, `deleteAt` by input path (accounts and owned assets are addressed by id:
  `accounts.rrsp-0-1.balanceToday`, `ownedAssets.<id>.valueToday`).
- `readiness.ts`: `readyToRun(draft, cfg?)`: the plan schema plus the mix sum; fills a one total
  of 0 in category mode, drops an empty living-costs-while-working field unless both spouses
  still work after the start year, and drops each asset's fields its kind and events don't use
  (an empty loan balance owed today is $0, D18; an empty amount borrowed to invest is none, and its owner is dropped, D20); otherwise the `missing` list, each with `message` ("Name: problem",
  for Results) and `short` (the problem alone, in plain words in the field's units, shown under the
  field; `plainIssue`, RA5).
- `spendingScale.ts`: `scaleRetirementSpending(spending, k)`, the Results spending slider (RA3):
  every retirement amount times `k`, rounded to the dollar; living costs while working stay.
- `store.ts`: `createPlanStore({ cfg, connect, now?, initial?, recovered? })` (`initial` a draft or a
  plan file); `statusOf(state)`
  (`incomplete`, `updating`, `up_to_date`, `error`); `RUN_DELAY_MS`; `inputAt`.
  Actions: `setInput`, `clearInput`, `setRule`, `resetRule`, `resetAllRules`, `loadPlan` (also clears `chartTops`), `holdChartTop` (raises a chart's held scale, never lowers it), `chooseMix`,
  `addDcPension`, `chooseAccountMix`, `shareAccountMix` (one mix for every account, AR2-S1),
  `setGroupAmount`,
  `setSpendingMode`, `addAccount`, `removeAccount`, `addDbPension`, `removeDbPension`, `setView`,
  and for Stage A `addOwnedAsset(kind)` (returns the new id, or nothing at the limit of 6),
  `removeOwnedAsset`, `setAssetCostsExcluded`, and for Stage S `setHousehold('single' |
  'couple')` (returns what blocks one person, `HouseholdBlock[]`, each with its path), with
  `householdBlocks(draft)`. Stage SC (saved scenarios): `scenarios`, `openScenarioId`, the
  plan-wide `revision` and each scenario's `changedAt` (`inputsRevision` stays, as the open
  scenario's), `others` (each other scenario's result, stress tests, error or missing list),
  `lastExportedAt`, `changedSinceExport`, `recovered`; actions `newScenario`, `openScenario`,
  `renameScenario`, `deleteScenario`, `markExported`, `dismissRecovered`, `dismissDroppedRules`; `loadPlan(plan, {
  keepExportDate })` replaces every scenario. A second engine client runs the other scenarios.
- `scenarios.ts` (Stage SC): `ScenarioEntry`, `PlanFile`, `MAX_SCENARIOS`, `MAX_SCENARIO_NAME`,
  `SHARED_PATHS` and `isSharedPath` (the one list of shared fields, SC3), `NOT_COMPARED`,
  `sharedOf`, `syncShared(before, after, other, cfg)`, `keepRetirementAge`, `fillLifeExpectancy`,
  `nextScenarioId`, `validName`, `defaultScenarioName`, `singleScenario`, `toPlanFile`.
- `ages.ts`: the ages the pickers offer (UX9, UX12). `homeSteps.ts`: what the plan does with a home
  later, and `unansweredHome` (Stage HC). `policies.ts`: each life insurance policy, its premiums and
  what it does (EV21). `scenarioDifferences.ts`: "What differs" (SC8), each shown by its kind from
  `differenceKinds.ts`.
- `othersQueue.ts` (Stage SC): `createOthersQueue()`, which picks the next stale other scenario
  for the second engine client, one at a time in list order, after the open scenario's first
  message (SC9).
- `defaults.ts`: `emptyPlan(cfg, today)` (eight $0 accounts, CPP and OAS at 70, no owned assets),
  `newAccount`, `newOwnedAsset(kind, id)`, `ASSET_KIND_NAMES`, and for Stage D
  `ADDABLE_ASSET_KINDS` (home, cottage, rental: what "Add asset" offers, D9, D10),
  `BORROWING_KINDS` and `newPropertyLoan(kind, ownedNow, prev?)`, `STARTING_ACCOUNT_TYPES`,
  `defaultLifeExpectancy(sex, age, cfg)`, `startingMix`.
- `changeSummary.ts`: `changeSummary(previous, current, edits, draft)` (the headline numbers, and
  warnings added or cleared by id), `describeEdits`.
- `labels.ts`: `fieldLabel(path, draft)`, `possessive(name)` ("Your" for one person), with the
  loan's fields and "renewal N year" or "rate" (Stage D). `categories.ts`: the 29 persisted category ids, the group ids and `groupOf`.
- `mix.ts`: `setMixShare` (the sliders), `mixTotal`. `format.ts`: money and percent formats.
- `persistence/planSchema.ts`: the zod schema with the input ranges and the caps; the owned-asset
  rules (each kind's fields and events, one home held at a time, at most 6 assets, unique ids;
  Stage D: a loan only on a home, cottage or rental, a reverse mortgage's opening age, a balance
  owed today only on a property owned now, and up to 10 renewals in the mortgage's years, one a
  year; Stage C: a care period of 1 to 15 years per spouse, and "sell when care starts" only on
  real estate with a care period)
  and living costs while working, required when the first retirement is after the start year.
- `persistence/exportImport.ts`: `exportPlan(file, meta)` (every scenario, schema version 4; named
  by `exportFileName(inputs, now)`: the names in the plan and the local time to the second;
  returns `problem` when the file fails the check, and writes it anyway) and
  `importPlan(text, fileName)` (`{ ok, file }`; a version 1 file opens as one scenario), the
  export file and its check (AR2-X1, AR2-X2, SC7). A file saved before Stage A (no
  `ownedAssets`, or an `estate.homeValueToday`) is refused (A7).
- `persistence/planFileSchema.ts` (Stage SC): `planFileSchema` and `planFileProblem(file)`, the one
  check on a plan file (1 to 3 scenarios, ids, names, the open one, each draft's shape, the
  shared fields equal), used by import, start-up, autosave and Export.
- `persistence/storage.ts` (stage 7, Stage SC): `STORAGE_KEY` (`rp.plan.v4`), the
  older `V3_KEY`, `V2_KEY` and `LEGACY_KEY` (read when there is none, never written), `BACKUP_KEY` and
  `BACKUP_KEY_2`, `browserStorage()`,
  `savedText(file)`, `readSaved(storage, { appVersion, now })` (`{ file?, recovered? }`: an
  unreadable save is copied to a backup key first, then `recoverPlan` keeps what it can),
  `readSavedText(text)`, `writeSaved(storage, file)`, `startAutosave(store, { storage, appVersion,
  now?, delayMs?, events? })` (saves a second after a change of the inputs, the scenarios, the
  open scenario or the export date; never a plan that fails the check, which sets the `invalid`
  save problem; another tab's save becomes `offerOtherTab`; a failed save sets `saveProblem`)
  and `askToKeep(navigator.storage)`.
- `samplePlan.ts` (stage 7): `samplePlan(cfg, today)`, the made-up couple Alex and Sam (file 44,
  P1).
- `react.ts`: `PlanStoreContext`, `usePlan(selector)`.

## Invariants

- `[store.ts]` Every action that changes `inputs` raises `inputsRevision`; a result, tips, What if's
  stress tests or error whose revision is not the latest is ignored. A new result clears the stress tests.
- `[store.ts:change]` Every change goes through `change()`, which applies `syncShared` to every
  other scenario, so the shared fields (`SHARED_PATHS`) are always equal in every scenario (G-SC2).
  A reply from either engine client counts only for its scenario at that scenario's `changedAt`.
- `[persistence/storage.ts]` Autosave never writes a plan that fails `planFileSchema`, and an
  unreadable save is never overwritten before it is copied to a backup key.
- `[store.ts:withUsableRules]` Every plan loaded, and the one opened at start-up, loses the changed
  rule values the app can't use; `droppedRules` lists them until the notice is closed.
- `[store.ts:fillLifeExpectancy]` An empty target is filled once, when birth year and sex are both
  set; a typed target is never replaced.
- `[store.ts:setSpendingMode]` Both sets of spending values are kept; "One total" starts from the
  category sum only while it is empty.
- `[store.ts:onResult]` A plan load produces no change summary.
- `[store.ts:setHousehold]` One person (S2) is refused while spouse 2 owns an account with
  anything entered, a pension, or an asset alone or jointly, or an asset is sold at the first
  death; spouse 2's empty starting accounts are removed with it. Two people again: a new spouse 2
  with its starting accounts, and survivor income is dropped.
- `[readiness.ts]` Empty survivor income amounts mean none; the indexing applies only with a
  DB share.
- `[react.ts]` A selector passed to `usePlan` must return stored values, not new arrays or objects,
  or React re-renders forever.

## Side Effects

- `store.ts` schedules runs with `setTimeout` and calls the engine client passed to it.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Unit tests: `tests/unit/planState.test.ts`, `tests/unit/store.test.ts`

## Future plans (Stage EV)

- Saves are version 4 under `rp.plan.v4` (HC8). With none there, the app reads `rp.plan.v3`, then
  `rp.plan.v2`, then `rp.plan.v1`, and leaves the old saves in place; imports accept versions 1 to 4.
- `futureEvents` is a per-scenario list (`ID_LISTS`, ids `ev-<n>` never reused across
  scenarios); `newFutureEvent` makes one. The store's `addFutureEvent`, `removeFutureEvent` and
  `copyToScenarios` (EV16, which refuses a scenario with no room or without the property).
- `tabFor(path, draft)` sends events, purchases, inheritances, sales, downsizes and every field
  of a property not owned now to the Future plans tab (EV2); a life insurance policy goes to
  Spending (EV21), so pass the draft.
- The sample plan has a renovation, an inheritance and a term policy on Alex.
