# Critic Review Report: Stage 7, round 1

**Target:** `docs/designs/retirement-planner.md` (lines 1-2384, everything before "## Detailed Implementation Plan")
**Date:** 2026-12-15
**Standard:** `resources/document_standards/feature-spec-standard.md` (egm-design, egm-structural); egm-style used its own persona rules.

## Reviewer Status

| Reviewer | Status | Raw findings |
| --- | --- | --- |
| `egm-design` | completed | 7 Major, 7 Nit |
| `egm-structural` | completed | 4 Major, 9 Nit |
| `egm-style` | completed | 11 Major, 15 Nit |

Each reviewer ran once and returned a report, so no retries were needed.

**Reading coverage, as each reviewer reported it.** All three read the whole target range.
- egm-design read concepts_brief.md, scenarios-brainstorm.md and closed-known-gaps.md in full. It only searched the other context files.
- egm-structural read scenarios-brainstorm.md in full and searched the earlier reviews.
- egm-style read concepts_brief.md in full and only part of the rest. It did not open the mockups or the 2026-11-17, 11-18, 11-19, 11-24 and 11-26 reports.

Because nobody read every file, a few findings may repeat points those reports already closed. The author should check before acting on any finding that looks familiar.

## Totals after deduplication

**0 Blockers, 20 Majors and 25 Nits.**

Where two reviewers raised the same issue, it appears once under one id with "Also raised by". The higher severity is kept. Two findings merged at different severities, and for both the report keeps Major:
- the id legend: Major in egm-style, Nit in egm-structural;
- the stale architecture section: Major in egm-structural, Nit in egm-design and egm-style.

**Main themes:**
- Stage SC (saved scenarios) is written as a self-contained mini-spec. It is not woven into Problem, Goals, Non-Goals, Architecture, Data contracts or Screens.
- SC has some real behaviour gaps: stress tests that never arrive, a plan that can be refused and then wiped, no rule for which fields are shared, and a possible double count of pay tax.
- Throughout the document, text that later decisions replaced is still stated as current, without the "replaced by" marker that line 8 promises.

---

## Blockers

None.

---

## Majors

### design-1-1: A scenario left during a run never gets its stress tests
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** Saved scenarios, section 3 (`openScenario`, `others`, lines 1054, 1058); section 4, the queue (line 1064); section 7, column states (line 1088); Worker (lines 538, 543); WI1 (line 458).
- **Problem:**
  - Client #1 posts three messages: the result, the tips, then the stress tests.
  - Opening another scenario starts a client #1 run, which ends the Worker. Any tips or stress tests still due for the scenario being left are lost.
  - That scenario moves into `others` with a result at its current revision. Line 1064 counts a scenario as stale only when its result is missing or old, so client #2 never runs it.
  - Its Stress tests row then reads "Working out…" until the user edits that scenario. Switching within about a second of an edit is enough to cause this.
  - The design also doesn't say whether Goal 3 uses a scenario's cached `stressTests` while client #1 reruns it after a switch.
- **Fix:**
  - Treat a scenario as stale while its `stressTests` is `undefined` at its current `changedAt`. A `null` value, meaning the run failed, stays final. Alternatively, queue a stress-test-only run on client #2.
  - Say whether Goal 3 shows the cached stress tests after a switch.
  - Add a store test: switch away before the third message arrives, then check that the column fills.

### design-1-2: A plan whose shared fields disagree is refused, and the saved plan can then be wiped
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** G-SC2 (line 982); section 1, the checks (line 1030); Persistence (line 1595); P4 (line 407).
- **Problem:**
  - A version 2 plan whose shared fields differ between scenarios is refused, and the saved plan gets the same check.
  - Under P4, a saved plan that fails to load is skipped and the app starts empty. The next autosave of that empty plan overwrites `rp.plan.v2`.
  - Export uses the same check, so the "copy to keep" is refused too.
  - One bug in `syncShared`, `keepRetirementAge` or `setHousehold` would therefore silently lose every scenario. SC creates this invariant and enforces it only by refusing the file.
- **Fix:**
  - On load, repair the plan instead of refusing it: copy the open scenario's shared values to the other scenarios and show a notice.
  - Check the plan file before each autosave and each export. Never write a file that fails the check; log the failure instead.
  - Never autosave over an unreadable `rp.plan.v2`. Move it to a backup key and offer to export it as it is.

