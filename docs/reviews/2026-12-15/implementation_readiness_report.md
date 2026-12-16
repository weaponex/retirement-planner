**Summary: 1 Blocker, 19 Majors and 20 Nits. Stage SC is not ready to build from the plan alone.**

# Goldfish Review Report (Stage 9: Implementation Readiness, round 1)

**Target:** `E:/Documents/Projects/retirement-planner/docs/designs/retirement-planner.md` (lines 2441-3718, "Detailed Implementation Plan" to the end). The judged part is Stage SC (lines about 3609-3702) and the earlier file entries it overrides (files 41-45).

**Standard:** `resources/document_standards/implementation-readiness-standard.md` (implementation-readiness, codebase-details). egm-style used its own defaults.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-implementation-readiness` | completed |
| `egm-codebase-details` | completed |
| `egm-style` | completed |

### Overall verdict

The engine part (SC14) is accurate and can be built. `yearSolve.ts:215-218, 931-938` already compute the pay tax, `runPath.ts` is the only place a `PlanSummary` is built, and the pay tax in the year of death is counted once (`death.ts:185-192`). `draft.ts`'s `indexFor` works as Commit 2 assumes.

Three things are not ready:

1. **Commit 3 can't pass its own gate.** Inside the files it lists, it breaks the build and many existing tests.
2. **The client, queue and revision mechanics are left to the builder to design.**
3. **Several behaviours have no file.** The persistence and export behaviours from part 1 and SC15 are not assigned to any file or commit.

Findings settled in the earlier 2026-12-15 reports and decisions attributed to the author were not re-raised.

---

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. Commit 3 breaks source files and tests it doesn't list, while Verification says they pass unchanged - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style` (all three)
* **Affected Scope:** Lines 3611, 3612, 3613, 3653, 3659, 3661, 3662, 3698
* **Discrepancy Description**: Commit 3 makes four changes:
  * `loadPlan` takes a `PlanFile` (3653).
  * `exportPlan(file)` replaces `exportPlan(inputs, meta)`, and `importPlan` returns a `PlanFile` (3659).
  * The store's `initial` becomes a `PlanFile` (3662).
  * Autosave moves to `rp.plan.v2` (3661).

  These files break, and none of them is listed in Commit 3:
  * **`src/ui/App.tsx`:**
    * lines 112 and 161 call `loadPlan(samplePlan(...))` and `loadPlan(emptyPlan(...))`;
    * lines 273-302 read `r.inputs`;
    * line 392 calls `exportPlan(store.getState().inputs, ...)`.

    `App.tsx` is listed only in Commit 4, so Commit 3 fails typecheck. That breaks line 3613's rule that each commit passes on its own.
  * **Unit tests:** `tests/unit/sessionActions.test.ts:217-342` (listed only in Commit 2), `store.test.ts:16-120`, `heldScale.test.ts:28-40`, `birthYear.test.ts:62-66`, `knownGaps.test.ts:67-71`, `adjusters.test.tsx:54-64`, `ui.test.tsx:528`, and `helpers/renderApp.tsx:13-34`, whose fake `run(inputs, revision)` has no scenario id or tips.
  * **e2e tests:**
    * `tests/e2e/session.spec.ts:47` reads `.inputs.spending` from the exported file.
    * `session.spec.ts:49,58` and `sample.spec.ts:40,54` use the `rp.plan.v1` key. At `session.spec.ts:58`, removing v1 no longer clears the plan.

  Line 3611 says no other file changes without asking. Line 3698 says every existing test passes "unchanged ... apart from the renames and id paths listed", yet Commits 3 and 4 themselves rewrite `exportImport.test.ts`, `persistence.test.ts`, `worker.test.ts`, `ui.test.tsx` and `phone.test.tsx`.

  Line 3612 says "Commit 3 replaces" files 43 and 45, but file 45's export screen changes in Commit 4.
