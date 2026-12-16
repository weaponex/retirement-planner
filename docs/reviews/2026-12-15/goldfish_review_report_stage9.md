# Stage 9 resolution (implementation readiness, round 1)

**Source:** [implementation_readiness_report.md](implementation_readiness_report.md)
**Target:** `docs/designs/retirement-planner.md`, Detailed Implementation Plan (Stage SC rows and the file entries they replace).

I checked each finding against the code before classifying it. Checked directly:

* `App.tsx` calls `loadPlan` at lines 112, 161 and 274, reads `r.inputs` at 301-302, and calls `exportPlan(store.getState().inputs, ...)` at 392 (B1).
* `client.ts` drops replies by `revision` alone; `EngineClient` has only `run` and `dispose` (M1).
* `inputsRevision` appears 13 times in `src` (M2).
* Autosave fires only when `inputs` changes (`storage.ts:94-95`) (M8).
* `Adjusters.tsx:176` keeps `pending` in `useState` (M10).
* `planSchema.ts` defines `dbPension` as strict; `readiness.ts:228` maps only `accounts` and `ownedAssets` to ids (M12).
* `tabFor` is imported from `ResultsTab` by `MissingSections.tsx`, `WarningsList.tsx` and `HouseholdTab.tsx` (M14).
* `phone.tsx` has no header (M15).
* `tests/property/scenarios.test.ts` exists (M16).

No finding is contested. One needs the author's decision (M6, marked below).

## Blocker

| Id | Classification | Fix |
| --- | --- | --- |
| B1 | PROPOSE FIX | `loadPlan` and `StoreOptions.initial` accept `PlanDraft \| PlanFile`; a lone draft is wrapped by `singleScenario`, so callers passing a draft keep working. Commit 3 adds rows for `App.tsx` (Export passes the `PlanFile`, Import passes `r.file`), `sessionActions.test.ts`, `session.spec.ts` and `sample.spec.ts` (key `rp.plan.v2`, export read as `scenarios[0].inputs`). Verification: the fixture tests pass unchanged after each commit; every other existing test passes with only the changes listed in Commits 1 to 4. "Commit 3 replaces files 43 and 45" becomes "Commits 3 and 4 replace them". |

## Majors