### design-1-3: No rule says which future fields are shared, and changing the list later breaks existing files
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** SC3 (line 478); section 2 (lines 1037-1043); G-SC2 (line 982).
- **Problem:**
  - Years in Canada is shared because it is "a fixed fact". Other fixed facts stay per scenario: the CPP statement estimate, survivor income already being paid, and today's balances (SC4).
  - No rule classifies new fields. The brainstorm's M10 ("shared or per scenario?" checklist) was not carried over.
  - Mismatched files are refused. So making a field shared in a later stage would make every version 2 file whose scenarios differ on that field unloadable, with no migration path.
- **Fix:**
  - State the rule, for example: "facts about the people that no life choice can change".
  - Add "shared or per scenario?" to the new-field checklist.
  - Make one list the only source for `syncShared`, the "Same in every scenario" notice and the file check, with a test that they agree.
  - Say that a newly shared field takes the open scenario's value on load instead of the file being refused.

### design-1-4: SC14 may count pay tax twice in the year of the last death
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** SC14 (line 489); Result definitions (line 1100); Death and estate step 2 (line 906); A8 (line 300).
- **Problem:**
  - Final-return tax is "that tax − the tax step 5 already settled".
  - Under A8, a working spouse's step 5 tax covers only income other than pay. So the final-return tax appears to include that year's pay tax, which contradicts line 1100 ("Tax on pay is not part of it").
  - SC14 then adds that year's `payTax` again.
  - This shows in a one-person plan where the death comes before retirement, and in any scenario compared on "Lifetime tax, pay included".
- **Fix:**
  - State whether final-return tax includes the death year's pay tax.
  - If it does, leave that year out of `payTaxNom`, or net it out.
  - Add a unit test for a one-person plan that dies while still working.

### design-1-5: Goal 3 has no time target, and the SC performance claim is not measured
- **Reviewer:** egm-design. **Also raised by:** egm-style (finding 9, line 1622 stated as fact); egm-structural (N5, no planned SC timing entry).
- **Severity:** Major
- **Location:** Success Criteria (line 146); Performance (lines 1619-1625, especially 1622 and 1623); NFR Performance (line 2285); Risks, "1-second target missed" (line 2315); G-SC5 (line 985); section 4, the gate (line 1065).
- **Problem:**
  - The time targets cover only the first and second messages. Goal 3 is now a headline goal (WI7, WI11), but it arrives in the third message, which has no target.
  - The last recorded timings are from Stage D. Stage G added a rerun of the plan to the first message (`gis_lost_to_oas_deferral`), and the WI and SC stages add more runs. None of this has been timed.
  - SC is "Proposed; not built", yet line 1622 states as fact that the targets "still hold for the open scenario".
  - The gate opens once per edit, and a running other scenario is never stopped. If the user types again while client #2 is busy, two Workers compete. The claim assumes at least two free cores.
  - Line 1623 ("a new edit cancels any run still in progress") contradicts SC9.
  - The brainstorm's M4 asked for a 3-scenario timing test. None is planned.
- **Fix:**
  - Add a time target for the third message (Goal 3).
  - Reword line 1622 as a design intent: "checked by timing before the `stage-sc` tag".
  - Plan a fresh timing table with WI, G and SC in place. Include 3 scenarios, a Settings edit, and an edit made while client #2 is mid-run.
  - Record the core-count assumption, and add a Risks row with the fallback.
  - Fix line 1623.

### design-1-6: The design builds for phones, but phones are not a supported platform
- **Reviewer:** egm-design. **Also raised by:** egm-style (finding 3).
- **Severity:** Major
- **Location:** Overview (line 13, "desktop web browser"); Non-Goals (line 120, "the tabs are built for desktop"); NFR Supported browsers (line 2287); Persistence (line 1597); RA12 (line 450, iPhone); G-SC6 (line 986); SC-J (line 2248); SC-K (line 2253); Risks, "Browser storage cleared" (line 2304).
- **Problem:**
  - The scope says desktop Chrome and Edge only, and a Non-Goals entry excludes phone layout. Yet stage PH, RA12, G-SC6 and SC-K all design for phones, including an iPhone.
  - WebKit (the engine behind Safari) deletes a site's scripted storage after about 7 days without use, and asking for persistent storage may not prevent this. With SC, all 3 scenarios would be lost.
  - Nothing measures the second Worker's memory on a phone. SC-J's "a few megabytes" has no support.
