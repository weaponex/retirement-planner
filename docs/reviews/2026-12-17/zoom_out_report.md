# Stage 5: Initial Zoom Out (Stage UX, simpler screens)

*   **Target:** `docs/designs/retirement-planner.md` (full file, 4,216 lines; focus: Stage UX)
*   **Standard:** egm `zoom-out-standard.md`
*   **Reviewers:** egm-zoom-out (completed), egm-inventive-catalyst (completed)
*   **Count after removing duplicates:** 1 blocker, 9 major, 13 minor
*   **Where the reviewers agree:** the presentation track (UX-0 to UX-P5) is sound. The model track (UX-M1 to UX-M4) and the version 3 file scheme are not ready as written.

## Blocker

### B1. The UX-M1 conversion breaks a protected reference plan

*   **Where:** UX-M1 (line 605), lines 1254 and 1258, UX13 (line 604), lines 4186 and 4193, line 4086, alternative UX-J (line 2540).
*   **Problem:** migration stores `fromAge` as the older spouse's age in the old switch year, but the new rule lets the survivor's age decide after a death.
    *   In `tests/fixtures/reference-plan-borrowing`, spouse 1 (born 1955) retires in 2016 and dies in 2034; spouse 2 was born in 1960.
    *   Later years (`fromYear` 25) start in 2041 today. Migration stores age 86, but the survivor only turns 86 in 2046, so Later years start 5 years late.
    *   The reference tests run through `migrate`, and the fixtures can't be edited, so this slice can never pass its own checks.
    *   Stress tests that shorten lifespans also move the switch.
    *   The synthesizer confirmed this against the fixture data.
*   **Recommendation, either:**
    *   (a) convert by the older spouse's age in the app, with no engine change, which gives today's behaviour exactly; or
    *   (b) keep the survivor rule, but turn `fromAge` into a switch year inside `normalizeInputs`, where death years are known, and add a new hand-checked case (G10).

    Either way, test the conversion on the saved-plan fixtures, not by sending the engine-level reference fixtures through `migrate`. Also say which age gives back the old switch year when the older spouse has died.

## Major

### M1. Nothing requires a re-test before the model slices start

*   **Where:** the stage table, line 1270, UX1, G-UX7.
*   **Problem:** the complaint is about the screens; line 94 says "The app's sums are not the complaint". The brief's own ideal result is to ship the presentation track, re-test it with the same people, and then justify each model slice. The design drops that step, and Stage UX has no success measure.
*   **Recommendation:**
    *   Make a dated re-test of the `stage-ux` build with the original testers the gate for UX-M1.
    *   Call the slices "candidates" in G-UX7.
    *   Add a success criterion, for example: a first-time tester reaches a result without help and doesn't call the screens busy.

### M2. UX12's claim that the engine changes only for UX-M1 is contradicted by the file plan

*   **Where:** UX12 (603), line 1252, the non-goal at line 225, UX-U.
*   **Problem:** UX-M3 edits `src/engine/warnings/evaluate.ts` and changes how the returns stress test works. UX-M4 adds `src/engine/benefits/cppEstimate.ts` and new config keys.
*   **Recommendation:** restate UX12 as "existing engine fields keep their meaning; new engine code is limited to X, Y and Z". Give each engine addition its own independent check. Or move the M3 and M4 logic into the state layer.

### M3. Simple returns: "turning it on changes no number" is false, and simple mode is guessed from the overrides

*   **Where:** UX-M3, lines 1256 and 4187, alternative UX-H.
*   **Problem:**
    *   Each asset class has its own yield and income type, so the same total return is taxed differently in non-registered accounts.
    *   Accounts can hold different mixes and shift from growth to safety, so one rate changes balances, RRIF minimums, tax and the legacy.
    *   Simple mode is stored as "every class has the same override, fee 0", which misfires for a user who set equal returns in Settings and silently replaces their overrides.
*   **Recommendation:**
    *   Preferred: defer M3, and lead with the existing Conservative, Balanced and Growth presets, folding the six-class detail behind them.
    *   If M3 stays: add an explicit `simpleReturn` engine input, define one tax character for it, and drop the "changes no number" claim.

### M4. UX-M4 (CPP from pay) is a new benefit model inside a "simpler screens" stage

*   **Problem:** it needs new config keys, a formula, cases checked against Service Canada and a known gap. A blank CPP field already uses the average at 65 (AR-H2). There is no rule for people with no pay, and retirees are a core audience.
*   **Recommendation:** put the UX-E wording fold ("Have your Service Canada estimate?") in the presentation track. Move the estimate to a later stage, judged after the re-test. If it stays, state the no-pay rule.

### M5. File version 3 (UX13) reverses A7 without a marker, is bigger than needed, and gives up the rollback safety SC7 has

*   **Problem:**
    *   A7 and the non-goal at line 206 ("no plan-file compatibility before release") are reversed with no "replaced by" marker.
    *   It brings a new `migrate.ts`, per-slice conversions, a notice and a property test, while the code already upgrades plans in place within version 2 (`withDbPensionIds`).
    *   There is no new storage key, so an older app tab can read a newer save, fail the strict schema, and then autosave over it.
    *   Only two backup slots exist, so by the third conversion the backup promise fails.
    *   It doesn't say whether the file version (2) or each scenario's `schemaVersion: 1` becomes 3.
