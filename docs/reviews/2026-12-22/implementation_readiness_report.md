# Stage 9 review: Implementation Readiness Test, Stage EV

**Target:** `docs/designs/retirement-planner.md` (range 3074-4703). This review covers only the unbuilt Stage EV: "Stage EV (future plans) files" (lines 4590-4687), the EV row of the stage-order table (line 3146) and known gaps EVR-1 to EVR-7 (lines 3109-3115). The spec it implements is EV1-EV19 (lines 693-726) and "Future plans (EV)" (lines 1391-1482). That spec was read for reference and not reviewed again.

**Standard:** `implementation-readiness-standard.md` (EGM 0.1.1)

**Context read by every reviewer:** AGENTS.md, `concepts_brief.md` ("Future plans", at the repo root), and the earlier reports in this folder. Points those reports settled, and decisions marked "Author, 2026-12-22", are not repeated.

## Reviewer status

| Reviewer | Status |
| --- | --- |
| `egm-implementation-readiness` | completed |
| `egm-codebase-details` | completed |
| `egm-style` | completed |

**Totals after deduplication:** 2 Blocker, 17 Major, 18 Minor.

EVR-1 to EVR-7 and the EV stage-order row agree with the code. The only problems there are wording (see m14). Every other finding is in the Stage EV files section.

---

## Blockers

### B1. The fifth reference plan is written at EV-2 against columns that are not defined until EV-7

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4596 and 4601: at EV-2, a separate session writes `expected-rows.csv` "from the design alone", including the `events` columns (4675).
  - Plan 4681: "the data contracts for the new fields" are written at EV-7.
  - Spec 1451 describes `YearRow.events` only in prose. Only `unaffordableNom` and `interestBorrowedNom` have field names.
  - Nothing says whether the CSV carries the new `OwnedAssetYear.improvementNom` and `inheritedNom` (plan 4612), the HELOC event part's balance, or the `loanEventDeductibleNom` map.
  - `tests/reference/referencePlan.test.ts:21-55` and `:76-122` (`flatten`) build the header from fixed, ordered lists, so every column must have a name and a place.
- **Problem:** The independent session has to invent column names and their order. Once the fixture is approved it is protected, so the engine must then match whatever was invented. AGENTS.md also says to read the design section before changing a file, and here the contracts come after the code that implements them.
- **Fix:** Before EV-2, either in EV-1 or in a docs-only commit before it, write into the design:
  - every field of `YearRow.events`, with its name and type, including the id lists;
  - the new `OwnedAssetYear`, `OwnedAssetState` and `AssetAmounts` fields;
  - the fifth CSV's exact header order, written as a `ReferenceOptions` extension (for example, `events: true` adds `events.*` after `loanExtraInterestNom`);
  - how id lists and the deductible map appear in the CSV, or that they are left out.

  Then take "data contracts" off EV-7's list.

### B2. Goal 1 is decided in four places, and the plan changes only one

