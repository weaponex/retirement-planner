# Goldfish Review Report: Stage 5, Initial Zoom Out Review

**Target:** `docs/designs/retirement-planner.md` (lines 1-3629)
**Date:** 2026-12-15

## Reviewer Status

| Reviewer | Status | Raw findings |
| --- | --- | --- |
| `egm-zoom-out` | completed | 0 Blocker, 6 Major, 7 Nit |
| `egm-inventive-catalyst` | completed | 0 Blocker, 4 Major, 9 Nit |

After removing duplicates there are **0 Blockers, 8 Majors and 11 Nits**.

Both reviewers say the Stage SC design is close to minimal and sound. The engine knows nothing about scenarios, each scenario is saved as a full copy, there is no copy button, and the shared-field sync goes through the existing `change()` funnel. The zoom-out reviewer checked the code the design relies on (`fieldLabel`, `tabFor`, `householdBlocks`, `connect`, `createEngineClient`) and confirmed it exists. Most findings are about how Stage SC connects to the existing text, plus text left over from WI11 that was not updated.

The synthesizer checked Major 1 directly: line 456 does end with `|### Components and data flow`.

## Prioritized Findings (Blockers -> Major -> Nits)

### Blockers

None.

### Major

#### M1. The "Components and data flow" heading is stuck onto the end of a table row
* **Reviewer:** `egm-zoom-out`
* **Location:** Decisions for What if (WI), line 456; Decisions for saved scenarios (SC), lines 463-533.
* **Problem:** Line 456 ends with `| Author, 2026-12-14 |### Components and data flow`, so the heading never displays. As a result:
  * The app-wide architecture (the single-Worker diagram, and the "One store", "Live recalculation" and "Worker" paragraphs at lines 483-533) reads as part of the SC decisions.
  * "#### Assets (Stage A)" at line 535 becomes a child of the SC decisions.
  * The O18 link `#components-and-data-flow` (line 172) no longer works.
  * A reader would take the single-Worker diagram as the SC architecture, which contradicts the two-client diagram at lines 993-1013.
* **Fix:** Put `### Components and data flow` back on its own line, with a blank line before it, after the SC decisions table (after line 481).

#### M2. The design contradicts itself on what the other scenarios run, which breaks the "instant switch" and causes needless reruns
* **Reviewers:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Location:** SC9 (line 477), SC10 (line 478), SC13 (line 481); Saved scenarios section 3, "The store" (lines 1042, 1046); section 4, "The queue" (lines 1051-1052); Commit 3 (lines 3565, 3567).
* **Problem:**
  * SC9 and SC13 say the other scenarios run "the main pass with summary rows" and their stress tests.
  * Section 4 and Commit 3 only add `tips: false`, which means the full `runPlan` still runs.
  * Section 3 promises that `openScenario` shows the last result "at once" and that "switching back is instant". A result with only summary rows has none of the full rows, strategy rows or placement data that the Withdrawals cards, the charts and the breakdown need.
  * Line 1052 raises a scenario's revision "when it stops being the open one". That queues a rerun even when the result is already current, and the rerun can replace a full result with a thinner one.
  * The moved Result also carries client #1's `inputsRevision`. Because `statusOf` (store.ts:145) compares against a new revision after the switch, the "instant" result would always appear faded as "Updating".
  * The cost saving that summary rows would bring is small: the first message is about 40-100 ms on the reference machine.
* **Fix:**
  1. Have Worker #2 run the same full `runPlan` as Worker #1's first message, plus the stress tests, and skip only the tips. Reword SC9 and SC13 to say "the full first message and the stress tests, no tips". Then every scenario has one result shape and switching really is instant.
  2. Mark a scenario stale only when its stored result came from an older inputs revision than its current inputs. Do not raise its revision just because it is no longer open.
  3. Use one plan-wide revision counter, with each scenario recording the revision of its own inputs, so that both clients use one rule to decide whether a result is current. This also fixes N2.

