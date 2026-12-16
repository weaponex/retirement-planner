# Implementation Readiness Report, Round 2: Stage SC

**Summary:** 0 Blockers, 15 Majors, 20 Nits (new). Of the 20 earlier findings, 11 are resolved, 9 partly resolved and none unresolved.

**Target:** `E:/Documents/Projects/retirement-planner/docs/designs/retirement-planner.md` (lines 2441-3735; judged part: Stage SC, lines 3609-3719, plus the earlier file entries it overrides)
**Standard:** `implementation-readiness-standard.md` (readiness and codebase lenses); the style lens used its own defaults.
**Previous round:** `implementation_readiness_report.md`; fixes listed in `goldfish_review_report_stage9.md`.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-implementation-readiness` | completed |
| `egm-codebase-details` | completed |
| `egm-style` | completed |

## Verdict

**Not ready to build from the plan alone.** Round 1's fixes made most of the plan concrete: the client API, revisions, the Commit 2 id work, the `tabFor` move and the header. No finding blocks the stage outright. But Commit 3 still leaves real decisions to the builder:
- how the test fakes change;
- who marks a scenario stale, and what happens on a switch;
- how a `PlanFile` is built and exported;
- how the Safari reminder survives a reload;
- an import cycle.

Commit 4's differences list can't pass its own test as written. One item contradicts an author decision: the Safari reminder text differs from SC15. Fix the 15 Majors and run one more short check.

No author decision was re-raised.

## Earlier Findings

| Id | Status | Note |
| --- | --- | --- |
| B1 | Partly | App, `sessionActions`, e2e and Verification are fixed (3612, 3667, 3671, 3678, 3711). The new `stop()` and the `scenarioId` argument still break the existing test fakes, which line 3670 says are unchanged (new Major 1). |
| M1 | Resolved | 3660-3661, test at 3677. |
| M2 | Resolved | 3656. The starting counter values are not stated (Nit 6). |
| M3 | Partly | The signature is given (3657). The places that call `edited`, `markStale` and `remove`, and what `running()` is for, are not (Major 2). |
| M4 | Resolved | 3656, 3672. |
| M5 | Partly | The names now match the contract, but `meta` at 3655 leaves out `disclaimer` (Major 4). |
| M6 | Partly | Each caller's failure handling follows the author's decision of 2026-12-16. Nothing carries or shows the failure `message`, and one object has two names (Major 12). |
| M7 | Partly | `lastExportedAt`, `markExported` and `isSafari` are specified. `changedSinceExport` is not saved, so it is lost on reload (Major 5). |
| M8 | Resolved | 3665. |
| M9 | Resolved | 3656, 3672. |
| M10 | Resolved | 3697, 3704. |
| M11 | Partly | The store/scenarios cycle is gone, but `scenarios.ts` and `planSchema.ts` now import each other (Major 7). |
| M12 | Resolved | 3639, 3646. |
| M13 | Resolved | 3641, 3643, 3649. |
| M14 | Resolved | 3684, 3689, 3699. |
| M15 | Resolved | 3690, 3701. |
| M16 | Resolved | 3621-3631. Two stray mentions remain (Nit 7). |
| M17 | Partly | `NOT_COMPARED`, `kind` and `differenceFormat.ts` were added, but the closed list contradicts the walk test (Major 8). |
| M18 | Partly | The placement at 3697 can't be met in the current `ResultsTab` structure (Major 9). |
| M19 | Partly | Split into three checks (3716-3719), but the mid-run edit case that Performance stresses is missing (Major 11). |

## New Findings

### Blockers

None.

### Majors

#### 1. Commit 3 breaks the existing test fakes and worker tests that line 3670 says stay the same
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`
- **Affected lines:** 3656, 3660-3661, 3670, 3677, 3702-3705, 3711
- **Description:**
  - **`stop()`.** `EngineClient` gains `stop()`. Every `connect` fake that returns only `{ run, dispose }` then fails typecheck:
    - `store.test.ts:22`
    - `sessionActions.test.ts:223`
    - `birthYear.test.ts:66`
    - `knownGaps.test.ts:71`
    - `persistence.test.ts:93`, which line 3670 doesn't list
    - `helpers/renderApp.tsx:22-34`
  - **Callbacks.** Every callback gains a `scenarioId` argument, so the direct `cb().onResult(...)` calls in `store.test.ts` and `sessionActions.test.ts` have the wrong arity.
  - **Worker tests.** The client now drops replies whose pair differs. The replies in `worker.test.ts:121-187` carry no `scenarioId`, so they would be dropped.
  - **Commit 4.** `renderApp`'s fake posts stress tests only when `options.scenarios` is set (`renderApp.tsx:31`). The queue moves on only after `done`, so with two or more scenarios the other columns never fill.