- **Lens:** codebase-details (Blocker), implementation-readiness (Major)
- **Evidence:**
  - Plan 4618 changes only `runPath`.
  - Four places test `shortfallNom > COVERED_TOLERANCE` and nothing else:
    - `src/engine/project/runPath.ts:86`;
    - `src/engine/results/compare.ts:77` (`goals()`, which supplies the Goal 1 tile's `met`, `yearsCovered` and `shortYears`, shown in `Goals.tsx`);
    - `src/engine/warnings/evaluate.ts:110`;
    - `src/engine/warnings/tips.ts:290`.
  - `compare.ts` is not in the file list.
- **Problem:** Built as planned, `summary.spendingCovered` turns false for a year with a left-out event cost or borrowed event interest. The Goal 1 tile would still say every year is covered and show no red block. The same result would disagree with itself on screen.
- **Fix:**
  - Add one exported helper, `isShortYear(row)`, beside `COVERED_TOLERANCE`, using the three-figure test.
  - Use it in all four places. If `evaluate.ts` or `tips.ts` should stay on `shortfallNom` alone, say so explicitly.
  - List `compare.ts`.
  - Add a test that the tile and the summary agree on a plan with a left-out cost.

---

## Major

### M1. Many files have no commit, and some must land earlier than the order suggests

- **Lens:** all three
- **Evidence:** Commit table at plan 4600-4606, compared with the file lists at 4610-4654. Only `samplePlan.ts` names its commits (4635).
  - `invariants.ts` runs every year and throws (`invariants.ts:146-163`, called at `yearSolve.ts:931`). Its event terms must ship in EV-3, and its premium and payout terms in EV-4.
  - `death.ts`, `warnings/*`, `store.ts`, `readiness.ts`, `labels.ts`, `categories.ts`, `scenarioDifferences.ts`, `differenceKinds.ts` and `config/keys.ts` have no commit.
  - Some type additions break the typecheck unless their users ship in the same commit:
    - `'early_death'` in `StressTestId` breaks `STRESS_TEST_COLOURS` and `stressTestCombos` (`StressTestChart.tsx:39`, `:63`);
    - `'future'` in `TabId` (`store.ts:56`) breaks `ICONS` (`AppSidebar.tsx:21`);
    - new `WarningCode`s break `DEFINITIONS` (`definitions.ts:45`).
  - EV-1's row lists the age form "for purchase and downsize" but leaves out the sale's age form (EV4).
- **Problem:** Each commit has to pass every check, and every green push deploys. An implementer has to work out the order alone, and a wrong split breaks the build.
- **Fix:**
  - Tag every file entry with its commit, for example "(EV-3)".
  - Suggested grouping:
    - EV-3: invariants for events, the event warnings, `compare.ts`;
    - EV-4: `death.ts`, the policy invariants;
    - EV-5: store, readiness, labels, differences and categories.
  - Put each type addition in the commit that first uses it.
  - Add the sale's age form to EV-1.
  - See M2 for the persistence change.

### M2. The version 3 save format has no commit and misses most of the code that hard-codes version 2

- **Lens:** all three
- **Evidence:**
  - Plan 4632-4633 (EV19) appears in no row of the commit table.
  - Plan 4632 says `planSchema.ts` accepts "schemaVersion 2 or 3". But `planSchema.ts:426` and `:620` are `z.literal(1)`, the per-scenario inputs version (`types.ts:312`), which should stay at 1. The file version is checked in `planFileSchema.ts:29`.
  - Other places that hard-code version 2:
    - `scenarios.ts:32`, `:227`, `:251` and `:268`, although plan 4637 says "No change";
    - `storage.ts:85`, `:120` and `:157`;
    - `exportImport.ts:112`, which accepts only `version === EXPORT_SCHEMA_VERSION`, so after the bump a version 2 file reads as "not a plan file".
  - The read chain needs a v2 key constant and a third step after `LEGACY_KEY` (`storage.ts:27`, `:130-138`).
  - `tests/e2e/landing.spec.ts:33` and `tests/e2e/scenarios.spec.ts:78` poll `rp.plan.v2`, but only `session.spec.ts` and `sample.spec.ts` are listed.
  - `src/state/README.md:72-75` documents the v2 keys.
- **Problem:** If EV-5 lets users add events while saves are still written as version 2, a rollback reads `rp.plan.v2` with `futureEvents` in it. That breaks EV19's rollback guarantee on the live site.
- **Fix:**
  - Put the version 3 change in EV-1, or no later than the first commit that can write `futureEvents`.
  - List every file above.
  - Say that `planSchema` keeps `literal(1)` and only gains the optional fields.
  - Say that `importPlan` and `isPlanFile` accept 2 and 3, and lift 2 to 3 in memory.
  - State the read order: v3, then v2, then v1.

### M3. Where the HELOC's event part is stored is not decided, and its starting value is in the wrong file

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4610 adds `loanEventNom` "beside" the other loan fields. But `loanBalanceNom` is documented as "for spending" (`types.ts:553`).
  - Plan 4615 starts `loanEventNom` at 0 in `project/initialState.ts`. Asset state is actually built by `initialAssets` in `assets/step.ts:52-73`, which `initialState.ts:182` only calls. AGENTS.md: "Only `src/engine/assets/` changes asset state".
  - These places in `step.ts` sum the loan parts and none is named in the plan:
    - `:169` (`loanStartNom`), `:188` (what a sale owes), `:228-229` (reset on purchase or downsize);
    - `:266` (base interest);
    - `:359`, `:388` and `:426` (`loanMonths` start, room and write-back);
    - `:517` (`loanEndNom`);
    - `:551` and `:553` (`atSecondDeath`).
  - The HELOC limit is set at `step.ts:260`, after the events loop (`:180-232`). A renovation handled in that loop would raise this year's limit, which contradicts EV6 (limit set before that year's renovations).
  - EV7 says that when a rental is sold, its deductible entries on other HELOCs become plain event part. The `step.ts` entry leaves this out.
