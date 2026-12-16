# Brainstorm: several scenarios in one plan

Date: 2026-12-15. Mode: BRAINSTORM. This file holds findings only. The author folds the decisions into `concepts_brief.md` and `docs/designs/retirement-planner.md`. No other file was changed.

## Reviewer status

| Lens | Status |
| --- | --- |
| egm-design | completed |
| egm-codebase-details | completed |
| egm-zoom-out | completed |
| egm-comprehension | completed |
| egm-implementation-readiness | completed |
| egm-structural | completed |
| egm-inventive-catalyst | completed |

Note: the codebase-details persona's brainstorm mode is about observability. As the task asked, it was pointed at codebase grounding instead.

## Overview

The concept is sound and close to the smallest thing that answers "sell the cottage or keep it". The plan would hold up to 3 full copies, one of them current, with a comparison on Results. No lens found it unworkable. Every lens agreed on four things that must be decided before drafting:

1. The word "scenario" is already in use.
2. The shared fields go well beyond names, sex and birth dates.
3. List items have no stable identity, so neither "differs" nor "copy" can be defined yet.
4. "Recent edits" has no data behind it.

Most of the other open questions follow from these four. Two lenses (zoom-out, design) recommend shipping without "Copy to other scenarios" in the first release.

In this file "scenario" means the new feature, as in the hypothesis. See B1 for why the name should change.

## Analysis

### Blocking problems

**B1. "Scenario" already means the stress-test runs.** (All 7 lenses.)
- Code: `PlanState.scenarios` and `onScenarios` (`src/state/store.ts:61-62, 528-529`), `ScenarioId` and `ScenarioOutcome` (`src/engine/types.ts:854-866`), `src/engine/worker/protocol.ts:18`, `ScenarioChart`, `useScenarioNames`. "variant" is taken too (`variantId`, `src/engine/index.ts:99`).
- Design: WI1-WI11 and "What each scenario changes".
- UI: the What-if table has a "Scenario" column (`src/ui/results/WhatIf.tsx`), on the same Results tab as the proposed comparison.
- A retiree would read "Scenario: Sell cottage" and "Scenario: Stagflation" as the same kind of thing.
- Recommendation: pick a different name for the user and the code, such as "Version" or "Option". Also rename the What-if column to "Stress test".

**B2. The shared fields are more than names, sex and birth dates, and some of them set other fields.** (design, codebase, readiness, structural, inventive.)
- `SpouseInput` (`src/engine/types.ts:94-118`) keeps name, `birthYear`, `birthMonth` and `sexAtBirth` in the same object as per-scenario data: retirement year, life expectancy, CPP/OAS, care and survivor income. The model stores a birth year and month, not a birth date.
- **Household size (one person or a couple) must be shared.** If spouse 2's name is shared, spouse 2 exists in every scenario. `setHousehold` (`store.ts:477-505`) and `householdBlocks` refuse the switch while spouse 2 owns anything, so they would have to check every scenario. `oneOrTwoIssues` (`src/state/persistence/planSchema.ts:350-393`) also assumes one size.
- **`planStartYear` should be shared.** Results in today's dollars from different start years can't be compared.
- **Settings (`ruleOverrides`, `store.ts:307-319`) live inside the plan.** They include inflation, returns and the stress sizes (WI9). If they are copied per scenario, Goal 3 measures each scenario against a different test. Settings is not a tab, so it gets no copy button.
- **Shared edits have side effects in each scenario.** Changing `birthYear` moves `retirementYear`, which is stored as a calendar year (`store.ts:279-289`). Setting `birthYear` or sex fills `lifeExpectancyTarget` (`store.ts:161, 170-189`). A shared edit must run this logic in every scenario. The author must decide whether each scenario keeps its retirement age or its retirement year.
- **Mixed tab.** The Household tab would hold shared and per-scenario fields side by side. Shared fields need a visible "Same in all versions" note. Without it, "editing works exactly as today" breaks the "always fully aware" rule.