- **Fix:** choose one of these.
  - Add mobile Safari and mobile Chrome to the supported browsers with a test pass. Move phone layout out of Non-Goals. Add a Risks row for Safari storage eviction with an export prompt, and measure the second Worker's memory.
  - Or state that phones are best effort and remove the phone timing claims.

### design-1-7: A success criterion depends on a removed feature, and SC has no success criterion
- **Reviewer:** egm-design. **Also raised by:** egm-style (finding 1, O19).
- **Severity:** Major
- **Location:** Success Criteria (line 144); O19 (line 174); G5 (line 92); CUJ 3 (line 213).
- **Problem:**
  - Testers must "state one tax-placement idea, with a dollar figure from their own results". AR-S3 removed the placement comparison from the screens, so the app no longer shows that figure.
  - O19 still reads "Resolved: yes, built in stage 4".
  - SC solves a stated problem (comparing life choices without paper) but has no criterion to judge it.
- **Fix:**
  - Reword the criterion to a tax idea the app still shows with a dollar figure, such as the strategy cards or CPP and OAS timing.
  - Mark O19 as replaced.
  - Add an SC criterion, for example: "a tester builds two scenarios and names a goal that differs, without writing anything down".

### structural-1-1: The SC goals and non-goals sit under the Technical Plan, not in Goals and Non-Goals
- **Reviewer:** egm-structural
- **Severity:** Major
- **Location:** Saved scenarios, `#### Goals` (lines 979-988) and `#### Non-Goals` (lines 990-1000). Compare `## Goals` (lines 84-111) and `## Non-Goals` (lines 113-136).
- **Problem:**
  - Stage A put its goals (G11-G14) and non-goals in the top-level sections. SC breaks that pattern, so a reader scanning Goals or Non-Goals misses the feature entirely.
  - The repeated heading names create the anchors `#goals-1` and `#non-goals-1`.
  - SC-M's "(Non-Goals)" reference (line 2266) becomes ambiguous.
- **Fix:**
  - Move G-SC1 to G-SC8 into `## Goals` as `### Saved scenario goals (Stage SC)`.
  - Move the SC non-goals into `## Non-Goals` under "Added by saved scenarios (Stage SC)".
  - Leave a one-line pointer in the SC section. At minimum, rename the H4s so they are unique.

### structural-1-2: Stage SC has no problem statement
- **Reviewer:** egm-structural
- **Severity:** Major
- **Location:** `## The Problem` (lines 35-82); SC1 (line 476).
- **Problem:** Stage A has its own Problem subsection. SC's user problem appears only as a clause inside decision SC1 (comparing life choices by exporting, importing and writing results on paper). The standard requires a problem statement.
- **Fix:** Add `### Comparing life choices today (Saved scenarios, Stage SC)` with a short paragraph covering:
  - the cottage example;
  - the export and import workaround;
  - why What-if runs and sliders can't express it (SC-E).

### structural-1-3: The architecture section, the header and Screens were not updated for SC and later stages
- **Reviewer:** egm-structural. **Also raised by:** egm-design (finding 10); egm-style (findings 1 for line 543, 18 and 19).
- **Severity:** Major
- **Location:** Overview (line 19, "one shared plan"); Components and data flow (lines 491-543, diagram at 497-519); Look and feel (line 1736); PH1 (line 415); Screens (lines 1723-1842, especially line 1725).
- **Problem:**
  - The main diagram still shows a single plan store holding one `inputs`, "localStorage (inputs only)", one Worker and `previousResult`. Its screen list leaves out Assets.
  - The prose uses `inputsRevision` (line 536), which SC section 3 replaces with a plan-wide counter (line 1050).
  - Line 543 says a run has "two parts", but WI1 added the stress tests as a third message.
  - A second, conflicting diagram at lines 1004-1024 is not linked from Components and data flow.
  - Look and feel and PH1 describe a header without the scenario-name button (SC11, G-SC6).
  - Screens has no Manage scenarios entry.
  - Line 1725 says "no results panel on the input tabs", which ignores the results bar added by RA6 and RA7.
  - The brainstorm's M9 asked for exactly these edits.