* **Rationale & Recommendation**: Decide how old callers keep working, and list every file that changes.
  * **`store.ts` row in Commit 3.** Add: "`loadPlan(plan: PlanDraft | PlanFile)` and `StoreOptions.initial?: PlanDraft | PlanFile`; a lone `PlanDraft` is wrapped with `singleScenario`, so existing callers that pass a draft are unchanged."
  * **New rows in Commit 3:**
    * `src/ui/App.tsx`: Export passes the whole `PlanFile`; Import passes `r.file` to `loadPlan`. The confirmation wording stays in Commit 4.
    * `tests/unit/sessionActions.test.ts`: the round trip uses `r.file`.
    * `tests/e2e/session.spec.ts` and `tests/e2e/sample.spec.ts`: use the key `rp.plan.v2`, and read the export as `scenarios[0].inputs`.
  * **Line 3698.** Change it to: "the reference fixture tests pass unchanged after each commit, and every other existing unit and e2e test passes with only the changes listed in Commits 1 to 4."
  * **Line 3612.** Change it to: "files 43 and 45 describe the version 1 save and export; Commits 3 and 4 replace them."
  * **Further fixes.** M2 (keep `inputsRevision`) and M4 (connect client #2 only when needed) remove most of the remaining test breakage.

---

### M1. The engine client has no way to carry `scenarioId` and `tips` or to stop a run - Severity: Major
* **Reviewer Lens:** all three
* **Affected Scope:** Lines 3654, 3657, 3658, 3666 (design lines 1076, 1078)
* **Discrepancy Description**:
  * `EngineClient.run(inputs, revision)` (`client.ts:25`) takes no scenario id or `tips`.
  * The callbacks strip the envelope: `onResult(result)`, `onTips(tips)`, `onScenarios(x, revision)` and `onError(error)` (`client.ts:43-51`). A Worker `onerror` (`client.ts:54-62`) builds an error with no scenario id.
  * The client drops replies by `revision` alone (`client.ts:41`). Part 4 says the revision alone is not enough, because a shared edit gives several scenarios the same number.
  * `EngineClient` has only `run` and `dispose`, yet part 4 stops client #2 in four cases, and line 3666 tests that. "No change to cancelling" (3658) reads as "no stop API needed".
* **Rationale & Recommendation**: Replace the `client.ts` row with the following.

  > `run(inputs, revision, scenarioId, opts?: { tips?: boolean })`. The client keeps `latest = { revision, scenarioId }` and drops any reply whose pair differs. Every callback gains `scenarioId` as its last argument, and a Worker `onerror` reports `latest.scenarioId`. New `stop()` ends a busy run without starting another and clears `latest`. The store calls client #2's `stop()` in the four cases of part 4. With `tips: false`, `busy` clears on the `stressTests` or `error` message. Client #1 and client #2 run on separate Workers, so neither cancels the other.

  Add a `worker.test.ts` case: a reply with the right revision but another `scenarioId` is dropped.

### M2. What replaces `inputsRevision`, and where `changedAt` lives, is not decided - Severity: Major
* **Reviewer Lens:** all three
* **Affected Scope:** Lines 3652, 3653, 3665. This overrides file 42 (lines 2947, 2950). Design lines 1062 and 1474-1476.
* **Discrepancy Description**:
  * File 42 says `inputsRevision` is replaced by a plan-wide counter and a `changedAt` for each scenario. The Commit 3 `store.ts` row mentions neither. It says only "raising its revision when it changed", which reads as one counter per scenario.
  * Many places use `inputsRevision`:
    * `statusOf` (`store.ts:140-147`) and `useStatus` (`hooks.ts:16`);
    * the four callbacks (`store.ts:510-533`) and `send()` (`store.ts:200`);
    * eight-plus tests.
  * After `openScenario`, a cached result that is still current would show "Updating", which contradicts part 3.
  * `ScenarioDraft { id, name, inputs }` has no field for `changedAt`, and `changedAt` must not be saved.
* **Rationale & Recommendation**: Add to the `store.ts` row the following.

  > `PlanState` gains `revision: number` (plan-wide; every change takes `revision + 1`) and `changedAt: Record<scenarioId, number>` (not saved). `change()` sets `changedAt` on the open scenario and on each other scenario that `syncShared` changed. `newScenario` and `loadPlan` set it on the scenarios they create. `inputsRevision` is kept and always equals `changedAt[openScenarioId]`, so `statusOf`, `useStatus` and the existing tests are unchanged. A reply counts only when its `revision` equals `changedAt[scenarioId]`.

  Add to `scenarioStore.test.ts`: "a reply for a deleted scenario, or one whose revision is not its scenario's `changedAt`, is dropped."

### M3. The `othersQueue` interface is too loose to build or test - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-style`
* **Affected Scope:** Lines 3654, 3666 (design lines 1077-1080)
* **Discrepancy Description**:
  * The row names `markStale`, `openGate`, `next` and `onReply(id, revision, ...)`. It doesn't say:
    * how the gate closes;
    * what the queue is built with (order, `changedAt`, `readyToRun`/`cfg` for "records `missing`");
    * what the `...` in `onReply` is;
    * who calls the client's stop.
  * "When its reply arrives, the next" could mean after the first message. If so, `client.run` would end the busy Worker before the stress tests arrive, and that scenario would stay stale for ever.
  * In "`next()` returns nothing until it is called", the "it" is unclear.
* **Rationale & Recommendation**: Specify it as a pure object, for example:

  > `createOthersQueue()` returning `{ edited(): void /* closes the gate */; openGate(): void; markStale(id): void; remove(id): void; running(): string | undefined; next(scenarios, openId, cfg): { id, revision, inputs } | { id, missing } | undefined; done(id, revision): void /* on the stressTests or error reply */ }`

  Also state: "The store sends the next scenario only after `done`. On load, open, delete, and on a shared edit that makes the running scenario stale, it calls client #2's `stop()` and `queue.remove(id)`."

### M4. Calling `connect` a second time breaks every store test fake, and the plan doesn't say when it happens - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 3653, 3662, 3698
* **Discrepancy Description**:
  * The fakes in `store.test.ts:20-23` and `sessionActions.test.ts:221-223` keep the last callbacks passed to `connect`. If client #2 connects after client #1, every `cb().onResult(...)` goes to the wrong client.
  * `renderApp.tsx:22-34` would also post results for client #2.
  * A second Worker at start-up with one scenario costs memory on the iPhone (SC-J).
* **Rationale & Recommendation**: Add to the `store.ts` row: "Client #2 is connected the first time the plan holds 2 or more scenarios (`newScenario`, or `loadPlan`/`initial` with 2 or more), and disposed when it goes back to 1. With one scenario, `connect` is called exactly once, as before Stage SC." Add a `scenarioStore.test.ts` case for this.

### M5. The type names and shapes in Commit 3 differ from the data contract - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 3652, 3659, 3661 (data contract at lines 1466-1476)
* **Discrepancy Description**:
  * Commit 3 declares `ScenarioDraft { id, name, inputs }` and `PlanFile { scenarios, openScenarioId }`.
  * The contract declares `ScenarioEntry` and `PlanFile { schemaVersion: 2, scenarios, openScenarioId, meta }`.
  * Autosave "writes the whole `PlanFile`", and SC15 reads `meta.lastExportedAt` from the saved plan. A `PlanFile` without `meta` can't hold that date.
* **Rationale & Recommendation**: Change line 3652 to: "Types `ScenarioEntry { id, name, inputs }` and `PlanFile { schemaVersion: 2, scenarios, openScenarioId, meta }` (as in the data contract); `changedAt` is store state only (M2)."

### M6. What each caller does when the plan-file check fails has no file and no test - Severity: Major
* **Reviewer Lens:** all three
* **Affected Scope:** Lines 3659-3662, 3669, 3680 (design line 1042)
* **Discrepancy Description**:
  * "The same check runs on load, import, autosave and Export" (3660) doesn't say what each caller does on failure. Part 1 decides that Export is never refused: it downloads with a warning, and the app offers to export `rp.plan.v2.backup`. No row says either.
  * `readSaved` returns `PlanDraft | undefined`, so `main.tsx` can't tell "no save" from "save unreadable, backed up".
  * The store has no field to drive the offer.
  * The current 'failed' alert (`App.tsx:229-233`) blames full or disabled storage, which is the wrong text for a failed check.
  * The plan doesn't say whether an unreadable v2 falls back to v1 or starts empty.
* **Rationale & Recommendation**:
  * **Line 3660.** Add: "On failure, load and import refuse with the message; start-up first copies the save to `BACKUP_KEY`; autosave skips the write, logs it and sets a save problem; Export downloads the file anyway with a warning naming what is wrong."
  * **`storage.ts`.** "`readSaved` returns `{ file?: PlanFile; backedUp?: { message } }`; an unreadable v2 is backed up and the app starts empty (it does not fall back to v1)." (Or say the opposite, but decide it.)
  * **`store.ts`.** Add `backupOffer?: { message }`.
  * **`App.tsx` (Commit 4).** Give the exact text of the backup notice and the Export warning, and the save-problem text for a failed check.
  * **Tests.** Add cases to `persistence.test.ts` and `ui.test.tsx`.

### M7. SC15's data flow (`lastExportedAt`, "changed since", Safari) is not assigned to any file - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 3661, 3680 (design lines 518, 1041, 1470)
* **Discrepancy Description**:
  * The store holds no `meta`, and `savedText` (`storage.ts:27-33`) writes only `savedAt` and `appVersion`.
  * Export (`App.tsx:387-403`) only downloads the file, so nothing writes `lastExportedAt`.
  * Four things are undecided:
    * how the app knows "the plan changed since the export" after a reload;
    * whether renaming or switching counts as a change;
    * how Safari is detected;
    * what Import and a v1 conversion set.
  * The Commit 4 test (`safariReminder.test.tsx`) asserts behaviour that has no specification.
* **Rationale & Recommendation**:
  * **Commit 3 `store.ts`.**

    > `PlanState.lastExportedAt?: string` and `changedSinceExport: boolean`. `markExported(now)` sets the first and clears the second. Any `change()`, rename, new or delete sets `changedSinceExport`. Both are read from and written to `meta` by `storage.ts`. Import and v1 conversion start with `lastExportedAt` unset.
  * **Commit 4 `App.tsx`.** Export calls `markExported`. Name the Safari test, for example `/^((?!chrome|android|crios|fxios).)*safari/i` on `navigator.userAgent`, and make it injectable for the test.

### M8. What triggers autosave, and when v2 is written after a v1 conversion, are missing - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`, `egm-implementation-readiness`, `egm-style`
* **Affected Scope:** Line 3661 (design line 1043)
* **Discrepancy Description**:
  * Autosave fires only when the `inputs` object changes (`storage.ts:94-95`). A rename, deleting a scenario that isn't open, or switching scenarios would never be saved.
  * Part 1 says v1 is converted and written to `rp.plan.v2` at once. The row says only "never writes v1".
* **Rationale & Recommendation**: Change the row to: "Autosave fires when `inputs`, `scenarios`, `openScenarioId` or `lastExportedAt` changes. `readSaved` tries v2. If there is none, it reads v1, converts it and writes v2 at once. It never writes or removes v1."

### M9. `onResult` wipes the cached stress tests and rebuilds the summary when a scenario is opened - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`, `egm-implementation-readiness`
* **Affected Scope:** Line 3653 (design line 1066)
* **Discrepancy Description**:
  * On every result, `store.ts:513-523` does three things:
    * sets the stress tests to `undefined`;
    * sets `previousResult = s.result`;
    * computes `summary` when `!s.loaded`.
  * When client #1 reruns a scenario that was just opened, Goal 3 therefore goes blank ("Working out the stress tests..."). Part 3 says it shows the cached stress tests.
  * The rerun also brings back the summary and previous result that SC10 cleared.
* **Rationale & Recommendation**: Add to the `store.ts` row: "`openScenario` marks the state as reopened. The next `onResult` for the same revision keeps the stress tests, sets no `previousResult` and computes no summary." Add a `scenarioStore.test.ts` case.

### M10. Unapplied slider moves live in component state, so `openScenario` can't drop them - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Lines 3653, 3665, 3684
* **Discrepancy Description**:
  * `Adjusters.tsx:176` keeps `pending` in `useState`. A store action can't clear it, and a store test can't observe it.
  * Results stays mounted while Manage scenarios is open, so slider moves made on one scenario would survive the switch.
  * `Adjusters.tsx` is not listed.
* **Rationale & Recommendation**: In Commit 4's `ResultsTab.tsx` row, render `<Adjusters key={openScenarioId} ... />`. Move the "drops unapplied slider moves" test from `scenarioStore.test.ts` to `compareScenarios.test.tsx` or `ui.test.tsx`. Alternatively, move `pending` into the store and list `Adjusters.tsx`.

### M11. The shared helpers have no stated home, and the planned imports form a cycle - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`, `egm-implementation-readiness`
* **Affected Scope:** Lines 3652, 3653, 3660, 3672
* **Discrepancy Description**:
  * `keepRetirementAge` (`store.ts:170-189`) and `fillLifeExpectancy` (`store.ts:279-289`, which needs `cfg`) are closures inside `createPlanStore`. `syncShared` in the new `src/state/scenarios.ts` needs both, and `store.ts` imports `scenarios.ts`, so getting the helpers from `store.ts` would make the two files import each other.
  * Likewise, `planFileSchema` in `planSchema.ts` needs `draftShape` and the pre-release check. Both are private to `exportImport.ts` (lines 70-107, 139-149), which imports from `planSchema.ts`.
  * It is also unstated whether `setHousehold` edits only the open draft and leaves `syncShared` to carry the change. If both apply it, the spouse change is applied twice.
* **Rationale & Recommendation**:
  * State that `keepRetirementAge(inputs, spouse, newBirthYear)` and `fillLifeExpectancy(inputs, spouse, cfg)` become exported pure functions in `src/state/scenarios.ts`.
  * State that `draftShape` (as `draftSchema`) and the pre-release check move to `planSchema.ts` and are exported, and that `exportImport.ts` imports them.
  * State: "`setHousehold` checks `householdBlocks` across every scenario, edits only the open draft, and `change()`'s `syncShared` carries it to the others."

### M12. The "draft schema" named in Commit 2 is not in `planSchema.ts`, and the plan schema's DB pension object is strict - Severity: Major
* **Reviewer Lens:** `egm-codebase-details` (rated Blocker), `egm-implementation-readiness`
* **Affected Scope:** Lines 3637, 3660
* **Discrepancy Description**:
  * `planSchema.ts:102-113` defines `dbPension` as `.strict()`, and `readyToRun` parses it (`readiness.ts:259`).
  * The shape-only draft schema is `draftShape` in `exportImport.ts:70-107`, which already lets an `id` through.
  * Following line 3637 literally ("the draft schema accepts an optional DB pension id") leaves every plan with a pension id failing readiness.
  * Mapping index paths to ids happens in `readiness.ts` `inputPath` (227-235), which handles only `accounts` and `ownedAssets`. So "reports `dbPensions.<id>.owner`" is in the wrong file.

  The synthesizer rated this Major, not Blocker: the sample plan's pension makes the failure show up in the existing tests at once.
* **Rationale & Recommendation**:
  * Rewrite line 3637 as: "`planSchema.ts`: the strict `dbPension` accepts `id: z.string().optional()`."
  * Add a Commit 2 row: "`src/state/readiness.ts`: `inputPath` maps `dbPensions` indices to ids, like `accounts` and `ownedAssets`."

### M13. DB pension ids: `samplePlan` is in an unlisted file, and drafts built in memory never get ids - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 3637-3640
* **Discrepancy Description**:
  * Line 3638 puts "`emptyPlan` and `samplePlan` produce ids" on `defaults.ts`. But `samplePlan` is in `src/state/samplePlan.ts` (its pension at line 76), which is not listed. `emptyPlan` has `dbPensions: []`, so the change does nothing there.
  * `withDbPensionIds` runs only on import and storage. `createPlanStore({ initial })` and `loadPlan` don't apply it, so drafts built in tests keep index paths (`store.test.ts:379-394` expects `dbPensions.0`).
  * Listing `storage.ts` for this is redundant, because storage already reads through `importPlan` (`storage.ts:38`).
* **Rationale & Recommendation**:
  * Add the row "`src/state/samplePlan.ts`: its DB pension gets `id: 'db-0-1'`."
  * Apply `withDbPensionIds` in the store's initial state and in `loadPlan`.
  * Either list the tests whose `dbPensions.0` paths change, or state that those paths keep working.

### M14. Moving `tabFor` breaks importers that aren't listed - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 3679, 3683, 3684
* **Discrepancy Description**: These files import `tabFor` from `../tabs/ResultsTab`:
  * `src/ui/results/MissingSections.tsx:6` (not in Commit 4)
  * `src/ui/results/WarningsList.tsx:9` (not in Commit 4)
  * `src/ui/tabs/HouseholdTab.tsx:13` (its row mentions only the notice)
* **Rationale & Recommendation**: Add to Commit 4: "`MissingSections.tsx`, `WarningsList.tsx`, `HouseholdTab.tsx`: import `tabFor` from `src/state/labels`." Alternatively, have `ResultsTab.tsx` re-export it. Also state the move once, not three times (see Nit N9).

### M15. The phone header row names `src/ui/phone.tsx`, which has no header - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`, `egm-implementation-readiness`
* **Affected Scope:** Line 3678
* **Discrepancy Description**:
  * `phone.tsx` exports only `PHONE_QUERY`, `usePhone`, `FullScreenEditor` and `PhoneFold`.
  * The one header (with `HouseholdNames` and `PlanMenu`) is in `App.tsx:442-575`, and the phone layout is done in CSS.
* **Rationale & Recommendation**:
  * Delete the `phone.tsx` row. Add to the `styles.css` row: "`.household-names { min-width: 0; overflow: hidden; text-overflow: ellipsis }`, and the scenario button `flex-shrink: 0`, so the household name is shortened first."
  * Say whether the "·" shows when `HouseholdNames` renders nothing (`App.tsx:448`).
  * Keep the `.household-names` text exactly "Alex and Sam" (`sample.spec.ts:44`).

### M16. Commit 1's file list is wrong in both directions - Severity: Major
* **Reviewer Lens:** all three
* **Affected Scope:** Lines 3611, 3617-3630
* **Discrepancy Description**:
  * **Missing:**
    * `src/engine/scenarios/README.md` would stay behind when `scenarios.ts` moves, leaving an orphan `src/engine/scenarios/` folder.
    * Four READMEs name `runScenarios`, `ScenarioOutcome`, `ScenarioChart.tsx` or the `scenarios` message: `src/engine/README.md:55-56,78`, `src/worker/README.md:12,25`, `src/ui/README.md:32-33` and `src/state/README.md:64-65`.
    * Comments at `src/engine/config/keys.ts:164` and `src/ui/styles.css:2090`.
  * **Listed with nothing to rename:**
    * `ResultsTab.tsx`, `Goals.tsx` and `SettingsScreen.tsx` (3627);
    * `knownGaps.test.ts`, which has only a comment pointing at `tests/property/scenarios.test.ts`.
  * **Undecided:** whether `tests/property/scenarios.test.ts` ("scenario pressure tests" on random households) is covered, given that SC5 reserves the word for saved scenarios.
* **Rationale & Recommendation**:
  * Change the first row to: "`src/engine/scenarios/` -> `src/engine/stressTests/` (the folder, with `scenarios.ts` -> `stressTests.ts` and its `README.md`)."
  * Add the row: "`src/engine/README.md`, `src/worker/README.md`, `src/state/README.md`, `src/ui/README.md`; comments in `keys.ts` and `styles.css`: names and wording by the rule."
  * Remove the UI files with nothing to rename, or mark them "listed in case; no change expected".
  * Decide the property test in one line, for example: "`tests/property/scenarios.test.ts` -> `randomHouseholds.test.ts`."
  * Add `src/worker/README.md` to Commit 3 as well, because the protocol changes there.

### M17. The differences list can't be built from `src/state` as specified - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 3652, 3683, 3690 (design lines 1049, 1092, 1095)
* **Discrepancy Description**:
  * `NOT_COMPARED` lives "beside `SHARED_PATHS`", but no row creates it, and its list ends with "other display-only flags", which has no end.
  * `fieldLabel` falls back to the raw path (`labels.ts:173`). It labels DB pension fields by their raw key (`labels.ts:160-161`, for example "startAge"), and gives "NaN" once the id is `db-0-1`. So the test "each path is labelled by `fieldLabel`" always passes and checks nothing.
  * "Formatted the way the input shows them" needs things `src/state/format.ts` doesn't have:
    * choice names, which live in UI modules such as `ui/content/explanations.ts`;
    * `retirementYear` shown as an age;
    * percentages stored as fractions.

    `src/state/format.ts` has only `money`, `moneyShort`, `moneyDiff` and `percent`.
  * Two tests the design requires are missing from line 3690:
    * the walk over every schema path;
    * "the three agree" (`syncShared`, `Field`'s notice, `planFileSchema`).
* **Rationale & Recommendation**:
  * **Commit 3 `scenarios.ts`.** List `NOT_COMPARED` exactly.
  * **Commit 4.** Add `src/state/differenceFormats.ts` (new), which maps path patterns to `money | percent | fraction | year-as-age | choice`. Name the files whose choice labels move into `src/state/choiceLabels.ts`.
  * **`labels.ts`.** Add DB pension field labels, for example "Alex's workplace pension: Start age", that work with ids.
  * **`scenarioDifferences.test.ts`.** Add two cases:
    * every leaf path of `planSchema` is in `SHARED_PATHS`, in `NOT_COMPARED`, or has an explicit label (not the fallback);
    * the three users read the same `SHARED_PATHS`.

### M18. Compare scenarios disappears whenever the open scenario is incomplete or in error - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Line 3684
* **Discrepancy Description**:
  * The plan places Compare scenarios "after the goals and before Try a change". That spot is inside `ResultsBody`, which renders only when the status is neither 'incomplete' nor 'error' and a result exists (`ResultsTab.tsx:420-422`).
  * It is also inside `UpdatingState`'s fade (`ResultsTab.tsx:384`).
  * The plan's column states assume the table shows while the open column says "Working out...".
* **Rationale & Recommendation**: State where `CompareScenarios` renders when the open scenario isn't ready (for example below `MissingList`/`IntegrityError`), and whether it fades with `UpdatingState`.

### M19. The manual checks at line 3702 have no pass condition and no place to record results - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 3702 (Risks row at line 2370)
* **Discrepancy Description**:
  * One sentence chains three different checks.
  * The Risks row says the design returns to the author if the `stage-sc` timing misses its targets, but this line names no targets.
  * The second Worker's memory has no threshold.
  * "iPhone 14 Pro width" (a preview viewport) sits next to memory measured on a real iPhone 14 Pro.
* **Rationale & Recommendation**: Split the line into three bullets:
  1. Screens at desktop width and 393 px in the preview, with a screenshot for the author.
  2. Timing, recorded under Performance. The pass condition: after a Settings change with 3 scenarios, the open scenario's first message arrives within 1 s of the 500 ms pause ending. The time for the comparison to fill is only recorded.
  3. The second Worker's memory on a physical iPhone 14 Pro, recorded. The author decides from it whether SC-J stands before the `stage-sc` tag.

---

### Nits

**N1. "Pseudocode below" points at a prose contract.**
* **Reviewer Lens:** `egm-style`
* **Lines:** 3652, 3672
* **Fix:** Say "contract below".

**N2. "The number of spouses" in `SHARED_PATHS` has no path.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3652
* **Fix:** Write `spouses.length`, and list the per-spouse fields as `spouses[i].name`, and so on.

**N3. `nextScenarioId` and `validName` are named but not defined.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3652
* **Fix:** "the lowest free of `s1`-`s3`"; "trimmed, 1-40 characters, unique ignoring case".

**N4. "A new `addDbPension` id" reads as if `addDbPension` were a new action.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3640
* **Problem:** `addDbPension` already exists (`store.ts:119`).
* **Fix:** "`addDbPension`, which now gives each new pension an id."

**N5. `withDbPensionIds` numbering is unstated.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3638
* **Problem:** It doesn't say where `n` starts when some pensions already have ids, or what `<owner>` is.
* **Fix:** "`<owner>` as stored (0 or 1); `n` is one above the highest already used for that prefix."

**N6. Unclear argument and pronoun in the `othersQueue` row.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3654
* **Problem:** The rest of `onReply(id, revision, ...)` is not given, and "until it is called" doesn't say what "it" is.
* **Fix:** Spell out `onReply(id, revision, reply)` and "until `openGate()` is called" (or adopt M3).

**N7. "A one-person plan that dies while working".**
* **Reviewer Lens:** `egm-style`
* **Line:** 3656
* **Fix:** "a one-person plan whose person dies while working".

**N8. The helper that "wraps a lone draft" is not named.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3653
* **Fix:** Name `singleScenario`.

**N9. The `tabFor` move is stated three times.**
* **Reviewer Lens:** `egm-style`
* **Lines:** 3679, 3683, 3684
* **Fix:** Keep it once, with the reason.

**N10. "Section 7" against "part 6/7".**
* **Reviewer Lens:** `egm-style`
* **Line:** 3682
* **Fix:** Use "part 7 of [Saved scenarios](#saved-scenarios-sc)".

**N11. "Each scenario's today's dollars" suggests the base differs by scenario.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3689
* **Fix:** "values in today's dollars".

**N12. "(new)" in the `App.tsx` row is ambiguous.**
* **Reviewer Lens:** `egm-style`
* **Line:** 3680
* **Fix:** Attach it to `safariReminder.test.tsx` only.

**N13. The documents rows don't say what text changes.**
* **Reviewer Lens:** `egm-style`
* **Lines:** 3693, 3694
* **Fix:** Name the replacements: "Proposed; not built" at lines 500 and 1008, and "SC is designed, not built" at line 2480, become "Built <date>" and "SC is built". Drop the repeated Commit 1 note.

**N14. Vague wording in the G-SC5 verification and the phone header row.**
* **Reviewer Lens:** `egm-style`
* **Lines:** 3701, 3678
* **Fix:** Line 3701 should match the test at line 3666: an edit to a per-scenario field sends no request to client #2, stops none of its runs, and the columns fill in list order. At line 3678, replace "giving way" with "is shortened (ellipsis) first".

**N15. `setHousehold('couple')` hard-codes ids.**
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Line:** 3640
* **Problem:** It uses `${t}-1-1` (`store.ts:487`), while part 2 says these ids come from `nextId`.
* **Fix:** Add `setHousehold` to the list of `nextId` users.

**N16. The What if label is quoted only in part.**
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Line:** 3626
* **Problem:** The current label is "What if: each scenario's outcome, today's dollars" (`WhatIf.tsx:149`, curly apostrophes).
* **Fix:** Give the full new string, for example "Each stress test's outcome, today's dollars", and update the regex at `ui.test.tsx:475`.

**N17. Two-tab notice wording is not assigned.**
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Line:** 3680 (design line 1045)
* **Fix:** Give the wording used with 2 or more scenarios in the `App.tsx` row.

**N18. `stage-sc` tag.**
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Lines:** 3664, 3696-3702
* **Problem:** AGENTS.md's Stages list stops at `stage-r`, and the SC Verification has no tag step.
* **Fix:** Add `stage-sc` to the AGENTS.md row. Add to Verification: "the author reviews `git diff tests/fixtures config` (only `saved-plans/v2.json` added) before the tag."

**N19. The dialogs are not "built like the app's existing dialogs".**
* **Reviewer Lens:** `egm-codebase-details`
* **Line:** 3681
* **Problem:** The `App.tsx` dialogs (lines 129, 178, 308) neither move focus nor close on Escape.
* **Fix:** Name `FullScreenEditor` (`phone.tsx:56-61`) as the pattern.

**N20. The replace confirmations judge "empty" from the open scenario only.**
* **Reviewer Lens:** `egm-codebase-details`
* **Line:** 3680
* **Problem:** `useEmptyPlan` (`App.tsx:433-438`) checks only the open scenario. A confirmation can be skipped when another scenario holds balances.
* **Fix:** Base "empty" on every scenario. Also note that `main.tsx` needs only a type change, since its `connect` already makes a new Worker each call (`main.tsx:23`).