- **Problem:** Storing the event part inside `loanBalanceNom` and storing it separately give different results. Either way, the borrowing reference figures depend on which one the implementer picks.
- **Fix:**
  - State that `loanEventNom` is kept separately from `loanBalanceNom`.
  - Give `loanEventDeductibleNom` its type, `Record<string, number>`.
  - List each site above.
  - Move the starting value to `initialAssets`.
  - Say that renovations are applied after `loanLimitNom` is set.
  - Add the rental-sale transfer rule.

### M4. How `yearSolve` handles events, and how a year is "solved again", is left to the implementer

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4613 says "the year is solved again without it". Renovations are applied in `assets.startOfYear`, which `prepareYear` calls (`yearSolve.ts:93-103`). `SolveOptions` (`yearSolve.ts:539`) has no way to leave an event out.
  - EV6 judges several costs "one at a time in list order". But plan 4612 gives `loanMonths` one combined "event-cost gap", and each cost has to draw its own tied HELOC first.
  - In working years, savings are drawn only for `purchaseCashNom` (`yearSolve.ts:739-748`, `:783-786`), and `gap = 0` (`:791`). The plan doesn't say how event costs and event-part interest join that goal.
  - Event-part interest disappears into `am.cashOutNom` through `loanBaseInterestNom` (`step.ts:266`, `:281`). No new `AssetYearAmounts` field separates it.
  - Nothing says which row total each kind of event money joins: `spendNeedNom`, `assetCashOutNom` or `assetCashInNom`. That choice drives the invariant checks at `invariants.ts:52-62` and `:83-95`.
  - Premiums: plan 4613 adds event cash "to the need", while EV6 says premiums are added after phase, survivor, care and Lifestyle creep scaling. The plan doesn't say whether `spendingNeed.ts` changes.
- **Fix:** Specify each of these in the design:
  - `SolveOptions.excludedEventIds: Set<string>`, passed through `prepareYear` to `assets.startOfYear` and to the cash events;
  - the judging steps (for example: solve with every cost; if one is unpaid, solve again keeping the first k costs in list order), and which solve supplies the "$X short" figure;
  - a `loanMonths` input of `eventGaps: {eventId, assetId?, rentalId?, amountNom}[]` in list order, and how savings are split between costs;
  - the working-year goal formula;
  - new `AssetYearAmounts` fields (for example `eventCostNom` and `eventInterestNom`);
  - which row total each kind of event money and each premium joins.

### M5. The rental-renovation interest deduction is placed in a file that does no deductions

- **Lens:** codebase-details
- **Evidence:**
  - Plan 4614 puts the deduction in `incomeAssembly.ts`, which has no deduction logic (`incomeAssembly.ts:46-73`).
  - D20's deduction is already worked out in `step.ts:267-270` into `bySpouse[o].interestDeductionNom`, and subtracted in `yearSolve.ts:675-678`.