- **Fix:**
  - Add `#### Saved scenarios (Stage SC)` under Components and data flow, as Stage A did at line 545. Link it to the SC diagram, or move the diagram there.
  - Correct the diagram's tab list and the "two parts" sentence.
  - Update the header text in Look and feel and PH1.
  - Add a Manage scenarios entry under Screens, or a link to SC section 7.
  - Add "apart from the results bar (RA6, RA7)" at line 1725.

### structural-1-4: The data contracts are only partly updated for SC
- **Reviewer:** egm-structural
- **Severity:** Major
- **Location:** Data contracts (lines 1241-1590): `PlanInputs` (1246-1278), `DbPensionInput` (1317-1320), `PlanSummary` (1342-1344).
- **Problem:**
  - `PlanSummary` already has the SC14 fields, but `DbPensionInput` lacks the SC6 `id`.
  - The version 2 file envelope `{ schemaVersion: 2, scenarios[], openScenarioId, meta }` and the store additions (`scenarios`, `openScenarioId`, `changedAt`, `others`) exist only as prose in SC sections 1 and 3.
  - A builder reading the contracts gets one that contradicts SC6.
- **Fix:**
  - Add `#### Saved scenarios (Stage SC) data contracts` with `PlanFile` v2, `ScenarioEntry`, `DbPensionInput.id?` and the store state.
  - Link it from SC sections 1 and 3.

### structural-1-5: The id legend is out of date
- **Reviewer:** egm-structural (N2). **Also raised by:** egm-style (finding 4).
- **Severity:** Major. egm-style rated it Major and egm-structural Nit; the higher rating is kept.
- **Location:** Open Questions, "Ids in this design" (line 152).
- **Problem:** This paragraph is the reader's index to every id, and it is wrong in four places:
  - It says "CUJ 1-7", but CUJ 1-9 exist (lines 197-249).
  - It says "A1-A12", but the table runs to A31 (lines 293-323).
  - It leaves out the P family (lines 400-407).
  - It doesn't say where the G-SC goals live.
- **Fix:** Correct the ranges, add the P and G-SC families, and point to where G-SC lives.

### style-1-1: Replaced text is stated as current, without the marker line 8 promises
- **Reviewer:** egm-style. **Also raised by:** egm-design (finding 11, on Alternative C and the Risks row).
- **Severity:** Major
- **Location:** Line 8 sets the rule. These places break it:
  - Decisions: lines 257, 259, 272 (replaced by A8).
  - Open Questions: line 159 (O4). O19 is covered in design-1-7.
  - Line 1111 (the first-year sale and the placement comparison).
  - Alternatives:
    - line 1866: Alt C says Stage R was "partly reversed" but not that WI1 removed it;
    - line 1924: Alt L rejects a stress test that WI4 and WI11 later adopted;
    - line 1948: Alt P;
    - line 1991: Alt W, "placement comparison";
    - line 2107: Alt AP, "near the 2-second target", while lines 1656-1677 measure 80-259 ms.
  - Risks:
    - line 2308 says results "ignore inflation risk", but the Stagflation test covers it;
    - line 2309 says results "ignore longevity risk", but two tests add 5 years of life;
    - lines 2312-2313 cite the placement explanation, which AR-S3 removed;
    - line 2320 says "no transaction costs, no renewals", but A30 and D6 added them.
  - Future Improvements: lines 2378, 2383.
- **Problem:** A new reader cannot tell what is current without cross-checking every decision table.
- **Fix:** Add "(replaced by …)" to each, or rewrite it to the current rule. Drop old text that no longer guides any decision.

### style-1-2: Fee levels are described as both editable and read-only in Settings
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** Editable at lines 263, 756, 1197 and 2004. Read-only at line 406 (P3, the later decision) and line 628.
- **Problem:** The design directly contradicts itself about what the user can do.
- **Fix:** Rewrite lines 263, 756, 1197 and 2004 to say the levels are "shown read-only in Settings (P3); the Custom fee covers other fees".

### style-1-3: In G5, "Those two numbers" no longer refers to anything
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** Goals, G5 (line 92).
- **Problem:** After the placement parenthesis was edited, "The app shows those two numbers…" points back to a sentence that is gone.
- **Fix:** Write "The app shows lifetime tax and the after-tax legacy for all three strategies side by side…". Move the placement history to AR-S3.