**B3. List items can't be matched across scenarios.** (design, codebase, readiness, structural, inventive, comprehension.)
- Account ids such as `rrsp-0-1` take the lowest free number (`nextAccountId`, `store.ts:258-263`).
- Asset ids are kind plus the highest number plus 1 (`store.ts:451-456`).
- In both cases, deleting an item and adding another can reuse the old id. Two unrelated items would then look like "the same item, changed".
- DB pensions have no id. They are addressed by position (`removeDbPension(index)`, `store.ts:443-446`; `src/state/labels.ts:160-161`), so deleting one shifts every pension after it.
- Recommendation:
  - Give every account, asset and DB pension an id when it is created. Never reuse an id, and keep it when a scenario is duplicated or imported.
  - Match items by id only.
  - Show an item that exists in one scenario as "only in Keep cottage".
  - Copy such an item as a whole item, never field by field.
  - Never delete an item in a target without naming it.
- This settles open point 3. It is a prerequisite, not an open question.

**B4. "Differs" has no definition.** (readiness, design, structural.)
- **Level of comparison.** Leaf path or whole item? Many fields are nested: mortgage renewals, `positions`, `mix`, `categories`, `groupsMonthlyToday`, `laterOverrideToday`.
- **Empty values.** Do `undefined`, `null` and `0` count as different?
- **Fields that must move together:**
  - `investing.mix` goes with `mixId`.
  - `mixFromAccount` points at an account id (AR2-S1).
  - Group amounts clear their categories.
  - `spending.mode` decides which amounts are in use.
  - `assetCostsExcluded` goes with the assets.
  - `sale.atFirstDeath` exists only for a couple.
- **Page for each field.** No map from field path to tab exists; `TabId` is only a union (`store.ts:37-38`). DB pensions and `withdrawal.*` need a stated home.
- **Labels.**
  - `fieldLabel` shows raw keys for DB pension fields.
  - Every rule override comes out as "A rule value in Settings".
  - It labels from one draft, but an asset's name can differ between scenarios.

**B5. "Recent edits" has nothing behind it.** (all lenses that read the store.)
- `PlanState.edits` is cleared on every result, about 500 ms after typing stops (`store.ts:521`).
- It also logs coarsely:
  - Adding or removing an item logs only `accounts`, `ownedAssets` and so on.
  - `scaleSpending` logs `spending.monthlyTotalToday` even in category mode (`store.ts:403-410`).
  - Mix syncing rewrites other accounts under one path (`store.ts:224-229`).
- The pre-ticks would point at the wrong fields.
- Worse, nothing would stop the scenario's defining difference (sell vs keep) from being pre-ticked and copied over the other scenario.
- A separate record of edits per scenario is needed, with a defined lifetime. See open question 6.

### Major problems

**M1. The data shape, migration and storage key are undecided.** (readiness, codebase, structural, design.)
- Today one `PlanDraft` is saved under `rp.plan.v1` (`src/state/persistence/storage.ts:11, 27-33`). The schema accepts only `schemaVersion: z.literal(1)` (`exportImport.ts:12, 72`; `planSchema.ts:425`).
- A7 refuses old files (`exportImport.ts:133-149`). `concepts_brief.md:127, 422` promise version numbers and upgrade steps. The lenses disagree on whether A7 still lets the schema change in place.
- Testers, including the author's own file in `private/`, hold single-plan files. Most lenses recommend wrapping a version-1 file as one scenario named after the plan. It costs little.
- Decide the following:
  - **Envelope.** For example `{ shared, versions: [{ id, name, inputs }], currentId }`, or full copies with the shared fields written through to each.
  - **Storage key.** Whether it changes, and what an older build does with the new one. Leaving `rp.plan.v1` untouched protects a rollback.
  - **Saved state.** Whether the current id and the edit records are saved.
  - **Cap of 3.** Enforce it in the UI, the schema and import.

**M2. Two shapes for shared data.** (zoom-out and structural vs design and inventive.)
- One side: keep every scenario a complete `PlanInputs`, so the engine, Worker, `readyToRun` and the reference tests stay unaware of scenarios, and have the store write shared paths through to every copy.
- Other side: move the shared fields into one household record so they can't drift apart.
- Both sides agree the engine must not learn about scenarios. Pick one shape.