#### M3. Stress-test text from before WI11 conflicts with SC8's "x of 3"
* **Reviewers:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Location:**
  * Results tab, Goal 3 (line 1797: "N of 5", "What if tab").
  * The What if bullet (line 1805: five rows, "Working out the scenarios...", "What each scenario changes").
  * What if (WI) header (line 958: "WI1 to WI6").
  * Future Improvements (line 2347: "five named scenarios").
  * Stage order, WI row (line 2417).
  * Dead Stage R references: line 739 and line 3472 link to `#range-of-outcomes-stage-r`; also line 589 ("So does the range of outcomes"), line 603 (`planning.random.*` listed as in use) and PH7 (line 414).
* **Problem:** WI11 (line 461) changed the stress test into three combined tests, each with its own Charts tab, scored "N of 3". SC8 and G-SC3 build the comparison's Stress tests row on that. The Results tab section, which is where the comparison sits, still describes five tests on a single What if tab. Someone building from that section would get the row wrong. The brainstorm's M9 asked for stale text to be fixed in the same edit.
* **Fix:** In one pass:
  * Update the Results tab bullets to match WI11 (three tests, one Charts tab each, "N of 3").
  * Change "WI1 to WI6" to "WI1 to WI11".
  * Fix the WI stage row and the Future Improvements wording.
  * Remove the Stage R references and the dead anchor, or point them somewhere that exists.

#### M4. SC5 says the screen already says "stress test", but the screen still says "Scenario"
* **Reviewers:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Location:** SC5 (line 473); The SC5 rename (line 1080: "Screen text doesn't change"); Commit 1 table (lines 3537-3538: "Labels on screen unchanged").
* **Problem:**
  * `src/ui/results/WhatIf.tsx:153` displays a column header "Scenario", and line 149 has the aria-label "What if: each scenario's outcome".
  * The design itself still has on-screen strings that use "scenario" for stress tests (see M3).
  * After SC ships, the Results tab would show a stress-test table headed "Scenario" next to a "Compare scenarios" section. That is the name clash that brainstorm item B1 called blocking.
  * The Commit 1 rename list also leaves out `useScenarioNames`, `SCENARIO_COLOURS`, `scenarioRows`, `ScenarioRow`, `ScenarioNames` and the `ScenarioChart` component.
* **Fix:**
  1. Correct SC5. Add the visible label change ("Scenario" becomes "Stress test") and the aria-label change to Commit 1.
  2. Write the rename as a rule instead of a list: every `Scenario*` or `scenario*` identifier in the stress-test code becomes `StressTest*` or `stressTest*`.
  3. Add a test that the stress-test components never display the word "scenario".
  4. Add "Scenario" and "Stress test" to the Glossary (lines 2300-2335).

#### M5. The Persistence section still describes the version 1 save
* **Reviewers:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Location:** Persistence, lines 1578-1582; Saved scenarios section 1 (lines 1015-1020); line 1234.
* **Problem:**
  * The new bullet at line 1578 says plans save under `rp.plan.v2`.
  * The next bullet (line 1579) still says the inputs autosave under `rp.plan.v1` and that the app loads that key on startup.
  * Line 1582 still describes an export that holds one plan.
  * The v2 envelope also keeps `PlanInputs.schemaVersion: 1` inside each scenario (line 1234 against line 1017). That puts two version numbers in one file, with no rule for which one is checked.
* **Fix:** Rewrite lines 1579-1582 for v2: the whole `PlanFile` is saved under `rp.plan.v2`, and `rp.plan.v1` is read once as a fallback. The export holds every scenario. Say that only the envelope version is checked, and either keep or drop the inner `schemaVersion`. Delete the old wording instead of adding to it.

#### M6. Stage SC has no row in the stage order table
* **Reviewers:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Location:** Stage order table, lines 2398-2418; Stage SC files, line 3525; Known gaps "Close before" rule, line 2375.
* **Problem:** Every other stage (A, S, D, C, R, PH, G, WI) has a row giving its gate and tag. SC has no row, so nothing says:
  * whether it must be built before stage 8 testing with friends;
  * which tag closes it.

  The Known gaps "Close before" rule also has no SC stage to point to. RA is missing from the table as well.