### style-1-4: The on-screen Goal 3 sentences break the document's own advice-wording rule
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** WI10 (line 467). Compare line 1117 ("All result text is conditional and comparative") and the Overview (line 21).
- **Problem:** "This plan was able to cover your retirement spending and legacy goal under stress." and "This plan failed the stress test." are unconditional verdicts, and "under stress" is vague.
- **Fix:** For example: "Under these assumptions, this plan covers spending and meets the legacy goal in all three stress tests." and "Under these assumptions, N of 3 stress tests fall short."

### style-1-5: A decision record uses persuasive wording
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** WI11 (line 468); Results tab (line 1822).
- **Problem:**
  - "Realistic cases" is a subjective claim with no source.
  - The three rhetorical questions read like marketing copy inside a normative table.
  - It is unclear whether those questions are required screen text. Line 1822 says each tab shows "the question it answers".
- **Fix:**
  - Drop "realistic", or state the basis for the pairings.
  - If the questions are on-screen copy, quote them in the Results tab section and label them as screen text. Otherwise drop them.

### style-1-6: "Today" means two different things
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** Lines 988, 1015, 1028, 1037, 1040, 1047, 1062, 1064, 1587, 1595, 2228, 2240.
- **Problem:** "Today's dollars" is a defined money term (Glossary line 2361; Units line 578). The SC text also uses "today" to mean the code before this stage, in the same paragraphs as money terms. This invites misreadings, for example "today's version 1 shape" at line 1028.
- **Fix:** Use "the current code", "before Stage SC" or "as built at `stage-…`". Keep "today" for the money term only.

### style-1-7: Yield behaviour that was removed is still described at length
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** Lines 612, 666, 747, 751-755, 764-765, 788, 792; year solver steps 4, 6 and 7 (lines 839-841, 865, 868-869).
- **Problem:** The reader has to work through paragraphs on yields and foreign withholding that never run, only to reach the one live rule: every return is growth (A29).
- **Fix:**
  - Collapse each passage to one line: "No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused."
  - Move the factsheet references and the earlier rules to `docs/history/`.

### style-1-8: Two very long bullets bury the rules they set
- **Reviewer:** egm-style
- **Severity:** Major
- **Location:** Screens: Withdrawals breakdown (line 1832, about 600 words) and Charts (line 1820, parentheses nested five levels deep).
- **Problem:** Line 1832 calls itself "the one place the rows are set", yet the row list can't be scanned.
- **Fix:**
  - Split line 1832 into sub-bullets or a table: Rows, Bars, Chart, Drawdown bars, Held scales.
  - Give each chart its own sub-bullet at line 1820.

---

## Nits

### design-1-8: The SC text understates how much the engine changes
- **Reviewer:** egm-design
- **Location:** Line 1002; G-SC8 (line 988).
- **Problem:** The text says that apart from the SC14 figure, "nothing else" in the engine, its tests or the protected fixtures changes. But the same section also:
  - renames `src/engine/scenarios/`, the engine types, `PlanState.scenarios` and the Worker message (SC5), with their tests;
  - adds a `tips` flag to the run request (section 4);
  - adds an `id` to `DbPensionInput` (section 5).
- **Fix:** List these changes, and name which protected tests need the author's approval under AGENTS.md.

### design-1-9: The gate opens at once on a load, even though a first message will come
- **Reviewer:** egm-design
- **Location:** Section 4 (line 1065); Performance (line 1622).
- **Problem:** "A plan load or the app starting" is listed as a case where no first message comes. In fact the open scenario does run then, so both Workers compete at start-up and on Import.
- **Fix:** Hold the gate until the open scenario's first message on loads too, or state why loads are exempt.

### design-1-10: Risks has no rows for SC's own failure modes
- **Reviewer:** egm-design
- **Location:** Risks (lines 2297-2322).
- **Problem:** There is no row for shared fields drifting apart (design-1-2) or for the load of the second Worker. The stale rows are covered in style-1-1.
- **Fix:** Add both rows.