- **Recommendation:** choose one approach and write it into the plan.
  - (a) Make `scenarioId` and `stop?()` optional, with a missing id meaning the open scenario.
  - (b) List the edits per file:
    - add `stop() {}` to each fake;
    - pass `'s1'` in the direct callback calls and in every `worker.test.ts` request and reply;
    - add `persistence.test.ts` to line 3670 and drop "unchanged otherwise";
    - add `renderApp.tsx` to Commit 4, so that its fake always posts the result and then the stress tests (or `null`) when `tips: false`.

#### 2. The queue's call sites are not assigned
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
- **Affected lines:** 3656-3657, 3672-3673
- **Description:**
  - The store row says when `openGate()` and `done` are called. It never says when the store calls `edited()` (which closes the gate) or `markStale(id)`.
  - `next()` receives no `others`, so staleness lives only inside the queue. That means every way a scenario becomes stale must be a `markStale` call:
    - each other scenario after a shared edit;
    - the scenario left with an unsent edit or missing stress tests;
    - every non-open scenario at load and start-up;
    - a new scenario.
  - `remove(id)` serves both "deleted" and "stopped by a shared edit". As written, a stopped scenario could stay stale for ever.
  - After a `{ id, missing }` reply the store "asks again". Nothing stops the queue returning the same id again and again.
  - `running()` has no stated use.
- **Recommendation:**
  - Add one rule set to the `store.ts` row. `change()` calls `edited()`; list each `markStale` caller; a shared edit calls `remove` and then `markStale`; delete calls `remove`; `running()` decides whether a shared edit or an open/delete must call `stop()`.
  - Define `remove` as "forget it, and free the run slot if it is running".
  - State that `missing` is returned once per `changedAt`.
  - Alternatively, pass `others` to `next` and drop `markStale`.
  - Add `othersQueue.test.ts` cases for the `missing` rule and for re-running a scenario that was left before its stress tests arrived.