- **Fix:**
  - In `step.ts`, add the event part's deductible interest to `bySpouse.interestDeductionNom` by the rental's owner shares.
  - `incomeAssembly.ts` keeps only the taxable extra money in.

### M6. The life insurance payout is placed where it would land a year late

- **Lens:** codebase-details
- **Evidence:**
  - Plan 4617 puts payouts "at each death" in `death.ts`.
  - `firstDeathTransfer` runs on January 1 of the year after the first death (`yearSolve.ts:99`). `secondDeath` runs only in the last year (`runPath.ts:72`).
  - EV10 and spec 1446 pay the survivor in the death year, and the data flow (1408) puts payouts in `cashEvents`.
- **Fix:**
  - Build the first-death payout in `normalizeEvents`, from the death years, the same way `normalizeAssets` does (`units.ts:296-297`). This works for every run, Early death included (`stressTests.ts:108`).
  - Keep only the outside-probate legacy part in `death.ts`.
  - Put EV5's rule for money owed to a spouse who has died in `yearSolve`'s cash placement.

### M7. `futureEvents` is not a list addressed by id

- **Lens:** codebase-details
- **Evidence:**
  - `src/state/draft.ts:28` has `ID_LISTS = ['accounts', 'dbPensions', 'ownedAssets']`.
  - `getAt`, `setAt` and `deleteAt` depend on that list, and so does id matching in `scenarioDifferences.ts:37` and `:61`.
  - `draft.ts` is not in the plan.
- **Problem:** Paths such as `futureEvents.ev-3.when` resolve to nothing, so "compare events by id" (4639) can't work.
- **Fix:** Add `'futureEvents'` to `ID_LISTS` in EV-1.
- **Related (store):** `nextId` (`store.ts:454-461`) scans only accounts, DB pensions and assets, so `ev-` ids would restart at 1. Spec 1432 says `nextId` is extended, but plan 4636-4637 implies no change. Add "extend `nextId` to scan `futureEvents`".

### M8. A second path-to-tab helper is added instead of extending the existing one

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4638 adds `tabForAssetPath(asset, field)` and says "every link builder uses it".
  - Every link builder actually calls `tabFor(path)` (`labels.ts:216-231`):
    - `scenarioDifferences.ts:133` and `:146`;
    - `MissingSections.tsx:17`;
    - `WarningsList.tsx:15`;
    - `HouseholdTab.tsx:308`;
    - `ResultsTab.tsx:74`.
  - A `futureEvents.*` path currently falls through to `'withdrawals'` (`labels.ts:230`).
- **Fix:**
  - Extend `tabFor` to `tabFor(path, draft)`. `futureEvents.*` goes to `'future'`. Purchase, sale and downsize paths, and every path of a property that isn't owned now, also go to `'future'`.
  - List the call sites above.

### M9. Code that reads the old year-only timing fields is not listed

- **Lens:** codebase-details, implementation-readiness
- **Evidence:**
  - `src/ui/tabs/spendingTotals.ts:92-99` and `:106-123` read `purchaseYear`, `sale.year` and `downsize.year` directly. An inherited property, or one bought at an age, counts as held from the plan start, and an age-timed sale is ignored.
  - In `src/ui/results/differenceFormat.ts:63-72`, an inherited property shows as "Bought later" and an age-timed sale prints nothing.
  - `planSchema.ts:572` and `:577-590` (`heldYears`, the one-home check) and `assetIssues` assume year-only forms.
  - `householdBlocks` (`store.ts:961`) blocks only an `atFirstDeath` sale. Property age forms that name spouse 2 are not covered, and plan 4636 covers only events. It also doesn't say whether a `joint_first` or `joint_second` policy blocks the switch to one person.
  - `resolveWhen(when, inputs)` (plan 4611) takes `PlanInputs`, but these callers hold a `PlanDraft` with nullable fields.
