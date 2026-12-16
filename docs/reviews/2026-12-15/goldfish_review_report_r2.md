# Goldfish Annotated Review Report, round 2

**Target:** `docs/designs/retirement-planner.md` (lines 1-2431, the FeatureRange), Stage 7 round 2. Findings: [critic_report_r2.md](critic_report_r2.md).

Summary: 12 Majors, all PROPOSE FIX. 39 Nits: DECLINE (recorded, fixed when their part is built). The round is not clean, so the loop needs a round 3 after these fixes (cap: 5 rounds).

## Prioritized Findings & AI Suggestions (Majors)

### [1] design-2-1 - Refused or repaired?
*   ***AI Suggestion:*** PROPOSE FIX. Round 1's fix changed section 1 but not G-SC2 or Alternative SC-N.
*   ***Proposed Edit:*** G-SC2: "A file whose scenarios disagree on them is repaired on load, with a notice (SC7)." SC-N: "no repair path" in place of "no file refusal".

### [2] design-2-2 - The repair is a plain copy
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Section 1: the repair runs, for each other scenario, `syncShared(before = that scenario, after = the open scenario, other = that scenario)`, so the birth-year rule (`keepRetirementAge`) and the spouse-count rule apply as for an edit. If a scenario can't take the open scenario's number of spouses (spouse 2 owns something there, S2), the file is refused with a message naming the scenario and the item.

### [3] design-2-3 - A switch can drop the awaited reply or misroute a late one
*   ***AI Suggestion:*** PROPOSE FIX. Partly: client #1 already terminates any busy run when a new run is sent (`src/worker/client.ts`, `run()`), so the run in progress is stopped. But a shared edit gives several scenarios the same `changedAt`, so a reply matched on revision alone can land on the wrong scenario.
*   ***Proposed Edit:*** Section 4 and the protocol row of Commit 3: every request and reply carries `scenarioId`; a reply is kept only if its scenario still exists and its `revision` equals that scenario's `changedAt`. Client #1 and client #2 each keep the latest request they sent and drop any other reply.

### [4] design-2-4 - The Safari export reminder isn't designed
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** New decision SC15 and a Persistence bullet: on Safari (detected from the user agent), when the plan was last exported more than 7 days ago (`meta.lastExportedAt` in the save) and the plan has changed since, the save notice line under the header reads "Safari may delete this plan if the site isn't visited for 7 days. Export a copy."; it goes when the user exports. Commit 4: `src/ui/App.tsx` and a test.

### [5] design-2-5 - Fields with no label or no effect on results
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Section 6: `NOT_COMPARED` beside `SHARED_PATHS` lists stored fields that are skipped (`investing.presetId`, `investing.mixFromAccount` (its effect is compared), `spending.assetCostsExcluded` and other display-only flags); a test checks every other leaf of a sample plan has a `fieldLabel`.

### [6] design-2-6 - Switching to one person: first-death sales and empty accounts
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Section 2: the switch to one person is refused if `householdBlocks` finds anything in any scenario, which already includes an asset sold at the first death (S2); spouse 2's empty accounts are removed in every scenario.

### [7] design-2-7 - G-SC5's limit; client #2 busy after a load or delete
*   ***AI Suggestion:*** PROPOSE FIX (change the behaviour).
*   ***Proposed Edit:*** Section 4: client #2's run is terminated on `loadPlan`, on deleting the scenario it is running, and on a shared edit that makes that scenario stale; typing in the open scenario alone never terminates it. G-SC5 then holds as written.

### [8] structural-2-1 - "(C5)" in the Assets table clashes with decisions C1-C7
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** In the Assets decisions table, "review (C5)" becomes "review 2026-11-26, finding C5" (and the same for C1, C2, C3, C6, C7, CB1); the id key says so.

### [9] structural-2-2 - Alternative AQ is half chosen
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** AQ's decision: "Changing version 1 in place was chosen (A7); an additive version 1 schema was rejected."

### [10] style-2-1 - A non-goal that says it isn't one
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Remove the phone layout from the Colour themes bullet in Non-Goals; it reads "Colour themes, PDF export." (Phones are supported, see Non-Functional Requirements.)

### [11] style-2-2 - "Lifetime tax" in the Compare table and CUJ 9
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** Section 7 and CUJ 9: "Lifetime tax, pay included". Glossary: add "Lifetime tax, pay included".

### [12] style-2-3 - CUJ 1 describes two goals
*   ***AI Suggestion:*** PROPOSE FIX.
*   ***Proposed Edit:*** CUJ 1: three goals (spending covered, the legacy goal, the stress test), in the Results order (goals, Compare scenarios when there are two or more, Try a change, warnings, charts).

## Nits

39 Nits, DECLINE (detail in [critic_report_r2.md](critic_report_r2.md)); 25 repeats of round 1's declined Nits were filtered out by the synthesizer.
