# Goldfish Annotated Review Report, round 3

**Target:** `docs/designs/retirement-planner.md` (lines 1-2436, the FeatureRange), Stage 7 round 3. Findings: [critic_report_r3.md](critic_report_r3.md).

Summary: 8 Majors (4 re-opened). 1 ESCALATE, 7 PROPOSE FIX. 21 Nits: DECLINE. The round is not clean; round 4 follows the fixes (cap 5).

## Escalated

### [E1] design-3-1 - Each scenario keeps its own legacy goal
*   ***AI Suggestion:*** ESCALATE. Whether the legacy goal is a shared fact or a per-scenario choice is the author's call. With a per-scenario goal, the Compare table's legacy row and "Stress tests x of 3" judge each column against a different bar.
*   ***Options:*** share the goal (SC3, `SHARED_PATHS`), so the legacy slider changes it everywhere; or keep it per scenario and show each column's goal, with a note when they differ.

## PROPOSE FIX

### [1] design-3-2 (re-opened design-2-2) - Repair across one person and a couple
*   ***Proposed Edit:*** Section 1: the repair never changes a scenario's number of spouses. A file whose scenarios differ in the number of spouses is refused, naming the scenarios. Other shared fields are repaired with `syncShared` as for an edit. Tests: both directions refused; a birth-year mismatch repaired with the retirement age kept.

### [2] design-3-3 (re-opened design-2-5) - The label test covers only the sample plan
*   ***Proposed Edit:*** Section 6 and Commit 4: the test walks every path the plan schema allows (not one plan), and every path is either labelled, shared or in `NOT_COMPARED`.

### [3] style-3-1 - "Never stops" against section 4
*   ***Proposed Edit:*** G-SC5 and SC9: "Typing in the open scenario never stops the other scenarios' runs; a load, a delete or a shared edit can stop a run whose result it would make stale (section 4)."

### [4] structural-3-1 (re-opened structural-1-5) - Id legend
*   ***Proposed Edit:*** SC1-SC15; "design-2-4" and similar are finding ids from the 2026-12-15 review, `<reviewer>-<round>-<n>`.

### [5] structural-3-2 - Data contract additions scattered
*   ***Proposed Edit:*** One line at the top of Data contracts listing where each stage's additions are (Stage A, D, C, GIS, WI, SC), with links; "Stage D additions" becomes a heading.

### [6] style-3-2 - Stage A's problem section in the present tense
*   ***Proposed Edit:*** "What the plan leaves out today" → "What the plan left out before Stage A", with a line that Stage A built these.

### [7] style-3-3 (re-opened style-1-1) - Transaction costs and renewals listed as deferred
*   ***Proposed Edit:*** Future Improvements: drop transaction costs and renewals from the Assets list (A30, D6 built them).

## Nits

21 Nits, DECLINE (detail in [critic_report_r3.md](critic_report_r3.md)).
