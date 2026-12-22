# Zoom-out review: Stage EV (Future plans)

**Target:** `docs/designs/retirement-planner.md` (full file, 4626 lines). The review covers the Stage EV sections and how they fit with the stages already built.
**Date:** 2026-12-22. This is Stage 5 of the EGM review (Initial Zoom Out).

## Reviewer status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` (applied `zoom-out-standard.md`) | completed |
| `egm-inventive-catalyst` | completed |

**Severity breakdown after merging duplicates:** 0 Blockers, 8 Majors, 15 Minors.

**Verdict.** Nothing here blocks the build. The main shape is sound, and both reviewers said not to change it: Future plans is a view over fields that are already stored (EV2), there is one property list (EV3), every event belongs to one scenario (EV11), and event figures live in `YearRow.events` (EV15). The risks are in four places:
1. The Early death stress test.
2. A third borrowing system for event costs.
3. The removal of the Spending "Life insurance" category, which changes results.
4. Scope and sequencing: much of the stage goes beyond the stated problem, and the stage has no gate before the tester re-test.

---

## Major

### M1. The Early death test changes Goal 3 for every couple and can't be compared across scenarios
* **Lens:** zoom-out, inventive-catalyst
* **Evidence:**
  - Design lines 126, 145, 232, 241, 707 (EV12), 1428 and 4533.
  - `src/engine/stressTests/stressTests.ts:18-22` and `:146-179`.
* **Problem:**
  - **Every couple plan changes.** The test exists so that a term policy has a case in which it pays. But it runs for every couple, with or without a policy, so every saved couple plan goes from "x of 3" to "x of 4" on Goal 3. That is the main exception to G-EV3. It also forces changes to G-SC3, SC8, Compare scenarios and SC18's "Best" row.
  - **Different spouse per scenario.** The spouse who dies is "the insured on the first single-life policy, or the older spouse when there is none". Policies differ per scenario (EV11), so in the obvious comparison, "buy the policy or not", scenario A kills one spouse and scenario B kills the other. Compare then sets "3 of 4" against "2 of 4" for different events.
  - **Order and joint policies.** The choice depends on list order when there are two single-life policies, and joint policies are ignored.
  - **Ages not covered.** If the spouse is already older than `early_death_age`, the test repeats the base plan and passes for free. Nothing covers an early-death age below the spouse's current age (stress-test inputs skip readiness) or above their planned death age.
  - **Often measures the wrong thing.** For many couples an early death raises the legacy, so the test mostly measures survivor income.
* **Suggestion, pick one:**
  1. Run Early death only when the scenario has a policy, and show the result in the policy editor or a Results notice, not as a Goal 3 test. Existing plans keep "x of 3", and G-EV3 loses its exception.
  2. Keep it as a Goal 3 test, but choose the spouse from shared inputs only: a Settings choice of "Who dies early: older / younger / each". With "each", score the worse of the two runs, which costs one more run against the SC9 budget.
  3. Drop the test and keep only the term-lapse notice, as brainstorm review 4.2 argued.

  Whichever you pick, clamp the early-death age to at least the spouse's current age plus 1, and say what happens when it is at or above their planned death age.

### M2. The "new loan" is a third borrowing system, split across two modules and with no limit
* **Lens:** zoom-out, inventive-catalyst
* **Evidence:**
  - EV6-EV8 (lines 701-703), lines 1393-1399, 1424, 2864-2866 and 4540-4541.
  - Brief line 510.
  - `src/engine/solver/yearSolve.ts:778-793, 786, 837`.
  - `src/engine/assets/step.ts:314-436`.
  - AGENTS.md: "Only `src/engine/assets/` changes asset state."