| Id | Classification | Fix |
| --- | --- | --- |
| M1 | PROPOSE FIX | `client.ts` row rewritten: `run(inputs, revision, scenarioId, opts?: { tips?: boolean })`; replies dropped unless `{ revision, scenarioId }` matches `latest`; every callback gets `scenarioId` last; Worker `onerror` reports `latest.scenarioId`; new `stop()`. With `tips: false`, `busy` clears on `stressTests` or `error`. `worker.test.ts` case for a reply with the right revision and another scenario id. |
| M2 | PROPOSE FIX | `PlanState.revision` (plan-wide) and `changedAt: Record<id, number>` (not saved). `inputsRevision` is kept and always equals `changedAt[openScenarioId]`, so `statusOf`, `useStatus` and existing tests are unchanged. A reply counts only when its revision equals its scenario's `changedAt`. |
| M3 | PROPOSE FIX | `createOthersQueue()` returns `{ edited, openGate, markStale, remove, running, next, done }` with the signatures in the report. The store sends the next scenario only after `done` (on `stressTests` or `error`). On load, open, delete and a stale-making shared edit it calls client #2's `stop()` and `queue.remove(id)`. Replaces N6. |
| M4 | PROPOSE FIX | Client #2 is connected the first time the plan holds 2 or more scenarios and disposed when it goes back to 1. With one scenario `connect` is called once, as today. New `scenarioStore.test.ts` case. |
| M5 | PROPOSE FIX | Commit 3 uses the contract's names: `ScenarioEntry { id, name, inputs }`, `PlanFile { schemaVersion: 2, scenarios, openScenarioId, meta }`. |
| M6 | **DECISION** | Per-caller failure handling is written out (load and import refuse with the message; start-up backs up first; autosave skips the write and sets a save problem with its own text; Export downloads with a warning). `readSaved` returns `{ file?, backedUp? }`; the store gets `backupOffer`. **Open: when `rp.plan.v2` is unreadable, does the app start empty or open the older `rp.plan.v1`?** |
| M7 | PROPOSE FIX | Store gains `lastExportedAt` and `changedSinceExport`, saved in `meta`; `markExported(now)`; change, rename, new and delete set `changedSinceExport`; import and v1 conversion start with no export date. `App.tsx` Export calls `markExported`; Safari is detected from `navigator.userAgent` with an injectable test. |
| M8 | PROPOSE FIX | Autosave fires on a change to `inputs`, `scenarios`, `openScenarioId` or `lastExportedAt`. `readSaved` converts v1 and writes v2 at once; it never writes or removes v1. |
| M9 | PROPOSE FIX | After `openScenario`, the next `onResult` for that revision keeps the stress tests, sets no `previousResult` and computes no summary. Store test added. |
| M10 | PROPOSE FIX | `ResultsTab.tsx` renders `<Adjusters key={openScenarioId} />`, so switching scenarios drops unapplied slider moves. The test moves to `ui.test.tsx`. |
| M11 | PROPOSE FIX | `keepRetirementAge` and `fillLifeExpectancy` become exported pure functions in `src/state/scenarios.ts`. `draftShape` (renamed `draftSchema`) and the pre-release check move to `planSchema.ts`; `exportImport.ts` imports them. `setHousehold` checks every scenario, edits only the open draft, and `syncShared` carries it. |
| M12 | PROPOSE FIX | The strict `dbPension` accepts `id: z.string().optional()`. New Commit 2 row: `readiness.ts` `inputPath` maps `dbPensions` to ids. |
| M13 | PROPOSE FIX | New row `src/state/samplePlan.ts` (pension id `db-0-1`). `withDbPensionIds` also runs on the store's initial state and in `loadPlan`; tests that use `dbPensions.0` are updated in Commit 2. |
| M14 | PROPOSE FIX | `tabFor` moves once to `src/state/labels.ts`; `MissingSections.tsx`, `WarningsList.tsx` and `HouseholdTab.tsx` import it from there. Replaces N9. |
| M15 | PROPOSE FIX | `phone.tsx` row removed. The header change goes in `App.tsx` and `styles.css` (`.household-names` shortens with an ellipsis; the scenario button doesn't shrink). The "·" shows only when names render. `.household-names` text stays "Alex and Sam". |
| M16 | PROPOSE FIX | Commit 1 moves the whole `src/engine/scenarios/` folder (with its README) to `src/engine/stressTests/`; adds the four READMEs and the comments in `keys.ts` and `styles.css`; drops files with nothing to rename; renames `tests/property/scenarios.test.ts` to `randomHouseholds.test.ts`. `src/worker/README.md` is also in Commit 3. |
| M17 | PROPOSE FIX | `NOT_COMPARED` listed exactly. New `src/state/differenceFormats.ts` (money, percent, fraction, year-as-age, choice). `labels.ts` gains DB pension labels that work with ids. Two tests added: every schema leaf is shared, not compared, or explicitly labelled; the three users read one `SHARED_PATHS`. |
| M18 | PROPOSE FIX | Compare scenarios renders outside `ResultsBody`: below the goals when results exist, and below the missing list or error otherwise, so it shows whatever the open scenario's state. It doesn't fade with `UpdatingState`. |
| M19 | PROPOSE FIX | Line split into three checks: screens at desktop and 393 px with a screenshot; timing against the existing 1 s / 2 s / 3 s targets for the open scenario with 3 scenarios, the comparison's fill time recorded; the second Worker's memory on a real iPhone 14 Pro recorded for the author to judge SC-J before the tag. |

## Nits

All 20 are fixed as the report proposes. N6 is covered by M3 and N9 by M14. N13 names the exact status lines. N18 adds `stage-sc` to the AGENTS.md row and the fixture-diff review to Verification. N20 bases "empty" on every scenario.

# Round 2 resolution

**Source:** [implementation_readiness_report_r2.md](implementation_readiness_report_r2.md). This was Stage 9's one re-audit; the author chose to fix its findings and conclude without a further round (2026-12-16).

All 15 new Majors and 20 Nits are fixed; none is contested. The Stage SC file list was restructured (Major 15): each table row is one line, and the detail for `scenarios.ts`, `planFileSchema.ts`, `store.ts`, `othersQueue.ts`, `storage.ts`, `App.tsx` and `ManageScenarios.tsx` sits in labelled bullets under its table.

| Id | Fix |
| --- | --- |
| 1 | Commit 3 lists every test fake (`stop() {}`, `scenarioId` passed through, `'s1'` in direct calls), `worker.test.ts` and `renderApp`'s `tips: false` behaviour. |
| 2 | Staleness is worked out from the state passed to `next`, so `markStale` is gone. The store's call sites for `edited`, `openGate`, `done`, `running` and `remove` are listed. `missing` is returned once per `changedAt`. |
| 3 | `openScenario`'s swap is written out step by step. Client #1's replies apply only to the open scenario, and `openScenario` stops client #1 first. |
| 4 | `meta` matches the contract (with `disclaimer`). `toPlanFile` builds the file; `exportPlan(file, { appVersion, disclaimer, now })` returns `problem?`. |
| 5 | `changedSinceExport` is worked out at start-up from `savedAt` and `lastExportedAt` (no contract change). One action list sets it. `loadPlan` gains `keepExportDate`. `SaveNotices` shows the reminder. |
| 6 | The reminder uses SC15's text word for word. A rule now says decisions' quoted text is never overridden by the file list. |
| 7 | `planFileSchema` moves to a new `planFileSchema.ts`; `scenarios.ts` and `planSchema.ts` no longer import each other. |
| 8 | `scenarioDifferences` returns raw values with `path` and `kind` and takes no `cfg`. New `differenceKinds.ts` covers every kind; `hasLabel` makes the walk test meaningful; choice names live in one `CHOICE_NAMES` table the tabs build from (option lines listed). Part 6 updated. |
| 9 | `ResultsBody` is split into two `UpdatingState` wrappers, with Compare scenarios between them. |
| 10 | `newScenario()` names the copy "Scenario <n>" and the dialog starts renaming it. Parts 3 and 7 updated. |
| 11 | The timing check adds the mid-run edit case. |
| 12 | One name, `recovered`, carried by `StoreOptions.recovered`. Two notice forms with exact text. `saveProblem` becomes `{ kind, message? }`; `'invalid'` clears on the next passing autosave. |
| 13 | `readSaved(storage, { appVersion, now })`; `recoverPlan` signature and home given; a second bad save goes to `rp.plan.v2.backup.2`, a third isn't copied. |
| 14 | `HouseholdBlock` gains `scenarioId`; other scenarios' blocks are named and their links open that scenario; keys combine id and path. |
| Nits | All 20 applied as the report suggests, including dotted `SHARED_PATHS` with `isSharedPath`, the Delete text, the backup file name, numbered pension labels, starting counters of 0, the stray mentions, the existing `.household-names` rule changed rather than duplicated, and the exact status-line replacements. |

The review concludes here.
