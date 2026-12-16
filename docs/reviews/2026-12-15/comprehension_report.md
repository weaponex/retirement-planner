# Comprehension Report: Stage 6

**Target:** `docs/designs/retirement-planner.md` (FeatureRange 1-2378, DetailedRange 2379-3655)
**Date:** 2026-12-15
**Reviewer:** `egm-comprehension`, reading the document alone, with no reading list. It edited nothing.

**Verdict:** no Blockers. The reviewer could paraphrase every section, including the Stage SC amendment. 6 Majors, all places where two parts of the document disagree, and 10 Nits.

## What the feature does (my paraphrase)

The app is a free retirement planner that runs only in the browser, for Ontario couples or one person. The user fills in six input tabs: Household, Savings, Assets, Spending, Withdrawals and Estate. The plan recalculates as they type. It runs year by year with a fixed return for each asset class and works out federal and Ontario tax, CPP, OAS, GIS and GAINS, RRIF and LIF limits, pension splitting, both deaths and probate. It also covers property, mortgages, HELOCs and reverse mortgages, and long-term care. Results shows three goals:

- spending covered every year;
- the after-tax legacy against the goal;
- passing three combined stress tests (Stagflation, Bad timing, Lifestyle creep).

It also shows warnings with computed tips, charts, and side-by-side results for the three withdrawal strategies. Rule values come from a sourced, versioned config, and the user can override them in Settings. Nothing leaves the browser: the plan autosaves locally, and an export file is the copy to keep.

Stage SC (proposed, not built) lets one plan hold 1 to 3 named scenarios of the same household. Each scenario is a full copy of the inputs. A small set of fields is shared and kept the same in every scenario: each spouse's name, sex, birth year and month, and year of arrival in Canada; one person or a couple; the start year; and Settings. The header always names the open scenario and opens a Manage scenarios dialog (create as a copy, open, rename, delete). With 2 or more scenarios, Results gains a "Compare scenarios" table and a "What differs" list of the inputs that differ, grouped by tab. The table has one column per scenario and rows for spending covered, legacy against the goal, stress tests passed (x of 3) and lifetime tax. Typing in the open scenario never cancels the other scenarios' runs. One export file and one storage key hold every scenario. A version 1 file opens as "Scenario 1" with identical results. In the stress-test code, the word "scenario" is renamed to "stress test".

## How it will be built (my paraphrase)

The engine is pure TypeScript and works in future dollars. It runs in a Web Worker started from a `blob:` URL, behind a Zustand store, with React screens. A 500 ms pause after the last edit triggers a run, and a newer edit terminates any run in progress. The Worker posts three messages: results, then tips, then stress tests.

Stage SC is meant to stay outside the engine. Its work is in four commits:

1. **Rename.** The stress-test code renames `Scenario*` to `StressTest*`, with no change in behaviour.
2. **DB pension ids and ids that are never reused.** DB pensions gain ids. New account, asset and pension ids take one above the highest number used in any scenario.
3. **Store, file and second Worker.**
   - The store keeps `inputs` as the open scenario's draft and adds `scenarios[]`, `openScenarioId` and `others` (the other scenarios' results).
   - Every edit goes through `change()`, which runs `syncShared` to copy the shared fields into the other scenarios. A birth-year change keeps each scenario's retirement age.
   - One revision counter for the whole plan decides whether a result is current.
   - A second engine client with its own Worker works through a queue of stale scenarios, one at a time, with `tips: false`.
   - The file format becomes version 2 under the key `rp.plan.v2`. `rp.plan.v1` is read once as a fallback and never written.
   - SC14 also adds `payTaxNom` and `payTaxToday` (income tax on pay) to the engine's plan summary.
4. **Screens.** The header name button, the dialog, the CompareScenarios table and `scenarioDifferences`, the "Same in every scenario" hint in `Field` (driven by `SHARED_PATHS`), and Settings' "Settings apply to every scenario."

## Findings

### Major

**M1. SC14 changes the engine, but the SC section says the engine doesn't change.**
- **Where:** Saved scenarios (SC) intro, line 1000; G-SC8, line 986; Stage SC files intro, line 3549. Against SC14 (line 488), Result definitions (line 1097) and Commit 3's engine row (line 3591).
- **Problem:** Line 1000 says the engine's "code, its tests and the protected reference fixtures don't change". SC14 and Commit 3 add `payTaxNom` to each year's row and `payTaxNom` and `payTaxToday` to `PlanSummary`. Neither field is in Data contracts (`YearRow` line 1318, `PlanSummary` line 1337). The reference CSV header is "the `YearRow` fields flattened" (line 1430), so a new `YearRow` field adds a column; `referencePlan.test.ts` is not in the file list.
- **Fix:** Reword line 1000 and G-SC8 ("the engine gains one summary figure (SC14); nothing else changes") and list the engine as a seventh place of work. Add the fields to Data contracts. Keep `payTaxNom` off `YearRow`, or add `referencePlan.test.ts` with the "left out of the older files' columns" rule used for GIS and care.

