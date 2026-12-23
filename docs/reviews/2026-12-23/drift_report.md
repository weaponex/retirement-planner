# Drift report, 2026-12-23

Compares the design and the 24 README and source-note files with the code at `11ba290`. It lists differences only.

**What happened next:** the author asked for all of it to be fixed the same day. The five [Code] items and the documents below were updated; the lists show how things stood before.

**How to read it**

- **[Code]** marks a behaviour the design describes and the app doesn't have. Everything else is a document that is out of date or silent.
- The design keeps its history: a later dated decision wins, and replaced text is marked. Text marked as replaced is not listed. Old text with no mark is.
- Line numbers are those of the file at `11ba290`.
- **How it was checked:** every file name and code name in the documents was searched for in the code. The design's rules, decisions, contracts and screens were read against the code. Its older file plans (about lines 3520 to 4960) and turned-down alternatives were mostly checked by name only, so smaller differences there may be missing. No tests were run, since nothing changed.

## docs/designs/retirement-planner.md

**The app doesn't do what the design says**

- **[Code] Rejected rule changes are dropped silently (l. 958).** The design says an imported rule change that is unknown or invalid is dropped, "and a message lists each dropped key and its value". `dropInvalidOverrides` in `src/engine/config/overrides.ts` builds that list, but only a test reads it. `importPlan` returns no such list and no screen shows one. The bad value stays in the plan, the engine ignores it, and for a key the app knows, "You changed N rule values" still counts it (`configStatus` in `load.ts`).
- **[Code] Chart markers can't be chosen (l. 1540).** "Choosing it opens that year's rows on Future plans": `IncomeChart.tsx` draws the markers with no click action.
- **[Code] The income breakdown has fewer rows than designed (l. 1542).** There is no separate "Life insurance payout" row (a payout is inside "Future plans: money in") and no "Borrowed for future plans" row.
- **[Code] A row that is always empty.** "Borrowed for a purchase" is still in the breakdown (`IncomeView.tsx:51`), though since Stage PU its figure is always 0. It isn't marked optional, so it isn't hidden.
- **[Code] Config notices (UX7, l. 1435).** The design says several show "as one notice with one line each". `ConfigNotice.tsx` shows up to two separate notices, and runs the out-of-date and unchecked messages together in one.

**Status text that is out of date**

- l. 19: "six input tabs … to be seven with Future plans". There are seven, plus Results. l. 2493 still says seven tabs in all, with its correction in brackets.
- l. 154 (G1) and l. 311: Future plans "to be added by Stage EV". It is built.
- l. 651: saved scenarios "Proposed; not built". Built 2026-12-16.
- l. 1396: "Stage UX is designed, not built". Built.
- l. 5140: "Commits stay on this computer until HC-3's approval". Pushed and tagged `stage-hc`.
- Id ranges: l. 319 stops at EV19 and EVR-6 (now EV21 and EVR-7), at SC19 and UX14 (now SC20 and UX21), and its SC and UX sentence is garbled. l. 1293 says SC16, l. 1396 UX12, l. 1467 EV20.
- Glossary: "Stress test" says Stage EV "is to add" Early death. It is built.

**Contracts that no longer match the code**

- **Warnings (l. 1743 to 1799):** says 11 warnings and lists 11 codes; there are 18. Missing: `event_left_out`, `event_interest_borrowed`, `event_no_year`, `term_ends_before_death`, `early_death_skipped`, `no_home_after_sale`, `no_home`. It puts each check in `definitions.ts` (they are in `evaluate.ts`) and gives old signatures for `evaluate` and `warningFacts`.
- **Notice order (l. 2317):** the notices are said to follow `borrows_against_property`. They follow `optimistic_returns`, with the two home notices among them.
- **"Why?" links (l. 1683):** the table has no row for `no_home`.
- **Returns (l. 1073):** `classReturns` is said to return `{ total, yield, price, incomeType }`. It returns `{ total }`.
- **Future plans (l. 2241 to 2311):** `SolveOptions.excludedEventIds`, `insurancePayoutNom` and `eventHelocNom` don't exist. `AssetEvent.kind` lacks `rent_out`. `YearRow.events` lacks `leftOutAssetIds` and `leftOutNom`.
- **Results (l. 2009):** the estate lacks `toFuture` and `lifeInsuranceToday`.
- **Copying (l. 735, 1552, 5021, 5058):** the plan names `copyEvent` and `copyProperty`; the store has one action, `copyToScenarios`.
- **Stress tests (l. 1287):** the list of runs is right, but the same passage still uses names from the five earlier tests, such as `market_decline`, which the code no longer has.
- **Spending categories (l. 945):** "to be listed". They are listed, and there are 29.

