**Summary:** 0 Blockers, 4 Majors, 9 Nits (two egm-zoom-out instances; both completed).

# Goldfish Review Report: Stage 8 Intermediate Zoom Out

**Target:** `E:/Documents/Projects/retirement-planner/docs/designs/retirement-planner.md` (`1-3727`)

**Baseline:** Stage 5 report `zoom_out_report.md`. This review looks at what was added or changed since then to answer the comprehension and critic findings, chiefly Stage SC (SC1-SC16, G-SC1 to G-SC8, "Saved scenarios (SC)", Persistence, and the Stage SC implementation files).

**Settled, not re-raised:** findings already resolved in the 2026-12-15 reports, and decisions attributed to the author (SC14, SC15, SC16, RA8, the declined design-2-17 rerun for tips). The one exception is where the document now contradicts itself.

## Reviewer Status

| Reviewer | Instance | Lines covered | Status |
| --- | --- | --- | --- |
| `egm-zoom-out` | A | 1-1860 | completed |
| `egm-zoom-out` | B | 1861-3727 (end), cross-checked against 498-519, 565-578, 1006-1103, 1461-1477, 1629-1639, 1845-1858 | completed |

## Overall verdict

The design still fits together, and the scope is still right:
- The engine knows nothing about scenarios.
- Each scenario is a full copy of the inputs.
- The existing helpers the design relies on exist in the code: `change()`, `fillLifeExpectancy`, `defaultLifeExpectancy`, `householdBlocks`, `readyToRun`, and the engine client's `terminate()`.

The Stage 5 Majors are fixed:
- the SC heading has its own line;
- there is one result shape;
- the SC5 rule and the version 2 Persistence are in place;
- SC14 and kept ids are in;
- the stage table has SC and RA rows;
- Known gaps has SC-1;
- the rename is now a rule;
- the fixtures are named.

The main concern is that the critic rounds added two pieces of machinery the problem does not need: a hand-off between the two engine clients, and repair of shared fields on load. They also left each SC rule written in several places.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. Handing a running client #2 job to the open scenario is complexity for about 100 ms - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A and B independently)
* **Affected Scope:** 1066 (`openScenario`, middle case), 1076 (last sentence), 1078 (the "opened mid-run" stop case), 512 (SC9 stop list, which omits it), Commit 3 rows 3654, 3655, 3659, 3667.
* **Discrepancy Description:** Rounds r4 (design-4-2) and r5 (M2, M3) added four things for opening a scenario that client #2 is running:
  1. client #1 waits;
  2. client #2's reply is routed to the open result instead of `others`;
  3. client #1 still sends a full request afterwards, for the tips;
  4. a new rule stops client #2 if the user edits that scenario meanwhile.

  Each needs its own queue tests. The most it can save is one first message, about 40-100 ms on the reference machine (1694-1715). Even that is lost, because client #1 always reruns the scenario for tips (1066, 1070). This puts the riskiest SC logic, concurrency across the two clients, where nothing needs it.
* **Rationale & Recommendation:** Make `openScenario` a stop event for client #2 when it is running the scenario being opened. That uses the existing `terminate()` and the same stop that delete and shared edits use (1078). Client #2 then moves to the next stale scenario. Client #1 handles the opened scenario as either current or stale.
  - Delete the middle case at 1066, the last sentence of 1076, and the fourth stop case at 1078.
  - Add "opening it" to the stop lists at 1078 and in SC9 (512).
  - In 3667, replace the edit-while-running clause with "opening a scenario client #2 is running stops that run, and client #1 runs it".

### 2. Shared-field repair on load handles a state the app never writes - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (B rated it Major; A rated it Nit. Kept at the higher rating.)
* **Affected Scope:** 1040 ("Shared fields that differ … This also covers a field a later stage makes shared"), 1042, 120 (G-SC2), 3661 (planSchema row), 3666 and 3670 (repair and refusal tests).
* **Discrepancy Description:** Autosave and Export only write plans that pass the check (1042), and `syncShared` keeps memory consistent. So a version 2 file with unequal shared fields can only come from a hand edit, a bug, or a "later stage" that makes a field shared. That last case is speculative and goes against A7/BA-8 (no file compatibility before release). Any such stage would have `schemaVersion` to migrate with.

  The repair took rounds r2 to r5 to settle (design-2-1, 2-2, 3-2 and later). It runs `syncShared` with a made-up before and after, and adds a birth-year rule, two arrival-year forms and its own refusal when the number of spouses differs. The worry that started it (design-1-2: a refused plan can then be wiped) is already handled by `rp.plan.v2.backup` and "never overwrite an unreadable save".