- **Fix:**
  - List `spendingTotals.ts` and `differenceFormat.ts`.
  - Give `resolveWhen` a signature that accepts a draft (for example `(when, { planStartYear, spouses })` returning `number | undefined`).
  - Rewrite `heldYears` and the care check to use it.
  - Extend `householdBlocks` to property age forms that name spouse 2, and to joint policies.

### M10. Plan-schema and readiness rules for the new forms are not specified

- **Lens:** implementation-readiness
- **Evidence:** Plan 4632 says only "accept the new optional fields". Plan 4640 covers only a missing "adds to value". These rules from the spec have no file or message:
  - a record with both a year and a `when` is refused (spec 1431);
  - the 20-event cap (no constant exists; `MAX_OWNED_ASSETS` is at `constants.ts:22`);
  - a renovation timed when its property isn't held (EV4);
  - the message shown when an age-timed event breaks the one-home or 6-property limit after a shared edit (spec 1478);
  - for one person, `atFirstDeath` and `joint_*` are not allowed.

  The A3 cap messages live in `AssetsTab.tsx:861` and `planSchema.ts:545`, not in `labels.ts` (plan 4638).
- **Fix:**
  - List each rule with its message and path.
  - Add `MAX_FUTURE_EVENTS = 20` to `constants.ts`.
  - Add a schema and readiness test file.

### M11. The five new notices are not defined

- **Lens:** all three
- **Evidence:**
  - Plan 4620 names five notices.
  - Each one needs:
    - a `WarningCode` (`types.ts:919-930`);
    - a `DEFINITIONS` entry (`definitions.ts:45`) and an `ORDER` place (`:186`);
    - `unit`, `measure`, `inputPaths` and `basis`;
    - a title and body, and a link.
  - `warningFacts` holds numbers only (`types.ts:842`).
  - Plan 4618 collects event ids "for the notices" but names no result field to carry them. `WarningScan.add(row)` (`evaluate.ts:103`) already visits every row.
  - The plan uses several names for the same conditions:
    - a cost that can't be paid: "couldn't cover", "not covered", "can't be paid in full: left out", "unaffordable";
    - re-solving: "solved again", "worked out again";
    - the interest: "Goal 1's interest rule", "borrowed interest", "event-part interest".
  - "Any that couldn't" (4618) can mean "couldn't happen" (the timing resolves to no year) or "couldn't be paid". Each maps to a different notice.
- **Fix:**
  - Add a row for each notice to the design's Warning contract: code, trigger, basis, unit, measure, facts, input paths, title and body, link, order, and whether it has a tip (`tips.ts`).
  - Name the result field for the three id lists: happened, left out, and no year in the plan.
  - Settle on "left out (`events.unaffordableNom`)" and "event-part interest borrowed (`events.interestBorrowedNom`)", define each once and use them everywhere.

### M12. Results screens and existing tests that change are not in the file list

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - The A18 breakdown rows from spec 1468:
    - "Inheritance and other money in", "Life insurance payout", "Borrowed for future plans" and "Future plans costs";
    - the premiums line and "Not in the totals".

    They come from `StrategyResult.rows` (`types.ts:879-906`), built in `simulate/simulate.ts:54-102` and shown in `charts/IncomeView.tsx:50-68`. None of these files is listed.
  - The insurance bar on the Estate chart (spec 1469) needs `compare.ts` `estateSummary` (line 128), `EstateTab.tsx`, and `charts.tsx` / `data.ts`. The plan's `data.ts` entry covers only markers.
  - The Goal 1 line that names an event (spec 1470) is missing from the `Goals.tsx` entry.
  - The Early death chart tab: `ResultsTab.tsx:53-62` (`CHARTS`) and `:350` hard-code three stress-test tabs.
  - `tests/e2e/cross-tab.spec.ts:28` expects 26 breakdown rows and will fail.
  - `tests/unit/ui.test.tsx:424-426`, `1085-1100` and `1335` drive the Assets "Sell or downsize" fold that EV-5 removes, so EV-5 fails as planned.
  - Plan 4644 "reuses the Assets card's field components", but `Basics`, `Growth`, `Mortgage`, `Borrowing` and `Selling` are private to `AssetsTab.tsx` (lines 188-631).