**Saving and scenarios**

- **Version and keys (l. 1316 to 1330, 2331):** these say version 2 or 3 and `rp.plan.v2`. The code is version 4 and `rp.plan.v4`. The notes beside them say only "version 3".
- **Backups (l. 2332):** "the one copy of an unreadable save". There are two backup keys.
- **`deleteScenario` (l. 1353, 4712):** "refused for the last one". Since SC17, deleting the last scenario keeps its inputs as the plan. The comment at `store.ts:169` is wrong in the same way.
- **`newScenario` (l. 1350):** lacks its two arguments, which scenario to copy and whether to open it.
- **Shared fields (l. 1334, 1339):** still describe the text "Same in every scenario" under each field, with no note that UX8 replaced it.

**Old purchase rule still written as current**

Since Stage PU, a purchase that can't be paid is left out. These passages still mention a purchase shortfall or debt with no mark: l. 1179, 1223, 1225, 1234, 1256 and 1265. The formulas still hold, because both figures are now always 0.

**Files the plans name that don't exist**

- l. 4538 `src/styles.css`: it is `src/ui/styles.css`.
- l. 1438 and 4911 `RetirementAge` and `AgePicker` in `HouseholdTab.tsx`: they are `RetirementAgePicker` and `LifeExpectancyPicker` in `inputs/AgePicker.tsx`.
- l. 5031 `assetSections.tsx`: the shared form is `PropertyEditor.tsx`.
- l. 5052 `eventCosts.test.ts`, l. 5056 `planWithEvents`, l. 5061 `future-plans.spec.ts`: never created under those names.
- l. 4145 to 4149 `first-plan.spec.ts`, `placement.spec.ts`, `resume.spec.ts`: not in `tests/e2e/`.
- l. 4081 and 5187 `tests/fixtures/paid-tool-comparison.md`: the comparison planned before stage 8 has no file.

**Code that no design or README names**

- `src/state/homeSteps.ts`, `src/ui/howItWorks/context.ts`, `src/ui/inputs/useSelectOnTab.ts`, `src/ui/results/DollarsChoice.tsx`, `src/ui/results/leftOut.ts`.
- `src/components/ui/` and `src/lib/utils.ts` have no README.
- Browser tests `account-mix`, `home-changes` and `household-widths`.

## README.md

- Status says stage 2, with "no screens yet, so the app is not usable". The app is complete and live.
- `src` is called "a placeholder until stage 5".
- The folder list omits `src/engine/assets`, `results`, `simulate`, `stressTests` and `warnings`, and all of `src/worker`, `src/state`, `src/ui`, `src/components` and `src/lib`.
- `solver` is described as "one retired-household year". It also solves working years.
- `npm run landing:shots` is not mentioned.

## config/SOURCES.md

No drift detected. All 120 keys match `keys.ts`.

## docs/designs/mockups/README.md

No drift detected.

## src/README.md

- Doesn't mention `src/components/ui/` or `src/lib/utils.ts`.

## src/engine/README.md

- "The plan and five stress tests (WI1 to WI6)", twice. There are three, plus Early death. The comment at `index.ts:167` says five too.
- "The ten warnings". There are 18.
- Says the input ranges "are planned for" `planSchema.ts` (stage 7). They are there.
- Doesn't describe `firstYearBudget`, or `downsizeLimits`, `policyTerm`, `purchaseTiming` and `downsizeTiming` in `units.ts`.