### design-1-11: The SC screens have no mockup or override entry
- **Reviewer:** egm-design
- **Location:** Screens (line 1727); "Where the mockups are overridden" (line 1741); SC section 7 (lines 1086-1088); PH1 (line 415).
- **Problem:** The mockups are normative but show no scenario element. The override list doesn't mention:
  - the header button;
  - the Manage scenarios dialog;
  - the Compare table and the phone cards.

  PH1's one-line phone header is also already full.
- **Fix:** List the SC overrides, and consider a mockup, as was done for OA6 and PH.

### design-1-12: The id-reuse rule is worded two ways
- **Reviewer:** egm-design
- **Location:** Config contract (line 626); SC6 (line 481); section 5 (line 1070).
- **Problem:** Line 626 says ids are "never reused". SC6 allows reuse once no scenario holds the id.
- **Fix:** Use SC6's wording in line 626.

### design-1-13: The household-size notice doesn't fit the path-based mechanism
- **Reviewer:** egm-design
- **Location:** Section 2 (line 1042).
- **Problem:** `Field` decides from its `path` whether to show "Same in every scenario". The "Just me / The two of us" choice is worked out from the number of spouses, so it has no path.
- **Fix:** Say how that control gets the notice.

### structural-1-6: The two warning tables disagree
- **Reviewer:** egm-structural
- **Location:** Warning contract (lines 1153-1165, 11 rows); Design values, "Warning triggers" (lines 1210-1222, 9 rows); pointer at line 1122.
- **Problem:** `borrows_against_property` and `gis_lost_to_oas_deferral` are missing from the triggers table.
- **Fix:** Add the two rows marked "no trigger value", or change the pointer at line 1122.

### structural-1-7: The SC subsections use numbered headings and plain-text references
- **Reviewer:** egm-structural. **Also raised by:** egm-style (finding 26, line 985).
- **Location:** Lines 1026-1093; references at lines 985, 1029, 1030, 1043.
- **Problem:** These are the only numbered H4s in the Technical Plan. References such as "(section 4)" are plain text, not links.
- **Fix:** Drop the numbers and use anchor links.

### structural-1-8: The Persistence section repeats itself, and a blank line splits its list
- **Reviewer:** egm-structural. **Also raised by:** egm-style (finding 20).
- **Location:** Lines 1594-1602.
- **Problem:** The first two bullets both state the `rp.plan.v2` key and the one-time read of `rp.plan.v1`. A blank line at 1601 splits the list in two.
- **Fix:** Merge the two bullets and remove the blank line.

### structural-1-9: The Technical Plan has no SC verification subsection
- **Reviewer:** egm-structural
- **Location:** Verification (lines 1681-1721).
- **Problem:** Stage A has `#### Assets (Stage A) verification`. SC's checks appear only in the Implementation Plan.
- **Fix:** Add a short SC verification subsection that links to the Stage SC files. Timing is covered in design-1-5.

### structural-1-10: The decision tables are inconsistent
- **Reviewer:** egm-structural
- **Location:** Lines 287-490.
- **Problem:**
  - The A table uses the columns "ID / Chosen by"; the others use "# / Source".
  - A12 and A13 are out of order.
  - RA12's Source cell holds the rationale.
  - The S, D, C and R intros still say "Recorded as they are made", although those stages are finished.
- **Fix:** Use one column scheme, sort rows by id, and remove the stale intros.

### structural-1-11: Some cross-references and one heading are stale
- **Reviewer:** egm-structural. **Also raised by:** egm-style (findings 4, 17 and 24).
- **Location:** Line 936; line 917; line 965; line 1839.
- **Problem:**
  - Line 936 says "Decisions D1 to D17", but the section runs to D24.
  - Line 917 says "step 1 below", but step 1 is above, at line 905.
  - The heading `### What if (WI)` (line 965) and "the what-if sizes" (line 1839) use the old name. The feature is now "stress tests" (WI11, SC5).
- **Fix:** Correct the range and the direction. Use "stress test" in text that describes the current design, keeping "WI" only in ids and anchors.

### structural-1-12: The Alternatives are out of order and use inconsistent formatting
- **Reviewer:** egm-structural. **Also raised by:** egm-style (finding 26).
- **Location:** Lines 1844-2272, especially 2110-2186; legend at 1846; lines 2218, 2224, 2230, 2272.
- **Problem:**
  - The Stage A letters are out of order (…AQ, BF, AS … AZ, BE, BB, BC), and AR, BA and BD are unused. The 2026-11-26 review may already have declined this point.
  - SC entries use `**Pros:**` where the rest of the document uses `**Pros**:`.
  - Several entries say "Rejected in review", a status the legend doesn't define.