- **Fix:**
  - List each file with its change and the new `StrategyResult.rows` field names.
  - Add `cross-tab.spec.ts` and `ui.test.tsx` to Tests, saying what each now checks.
  - Say where the Assets field components move and that they are exported.

### M13. `referencePlan.test.ts` is called unchanged, but the new events test needs it changed

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4672 says "Unchanged".
  - `referencePlanBorrowing.test.ts:8` imports `differences` from `referencePlan.test.ts`, and `referencePlanEvents.test.ts` would need to do the same. Neither `flatten` nor `ReferenceOptions` (`referencePlan.test.ts:61-122`) has an `events` option.
  - Only one of the four existing reference tests is named as the "keep passing" check.
  - Plan 4671's "random event lists keep the identity" needs `tests/property/helpers/randomPlan.ts` (`anyPlan`, line 213, and `randomPlan`, line 300). Those helpers are shared with the determinism, symmetry and zero-tax tests. Symmetry swaps spouses, so spouse-named events matter.
- **Fix:**
  - Add an `events?: boolean` option whose default leaves all four existing headers byte-identical.
  - Add a `differences` check that plans without events have every `events` figure at 0.
  - Name `referencePlan`, `referencePlanAssets`, `referencePlanSingle` and `referencePlanBorrowing` as the tests that must keep passing.
  - Add a separate `planWithEvents` arbitrary rather than changing `anyPlan`.

### M14. Correcting the fifth fixture conflicts with AGENTS.md, and its approval has no gate

- **Lens:** all three
- **Evidence:**
  - Plan 4596: "if the design changes during the build, the author re-approves the fixture". The passive wording hides who rewrites it.
  - Plan 4675: the fixture is "protected once the author approves it".
  - Plan 4677: "Not changed: every existing file under `tests/fixtures/`".
  - AGENTS.md: "Never modify an existing file under `tests/fixtures/`". Its only exception is Stage A's.
  - The stage-order row (3146) has no "fixture approved" gate.
- **Fix:**
  - At EV-2, add a Stage EV exception to AGENTS.md, worded like A7's: until the `stage-ev` tag, only the separate session may rebuild `tests/fixtures/reference-plan-events/`, and the author reviews `git diff tests/fixtures` before each commit.
  - Add "the author approves the fifth reference plan" to row 3146 as a gate before EV-3.

### M15. EV-6 commits an unvalidated config entry, which breaks two tests and shows a notice to every user

- **Lens:** implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4627: `planning.stress.early_death_age` is "unvalidated".
  - Two tests would fail:
    - `tests/unit/ui.test.tsx:1040-1047` ("every bundled default validated");
    - `tests/e2e/settings.spec.ts:14`.
  - `ConfigNotice.tsx:23-32` would show "1 default value has not been checked" on every plan in production.
  - AGENTS.md requires the design's Config contract, `keys.ts` and `SOURCES.md` to match. The contract row comes at EV-7 (4681), but the key comes at EV-6.
- **Fix:**
  - Change the gate in row 3146 to "the author's value, source and validation before EV-6", so the key ships validated.
  - Add the Config contract row in the same commit, with `unit: 'age'` and `indexed: false`.

### M16. The sample plan changes more at EV-6 than the plan says

- **Lens:** style, implementation-readiness, codebase-details
- **Evidence:**
  - Plan 4605 says results change "only for plans with a policy: the sample's Goal 3".
  - Plan 4635: the sample's $60 a month, a `life_insurance` amount in today's dollars that rises with inflation and follows the phases, becomes a fixed $720 a year premium that ends at 75.
  - Landing screenshots (`src/ui/landing/shots/*.png`, `Landing.tsx:5-10`) are retaken only at EV-5 and are not in the file list.