## src/engine/accounts/README.md

No drift detected.

## src/engine/assets/README.md

- `assetCash` and the types `StartOfYear`, `LoanMonths` and `AtSecondDeath` are not named.

## src/engine/benefits/README.md

- `dbSurvivorBase` is not described.
- The test list omits `gis.test.ts`.

## src/engine/config/README.md

- Says `planning.mixes` and `planning.spending_phases` "have no schema yet". Both have one in `schema.ts`.
- Says `configDefaults()` "arrives in stage 4". It exists.

## src/engine/invest/README.md

- Describes `random/returns.ts`, which was removed with Stage R.
- Gives `classReturns` as `{ total, yield, price, incomeType }`. It returns `{ total }`.

## src/engine/jurisdiction/README.md

- l. 80: "`taxableIncome` equals `netIncome`". The code takes off GIS and any carried rental loss first (`federal.ts:59`).
- `ontarioProbateBase` and `ProbateEstate` are not described.

## src/engine/project/README.md

- Describes `returnsFor` as Stage R's "random returns". The stress tests now use it. The comment in `runPath.ts:25` says the same.

## src/engine/results/README.md

No drift detected.

## src/engine/simulate/README.md

- Says the non-registered source "includes the cash yield paid out". No account has paid a yield since A29.

## src/engine/solver/README.md

- Gives `assembleIncome` a `cashYield` argument that no longer exists.
- Doesn't describe Stage HC's rent paid after leaving the home, or staying put when the next home can't be paid.

## src/engine/stressTests/README.md

- The overview says "five stress tests", while its Interface section says three.
- "Only one thing changes per stressTest" contradicts the paired tests (WI11).
- `longerLife` (EV20), `StressSizes` and `ConfigFor` are not described.

## src/engine/tax/README.md

No drift detected.

## src/engine/warnings/README.md

- "The eleven warnings". There are 18.
- "Five notices": the two about having no home are missing.
- The `evaluate` signature lacks its last argument, the names of future plans.

## src/engine/withdraw/README.md

No drift detected.

## src/state/README.md

- Contradicts itself: it gives plan file version 2 and `rp.plan.v2` in four places, then version 4 and `rp.plan.v4` at the end. Version 4 is right.
- Doesn't describe `ages.ts`, `differenceKinds.ts`, `homeSteps.ts`, `policies.ts` or `scenarioDifferences.ts`.
- Doesn't name the second backup key.

## src/ui/README.md

- "Seven tabs". There are eight with Results.
- Total spending is "a closed, read-only section" placed first. Since UX18 it follows the monthly amounts, with its figures always shown.
- `Adjusters` is called "Try a change". It is "Adjust to meet your goals".
- The results bar is described as phone only. It shows at every size.
- "Withdrawals" is used for the Retirement income tab.
- Doesn't describe `AppSidebar.tsx`, `portfolio.ts`, `howItWorks/context.ts`, `inputs/AgePicker.tsx`, `inputs/PhaseAgePicker.tsx`, `inputs/LinkIcon.tsx`, `inputs/useSelectOnTab.ts`, `results/DollarsChoice.tsx`, `results/goalStatus.ts`, `results/leftOut.ts`, `results/shortYear.ts`, or `useOnePersonWide` in `phone.tsx`.

## src/worker/README.md

- `RunRequest` is shown without `scenarioId` and `tips`.
- `createEngineClient` is shown without its `onStressTests` callback.

## tools/README.md

- "The other three files are entry points". There are also `appVersion.ts`, which it never describes, and the two landing-screenshot files it covers further down.

## Links to add, to make the next check cheaper

- A README for `src/components/ui/`, linked from `src/README.md`.
- In the design, a link from each warning, stored key and stress test to the file that defines it, in place of a typed count or list. Counts are what went out of date most often.
- In each README, one line per file, so a missing file can be found by a script.