*   **Recommendation:**
    *   Record a dated decision replacing A7, and mark A7.
    *   Write each new format under a new key (`rp.plan.v3` and so on), so the old key is both the backup and the rollback path.
    *   Bump the version for each slice that changes the draft's shape, and say which number changes.
    *   Build the conversion as one step in `readSaved` and `importPlan`.
    *   Build none of this until a slice that needs it is approved.

### M6. The guided tour (UX6) adds a feature in a stage meant to remove things

*   **Problem:** a custom overlay with positioning, a wait for targets, phone placement, focus handling, `data-tour` on every tab, a flag and a menu item. Any later screen change can break it.
*   **Recommendation:** ship Sample as a plain load in UX-P3 and decide on the tour after the re-test. If kept, limit it to 3 or 4 steps on tabs that are always shown.

### M7. The new ⓘ notes would be a second ⓘ that behaves differently

*   **Problem:** `Field` already shows an ⓘ for glossary terms, but only as a hover tooltip, which can't be used by touch or keyboard (fails G-UX12).
*   **Recommendation:** route glossary terms through the same `InfoPopover`, so there is one ⓘ. Consider the existing `<details>` fold for section notes.

### M8. Converting only in `readyToRun` leaves screens reading the dropped draft fields

*   **Problem:** these screens read fields the slices drop:
    *   `spendingTotals.ts`
    *   `differenceFormat.ts`
    *   `auditWorkbook.ts`
    *   `Adjusters.tsx`
    *   the non-home spending row
    *   the pension row

    A new `engineInputs.ts` would also duplicate `fillUnused`.
*   **Recommendation:** extend `fillUnused` into one memoized "resolved inputs" selector, with a partial form for drafts that aren't ready, read by every screen helper and the workbook. Map readiness errors back to the fields the user typed. List these files in the plan.

### M9. UX-M2 (DC match) loses exact numbers and contradicts itself

*   **Problem:** employer-only plans, and plans where the employer pays more, can't convert exactly. The design understates when the conversion is exact: any plan where the employer pays no more than the employee converts exactly, with the cap set to the employer's dollars ÷ pay. Line 606 keeps dollars while pay is blank, but line 4181 drops the old fields.
*   **Recommendation:** add an optional employer base share, shown only when it isn't zero, so every conversion is exact. State the correct rule for when the conversion is exact, and make lines 606, 4181 and UX-V agree.

### M10. "Already retired" can rewrite a stored retirement year in the presentation track

*   **Problem:** storing `planStartYear` moves a past retirement year (2016 in reference-plan-borrowing) to 2026. That shifts the spending stages by up to 10 years, which breaks UX1's promise.
*   **Recommendation:** keep any stored year at or before `planStartYear`; write `planStartYear` only when the old value was in the future. Label the option "Already retired (since 2016)".

## Minor

1.  **UX-M1 leaves rules open:**
    *   the RA2 slider and the retirement tips once stages are set by age;
    *   whether moving a slider past a stage age makes the plan not ready;
    *   a spouse in care;
    *   stress tests.

    New plans have no retirement year at creation, so store "default" and resolve it in the conversion.
2.  **Unmarked text that UX4 and UX7 replace:** CUJ 5, CUJ 6, G-SC2, line 762 (also whether stale overrides count as "changed"), the risk table, file 45, Look and feel, and Persistence ("welcome screen").
3.  **UX6's "Replaces" cell names a non-goal that doesn't exist** ("a guided tour"). The Ontario-only non-goal is listed twice (lines 185 and 220).
4.  **UX9 and line 4198 cite A25,** which is about birth years. They should cite RA2 and the schema ranges.
5.  **The id paragraph at line 242 is garbled,** running SC and UX together. Register UX-A to UX-W, and rename alternative "UX-M", which collides with the slice ids.
6.  **The UX-P1 file list misses hex colours** in `src/ui/results/Goals.tsx`, `src/ui/tabs/SavingsTab.tsx` and `src/ui/tabs/WithdrawalsTab.tsx`. Exempt `src/ui/export/xlsx.ts`, which needs ARGB values for Excel.
7.  **UX-0 says "no code",** but it adds a script, a `package.json` entry and a JSON file. Reword it as "one script, no app code".
8.  **The model-track plan omits `sampleSnapshot.json` and `tools/sampleSnapshot.ts`,** which every slice that changes `samplePlan` affects.
9.  **The snapshot freshness test fails on every engine or config change,** and `DISCLAIMER_VERSION` is speculative while O20 is open. Consider regenerating the snapshot at stage tags only.
10. **UX4's acceptance by starting needs O20** to confirm it before the link is shared beyond the testers.
11. **The decision tables hold implementation detail:** commands, paths, the 2-second wait and key names.
12. **Alternatives UX-T and UX-W have no "Idea" line.**
13. **No rule covers model slices that change the sample plan.**

## Reviewer summaries

*   **egm-zoom-out:** the presentation track fits the problem and reuses existing code well, and can go ahead once the tour and ⓘ findings are fixed. The model track outgrows "simpler screens": a new CPP model, a simple-returns layer whose central claim is false, an engine change for a rare survivor case, and a version 3 framework that quietly reverses A7. Ship the presentation track, re-test with the same people, and justify each model slice afterwards.
*   **egm-inventive-catalyst:** the presentation track resolves its main tensions rather than trading them away: ⓘ notes and notes that show only when they apply, the precomputed snapshot, the link mark. It can be approved. The model track isn't ready: the UX-M1 conversion fails a protected fixture; version 3 takes on risks that SC7's new-key approach removes; UX-M3 and UX12 rest on claims the design itself breaks; and converting only in `readyToRun` leaves screens reading old fields.