- **Problem:** The sample's spending changes in every year, so Goal 1, Goal 2 and the legacy can all move. An implementer told to expect only a Goal 3 change will treat the other changes as a bug.
- **Fix:**
  - Rewrite the cell: "The sample plan changes throughout: its $60 a month becomes a fixed $720 a year premium ending at 75, and its Goal 3 gains Early death."
  - Retake the screenshots and update the `sample.spec.ts` and `landing.test.tsx` figures at EV-6.
  - List the PNG paths.

### M17. Several EV behaviours have no test

- **Lens:** implementation-readiness, codebase-details
- **Missing:**
  - EV4:
    - the readiness message when a renovation's year becomes invalid;
    - a renovation in a downsize year applies to the new home;
    - in a stress run, a renovation or tied cost on a property that isn't held is left out.
  - EV5: money for a spouse who has died goes to the survivor and is taxed as theirs. After the second death it goes to the estate and the probate base, and taxable amounts land on the final return.
  - EV6:
    - several costs in one year are judged in list order;
    - each occurrence of a repeating event is judged on its own;
    - the limit is set before renovations;
    - premiums are not scaled by phase, survivor, care or Lifestyle creep;
    - an unpaid premium doesn't end the policy.
  - EV7: when a rental is sold, its deductible entry becomes plain event part; rental interest is deducted by owner shares.
  - EV12: the tie rule (older spouse, then list order); the case where no policy is in force at the age.
  - EV16: `copyProperty` together with its sale or downsize.
  - EV19: falling back to `rp.plan.v1` when both v3 and v2 are missing.
- **Fix:** Add these cases to `futureEvents.test.ts`, `eventCosts.test.ts`, `lifeInsurance.test.ts`, `stressTests.test.ts`, `scenarioStore.test.ts` and `persistence.test.ts`. Cover the EV4 readiness case in the new readiness and schema test file (M10).

---

## Minor

- **m1. Check commands (style, codebase-details).**
  - Plan 4596 lists `npx tsc -b --noEmit` and `npx vitest run`. Use the AGENTS.md script names: `npm run typecheck`, `lint`, `format:check`, `config:check`, `test`, `test:e2e`.
  - Add `npm run build`.
  - Add `git diff tests/fixtures config`, which should show only the new fixture folder, and config only at EV-6.
- **m2. "Before any engine code" (style, codebase-details).**
  - Plan 4596 says the fixture comes before any engine code, but EV-1 adds engine types and `resolveWhen`.
  - Say "after EV-1's types and `resolveWhen`, before any event logic".
  - Define "with the engine closed": the session doesn't read `src/engine/`.
- **m3. Undefined scope (style).**
  - "Plans without events or a policy" (4596): a policy is itself a `futureEvents` entry.
  - Define "event" once (any `futureEvents` entry, or a property bought or inherited later) and drop "or a policy".
- **m4. Status label (style).** Change "Proposed; not built" (4592) to "Designed 2026-12-22; not built", matching line 4 and row 3146.
- **m5. Commit table wording (style).**
  - Fragments to finish:
    - "the fifth plan's comparison on" (4603);
    - "The sample plan's" (4604);
    - "marked to be skipped" (4601): say "added with `describe.skip`, removed at EV-4".
  - EV-2 leaves out `NOTES.md` (4675).
  - EV-5's gate is repeated inside its Content cell (4604). Keep it only in row 3146, and list that row's gates in commit order.
- **m6. Sort sentence (style).** "With inherits beside purchases and renovations last" (4611) can be read two ways. Say "`inherit` events sort with purchases; `renovation` events sort last in their year."
- **m7. The `step.ts` entry (style).**
  - Plan 4612 is about 190 words, with unclear "its" and "it", "in proportion" to an unstated base, and "then the others".
  - Split it into bullets and name each subject.
  - Say "then every other HELOC, in D4 order".