#### 3. Switching scenarios: the state swap and late client #1 replies are not specified
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`
- **Affected lines:** 3656, 3661; design 1066, 1070, 1077
- **Description:**
  - The `openScenario` row doesn't list the swap:
    - the outgoing scenario's `result`, `stressTests`, `error` and `missing` move into `others`;
    - the incoming scenario's values come back from `others[id]`;
    - `tips` clears;
    - client #1 is sent the new scenario at once, and `inputsRevision` becomes `changedAt[id]`;
    - whether `chartTops` resets is not said.
  - Client #1 still holds A's request after a switch to B. A shared edit gives A and B the same revision, so A's late result or error passes the "revision equals `changedAt`" test. `statusOf` would then show A's error on B.
- **Recommendation:**
  - Write the swap out in the `openScenario` row.
  - State that client #1's callbacks are applied only when `scenarioId === openScenarioId`. The alternative is that `openScenario` calls client #1's `stop()` first.
  - Add a `scenarioStore.test.ts` case for a late reply after a switch.

#### 4. `PlanFile.meta` and building the export file are underspecified
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
- **Affected lines:** 3655, 3664, 3665, 3667; contract at 1470
- **Description:**
  - Line 3655 gives `meta` as `savedAt, appVersion, lastExportedAt?`. The contract adds `disclaimer`, and today's export writes `exportedAt` and `disclaimer` (`exportImport.ts:47-64`).
  - `exportPlan(file: PlanFile)` has no `now`. So `exportFileName(inputs, now)` and `ui.test.tsx:913` can't work, and the disclaimer drops out of the file.
  - The store holds `scenarios`, `openScenarioId` and `lastExportedAt`, not a `PlanFile`. No function builds one for Export or autosave.
  - `singleScenario(inputs)` has no source for `meta`.
- **Recommendation:**
  - Make line 3655 match the contract.
  - Add `toPlanFile(state, { appVersion, disclaimer, now }): PlanFile` to `scenarios.ts`.
  - Write `exportPlan(file, { appVersion, disclaimer, now })`, which sets `savedAt`, `disclaimer` and `lastExportedAt` to now.
  - Let `singleScenario` take an optional `meta`.

#### 5. The Safari reminder can't work after a reload
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
- **Affected lines:** 3655, 3656, 3665, 3672, 3690
- **Description:**
  - `changedSinceExport` is not in `meta`, autosave doesn't fire on it, and its start-up value isn't stated. SC15 is meant for a user returning after days away, and a reload clears the flag, so the reminder would never show.
  - The two lists of actions that set the flag disagree. The `store.ts` row at 3656 lists change, rename, new and delete. The test at 3672 lists rename, switch and delete.
  - `loadPlan(PlanFile)` serves start-up, Import and the other tab's "Reload", but no rule says which of them keeps `meta.lastExportedAt`.
  - "The save notice" has no host. `SaveNotices` (`App.tsx:223-252`) renders only for `'failed'` or another tab's save, and `NotKeptNote` only for `'not_kept'`.
- **Recommendation:**
  - Choose one fix for the reload:
    - (a) save `changedSinceExport` in `meta`, which changes the contract and needs the author's agreement;
    - (b) derive it at start-up, for example "true when `savedAt` is later than `lastExportedAt` or there is no `lastExportedAt`".
  - Settle the action list once and use it in both rows.
  - Give `loadPlan` a `{ keepExportDate }` option.
  - Name the component that shows the reminder and where it renders.
  - Add a `safariReminder.test.tsx` case for start-up after a reload.

#### 6. The Safari reminder text contradicts SC15 (author, 2026-12-15)
- **Reviewer lens:** `egm-style`, `egm-implementation-readiness`
- **Affected lines:** 3690, against 518
- **Description:** the texts differ.
  - SC15 fixes the text as "Safari may delete this plan if the site isn't visited for 7 days. Export a copy."
  - Line 3690 says "Safari can delete saved data after 7 days without a visit. Export a copy."
  - The rule at 3612 that the SC entry wins covers earlier file entries, not decisions.
- **Recommendation:** use the SC15 text word for word. If the wording is meant to change, record the change against SC15 with the author's agreement.

#### 7. `planSchema.ts` and `scenarios.ts` now import each other
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`
- **Affected lines:** 3655, 3663
- **Description:**
  - `planFileSchema` in `planSchema.ts` needs `validName`, `sharedOf` and `MAX_SCENARIOS` from `scenarios.ts`.
  - `fillLifeExpectancy`, which moves to `scenarios.ts`, needs `BIRTH_YEAR_MIN` and `latestBirthYear` from `planSchema.ts`.
  - A module-level `.max(MAX_SCENARIOS)` can then fail at load, depending on which file loads first. This brings back the problem M11 was meant to remove.
- **Recommendation:** move `planFileSchema` into a new `src/state/persistence/planFileSchema.ts` that imports both files, and list it in Commit 3.

