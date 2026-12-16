# Goldfish Annotated Review Report

**Target:** `docs/designs/retirement-planner.md` (lines 1-2384, the FeatureRange), Stage 7 round 1. Findings: [critic_report.md](critic_report.md).

Summary: 20 Majors and 25 Nits. 18 Majors: PROPOSE FIX. 2 Majors: ESCALATE (they need the author's choice). 25 Nits: DECLINE (recorded, fixed when their part is built), apart from the four SC Nits folded into the fixes below.

## Escalated (need the author)

### [E1] [`egm-design`] design-1-6 - Severity: Major
*   **Affected Scope:** Overview (line 13), Non-Goals (line 120), NFR Supported browsers (2287), Persistence (1597), RA12, G-SC6, SC-J, SC-K, Risks.
*   **Discrepancy Description:** Scope says desktop Chrome and Edge only and Non-Goals excludes phone layout, yet stage PH, RA12, G-SC6 and SC-K design for phones (an iPhone included). Safari can delete a site's storage after about 7 days unused, which would lose every scenario.
*   ***AI Suggestion:*** ESCALATE
*   ***Justification:*** Whether phones are supported is a product decision. The author has asked for and tested phone layouts throughout (stage PH, the iPhone 14 Pro checks), which the document's scope never caught up with; no file a reviewer can read settles which way to go.
*   ***Proposed Edit (if the author picks "supported"):*** add mobile Safari and mobile Chrome to Supported browsers; move phone layout out of Non-Goals; add a Risks row for Safari storage eviction with the export prompt as the mitigation; drop "a few megabytes" from SC-J or mark it unmeasured.

### [E2] [`egm-style`] style-1-4 - Severity: Major
*   **Affected Scope:** WI10 (line 467) against line 1117 ("All result text is conditional and comparative").
*   **Discrepancy Description:** Goal 3's sentences, "This plan was able to cover your retirement spending and legacy goal under stress." and "This plan failed the stress test.", are unconditional verdicts.
*   ***AI Suggestion:*** ESCALATE
*   ***Justification:*** WI10 records these as the author's own words (2026-12-15). They conflict with the author's earlier wording rule; only the author can say which wins.
*   ***Proposed Edit (if the rule wins):*** "Under these assumptions, this plan covers spending and meets the legacy goal in all three stress tests." / "Under these assumptions, N of 3 stress tests fall short."

## Prioritized Findings & AI Suggestions (Majors, PROPOSE FIX)

### [1] [`egm-design`] design-1-1 - A scenario left during a run never gets its stress tests
*   ***AI Suggestion:*** PROPOSE FIX. Valid: opening another scenario restarts client #1, so its pending stress tests are lost, and section 4's stale rule ignores them.
*   ***Proposed Edit:*** Section 4: a scenario is also stale while its `stressTests` is `undefined` at its current `changedAt` (`null`, a failed run, is final); client #2 then runs it. Section 3: after a switch, Goal 3 shows the cached stress tests while client #1 reruns. Commit 3 store test: switch away before the third message; the column fills.

### [2] [`egm-design`] design-1-2 - A mismatched plan is refused, and the save can then be wiped
*   ***AI Suggestion:*** PROPOSE FIX. Valid under P4.
*   ***Proposed Edit:*** Section 1: on load, a version 2 plan whose shared fields differ is repaired (the open scenario's values copied to the others) with a notice, not refused; Import does the same. Autosave and Export check the plan file first and never write one that fails (logged). An unreadable `rp.plan.v2` is moved to `rp.plan.v2.backup` before anything is saved, and the app offers to export it as is. Tests in Commit 3.

### [3] [`egm-design`] design-1-3 - No rule for which future fields are shared
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** SC3: the rule is "facts about the people that no life choice changes, plus the household's size, start year and Settings". `SHARED_PATHS` is the one list used by `syncShared`, the notice and the file check, with a test that they agree. A field newly made shared takes the open scenario's value on load (the repair in [2]). Add "shared or per scenario?" to the checklist for new fields in file 13 (AGENTS.md rules).

### [4] [`egm-design`] design-1-4 - SC14 may count pay tax twice in the last death year
*   ***AI Suggestion:*** PROPOSE FIX (clarify; no double count). `src/engine/solver/yearSolve.ts` passes each spouse's `taxed` as the year's income with the pay and `tax` = other-income tax + `payTax`, and `finalReturn` (`src/engine/project/death.ts`) subtracts that whole tax, so the final-return tax excludes the death year's pay tax. The document doesn't say so.
*   ***Proposed Edit:*** Death and estate step 2 and Result definitions: "the tax the year already settled includes a working spouse's tax on pay, so the final-return tax never includes pay tax, and SC14's `payTax` counts it once." Commit 3 test: a one-person plan that dies while working.

### [5] [`egm-design`] design-1-5 - No time target for Goal 3; SC timing unmeasured
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Performance: a third target, the stress tests under 3 seconds after the pause, on the reference machine. Reword the SC line as intent, "checked by timing before the `stage-sc` tag", record that it assumes two free cores, and plan a timing table (3 scenarios, a Settings edit, an edit while client #2 is mid-run). Fix the line saying a new edit cancels every run (true only of client #1). Add a Risks row: on a machine with one free core the comparison fills later; the open scenario's targets don't change because client #2 waits for its first message.

### [6] [`egm-design`] design-1-7 - Success criterion depends on a removed feature; SC has none
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Success criterion: testers state one tax idea with a dollar figure from their own results, such as a strategy card or CPP and OAS timing. O19: "Replaced by AR-S3: the placement comparison is no longer shown." Add: "a tester builds two scenarios and names a goal that differs between them, without writing anything down."

### [7] [`egm-structural`] structural-1-1 - SC goals and non-goals sit under the Technical Plan
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Move G-SC1 to G-SC8 to `## Goals` as `### Saved scenario goals (Stage SC)` and the SC non-goals to `## Non-Goals` under "Added by saved scenarios (Stage SC)"; leave a pointer in the SC section.

### [8] [`egm-structural`] structural-1-2 - Stage SC has no problem statement
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Add `### Comparing life choices (Saved scenarios, Stage SC)` to The Problem: the cottage example, the export-import-paper workaround, the unsafe two-tab workaround, and why the stress tests and sliders can't express it (SC-E).

### [9] [`egm-structural`] structural-1-3 - Architecture, header and Screens not updated
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Add `#### Saved scenarios (Stage SC)` under Components and data flow pointing to the SC diagram; fix the main diagram's tab list and "two parts" (three messages since WI1); Look and feel and PH1 get the scenario-name button; Screens gets a Manage scenarios entry pointing to SC section 7; line 1725 adds "apart from the results bar (RA6, RA7)"; the Overview's "one shared plan" becomes "one shared plan (one scenario at a time, Stage SC)".

### [10] [`egm-structural`] structural-1-4 - Data contracts only partly updated
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Add `#### Saved scenarios (Stage SC) data contracts`: `PlanFile` v2, `ScenarioEntry`, `DbPensionInput.id?` and the store additions (`scenarios`, `openScenarioId`, `changedAt`, `others`); link it from SC sections 1 and 3; add `id?` to `DbPensionInput`.

### [11] [`egm-structural`] structural-1-5 - The id legend is out of date
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** CUJ 1-9, A1-A31, add P1-P4 and point to where G-SC1-G-SC8 live.

### [12] [`egm-style`] style-1-1 - Replaced text stated as current
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Add "(replaced by …)" at each listed place: lines 257, 259, 272 (A8); O4; line 1111; Alternatives C (WI1 removed Stage R), L (WI4 and WI11 adopted a stress test), P, W, AP (measured 80-259 ms); Risks (inflation and longevity now covered by the stress tests; the placement explanation removed; A30 and D6 added transaction costs and renewals); Future Improvements lines 2378 and 2383.

### [13] [`egm-style`] style-1-2 - Fee levels both editable and read-only
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Lines 263, 756, 1197, 2004: "shown read-only in Settings (P3); the Custom fee on Savings covers other fees".

### [14] [`egm-style`] style-1-3 - G5's "those two numbers" refers to nothing
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** "The app shows lifetime tax and the after-tax legacy for all three strategies side by side…"; the placement history stays in the parenthesis.

### [15] [`egm-style`] style-1-5 - WI11's persuasive wording
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** WI11: "the author's pairings" instead of "realistic"; the three questions are labelled screen text, quoted once in the Results tab section, where each test's tab shows them.

### [16] [`egm-style`] style-1-6 - "Today" means two things
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** In the SC text, "today" for the code becomes "before Stage SC" or "as built"; "today's dollars" keeps the word.

### [17] [`egm-style`] style-1-7 - Removed yield behaviour described at length
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Collapse each listed passage to one line: "No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused." The factsheet references stay in `config/SOURCES.md`, which already cites them.

### [18] [`egm-style`] style-1-8 - Two very long bullets
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Split the Withdrawals breakdown bullet into sub-bullets (Rows, Bars, Chart, Drawdown bars, Held scales) and give each chart its own sub-bullet in the Charts bullet.

## Nits (DECLINE: recorded, fixed when their part is built)

design-1-8 to design-1-13, structural-1-6 to structural-1-13, style-1-9 to style-1-18 (25 in all; detail in [critic_report.md](critic_report.md)). Folded into the fixes above: design-1-8 (into [4] and [10]), design-1-10 (into [5]), design-1-12 (SC6 wording, into [3]), style-1-18 (the status line, into [9]).