**M3. Copying one page at a time can break the target.** (design, structural, codebase.)
- A target can go over a cap:
  - assets: the schema says 5 (`planSchema.ts:13-14`), design A3 says 6. Check which is right.
  - accounts: 8 per spouse.
  - DB pensions: 2 per spouse.
  - homes: one in any year.
- Fields can point at items the target lacks: `mixFromAccount` names an account, and a HELOC needs its asset.
- Copying the retirement age can make "living costs while working" required in the target.
- Recommendation:
  - Copy whole units (one account, one asset, the spending section in its current mode) through the store's own actions.
  - Run `validate` and the readiness check on each target.
  - Before the user confirms, list any target that would be left incomplete. Refuse a copy that would leave a broken reference, and say why.

**M4. Running the other scenarios for the comparison.** (design, codebase, readiness, inventive, zoom-out, structural.)
- **Where it breaks.** `EngineClient` keeps one `latest` revision and terminates a busy Worker on each new run (`src/engine/client.ts:41, 67-75`). Comparison runs sent through it would be killed over and over while the user types.
- **What it costs.** It's cheaper than feared:
  - One `runScenarios` call (`scenarios.ts:146-179`) returns the plan outcome (covered, `legacyToday`) plus the 3 stress tests. That is all three goals, with no tip runs.
  - About 40-80 ms per scenario.
- **Needed:**
  - a second Worker, or a queue that runs after the current scenario settles;
  - results cached per scenario, keyed by an inputs hash;
  - a stated rule for the 1-second target;
  - a timing test with 3 scenarios.
- Other scenarios change only on a copy, a shared-field edit or a Settings change.
- **Switching.** Through `loadPlan` (`store.ts:334-344`) a switch clears the result and chart scales, so the screen shows "Updating" for up to 2 s. A cached result could show at once.

**M5. Two browser tabs get worse, not better.** (all except inventive, which agrees.)
- The app already listens for the `storage` event and offers "Reload it, or keep this version" (`storage.ts:99-103`; `store.ts:323-333`; design line 1439). The hypothesis overstates today's risk.
- With scenarios under one key, "keep" overwrites all three. Tab 1 editing A and tab 2 editing B loses a whole scenario.
- Record this as a Known gap and a Risk. The message must name the scenario that changed. Do not claim the feature fixes two tabs.

**M6. Losing track of which scenario is being edited.** (comprehension.)
- Live recalculation means every keystroke changes the open scenario.
- On a phone, the one-line header (PH1) already holds the app name, plan name and menu.
- Requirements:
  - The scenario name sits on its own line, in a colour per scenario, and stays visible while scrolling, on every tab and on Results.
  - A switch shows "Now editing: Sell cottage".
  - Settings and the welcome screen say whether they apply to all scenarios.

**M7. Full copies hide fixes.** (comprehension, inventive.)
- Fixing a typo in one scenario leaves the others wrong.
- The comparison then shows a "difference" that is really a mistake.
- A copy button only helps if the user remembers to press it.
- The fix is a quiet prompt after the edit ("Differs in 2 other versions. Copy?"), or push by default (alternative 3).

**M8. What the comparison must show.** (comprehension, design, readiness.)
- **Layout.** One row per goal and one column per scenario, with the open one first and labelled. On a phone, stack one card per scenario.
- **Plain words, not only colour:**
  - Spending: "Spending covered: yes" or "short from 2041".
  - Legacy: in today's dollars, with the unit stated and the gap from the open scenario.
  - Stress tests: "2 of 3 passed", naming the one that failed.
- **States.** An incomplete scenario shows "incomplete" (`statusOf`). Stale figures are dimmed with "Updating...".
- **Inputs that differ.** Group the list by tab, folded closed, with a count ("7 inputs differ"). Spending categories alone add about 30 fields. Show each scenario's value side by side.
- **Sliders.** Above the Results sliders, say "Adjusting: Sell cottage".

**M9. Statements in the brief and design that become false.** (structural.)
- **Design Overview.**
  - "All over one shared plan" and "one source of truth" (line 18).
  - "The household's names" in the header (line 22; PH1, line 1578).