* **Fix:** Add an SC row after WI. Give its content (SC1-SC13), its gate (the author's go-ahead, with the SC5 rename done first) and its tag (for example `stage-sc`). Also add an RA row, or say that RA was built inside WI.

#### M7. The comparison's "Lifetime tax" row is biased in the case the feature exists for
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** SC1 (line 469), SC8 (line 476), G-SC3 (line 972), section 7 Screens (line 1075); Result definitions, "Lifetime tax" (line 1087).
* **Problem:**
  * Lifetime tax leaves out tax on pay (A8). Every other screen says so with a "not counting tax on pay" label, but the Compare row is labelled just "Lifetime tax".
  * SC1's main use case is comparing when to retire. A scenario that retires later earns more pay, and the tax on that pay is left out, so it shows *lower* lifetime tax. A user would read that as a tax advantage of working longer.
* **Fix:**
  * At minimum, apply the same label rule: "Lifetime tax, not counting tax on pay" whenever any scenario has pay.
  * Better, because it removes the bias instead of labelling it: add `payTaxToday` to `PlanSummary`, which `incomeTax` in `tax/payroll.ts` already works out for each working year. Show "Lifetime tax, pay included" in the Compare table only, with its own tooltip.

#### M8. Switching a plan back to a couple gives spouse 2's accounts different ids in each scenario
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Section 2, Shared fields, "One person or two" (line 1030); `syncShared` step 3 (line 3583); SC6 (line 474).
* **Problem:**
  * Line 1030 says every scenario gets "the same new spouse 2 and the starting accounts".
  * Step 3 creates those accounts in each other scenario with ids from `nextId`, which counts across all scenarios. So the second scenario gets `rrsp-1-2` where the open scenario has `rrsp-1-1`.
  * Items are matched by id (SC6, G-SC4), so "What differs" would list every spouse-2 account as "only in <scenario>" even though nothing actually differs.
* **Fix:** In step 3, copy the open scenario's new spouse-2 accounts with their ids unchanged. Because `nextId` counts across all scenarios, those ids are free in every scenario. Add a test that `scenarioDifferences` is empty right after switching to a couple.

### Nits

#### N1. "Compare scenarios" is placed in a different position in different sections
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Section 7 (line 1075); Commit 4 (line 3595); Results tab list (lines 1800-1801).
* **Problem:** Line 1075 puts Compare after the goals and before "Try a change". The Results tab list puts "Try a change" first. Line 3595 says only "after the goals".
* **Fix:** Choose one order and use it in all three places.

#### N2. Reusing scenario ids can let an old reply land in a new scenario, and "never reused" overstates the account id rule
* **Reviewers:** `egm-inventive-catalyst`, `egm-zoom-out`
* **Location:** Section 3, `newScenario` "the lowest free" (line 1041); section 4, per-scenario revisions (line 1052); SC6 (line 474); section 5 (line 1057); Commit 2 tests (line 3558).
* **Problem:**
  * If the user deletes `s2` while Worker #2 is running it and then creates a new `s2`, the old reply can arrive with a matching revision and fill the new scenario's slot.
  * For account ids, "highest + 1" does reuse a deleted top id once no scenario holds it. That is harmless, and the Commit 2 test already admits it ("while a higher number exists").
* **Fix:** Use one plan-wide revision counter (see M2), or never reuse `sN` ids. Reword the account rule as "never reused while any scenario holds it".

#### N3. After a rollback and a second upgrade, edits can be lost silently
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Section 1, Storage key (line 1020); Alternative SC-H (lines 2215-2219).
* **Problem:** After a rollback, the older app opens the old `rp.plan.v1`. If the user edits there and the app is upgraded again, the v2 app reads `rp.plan.v2` first and ignores those edits without warning. That contradicts the claim that nothing is lost silently.
* **Fix:** On startup, if v1's `savedAt` is later than v2's, offer to add it as a scenario. Or record this as an accepted risk in Risks.

#### N4. No timing target with two Workers running, and no user journey for scenarios
* **Reviewers:** `egm-inventive-catalyst`, `egm-zoom-out`
* **Location:** Performance (lines 1601-1662); NFR Performance (line 2262); Stage SC Verification (lines 3607-3613); CUJs (lines 194-242).
* **Problem:**
  * With 3 scenarios, a Settings change keeps Worker #1 busy (plan, tips and stress tests) while Worker #2 runs 2 × (plan + stress tests). The 1-second and 2-second targets are never re-checked under that load. The brainstorm's M4 asked for this.
  * Stages A and S each added a CUJ; SC has none.
* **Fix:** Add one line to Performance: Worker #2 starts only after Worker #1 has posted its first result, and the open scenario's targets still hold. Add a manual timing check with 3 scenarios to the SC verification. Add a CUJ, for example "CUJ 9: sell the cottage or keep it".

#### N5. A change summary is still worked out but never shown
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Live recalculation (line 531); RA8 (line 439); SC10 and Commit 3 (lines 478, 1042, 3565); CUJ 3 (line 212).
* **Problem:** RA8 removed the change summary from the screen, but the store still works it out, and SC now has to clear it on every switch. CUJ 3 still promises that "the Results tab says the last change was...".
* **Fix:** Delete the change-summary code (YAGNI), or at least update CUJ 3.

#### N6. "Each in that scenario's today's dollars" suggests the scenarios use different dollars
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Lines 476, 972, 1075, 3600.
* **Problem:** `planStartYear` and the inflation override are shared, so every scenario uses the same deflator. That is the reason the columns can be compared at all.
* **Fix:** Say "in today's dollars (the same for every scenario, because the start year and inflation are shared)". Add a check in `compareScenarios.test.tsx` that the deflators are equal.

#### N7. The shared fields are stored once per scenario and then checked for equality, and the alternative is not recorded
* **Reviewer:** `egm-inventive-catalyst`
* **Location:** Section 2 (lines 1024-1032); G-SC2 (line 971); `planFileSchema` check (line 3570); G-SC2 property test (line 3611).
* **Problem:** Storing the fixed set of shared fields once, at the top of the envelope, would remove the file-refusal path, the equality test and most of `syncShared`. This is not the rejected SC-A design. The current choice is defensible, because it keeps every scenario a complete v1 `PlanInputs` and leaves the engine untouched, but the reason is not written down.
* **Fix:** Record this as Alternative SC-N with that reason, so nobody proposes it again later.

#### N8. The two-tab problem is called a known gap but is missing from the Known gaps table
* **Reviewer:** `egm-zoom-out`
* **Location:** SC Non-Goals (line 986); Known gaps table (lines 2377-2394); prefix list (lines 2365-2371).
* **Fix:** Add an `SC-1` row and add the `SC-` prefix to the list.

#### N9. The frozen saved-plan fixtures are not used, and there is no v2 fixture
* **Reviewer:** `egm-zoom-out`
* **Location:** Stage SC Verification (lines 3609-3610); file 54 (line 2979); line 3525.
* **Problem:**
  * G-SC7's "a version 1 file gives the same Result" test should use the existing `tests/fixtures/saved-plans/v1.json` and `v1-single.json`, which were kept for future schema tests.
  * Following P2, the new format needs its own frozen `v2.json` with 3 scenarios.
  * After SC6, `persistence.test.ts` will no longer see v1.json load exactly as written, because DB pension ids are added on load.
* **Fix:** Name the v1 fixtures in the G-SC7 test, add a frozen `v2.json`, and state the DB-id exception in the persistence test.

#### N10. The Stage SC files section has too much code-level detail
* **Reviewer:** `egm-zoom-out`
* **Location:** Lines 3527-3585.
* **Problem:** The section has identifier-by-identifier rename lists, a source line number ("the household check (line 369)") and step-by-step pseudocode for `syncShared`. The rename list is already incomplete (see M4), which shows how easily this level of detail goes out of date.
* **Fix:** Keep the file and responsibility tables. Replace the rename list with the rule from M4, and drop the source line numbers. Describe `syncShared` by its contract instead of steps: the shared fields are equal after every change, and AR-H1 is applied to each scenario.

#### N11. The year of arrival in Canada is not a shared field
* **Reviewer:** `egm-zoom-out`
* **Location:** SC3 (line 471); section 2 (line 1026).
* **Problem:** The arrival year (AR-H4) is a fixed fact about the household, like birth year, and it drives OAS residence and GIS. If it is stored per scenario, fixing a typo in one scenario leaves the others wrong (brainstorm M7), and the comparison then lists it as a difference.
* **Fix:** Add it to `SHARED_PATHS`, or record why it stays per scenario.

## Not raised

Both reviewers left out items that were already accepted or closed: the two-tab overwrite (a stated Non-Goal and in Risks), no time limit for background runs (SC-K), and earlier stages' gaps already in Known gaps.