* **Rationale & Recommendation:** Refuse a version 2 file whose shared fields differ, with a message naming the fields, and copy it to the backup key like any other unreadable save.
  - Delete the repair sentence and its notice at 1040.
  - Cut 3661 to the refusal alone.
  - In 3666 and 3670, keep one "refused and backed up" test and drop the repair and spouse-count tests.
  - Reword G-SC2.
  - Add: "a later stage that makes a field shared supplies its own migration under a new `schemaVersion`".

  `syncShared` then serves edits only. If the author prefers to keep the repair, at least delete the "later stage" sentence so it is plainly a guard against bugs.

### 3. The glossary "Scenario" entry says the household is shared - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 2386 (feeds the user-facing tooltips through `glossary.ts`, 2382).
* **Discrepancy Description:** The entry reads "each a full copy of the inputs apart from the household, start year and Settings they share". Round 5's M4 fixed this same claim at line 27 and in G-SC2, but not here. Retirement year, gross pay, CPP estimate, life expectancy target and legacy goal all differ per scenario (SC3, SC16). A user reading the tooltip would think Household-tab edits apply to every scenario. The document now contradicts itself.
* **Rationale & Recommendation:** Change it to "…apart from the fields marked 'Same in every scenario' (names, sex, birth dates, years in Canada, one person or two), the start year and Settings, which every scenario shares (SC3)".

### 4. Each SC rule is written in three to five places, and the copies already disagree - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:**
  - Shared fields: 27, 120, 506, 1049, 1054.
  - Version 2 file and storage key: 125, 510, 1038-1043, 1631-1632.
  - Running the other scenarios: 123, 512, 516, 1072-1080.
  - File check: 1040, 1042, 1472.
* **Discrepancy Description:** Several critic rounds were spent bringing these copies back in line; r5 M4 is one example. They still differ:
  - The file check at 1040 requires "unique ids and non-empty names", 1042 says "unique ids and names", and the data contract (1472) says names are unique.
  - SC9's stop list (512) has three triggers, but section 4 (1078) has four.
  - Lines 1631 and 1632 both state `rp.plan.v2` and the one-time read of `rp.plan.v1`.
  - G-SC5 and G-SC7 read like mechanism (the gate, the storage keys).
  - SC13 adds nothing beyond SC9 and G-SC5.
* **Rationale & Recommendation:** Give each rule one authoritative place and make the others point to it.
  - SC3 is the only list of shared fields; the Overview and G-SC2 say "the shared fields (SC3)".
  - Section 1 is the only definition of the file check; at 1042, write "the check above".
  - Merge 1631 into 1632 as one bullet that points to section 1.
  - G-SC5 states only the promise: typing never cancels other scenarios' runs, and columns fill in list order showing "Working out…". The gate moves to section 4.
  - Fold SC13 into SC9, or delete it.
  - Use one name rule everywhere: non-empty, unique ignoring case.

### 5. The reasoning behind the SC9 gate works against itself - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:** 1079, 1660, 123.
* **Discrepancy Description:** Line 1660 says the timing "assumes two free cores, because a run of another scenario already going is not stopped". With two free cores the gate is not needed, and without them it is not enough. Client #2 only has work after a shared edit, a load, startup or a switch, so the gate protects one first message after rare events. In return it costs three opening conditions, text in G-SC5, and tests.
* **Rationale & Recommendation:** Either keep the gate and reword 1660 to "the gate keeps client #2 off the CPU during the open scenario's first message; a run already in progress can still compete", or drop the gate and let the `stage-sc` timing check decide. Dropping it matches 1663: no caching or streaming unless the speed check fails.