- **Persistence section (line 1438) and files 42 and 43:**
  - the `rp.plan.v1` key;
  - the `{schemaVersion:1, inputs, meta}` envelope;
  - a store holding one `inputs`;
  - `loadPlan(inputs)`.
- **One plan per file:** the export name `retirement-plan-<names>-...` (line 1441), CUJ 5 and `resume.spec.ts`.
- **Two tabs:** line 1439 and the Risks row (line 2061).
- **Results:** the section from line 1649 needs the comparison. "Start a new plan", "Load sample" and "Import" must say whether they replace all scenarios.
- **Already stale, fix in the same edit:**
  - The brief's "Amended" line stops at 2026-12-05.
  - The brief's Goals still list "A range of outcomes", removed on 2026-12-14.
  - The design's "Last revised" says 2026-11-26.
  - The comment "five stress scenarios" at `src/engine/index.ts:117`.

**M10. Every future field needs three answers.** (structural.)
- For each new field, someone must decide whether it is shared or per scenario, which page's copy list holds it, and how it is labelled in the differences.
- Make the difference and copy logic generic: driven by field paths, `labels.ts` and stable ids.
- Add "shared or per scenario?" to the checklist for new fields.
- Add a test that `fieldLabel` covers every leaf path.

### Minor problems

- **Words.**
  - "Load" sounds like it replaces the plan, as "Load sample plan" does. Use "Switch to" and say that nothing is lost.
  - "Recent" means nothing to a user. Say "changed since you opened this version".
- **Manage scenarios.**
  - Most visits are a switch, so make the scenario name itself the tap target for a switcher, with create and delete inside it.
  - "Create" copies the open scenario and asks for a name. It never starts an empty plan.
  - At least one scenario always exists. Deleting the open one switches to another.
  - Names must be unique.
  - At 3 scenarios, explain why "create" is disabled.
- **Copy dialog.**
  - Show old value -> new value for each target before writing.
  - Use the labels shown on the tab.
  - Say that copying can't be undone. The app has no undo today.
- **Switching.**
  - Throw away unapplied Results slider moves (RA9), or ask first.
  - Decide whether the dollars choice (RA11) and the open chart tab carry over.
  - The change summary never compares two scenarios.
- **Warnings and tips** stay with the current scenario only.
- **Reuse.** `changeSummary.ts` compares two Results, not two input sets. Reuse it for the goal comparison, and reuse `getAt`, `setAt` and `deleteAt` (`src/state/draft.ts:28-77`) and `fieldLabel` / `describeEdits` for the input differences. No draft-to-draft diff exists yet.
- **Export.**
  - The file name and the audit workbook should name the scenario or say "all versions".
  - Storage size is fine: 3 copies of a few KB.

## Contradictions and the Ideal Final Result

| Contradiction | Resolution offered |
| --- | --- |
| Independent full copies vs. the user always knowing what differs | Work out "shared" from equality. A field is shared when its value matches in every scenario. One pure function computes this by path and drives the field markers, the copy list and the Results differences. This is the rejected shared base, worked out by the app so the user never manages it. |
| As few inputs as possible vs. explicit control of what spreads | Invert the default. An edit to a field that matched in every scenario applies to all of them, with a notice: "Also changed in B, C - Undo / Keep different here". An edit to a field that already differed stays local. "Keep different" pins it. |
| "Recent edits" vs. no defined lifetime | Save a last-edited time per field per scenario. "Recent" then means "edited here after the target last changed it". The rule is fixed and survives a reload. A simpler choice: "since you opened this version", reset on each switch and never saved. |
| Shared facts vs. full copies | Extract the household record (names, sex, birth year and month, household size, plan start year, and possibly Settings), or write shared paths through to every copy (M2). |
| Comparing on Results vs. the cost of runs | Run the stress tests only, after the current run, cached by an inputs hash. Dim stale figures. |

**Ideal Final Result:** the user never declares what is shared. Every field shows, without being asked, whether it matches every scenario or differs. An edit to a common fact reaches every scenario on its own, unless the user has already made that field different on purpose. There is no base, no override layer and no timer.