**M2. Which tax figure the comparison shows is stated two ways.**
- **Where:** G-SC3 (981), SC8 (482), section 7 (1085), Results tab (1811) say "lifetime tax"; SC14 (488) and Result definitions (1097) say "Lifetime tax, pay included".
- **Fix:** Change G-SC3, SC8, section 7 and line 1811 to "Lifetime tax, pay included (SC14)".

**M3. The second Worker waits for the open scenario's first result, but only Performance says so.**
- **Where:** Performance (1616) against G-SC5 (983), section 4 (1060-1063), the `othersQueue.ts` row (3590), Verification G-SC5 (3638).
- **Problem:** If the gate applies before every queued run, steady typing holds the comparison back and breaks G-SC5; if it doesn't exist, line 1616 has nothing behind it.
- **Fix:** State the rule and when it applies in section 4 and the `othersQueue` row, and reword G-SC5 to allow for it, or drop it from Performance.

**M4. The SC file list doesn't say it overrides the older file entries it contradicts.**
- **Where:** Stage SC files (3547) against file 43 (2897-2902) and file 45 (2919, 2924).
- **Fix:** Add the standard sentences used by Stages A, S and D ("Every file this stage changes is listed below"; "where an SC entry and an earlier file entry differ, the SC entry wins"), or mark files 43 and 45 superseded.

**M5. G-SC8 says one scenario differs from several only in Compare scenarios, but the shared-field notices are a second difference.**
- **Where:** G-SC8 (986), SC11 (485) against SC3 (477), section 2 (1040), Commit 4 (3622-3624).
- **Fix:** "With one scenario, Results has no Compare scenarios section and shared fields show no 'Same in every scenario' notice."

**M6. The document still uses "scenario" for stress-test runs, which SC5 sets out to stop.**
- **Where:** WI1, WI2, WI5-WI8 (457-464); What if (965-971) against the Glossary (2324) and SC5 (479).
- **Fix:** Rename the WI section now, prose included, or add one line at the top of "What if (WI)" saying "scenario" there means a stress-test run.

### Nit

- **N1.** "Ids are never reused" (SC6) sits next to reused scenario ids (line 1048); the per-scenario field is also named `inputsRevision`; `newScenario`, `loadPlan` and `deleteScenario` don't say they take the next revision. Fix: scope SC6 to account, asset and pension ids; rename the field; state the revision rule.
- **N2.** Switching another scenario to a couple doesn't say it drops that scenario's `survivorIncome` (line 1039, step 3 at 3609; SS7). Fix: add it to step 3.
- **N3.** `syncShared` and `scenarioDifferences` have different signatures in the feature section and the detailed plan (1035 vs 3588/3605; 1073 vs 3620). Fix: one signature each, saying what `cfg` is for.
- **N4.** The SC diagram's `others` fields and "Screens (unchanged)" label don't match the text (1006-1009). Fix: match the names; relabel.
- **N5.** `tests/fixtures/saved-plans/v2.json` and the G-SC2 property test are promised (3636-3637) but in no commit table; line 3549 says no fixture changes. Fix: add both to Commit 3; "no existing fixture changes".
- **N6.** `fillLifeExpectancy`, `workingTax` and `householdBlocks` are used without a definition; whether "income tax on pay" includes CPP and EI is unclear. Fix: one clause each at first use.
- **N7.** Review shorthand ("review N11", "review M7", "review N3", "the review's inventive lens") isn't explained. Fix: a line in the id key.
- **N8.** The id key (line 151) lacks the SC families (SC1-SC14, SC-A to SC-N, SC-1, G-SC1 to G-SC8), and SC1 and SC-1 differ only by a hyphen; it also lacks S, D, C, R, P, PH, RA, WI. Fix: list every family; consider renaming the Known gap.
- **N9.** Three stale sentences: line 748 (stress tests "with random returns and death ages"), line 1097 (Goals shows lifetime tax, removed by RA8), line 2418 ("stages 0 to 5 and Stage A are done").
- **N10.** The AR-H1 rule SC relies on is stated only in passing (line 1743). Fix: state it once there.

The reviewer judged that the SC design connects end to end, and that M1 to M3 should be resolved before Commit 3 is built.