* **Problem:**
  - **A third mechanism.** Today there is A9 purchase debt (no interest, never repaid) and the HELOC/reverse-mortgage step `loanMonths` (D19). EV adds `PlanState.eventLoans`: one loan per event, with its own rate fallback chain, its own repayment order and its own repayment at a sale.
  - **Two interest rules.** Interest is charged on the January 1 balance, while D19 charges HELOC interest month by month. A loan drawn during the year carries no interest that year.
  - **No limit, secured rate.** The loan is unsecured but charged at a HELOC rate, so a large unaffordable cost can read as "covered" as long as income pays the interest.
  - **Two owners of asset state.** The solver draws the loan and `assets/step.ts` repays it, against the AGENTS.md rule.
  - **Entry order decides the result.** A renovation entered as a higher purchase price gets free A9 debt and never risks Goal 1. Entered as a renovation, it gets a loan that charges interest and can fail Goal 1. Step 5 assigns the shortfall to purchases first, so a purchase and a renovation in the same year (the common pairing) are funded by entry order, not by their economics.
* **Suggestion, in order of preference:**
  1. Make the new loan one more `Loan` entry in `assets.loanMonths`, the way D20's investment part is built. It would be an overflow loan with no limit, ordered after the HELOCs and tied to an `assetId`. Every draw raises the EV notice. It then reuses D19's monthly interest, D3's repayment order and the existing repayment at a sale, all inside `assets/`. A28's exception becomes one parameter: the part of a working-year gap that may borrow. Optionally treat A9 purchase debt as the same ledger with rate 0 and no repayment, so the entry-order gap is visible and can be removed later.
  2. Drop the loan: whatever savings and HELOC room can't pay is that year's shortfall, and Goal 1 fails. The only thing lost is showing a loan no lender would make.

  With either option, the reference loan columns (LOAN_FIELDS) must ignore the new entries, and the tests of the loan code need care.

### M3. EV8's rule that interest fails Goal 1 conflicts with how HELOCs and reverse mortgages already work
* **Lens:** inventive-catalyst, zoom-out
* **Evidence:**
  - EV8 (line 703) and line 1397.
  - `src/engine/assets/step.ts:333, 379-383`. HELOC interest since January 1 "is borrowed with the month's gap", and Goal 1 passes while room remains.
  - `step.ts:380`. A reverse mortgage adds its interest to the balance and never fails Goal 1 (D4).
  - Brief line 510 names this inconsistency, but the design doesn't record it.
* **Problem:** Borrowing HELOC room for groceries passes Goal 1. Borrowing it to pay a new loan's interest fails Goal 1, even with room left. Users will read this as arbitrary.
* **Suggestion:**
  - Let new-loan interest join the gap and draw HELOC room like any other need. Fail Goal 1 only when the overflow loan from M2 grows for any reason other than an event cost.
  - State that interest added to the loan is an accrual, not money borrowed (`borrowedNom`), so the household identity in `invariants.ts` doesn't count it twice.
  - If EV8 stays as written, add the inconsistency to Known gaps (see m3).

### M4. Removing the Spending "Life insurance" category changes stored data and results
* **Lens:** zoom-out, inventive-catalyst
* **Evidence:**
  - G-EV3 and G-EV9 (lines 232, 242), EV13 (line 708), lines 1414, 4529 and 4560-4561.
  - `src/state/categories.ts:2` ("The ids must not change once plans are saved"), `:37` and `:73`: `life_insurance` is in the insurance group and `other` is in the everyday group.
  - `src/engine/types.ts:322-323`: `groupsMonthlyToday` holds a group's own amount, used instead of its categories (AR-P1).
  - `planSchema.ts:436` rejects unknown categories.
  - `persistence.test.ts:217-219` asserts that every field survives a load as written, and all three frozen saved-plan files contain `life_insurance`.
* **Problem:**
  - **Results change.** If the insurance group uses its own amount and Everyday uses categories, moving the hidden amount into `other` adds spending. If Everyday uses its own amount, the moved amount disappears. Either way results change, yet EV-1 is labelled "No" results change.
  - **More rules needed.** The move also needs a phase-by-phase merge rule for later-years overrides when one is null and the other is a number.
  - **Unlisted test break.** It breaks a persistence test that the file plan doesn't name.
  - **Against past practice.** A7 and UX-ALT-V avoided load-time conversions like this one.