### 6. Persistence still says there are no rolling backups - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:** 1633, against 1042.
* **Discrepancy Description:** "There are no rolling backups" contradicts the `rp.plan.v2.backup` copy. Design-2-8 was declined, but the document still contradicts itself.
* **Rationale & Recommendation:** Change it to "Apart from the one copy of an unreadable save (`rp.plan.v2.backup`, SC7), there are no backups: the export file is the lasting copy."

### 7. The Results tab order is stated two ways - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:** 1855-1856, against 1102 and CUJ 1 (229).
* **Discrepancy Description:** Compare scenarios sits between the goals and Try a change, but 1856 still says Try a change is "under the goals".
* **Rationale & Recommendation:** At 1856, change it to "after Compare scenarios (or under the goals with one scenario)".

### 8. Stale Stage R phrases remain in PH3 and PH7 - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:** 445 (PH3), 449 (PH7).
* **Discrepancy Description:** "The range of outcomes is not in the bar" and "how the random runs are drawn" refer to Stage R, which WI1 removed. This is the text Stage 5's M3 asked to clear.
* **Rationale & Recommendation:** In PH3, change it to "The stress tests are not in the bar". In PH7, change it to "what each stress test changes", or delete the phrase.

### 9. `syncShared` is described in three places - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 3653, 3673-3679, against 1040 and 1049-1053.
* **Discrepancy Description:** The pseudocode repeats section 2 field by field, although Stage 5's N10 asked for the contract only. The r3 arrival-year finding shows these copies drifting.
* **Rationale & Recommendation:** Replace 3673-3679 with the contract and a link to section 2:
  - shared paths are equal after every change;
  - AR-H1 (`keepRetirementAge`) is applied per scenario;
  - changes to the number of spouses follow section 2;
  - `other` is not changed.

### 10. The backup key is described inconsistently, and two tests sit in the wrong file - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 3662, 3666, 3667.
* **Discrepancy Description:**
  - The `storage.ts` row never mentions `rp.plan.v2.backup`.
  - 3666 says the save is "moved" there, but 1042 says "copied".
  - The backup test is in `scenarioStore.test.ts`.
  - "One scenario out of range saves, reloads and opens" is in `othersQueue.test.ts`.
* **Rationale & Recommendation:** Add the backup key to the `storage.ts` row and use "copied". Move both tests to `persistence.test.ts` or `exportImport.test.ts`.

### 11. Commit 4 lists `src/ui/App.tsx` twice - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 3685, 3688.
* **Rationale & Recommendation:** Merge them into one row covering the SC15 reminder, the header button and the confirmations.

### 12. Two checks are promised but nothing plans them - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 2371, 2302, 3710, against 1079.
* **Discrepancy Description:**
  - The Risks row says that if the timing misses, client #2 "also waits for the open scenario's third message". That fallback is not in the queue design or its tests.
  - SC-J promises a memory measurement on a phone, but Verification times only the desktop comparison.
* **Rationale & Recommendation:** At 3710, add "the second Worker's memory on the iPhone 14 Pro" to the by-hand check. For the third-message fallback, either record it as a contingency ("if missed, return to the author") or specify it at 1079 with a test.

### 13. Superseded file entries do not point to their SC replacement - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** 2961-2962 (file 43: `schemaVersion: 1`, `rp.plan.v1`), 2982 (file 45), 3066 (file 54: "loads with every field as written"), 3108 (`persistence.test.ts`), against 3613 and 3707.
* **Discrepancy Description:** The "SC entry wins" rule (3613) covers files 43 and 45, and file 42 has a note in place, but these entries have none. File 54 and its test row conflict with the DB pension id exception at 3707.
* **Rationale & Recommendation:** Add a short note to each, such as "(version 2 since Stage SC, Commit 3)" or "(except DB pension ids, SC6)". Alternatively, add files 54 and 56 to the list at 3613.

## Not raised (settled or out of scope)
- SC14, SC15 and SC16, and other decisions attributed to the author.
- The declined rerun for tips on switch (design-2-17).
- The change summary still being worked out but not shown (Stage 5 N5, RA8).
- The two-tab overwrite (Non-Goal, SC-1).
- Edits made after a rollback (accepted at 2375).
- The pre-SC diagram at 521-559, which 578 explains.
- Line 411's "WI1 to WI6".
- The as-built file sections for stages A, S, D, C and R.