#### 8. The differences list can't pass its own test, and its types are incomplete
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
- **Affected lines:** 3645, 3655, 3688, 3694-3696, 3703; design part 6 at 1090-1095
- **Description:**
  - **The walk test can't pass.** It requires every `planSchema` leaf to be shared, in `NOT_COMPARED`, or explicitly labelled. `NOT_COMPARED` is closed at three entries. Many leaves are none of these:
    - `schemaVersion`;
    - the `id`, `type`, `owner` and `kind` fields;
    - `dcPension`;
    - `survivorIncome.*`;
    - `laterOverrideToday`;
    - mortgage `renewals`.

    The Commit 4 `labels.ts` row adds only `tabFor`. `fieldLabel` returns a plain string, so the test can't tell a real label from the fallback.
  - **The kinds don't cover every field.** There is no kind for true/false fields, ages, counts or lists. "percent (stored as a fraction)" mis-formats fields stored as 0-100 (`survivorPct`, `keepPct`, the mix shares). `formatDifference` describes only four of the six kinds.
  - **The return type is incomplete.** `{ tab, label, values }[]` has no `path` or `kind`, but `formatDifference` needs both. `cfg` has no stated use. Part 6 still says `values: Record<scenarioId, string>`.
  - **Other gaps:**
    - no file holds the table that maps a path to its `kind`;
    - line 3696's option lists say "for example", so they aren't a closed list;
    - the `PRESETS` reference has no use, since `presetId` is in `NOT_COMPARED`;
    - the plan doesn't say which scenario's asset name the label uses.
- **Recommendation:**
  - Return `{ tab, label, path, kind, values: Record<id, unknown> }[]`.
  - Add the kinds `fraction`/`percent`, `boolean`, `age`, `count` and `list`. Name the file that holds the path-to-kind table.
  - Add `schemaVersion` and the identity fields to `NOT_COMPARED`, or have the walk skip them by rule.
  - In a Commit 4 `labels.ts` row, list the labels to add and export `hasLabel(path)`.
  - List the option lists exactly.
  - Drop or justify `cfg`, and update part 6 to match.

#### 9. The Compare scenarios placement can't be built as written
- **Reviewer lens:** `egm-codebase-details`
- **Affected lines:** 3697; design 1102
- **Description:** line 3697 places the section "outside `ResultsBody` and outside `UpdatingState`'s fade: after the goals". But in `ResultsTab.tsx:384-397`, `Goals`, `Adjusters` and everything after them are children of one `UpdatingState` inside `ResultsBody`. Nothing can sit between Goals and Try a change while staying outside both. (Checked against the code.)
- **Recommendation:** choose one and say it.
  - (a) Split `ResultsBody` into two `UpdatingState` wrappers, one for the banner and Goals and one for the rest, and render `CompareScenarios` between them.
  - (b) Render it after `ResultsBody`, and update part 7's position to match.

#### 10. How a new scenario gets its name is not decided
- **Reviewer lens:** `egm-implementation-readiness`
- **Affected lines:** 3692, 3705; design 1065, 1101
- **Description:** `newScenario(name)` takes a name, but neither the dialog row nor part 7 says where the name comes from: a prompt before creating, or a default name followed by an inline rename. The e2e step "create 'Sell the cottage'" depends on the answer.
- **Recommendation:** state the flow and any default name in the `ManageScenarios.tsx` row, and add a test.

#### 11. The timing check leaves out the case Performance says matters most
- **Reviewer lens:** `egm-implementation-readiness`
- **Affected lines:** 3718; Performance at 1659
- **Description:** Performance says the timing table covers 3 scenarios, a Settings edit, and an edit made while the second Worker is mid-run. It adds that the mid-run case matters most on few cores. The check at 3718 covers only the Settings change.
- **Recommendation:** add the mid-run edit case, with the same 1 s / 2 s / 3 s targets for the open scenario.