* **Suggestion:**
  - Keep the stored id and stop offering it. Hide the line when it is 0. When it is not 0, show it read-only with "Premiums are now entered on a life insurance policy", plus a clear or move action the user chooses. An A4-style "counted on your policy" notice also works.
  - If the automatic move stays, define it for each group mode, list the `persistence.test.ts` change and the override merge rule, and add unit tests for all four group-mode combinations.

### M5. "One way to time events" is really three encodings, and a sale has no age form
* **Lens:** zoom-out, inventive-catalyst
* **Evidence:**
  - EV4 (line 699), G-EV5 (line 238), and lines 1380-1382, 1407, 1422 and 2845.
  - `src/engine/types.ts:273, 294-297`.
* **Problem:**
  - **Paired fields.** Purchases get `purchaseYear` and `purchaseWhen`. Downsizes get `downsize.year` and `downsize.when`. Paired fields need a rule for which one wins when both are set.
  - **Sales left out.** A sale keeps its own union `{year}|{atFirstDeath}|{whenCareStarts}` with no age form, which contradicts G-EV5 and line 2845.
  - **`atFirstDeath` means two years.** On a sale it means January 1 after the first death. The insurance payout lands "in the insured's death year", a year in which the engine still treats the insured as alive and charges premiums.
* **Suggestion:**
  - Add `{ age, spouse }` to the existing sale union and make that union the `When` type. Old values stay valid with no new field.
  - Only `purchaseYear`, a bare number, needs a second form. Read it through one adapter (`whenOf(asset)`), and have the schema refuse files where both forms are set.
  - Define `resolveWhen({atFirstDeath})` once as January 1 after the first death, and time the payout the same way. Add a glossary sentence about this.

### M6. Chart markers (G-EV10) assume code that isn't there
* **Lens:** zoom-out
* **Evidence:**
  - Line 1440 says the markers are "today only sales (A15)".
  - In the code, `ResultsTab.tsx:268` and `WithdrawalsTab.tsx:530` pass only a survivor marker, and `IncomeChart.tsx:330-366` drops markers that overlap.
  - Brief line 516 and brainstorm review 8.5 asked for this to be checked first.
* **Problem:** The premise is wrong. On top of that, repeating costs and yearly premiums would produce many markers, which the chart then drops more or less at random.
* **Suggestion:** Correct the premise and decide whether to restore A15's sale markers. The cheapest form is one marker per year ("3 events") that opens that year's rows on Future plans. Or defer markers, since the Future plans list is already ordered by year.

### M7. Stage EV has no stage-order row, no gate, and skips the re-test UX1 says comes first
* **Lens:** zoom-out, inventive-catalyst
* **Evidence:**
  - The stage table (lines 3053-3076) has no EV row.
  - AGENTS.md:46-51 has no `stage-ev` tag.
  - UX1 (line 672) and G-UX13 (line 225) say the testers' re-test decides what comes next.
  - Brief line 521 records that the author kept the full scope.
* **Problem:** Stage UX exists because testers found the app "busy, complicated". EV adds a seventh input tab, five event kinds, an Add menu, a copy dialog, four notices and a fourth Goal 3 test. Earlier stages that added screens had a mockup approval gate (OA6, PH, UX2); EV has none.
* **Suggestion:**
  - Add an EV row with a gate: the G-UX13 re-test is done, or waived with a date, and the Future plans tab mockup is approved.
  - Add `stage-ev` to AGENTS.md as part of EV-6.
  - Consider splitting the stage in time. Build EV-1 to EV-3 first (engine only, no visible change), run the re-test, then build the tab (EV-4). Alternatively, tag the core events before life insurance and Early death.

### M8. The scope goes well beyond the stated problem, with no line between core and extras
* **Lens:** zoom-out (supported by the inventive-catalyst SC4 point)
* **Evidence:**
  - The problem (lines 128-146) names two needs: future plans are hard to find, and one-time costs and money in can't be entered.
  - The file plan runs to about 50 files.