## Goals vs Non-Goals (suggested)

**Goals**
- Up to 3 named full copies of one household, with one current and always shown.
- Shared fields: names, sex, birth year and month, household size, plan start year, and (recommended) Settings including the stress sizes.
- Create by copying the open scenario, then switch, rename and delete.
- A Results comparison of the three goals on the same basis, plus a list of the inputs that differ, matched by stable id.
- Export and import carry the whole set. An old single-plan file becomes one scenario.

**Non-Goals**
- A shared base with overrides managed by the user.
- More than 3 scenarios, or different households.
- Merging scenarios.
- Sliders that act on more than the current scenario.
- Comparing warnings or tips.
- Side-by-side charts beyond the goal summary.
- Fixing two tabs open on the same plan.
- Undo of a copy, unless the author chooses to add it.
- Possibly "Copy to other scenarios" in the first release (see alternative 1).

## Alternatives worth weighing

1. **Copy and compare only, with no copy button (zoom-out, design).**
   - Covers creating, switching and deleting, the scenario label, and the Results comparison with its differences list.
   - Removes most of the open questions: recent edits, target choice, and half of the list matching.
   - With 3 scenarios at most, typing a new shared fact (say, a new CPP statement) into each one is cheap.
   - Add the copy button later only if testers ask.
2. **As proposed, on derived equality.**
   - Keeps a copy button on each tab, with pre-ticks from saved edit times.
   - Pro: explicit, closest to the hypothesis.
   - Con: the most clicks, and easy to forget.
3. **Push by default, with pins (inventive).**
   - Pro: fewest inputs, and common facts stay in sync on their own.
   - Con: can surprise the user, so it depends on the notice and undo.
4. **The differences are the interface (design, inventive).**
   - A quiet badge on each field ("B: $1,200, C: same") with "Use this value in..." beside it.
   - Pro: a difference can't be missed.
   - Con: crowded on a phone, so it needs a "show differences only" filter.
5. **Pull instead of push (design).** "Make this tab like Keep cottage". There is no list of targets to tick.
6. **Sort it out later (inventive).**
   - One tray: "3 edits not in B or C", reviewed when the user switches scenario.
   - Pro: one place to look.
   - Con: easy to put off, and the tray grows.

Rejected:
- Extending What-if or the sliders. They can't express "sell the cottage in 2032".
- A frozen snapshot compared with the live plan. It is not smaller, and the frozen side can't be refined.
- Several plans under separate storage keys.

Lens recommendations:
- Zoom-out and design: alternative 1 first.
- Inventive: alternative 3 with alternative 4's badge.
- Every lens: stable ids (B3) and the name change (B1).

## Open questions for the author

1. What do users see instead of "scenario" ("Version", "Option")? Is the What-if column renamed to "Stress test"?
2. Are household size, plan start year and Settings (inflation, returns, stress sizes) shared?
3. When a shared birth year changes, does each scenario keep its retirement age or its retirement calendar year?
4. Are the shared fields stored once, or written through to each copy (M2)?
5. Does "Copy to other scenarios" ship in the first release, or does copy-and-compare ship first?
6. If copying ships, what does "recent edits" mean (since opening this scenario, since the last copy, or by saved edit times)? Is it kept across a reload?
7. When an item exists in only one scenario, does copying add it to the targets? What happens to an item the source has deleted?
8. Is copying refused or flagged when it would break a cap or leave a target incomplete? Is there a confirm step or an undo?
9. Does export carry all scenarios? Does import replace all of them, or can it add one when a slot is free and the household matches? Does an old single-plan file import as one scenario?
10. Should the old `rp.plan.v1` key be left untouched to protect a rollback?
11. Do the other scenarios run only the stress tests, with no tips? What does the comparison show while they run, and for an incomplete scenario?
12. When a scenario is switched, are unapplied slider moves discarded or confirmed first?
13. Should the comparison also show lifetime tax, the third headline number in the change summary?
14. Where does the scenario name sit on a phone?