#### 12. Failure and recovery messages have no carrier, and one object has two names
- **Reviewer lens:** `egm-codebase-details`, `egm-style`, `egm-implementation-readiness`
- **Affected lines:** 3656, 3663, 3665, 3666, 3690; design 1042
- **Description:**
  - **Name.** `storage.ts` returns `recovered`, while the store holds `backupOffer`. No `StoreOptions` field carries it from `main.tsx`.
  - **Recovery notice.** Neither form of the notice uses `message`. "Couldn't be fully read" is wrong when nothing was read, and part 1 asks the app to "say why".
  - **Save failure.** "This plan couldn't be saved: <message>" has no store field for the message, because `setSaveProblem` takes only the enum. Nothing says that `SaveProblem` gains `'invalid'` or when it clears.
  - **Export warning.** The warning has no source for its message: `exportPlan` returns only `{ name, text }`.
- **Recommendation:**
  - Use the name `recovered` throughout and add `StoreOptions.recovered?`.
  - Give the notice two forms: "kept some" (listing what was left out) and "kept none: <message>". State what `message` holds in each case.
  - Make `saveProblem` `{ kind, message? }`, with `'invalid'` clearing on the next autosave that passes.
  - Have `exportPlan` return `problem?: string`.

#### 13. `readSaved` and `recoverPlan` lack the inputs they need
- **Reviewer lens:** `egm-implementation-readiness`, `egm-codebase-details`
- **Affected lines:** 3665
- **Description:**
  - `readSaved(storage)` must convert a v1 save and write v2, which needs `appVersion` and `now` for `meta`.
  - The location and signature of `recoverPlan` are not stated.
  - Nothing says what happens when a second unreadable save meets a backup that is "never overwritten".
- **Recommendation:**
  - Write `readSaved(storage, { appVersion, now })`.
  - Write `recoverPlan(data: unknown): { file?: PlanFile; leftOut: string[] }` in `storage.ts`.
  - State the rule for the second bad save.

#### 14. A refused household switch across scenarios yields broken links
- **Reviewer lens:** `egm-codebase-details`
- **Affected lines:** 3656; code at `HouseholdTab.tsx:315-320`, `store.ts:44-49`
- **Description:** `HouseholdBlock` is `{ path, label }`. The list is keyed on `b.path`, and each link opens `tabFor(b.path)`. Blocking items found in other scenarios give duplicate keys, and their links point at the open scenario's item or at nothing.
- **Recommendation:**
  - Add `scenarioId?` to `HouseholdBlock`.
  - Say whether a link to another scenario's item opens that scenario first, or shows no link.
  - Key the list on `scenarioId + path`.

#### 15. The two longest table cells hide the details the findings above trip on
- **Reviewer lens:** `egm-style`
- **Affected lines:** 3656 (`store.ts`, about 400 words), 3690 (`App.tsx`, about 300 words)
- **Description:** each cell packs several separate topics. The `store.ts` cell covers state, revisions, export tracking, the backup offer, actions and clients. The `App.tsx` cell holds the header, the confirmations, four notices and the Safari rule. Majors 2, 5, 6 and 12 come from sentences buried in these cells.
- **Recommendation:** keep a one-line summary in each table row and move the detail into labelled bullets under the table, as done for `syncShared` at 3680. Give each user-facing string its own bullet so it can be checked against the decisions.

### Nits