* **Problem:** The view, renovation, cash inheritance and extra cost or money in meet both needs. Each of these goes beyond them and adds schema, readiness, difference, label and test paths:
  - joint first-death and second-death policies with end-age rules;
  - an inherited property with every property field;
  - taxable money in that repeats and grows with inflation, which closes O16;
  - a per-event `rate` field;
  - copy to other scenarios (EV16), a narrow, events-only copy that SC4 would later duplicate;
  - rental-renovation interest deductions;
  - the Early death test and the category conversion (M1, M4).
* **Suggestion:**
  - Add a short "Core vs. extras" note to the Goals, so the extras are recorded as scope the author chose and can be cut if the build or the re-test runs long.
  - Good first cuts: joint policies (single-life only at first), the per-event rate (follows from M2), and the rental-renovation interest deduction.
  - If EV16 stays, build it as a path-based `copyPaths(paths, scenarioIds)` that SC4 can later sit on, and state what gets copied for each event kind.

---

## Minor

### m1. The event id rule is wrong and contradicts itself
* **Lens:** both
* **Evidence:**
  - Line 1408 says ids use "the next number kept in the scenario, as SC5 does". SC5 is the stress-test rename; the id rule is SC6.
  - Line 4564 relies on `nextId` (`store.ts:454-461`). That function finds the highest number used in any scenario, looks only at accounts, DB pensions and owned assets, and reuses a number once the highest id is deleted.
* **Suggestion:** Cite SC6, choose one rule, and state that `nextId` must also scan `futureEvents`.

### m2. Text elsewhere in the design was not updated, and the EV-6 list is stale
* **Lens:** zoom-out
* **Evidence:**
  - Line 439 gives the tab order without Future plans.
  - C6 (line 548) puts "Sell when care starts" on Assets.
  - CUJ 7 (lines 397-401) sets a downsize on Assets.
  - G-SC3 and SC8 (lines 181, 653) say "x of 3".
  - Line 692 leaves C6, CUJ 7, G11, G13 and SC8 out of the decisions EV changes.
  - EV-6 (lines 4603-4609) plans to "merge" sections that are already in the design.
* **Suggestion:** Add dated pointers at each of these places, and trim EV-6 to what is actually left: data contracts, the Config contract, Screens and Known gaps.

### m3. There are no EV rows in Known gaps (lines 3031-3049)
* **Lens:** zoom-out
* **Suggestion:** Add rows for:
  - every renovation cost counted as capital (no repairs);
  - no cash surrender value or policy loans;
  - the HELOC/new-loan Goal 1 inconsistency, if M3 is not adopted;
  - inherited registered plans arriving as plain cash;
  - event costs not using reverse-mortgage room (see m6).

### m4. No timing step and no recorded checking decision
* **Lens:** zoom-out
* **Evidence:**
  - Earlier engine stages each had a timing step (SA27, SS15, DD17).
  - EV adds a stress-test run for each scenario on the second Worker, plus event work in every year.
  - Brainstorm review 2.5 asked whether the new kinds need a fifth reference plan.
* **Suggestion:** Add an EV timing item. Record the checking decision in one line, for example "unit tests only", as D24 and C7 did.

### m5. CUJ 10 and the notices disagree
* **Lens:** zoom-out
* **Evidence:** Line 419 says "the HELOC is drawn and a notice says so", but lines 1441 and 4547 define notices only for a new loan.
* **Suggestion:** Point the CUJ to the existing D11 borrowing warning, or change the CUJ wording.

### m6. Which loan an event cost draws first is unclear
* **Lens:** both
* **Evidence:** Line 1396 and EV6 say "HELOC room" without an order. `step.ts:370` shows that living gaps use reverse-mortgage room.
* **Problem:**
  - Line 1396 doesn't say whether the tied property's HELOC comes before D4's list order.
  - Event costs skip reverse-mortgage room even though living gaps use it.
  - In a working year, it isn't defined whether new-loan interest that pay can't cover is drawn from savings or treated as a living shortfall under A28.
* **Suggestion:** State each of these in one line, and record skipping reverse-mortgage room as deliberate or include it.