- **m8. Missing `types.ts` fields (style, codebase-details).**
  - The `types.ts` entry (4610) leaves out `OwnedAssetYear.improvementNom` and `inheritedNom`.
  - The asset identity also needs `AssetAmounts` (`types.ts:579`), `zeroAmounts` (`step.ts:22`), `growthNom` (`step.ts:491`) and `invariants.ts:99`.
- **m9. `yearSolve` and `incomeAssembly` wording (style).**
  - Make the instructions at 4613 and 4614 explicit:
    - "add each cash event's money in to cash in, and its cost to the year's need";
    - "don't add it to `shortfallNom`".
  - Say `COVERED_TOLERANCE` instead of "the tolerance" (4618).
- **m10. `death.ts` entry (style).** Plan 4617 gives only half of EV5. Add "or, after the second death, to the estate".
- **m11. State entries (style).**
  - "Which checks each target" (4636) has an unclear subject. Say "Both functions check each target scenario".
  - Write "$60 a month", with the dollar sign.
  - "Shows the tab" doesn't say which tab. Say "shows the Future plans tab and the Early death stress test".
  - "(a renovation's 'adds to value')" (4640) reads as the only required field. Say "for example, a renovation's 'adds to value'".
  - `categories.ts:37` is `{ id, name }` and can't express "shown only when it has an amount". Name a field, for example `hiddenAtZero`.
- **m12. Test lines (style).**
  - Name the subject:
    - "refused by the plan schema" (4658);
    - "the 'Not in the totals' line in its year's breakdown" (4660);
    - "the insured's age at the plan start" (4663).
  - Split the `assets.spec.ts` and `future-plans.spec.ts` sentence (4673) into one sentence per file.
- **m13. Documents (style, codebase-details).**
  - Plan 4687 says "mark the amendment as designed", but `concepts_brief.md:449` already says that. At EV-7, change it to "built as Stage EV".
  - Plan 4681 says "close or move its Known gaps rows", but no EVR row closes when the stage is built. Say "leave EVR-1 to EVR-7 open".
  - Change "(added in the Stage 7 review)" (4685) to "review round 7", so it isn't confused with build stage 7.
  - Name the reference phone, or say "the reference phone" (4676).
  - Missing documents: `src/engine/project/README.md`, `src/state/README.md` and `docs/designs/mockups/ux/future-plans.html`.
  - `assets/README.md` is listed twice (4616, 4623).
- **m14. Known gaps wording (style).**
  - EVR-1: "the plan still passes Goal 1", not "a HELOC passes".
  - EVR-6: say who uses which room first. Write "the living gap uses HELOC room first, then reverse-mortgage room; event costs never use a reverse mortgage".
  - EVR-7: Goal 1 doesn't fail "up to the interest". Say what makes the year short, and what `interestBorrowedNom` records.
  - Rule line 3092 should cover "Accepted" rows: they stay open and no stage closes them.

---

## Verdict

Stage EV can't yet be built from this plan without decisions that change results.

The commit order is sound in outline, and every existing file it names is where it says. The four existing reference plans are safe if the `ReferenceOptions` default stays byte-identical.

Two gaps would lock in mistakes or show wrong results:
- The fifth reference plan is written before its columns are defined, and it is protected once approved.
- Goal 1's change reaches only one of the four places that decide a short year.

Most of the 17 Majors are the same kind of gap: the plan names the right area but leaves out how it changes. Examples are where the HELOC event part is stored and the `step.ts` sites it touches, how a year is solved again, where the payout lands, the version 3 save files, `ID_LISTS`, `tabFor`, the readiness rules and the five notices. Many files also have no commit, the persistence change among them.

The engine changes, as opposed to the wording, need:
- the data contracts written before EV-2;
- every file tagged with its commit;
- the Results and test files listed;
- a fixture exception in AGENTS.md;
- the config key validated before EV-6.

With those, an implementer could build Stage EV without inventing behaviour. The style Minors can be fixed in the same edit.