1. **`SHARED_PATHS` notation (3655, 3698).** It is written `spouses[i].name`, but `Field` and `syncShared` use dotted paths (`spouses.0.name`). Add `isSharedPath(path)` to `scenarios.ts` for all three users. *(readiness, codebase)*
2. **Confirmation wording (3690).** Say whether "This replaces all N scenarios in this plan." replaces or follows the current Import, Sample and New text (`App.tsx:316-317`). Say the same for the two-tab sentence and `App.tsx:237`. *(style, readiness)*
3. **Delete confirmation (3692).** Give the text required by part 7 (1101), for example "Delete '<name>'? This can't be undone." *(style)*
4. **Unhomed messages (3690).** The Export warning has no display area in `ExportButton`, and the "Export the copy" download has no file name. *(readiness, codebase)*
5. **DB pension labels (3645).** Two pensions with the same owner get the same label. Number them as accounts are numbered (`labels.ts:151`), and list the field labels. *(readiness, codebase)*
6. **Starting counters (3656).** State the initial `revision` (0) and `changedAt[id]` (0), so that the first `client.run(..., 0)` still matches. *(readiness)*
7. **Stray mentions.** Add these files to the plan:
   - `tests/property/helpers/randomPlan.ts:1` ("scenario pressure tests"), in Commit 1;
   - `src/ui/README.md:86` (`tabFor`) and `src/state/README.md` (the new files and the `src/ui/scenarios/` folder), in Commit 4.

   *(readiness, codebase)*
8. **`TabId` import (3684, 3688).** Say that `labels.ts` imports the type `TabId` from `store.ts`. Since `store.ts` doesn't import `labels.ts`, there is no cycle. *(readiness)*
9. **`keepRetirementAge` and `fillLifeExpectancy` (3655).** `keepRetirementAge` is extracted from inline code in `setInput` (`store.ts:279-289`); it is not an existing closure being moved. `fillLifeExpectancy` changes signature from `(inputs, path)`, so `setInput` must map the path to a spouse index. *(codebase)*
10. **Dialog focus (3692).** `FullScreenEditor` (`phone.tsx:55-84`) does not return focus on close, and it pushes a history entry. Say which of its behaviours the dialog copies, and that returning focus is new. *(codebase)*
11. **Phone ellipsis CSS (3701).** The rule already exists at `styles.css:2180-2186`, and its `flex: 1` would push the scenario button to the right edge. Change that rule rather than adding a second one. *(codebase)*
12. **`useEmptyPlan` (3690).** It also decides whether the welcome screen shows (`App.tsx:506, 529`), so basing "empty" on every scenario changes that too. Say whether the scenario name shows in the header on Settings, where `HouseholdNames` is hidden. *(codebase)*
13. **Status markers (3706-3707).** Quote the exact text and give each replacement:
    - design lines 4, 27 and 1008;
    - brief lines 74 and 306.

    Drop the Commit 1 note from 3706, since line 3632 already covers it. *(codebase, style)*
14. **Test changes not named (3648-3649, 3671, 3676).**
    - `couplePlan.ts:103` has `dbPensions: []`, so its row changes nothing.
    - `symmetry.test.ts` has no `dbPensions.0` path.
    - Missing from the plan:
      - `persistence.test.ts:205` (exact `toEqual`, which breaks once ids are added);
      - `persistence.test.ts:249-256` (refuses version 2; use version 3 instead);
      - `sessionActions.test.ts:287` (the old `exportPlan` signature).

    *(codebase)*
15. **`Adjusters` prop (3697).** Write `<Adjusters key={openScenarioId} result={result} />`; the required `result` prop is missing. *(codebase)*
16. **"Listed in case" row (3627).** It contradicts the rule at 3611 that the list holds every file this stage changes, and none of the three files mentions "scenario". Drop the row. *(style)*
17. **Commit 1 test file (3631).** Name the file that holds the new "never shows 'scenario'" test. *(style)*
18. **Queue signature (3657).** The signature is split across several code spans with prose between them. Use one fenced block with comments. *(style)*
19. **Recovery name rules (3665).** Write: "leading and trailing spaces removed, then cut to 40 characters; an empty name becomes 'Scenario <position>'; a duplicate gets ' (2)', cut first so the result stays within 40 characters." *(style)*
20. **"Whether SC-J stands" (3719).** Write "whether the rejection of SC-J (one shared Worker) stands". *(style)*