### m7. The rate for a new loan with no HELOC is undefined
* **Lens:** inventive-catalyst
* **Evidence:** Readiness (line 4566).
* **Problem:** Whether a loan is needed isn't known until the plan runs. If no property has a HELOC and the event has no rate, the loan has no rate.
* **Suggestion:** Require the event's rate whenever no HELOC exists, or fall back to a config default. This goes away if M2's option 2 is chosen.

### m8. Inherited property adds `recipient` beside the existing `owner`
* **Lens:** inventive-catalyst
* **Evidence:** Line 1407 and `types.ts:271-272`.
* **Suggestion:** Use `owner` as the recipient. The first-death handover in `startOfYear` already moves a dead owner's property to the survivor. Drop `recipient` from this form and allow "joint" as a recipient.

### m9. Cash in with a recipient is still split across both spouses
* **Lens:** inventive-catalyst
* **Evidence:**
  - Line 1420.
  - `yearSolve.ts:952-972`: `combinedShares` steers only `saleProceedsByOwner`.
  - Brainstorm review 1.3.
* **Problem:** While both spouses are alive, `recipient` on an inheritance or payout has no effect on where the money goes.
* **Suggestion:** Widen `saleProceedsByOwner` into "cash in by owner" and feed event money in through it. Only plans with events change, and the tests for where surplus cash is placed need updating.

### m10. Renovation and inherited-property values would be counted as growth
* **Lens:** inventive-catalyst
* **Evidence:** `step.ts:491` computes `growthNom` as a remainder; `invariants.ts:99`; EV15 (line 711).
* **Suggestion:**
  - Add `improvementNom` and `inheritedNom` to `OwnedAssetYear` and to the asset identity.
  - This is safe for the reference test, which uses an explicit `ASSET_FIELDS` list (`tests/reference/referencePlan.test.ts:21`, `:108`).
  - The audit workbook formulas gain two terms.

### m11. Removing spouse 2 silently changes events, where today the app blocks the switch
* **Lens:** inventive-catalyst
* **Evidence:**
  - Line 4563 moves a recipient to spouse 1 and deletes policies on spouse 2.
  - `store.ts:940-966` (`householdBlocks`) blocks the switch for spouse-2 items instead.
  - `scenarios.ts:53` shows the number of spouses is shared, so the silent change would hit every scenario.
* **Suggestion:** Add events to `householdBlocks`, checked across all scenarios, with each block linking to the event's row.

### m12. Which tab a property's fields open on now depends on its data
* **Lens:** inventive-catalyst
* **Evidence:** G-EV2/EV2, and lines 1437 and 4565.
* **Problem:**
  - Every link to an `ownedAssets.<id>.*` path now goes to Assets or to Future plans depending on the property's `owned` form. This covers readiness links, tip labels, the differences grouping and household-block links.
  - The A3 cap of 6 properties counts some that Assets no longer shows.
* **Suggestion:** Use one function, `tabForAssetPath(asset, field)`, in every link builder. Show the cap as "6 properties, including 2 on Future plans".

### m13. Vehicle and "other" assets in old files
* **Lens:** zoom-out
* **Evidence:** D9 and D10. Old files and the assets reference plan hold hidden vehicle and "other" kinds with sales such as `atFirstDeath`.
* **Problem:** Once Assets hides sales, these sales appear only on Future plans, whose Add menu offers real estate only.
* **Suggestion:** Say how such rows show on Future plans and whether they can be edited.

### m14. The sample plan change is unplaced
* **Lens:** inventive-catalyst
* **Problem:** Adding a renovation and an inheritance to the sample plan changes the sample's results.
* **Suggestion:** Name the commit that adds them.

### m15. The insurance payout year (merged into M5)
* **Lens:** inventive-catalyst
* **Note:** Listed here only for traceability. The payout landing in the death year while premiums are still charged is covered by M5's `resolveWhen` suggestion.

---

## Kept as designed

Both reviewers found no reason to change:
* EV2: Future plans is a view over stored fields.
* EV3: one property list.
* EV11: every event per scenario.
* EV15: event figures in `YearRow.events`.

These are the simplest options and match the code as built.
