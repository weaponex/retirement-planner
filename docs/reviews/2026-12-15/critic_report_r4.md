# Critic Review, round 4 (Stage 7)

**Target:** `docs/designs/retirement-planner.md`, lines 1-2441 (everything before "## Detailed Implementation Plan" at line 2442; the heading's line was checked before the reviewers started)
**Date:** 2026-12-16
**Line numbers** refer to the current working copy.

## Reviewer status

| Reviewer | Standard | Status |
| --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed (whole range; on retry) |
| `egm-structural` | feature-spec-standard.md | completed (whole range; on retry) |
| `egm-style` | own persona rules | completed (whole range; first run) |

On the first run, egm-design and egm-structural stopped with an API usage-limit error and returned no report. Each was retried once after the limit reset, and both retries completed. egm-style completed on its first run.

**Totals after merging and filtering:** 0 Blockers, 5 Majors (2 of them re-opened), 18 Nits.

**What was filtered out:** findings that repeat Nits declined in rounds 1 to 3. They are listed at the end of this report, so the filtering can be checked. Under the rules for this loop, a Major that repeats an earlier Major at the same place is reported again and marked "re-opened".

**Severity changes made in merging:**
- style-4-1 (vehicle wording on the screens): egm-style rated it Major. It is a Nit here. Line 981 says a vehicle from an older file still shows on the Assets tab, so some of this wording describes real behaviour and won't mislead a builder.
- egm-style's M1, M2, M3, M5, M6 and M7 were rated Major, but each repeats a Nit already declined, so they are filtered out (see the table at the end).

---

## Blockers

None.

---

## Majors

### design-4-1 (re-opened design-1-2): One bad scenario blocks both autosave and Export, even when it is a scenario the user can't see
- **Reviewer:** egm-design
- **Severity:** Major (re-opened: round 1's design-1-2 raised the save check refusing the plan, and Export being refused too, at the same place)
- **Location:** Saved scenarios > 1, "Never save a bad plan, never overwrite an unreadable one" (line 1042) and "Checks on a version 2 file" (lines 1038, 1040); part 2 (lines 1049-1055); P4 (line 435).
- **Problem:**
  - Autosave and Export check every scenario, and they refuse to write anything if any one scenario fails. Before Stage SC, Export was how the user got out of a failed save, which is why P4's failed-save alert links to Export. Now one invalid scenario blocks both the save and the export of the whole plan, including the scenario the user is editing.
  - A shared edit runs `syncShared` and `keepRetirementAge` on scenarios the user isn't looking at. For example, a birth-year change can move a hidden scenario's retirement year outside the plan's years, because each scenario keeps its own retirement age. The plan schema has range rules (line 1184: "a retirement year in the plan's years").
  - The design doesn't say whether those range rules are part of the file check, which would block the save, or only part of readiness, which would only show "Incomplete" in that column. Line 1038 says each `inputs` is a "plan draft … checked by the plan schema as built", and that doesn't settle it.
  - If the ranges are part of the check, the user sees a save problem they can't fix from the open scenario. If the edit was a mistake, they also can't export to keep their work.
- **Fix:**
  - State that the file check uses the draft schema only: the shape, the ids, and shared fields being equal. Ranges and completeness stay with readiness, so a hidden scenario that is out of range shows "Incomplete" and never blocks a save.
  - Never let Export refuse. If the check fails, export the plan as it is, with a warning, the same way the unreadable-save path already offers `rp.plan.v2.backup`.
  - Add a Risks row for this.

### design-4-2 (re-opened design-2-3): The design doesn't say where client #2's reply goes when its scenario has just been opened
- **Reviewer:** egm-design
- **Severity:** Major (re-opened: round 2's design-2-3 raised replies being dropped or sent to the wrong scenario after a switch, at the same place)
- **Location:** Saved scenarios > 3, `openScenario` (line 1066); 4, "Which reply belongs where" (line 1076); line 1070.
- **Problem:**
  - `openScenario` says a run of that scenario already going on client #2 "is left to finish and its reply is dropped".
  - Part 4's general rule keeps any reply whose scenario still exists and whose `revision` equals its `changedAt`. That reply meets both conditions.
  - Line 1070 says `others` never holds the open scenario.
  - So a builder has to guess whether the reply is dropped, stored in `others`, or overwrites client #1's result. Meanwhile both Workers compute the same scenario at once, on a switch, which is the competition the SC9 gate exists to prevent.
  - The extra cost of rerunning a current result only to get its tips repeats round 2's design-2-17, which was declined, and is not raised again.
- **Fix:** Choose one rule and state it in part 4. Either:
  - terminate client #2's run when its scenario is opened; or
  - accept its reply as the open scenario's result, and have client #1 send only what is still missing.

### design-4-3: The two rules for comparing a following account's mix contradict each other, so a real difference can go unlisted
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** Saved scenarios > 6, The differences (lines 1092 and 1094); G-SC4 (line 122).
- **Problem:**
  - Line 1092 puts `investing.mixFromAccount` in `NOT_COMPARED`, "whose effect on each account's mix is compared". So each account's stored mix is compared and the follow setting is not.
  - Line 1094 says the opposite: "An account whose mix follows another (`mixFromAccount`) isn't compared on its mix: the setting that drives it is."
  - If line 1094 is followed, take account B. It follows account A in scenario 1 and has its own, different mix in scenario 2. B's mix isn't compared, because it follows in scenario 1, and `mixFromAccount` isn't compared either, because it's in `NOT_COMPARED`. A real difference in B's investments never appears, which breaks G-SC4's promise to list "every input that differs".
- **Fix:** The store already copies the followed mix into each account (line 1289, A22), so always compare every account's stored mix. Keep `mixFromAccount` in `NOT_COMPARED`, and delete the last sentence of line 1094.

### structural-4-1: The Stage D heading was inserted in the middle of the Stage A data contract
- **Reviewer:** egm-structural
- **Severity:** Major (new: a side effect of the fix for round 3's structural-3-2, which made "Stage D additions" an H4)
- **Location:** Data contracts, "#### Stage D (borrowing) data contracts" (line 1559) through line 1627; the link at line 1875.
- **Problem:**
  - The Stage D H4, its intro line and its code block (lines 1559-1599) sit between the Stage A code block, which ends at line 1557, and the rest of the Stage A contract.
  - The following Stage A material now falls under the Stage D heading:
    - the "Fields by kind" table (lines 1601-1617), with its Vehicle and Other columns and its A14 and A30 entries;
    - "Flags" (line 1619);
    - "Further rules" (line 1621);
    - the downsize, "Empty means 'not used'", Readiness, Input paths and Reference file bullets (lines 1623-1627).
  - The Assets tab's link "[Fields by kind](#assets-stage-a-data-contracts)" (line 1875) goes to a section that no longer contains that table.
  - The intro at line 1561 ("From Borrowing against property:") also suggests that everything after it is Stage D.
- **Fix:** Move lines 1559-1599 to after line 1627, so all the Stage A material stays under "Assets (Stage A) data contracts". Another option is to give "Fields by kind" its own H5 under Stage A and point line 1875 at it, but moving the Stage D block is simpler.

### structural-4-2: The `own_mix` preset, which is the default, is missing from the data contract and the persisted ids
- **Reviewer:** egm-structural
- **Severity:** Major
- **Location:** Data contracts, `PlanInputs.investing.presetId` (line 1284); Config contract, Persisted ids (line 657). Compare line 806 and line 1329.
- **Problem:**
  - Line 806 calls each account's own mix "the `own_mix` preset" and says it has been the default since AR-S3. Line 1329 also refers to it.
  - But the `presetId` type allows only `'bonds_sheltered_first' | 'growth_tax_free_first'`.
  - The Persisted ids list names only those two presets plus the internal `same_mix`.
  - So the contract the builder works from can't hold the mode that the rest of the document describes as the default.
- **Fix:** Add `'own_mix'` to the `presetId` type and to the persisted preset ids. Mark it as the default and as the only value the screens offer (AR-S3).

---

## Nits

### Saved scenarios design (egm-design)

#### design-4-4: The design doesn't say what name "New scenario" gives the copy
- **Location:** Saved scenarios > 3, `newScenario(name)` (line 1065); 7 (line 1101).
- **Problem:** The design never says what name the "New scenario (a copy of X)" button gives the new scenario, or whether it asks the user for one.
- **Fix:** Set a default name, for example "Copy of X", made unique by the rename rule.
- **Not raised again:** the difference in the uniqueness rule between rename and the file check repeats round 2's design-2-11, which was declined.

#### design-4-5: Switching scenarios writes the save, which can bring up the reload prompt in another tab
- **Location:** Saved scenarios > 1, "Two tabs" (line 1045); SC10.
- **Problem:** Opening a scenario saves `openScenarioId` to `rp.plan.v2`. That write fires the `storage` event in other tabs, so a switch alone can bring up "Reload it, or keep this version" in a second tab. If the user reloads there, that tab's open scenario jumps to whichever one the first tab has open.
- **Fix:** Either don't save on a switch alone, or say that a reload keeps the tab's own open scenario.

#### design-4-6: A tab still running the old app after the Stage SC deploy can lose edits
- **Location:** Saved scenarios > 1, Storage key (line 1043); Risks, "Edits after a rollback past Stage SC" (line 2375).
- **Problem:** The Risks table accepts this loss for a rollback, but the same loss happens without one. A tab that loaded the old app before the deploy keeps saving to `rp.plan.v1` after a new tab has moved the plan to `rp.plan.v2`. Each tab watches only its own key, so neither one notices, and the old tab's edits are lost without warning.
- **Fix:** Widen the Risks row to cover this case, or have the new app also watch `rp.plan.v1` and show a warning.

#### design-4-7: A second unreadable save overwrites the first backup
- **Location:** Saved scenarios > 1 (line 1042).
- **Problem:** If `rp.plan.v2` can't be read a second time, it is copied to `rp.plan.v2.backup` again, and the earlier backup is lost.
- **Fix:** Say whether the backup can be overwritten, for example "only when the user has exported it or dismissed the offer".
- **Not raised again:** whether an unreadable v2 falls back to v1 repeats round 2's design-2-8, which was declined.

#### design-4-8: The G-SC7 claim about the older app's message isn't backed by the code
- **Location:** G-SC7 (line 125); Alternative SC-H.
- **Problem:**
  - The design says an older app refuses a version 2 file "with its 'newer version' message".
  - The older file check is a Zod schema, `{ schemaVersion: 1, inputs, meta }` (file 43). Unless the version is checked before the shape, the older app shows Stage A's "earlier pre-release version" message instead.
  - Nothing is lost either way, but the claim about the wording is unproven.
- **Fix:** Cite the order of checks in the existing code, or reword it to "refuses it with an error message".

#### design-4-9: G-SC2 leaves out that some files are refused
- **Location:** G-SC2 (line 120); compare line 1040.
- **Problem:** G-SC2 says a file whose scenarios disagree on shared fields is "repaired". It doesn't mention the refusal added in round 3: a file whose scenarios differ between one person and a couple is refused.
- **Fix:** Add "except a file whose scenarios differ in the number of spouses, which is refused".

#### design-4-10: Editing a spouse's name reruns every other scenario
- **Location:** Saved scenarios > 2 (line 1055); 4.
- **Problem:** A name doesn't change any number, but it is a shared field. So each keystroke in it stops client #2's run and queues every other scenario again.
- **Fix:** Don't mark the other scenarios stale for name-only edits.

#### design-4-11: Two gaps in the Compare and Household states
- **Location:** Results tab (line 1867); Saved scenarios > 2 (line 1053).
- **Problem:**
  - When the open scenario is incomplete, Results shows only the missing list. The design doesn't say whether Compare scenarios still shows then.
  - The refusal to switch to one person lists items such as "Sam's RRSP, in Keep the cottage". It doesn't say whether those links switch to that scenario.
- **Fix:** State both behaviours.

#### design-4-12: SC14 and SC16 have no rejected alternative
- **Location:** Alternatives Considered, Saved scenarios (SC-A to SC-N).
- **Problem:** SC14 (lifetime tax with pay included) and SC16 (each scenario keeps its own legacy goal) are real trade-offs, and neither records the option it rejected.
  - For SC14, round 2's Major style-2-2 already asked for one. That request was part of a Major, not a declined Nit, so it is not settled.
  - The obvious candidates:
    - SC14: lifetime tax as the strategy cards show it, with a note; or tax on pay as a row of its own.
    - SC16: one shared goal, which keeps "Stress tests x of 3" comparable across columns.
- **Fix:** Add short SC-O and SC-P entries.

### Structure (egm-structural)

#### structural-4-3: The goal ids are out of order
- **Location:** Goals (lines 90-115).
- **Problem:** "Product goals" runs G1 to G8 and then G11 to G15. G9 and G10 come after them, under "Correctness goals".
- **Fix:** Add a one-line note that G9 and G10 are under Correctness goals, or reorder the goals.
- **Not raised again:** the extra blank lines at lines 109-111 repeat round 1's structural-1-13, which was declined.

#### structural-4-4: Non-Goals marks its stage additions differently from Goals
- **Location:** Non-Goals (lines 141, 153); line 1010.
- **Problem:** Goals puts Stage SC under an H3. Non-Goals marks its stage additions with bold paragraphs instead. Because there is no anchor, line 1010 has to describe where the SC non-goals are in words.
- **Fix:** Use H3s in Non-Goals too, and link line 1010 to the new anchor.

#### structural-4-5: The record of where decisions are kept, and the "Last revised" line, are out of date
- **Location:** Line 313; the header (line 6).
- **Problem:**
  - The paragraph at line 313 says where decisions are recorded only up to 2026-11-26.
  - "Last revised" lists only 2026-12-15 and 2026-11-26, but the document was revised on several dates in between.
- **Fix:** Extend line 313, or say that each decision table cites its own source. For "Last revised", either list the dates or say that earlier revisions are in git.

#### structural-4-6: Two type names in the reference-file rule are never defined
- **Location:** Data contracts (line 1453); `PlanState.spouses` (line 1435).
- **Problem:**
  - The reference-file rule refers to "`SpouseYear` field" and "`AccountYear` field". The `YearRow` block defines those objects inline and never gives them these names.
  - `PlanState.spouses` is typed as a fixed pair, which doesn't fit one-person plans (Stage S).
- **Fix:** Name the inline types in the `YearRow` block, and type `spouses` as one or two.

#### structural-4-7: The Persisted ids list hasn't been updated for Stage SC
- **Location:** Config contract, Persisted ids (lines 652-661).
- **Problem:**
  - The heading still says the ids are "permanent once version 1 saves plans".
  - The list leaves out the new persisted ids and keys: DB pension ids `db-<owner>-<n>` (SC6), scenario ids `s1` to `s3`, and the storage keys `rp.plan.v2` and `rp.plan.v2.backup`.
  - The new optional `id` on `DbPensionInput` (line 1334) was added to the base contract, while the other SC contract changes are in their own subsection.
- **Fix:** Update the list. Either keep every SC contract change in "Saved scenarios (Stage SC) data contracts", or point to them from there.
- **Not raised again:** the "never reused" wording repeats round 1's design-1-12, which was declined.

### Wording (egm-style)

#### style-4-1: Some screen text still describes vehicles, which D9 says the screens stop mentioning
- **Severity note:** egm-style rated this Major. See the note on severity changes at the top.
- **Location:** Total spending (line 1822); Assets tab (line 1875: the example "Replacement $45,000 every 10 years", the group "replacement (vehicles)", and "one button per kind"); Spending (line 1877: "a vehicle loan to 'Auto payment'"); D9 (line 378).
- **Problem:** D9 says "the screens, warnings and docs stop mentioning" vehicles. A vehicle from an older file still shows on the Assets tab (line 981), but these passages read as if vehicles were offered.
- **Fix:**
  - Mark each vehicle mention "(older files only, BD-1)".
  - Replace the example in the Assets tab table with a property example.
  - Write "one button for each kind offered (home, cottage, rental)".

#### style-4-2: The ids key is one long paragraph
- **Location:** Open Questions, "Ids in this design" (line 180).
- **Problem:** The paragraph lists more than 20 id families inline, about 300 words, including the BD-1 / BD1 clash and the SC-1 known gap next to the SC-A alternatives. It is hard to scan.
- **Fix:** Turn it into a table: prefix, meaning, where it is defined.

#### style-4-3: Two performance phrases with no figure
- **Location:** Line 1717 ("so it costs little"); Alternative B (line 1914, "a run is fast enough").
- **Fix:** Give the measured figure, for example "17–22 ms per run (Performance)".
- **Not raised again:** "easily" (line 1671) and "with a wide margin" (line 1697) repeat round 1's style-1-14, which was declined.

#### style-4-4: The repair sentence has two colons in one clause
- **Location:** Saved scenarios > 1 (line 1040), "on load and import the plan is repaired: for each other scenario, `syncShared(...)` runs, so …".
- **Fix:** Split it into two sentences: "On load and import the plan is repaired. For each other scenario, `syncShared(...)` runs, so …".

---

## Filtered out: repeats of Nits declined in rounds 1 to 3

| Round 4 finding | Repeats | Subject |
| --- | --- | --- |
| style M1 | design-1-8, style-2-10 | The claim that the engine doesn't change goes too far |
| style M2 | style-2-6 | The placement text described as present |
| style M3 | style-2-5 | Yield text written as current (lines 617, 702, 734, 782, 819, 823) |
| style M5 | style-1-9, style-3-13 | History notes in normative text; out-of-date Risks rows |
| style M6 | style-2-4 | G-SC5 is hard to parse ("the next one") |
| style M7 | style-1-12, style-2-9 | `workingYear.ts` cited as current code; "today" meaning "as built" |
| style N1; structural N11 | structural-2-6 | The yield sentence repeated four times |
| style N3 (lines 1671, 1697) | style-1-14 | "Easily", "with a wide margin" |
| style N4; structural N16 (second half); design N7 (third item) | structural-2-12 | Performance targets in Success Criteria and NFR |
| style N5, N10 | style-1-11 | Competitors; "exactly" |
| style N6 | style-1-16 | "Our DC pension" |
| style N7; structural N20 | style-3-12, structural-1-11, style-2-15 | "Stress test" singular; "What if" heading; "what-if sizes" |
| style N8 | style-2-8 | WI10 gives the old wording first |
| style N9; structural N2, N6 | structural-1-10 | Decision tables: A12 order, rationale in Source, headers, stale intros |
| style N11 | style-3-5 | CUJ 2 repeats itself |
| style N13 | style-3-7 | G6, "11 since the later stages" |
| style N14 | style-2-12 | How the supported browsers are checked |
| structural N1, N17 | structural-1-12, structural-3-3 | Alternative letters; `**Pros:**` style; links for "in the review"; the intro says "rejected" |
| structural N3 (blank lines), N18 | structural-1-13 | Blank lines |
| structural N5 | structural-2-5 | Stage G and GS |
| structural N8 | structural-3-5 | Link text names a folder |
| structural N9 | structural-1-7 | "Part" and "section" references |
| structural N10 | structural-2-3 | Stage order within sections; Screens not in tab order |
| structural N12 | style-1-12, style-2-5, style-3-8 | Removed code, yields and removed fields still cited |
| structural N13 | (none) | Kept as structural-4-6 |
| structural N14 (reuse wording) | design-1-12 | "Never reused" wording |
| structural N15 | structural-1-8, design-2-8 | Persistence repeats itself; "no rolling backups" |
| structural N16 (first half) | structural-1-6 | The two warning tables disagree |
| structural N19 | structural-1-13 | Glossary order |
| design M2 (tips-only rerun) | design-2-17 | `openScenario` reruns a current result |
| design M4 | design-2-10 | The audit workbook doesn't name the scenario |
| design N1 | design-2-9 | The SC3 rule (`survivorIncome`, `returnOverride`) |
| design N2 (uniqueness) | design-2-11 | Unique-name rules |
| design N5 (fallback to v1) | design-2-8 | Unreadable v2, fallback |
| design N7 (first item) | design-3-4 | Try a change "under the goals" |
