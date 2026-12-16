# Goldfish Annotated Review Report, round 4

**Target:** `docs/designs/retirement-planner.md` (lines 1-2441, the FeatureRange), Stage 7 round 4. Findings: [critic_report_r4.md](critic_report_r4.md).

Summary: 5 Majors (2 re-opened), all PROPOSE FIX. 18 Nits: DECLINE. Not clean; round 5 is the last before the cap.

### [1] design-4-1 (re-opened design-1-2) - One bad scenario blocks every save and export
*   ***Proposed Edit:*** Section 1: the check before autosave and Export covers only the file's shape (the version 1 plan shape of each scenario, without readiness or range rules), unique ids and names, and equal shared fields; range and readiness rules stay in readiness, per scenario. Export is never refused: a plan that fails the check is exported as it is, with a warning naming what is wrong. Autosave still never writes a file that fails the check.

### [2] design-4-2 (re-opened design-2-3) - Opening a scenario client #2 is running
*   ***Proposed Edit:*** Section 3 and 4: when the user opens a scenario that client #2 is running, its reply is kept (it is the same full first message, plus stress tests) and shown as the open scenario's result; client #1 then runs that scenario for its tips. The "is left to finish and its reply is dropped" wording goes.

### [3] design-4-3 - Mix comparison rules contradict
*   ***Proposed Edit:*** Section 6: each account's stored mix is always compared; `mixFromAccount` is in `NOT_COMPARED` (its effect shows as the mixes themselves). Delete the sentence saying a following account isn't compared on its mix.

### [4] structural-4-1 - The Stage D heading splits the Stage A contract
*   ***Proposed Edit:*** Move the Stage D data contracts block after the end of the Stage A data contracts (after its last bullet), so "Fields by kind", "Flags" and "Further rules" are under Stage A again.

### [5] structural-4-2 - `own_mix` missing from `presetId`
*   ***Proposed Edit:*** Add `'own_mix'` to the `presetId` type and to the Persisted ids list (the default since AR-S3).

## Nits

18 Nits, DECLINE (detail in [critic_report_r4.md](critic_report_r4.md)).