- **Fix:** Add "In review" to the legend with a link to `docs/reviews/2026-12-15/`, and match the bold style. Sort the letters, or say the order is by topic.

### structural-1-13: Blank lines and ordering
- **Reviewer:** egm-structural. **Also raised by:** egm-style (finding 13).
- **Location:** Lines 104-107, 546-547, 1842-1843, 1918-1919; Overview (lines 25-33); Glossary (lines 2330-2331).
- **Problem:**
  - There are extra blank lines at those places.
  - The Overview's amendment paragraphs run S, SC, A, which is neither date order nor stage order.
  - "Scenario" and "Stress test" come before the alphabetical list in the Glossary.
- **Fix:** Remove the extra blank lines. Order the Overview paragraphs by date or by stage. Alphabetize the Glossary.

### style-1-9: The Overview, Goals and Screens carry history notes
- **Reviewer:** egm-style
- **Location:** Lines 19, 31, 33, 88, 92, 94, 1811, 1816, 1822.
- **Problem:** These lines describe what used to be shown.
- **Fix:** Move them to the decision tables, and keep the Overview to current behaviour.

### style-1-10: An unsourced superlative
- **Reviewer:** egm-style
- **Location:** Line 77.
- **Problem:** "the most common late-life money move" has no source.
- **Fix:** Write "a common late-life money move", or cite a source.

### style-1-11: Subjective description of competitors
- **Reviewer:** egm-style
- **Location:** Lines 53 and 82.
- **Problem:** Line 53 says paid tools are built to "produce a plan rather than explain", which can't be checked. Line 82's "which is exactly what the tool is meant to get right" adds emphasis but no information.
- **Fix:** State a checkable difference at line 53, and drop the clause at line 82.

### style-1-12: A removed file is cited as if it still runs
- **Reviewer:** egm-style
- **Location:** Lines 894 and 897. Lines 573 and 881 say the file was removed.
- **Problem:** Line 894 cites `workingYear.ts:171-201` and what it "does today", and line 897 still says that code and its call "go".
- **Fix:** Cite the current function name and use present tense.

### style-1-13: Duplicated colour text
- **Reviewer:** egm-style
- **Location:** Line 1834, which repeats line 1737.
- **Problem:** The rent and sales colours are stated twice.
- **Fix:** Drop one of the two.

### style-1-14: Subjective adjectives in the performance notes
- **Reviewer:** egm-style
- **Location:** Line 1633 ("easily"); line 1659 ("with a wide margin").
- **Problem:** The figures already show the margin, so the adjectives add nothing.
- **Fix:** Quantify the margin, for example "at about 10% of the 1-second budget", or drop the adjectives.

### style-1-15: Some claims have no evidence pointer
- **Reviewer:** egm-style
- **Location:** Line 802 ("1,054 test plans"); line 2248 ("a few megabytes"); line 2319 ("rollbacks are rare").
- **Problem:** None of these points to where the figure or fact comes from.
- **Fix:** Name the test or record behind line 802. Say whether line 2248 is measured or estimated. State line 2319 as the author's accepted risk.

### style-1-16: Alternative J uses a different voice and a value judgement
- **Reviewer:** egm-style
- **Location:** Line 1909.
- **Problem:** "Our DC pension" is first person, while the rest of the document is third person. "Partial success" is a judgement.
- **Fix:** Write "The planner's DC pension…" and state the outcome plainly: CPP and OAS matched; the DC pension and tax did not.

### style-1-17: Overclaim about FP Canada
- **Reviewer:** egm-style
- **Location:** Line 2368.
- **Problem:** The text says these are the assumptions "planners in Canada use", which is broader than the source supports.
- **Fix:** Write "the assumptions FP Canada publishes for planners".

### style-1-18: The document's overall status is ambiguous
- **Reviewer:** egm-style
- **Location:** Line 4.
- **Problem:** The whole document is marked "Proposed", but most stages are built and only SC is proposed.
- **Fix:** Give the status per stage, or say what "Proposed" covers.
