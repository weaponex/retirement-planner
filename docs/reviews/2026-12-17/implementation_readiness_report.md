# Stage 9: Implementation readiness (Stage UX, simpler screens)

*   **Target:** `docs/designs/retirement-planner.md`, lines 2725 to 4216 (the implementation plan), focused on the Stage UX file plan (lines 4084–4200) and the UX row in the stage table (line 2788).
*   **Reviewers:** egm-implementation-readiness, egm-codebase-details, egm-style. All completed.
*   **Count after removing duplicates:** no blockers, 17 major, 22 minor (17 for the presentation track, 5 for the model track). Findings from earlier stages are left out unless a reviewer added new evidence.
*   **Verdict:** the presentation track isn't ready yet: someone building it would still have to make real decisions. The fixes are small and local. Every existing test file the plan names exists.

## Major

1.  **The generated `sampleSnapshot.json` will fail `format:check`.** `.prettierignore` doesn't cover `src/ui/landing/`, and `JSON.stringify` output doesn't match Prettier's layout. Recommendation: add the file to `.prettierignore` or run Prettier on it, and say whether the test compares parsed objects or exact text.
2.  **The snapshot's type, `today` and conversion step are undecided.**
    *   `samplePlan` returns a draft, so `readyToRun` has to come before `runPlan`.
    *   `Result` carries `revision`, `appVersion` and `configStatus`, so the snapshot would change with every version.
    *   `today` has no value, and the charts aren't named.
    *   The `data.ts` helpers need raw rows.
    *   No shared builder is named, and importing the script would write the file.

    Recommendation:
    *   Name the charts and define a `SampleSnapshot` type.
    *   Fix `today` as January 1 of the tax year.
    *   Name the chain `samplePlan → readyToRun → runPlan`.
    *   Export a `buildSampleSnapshot(cfg)` used by both the script and the test, with the argument check `configCompare.ts` uses.
    *   Add `tools/README.md` to the list.
3.  **The UX-0 screen pages don't cover every screen UX-P2 edits.** Estate, the Results body and Settings are missing. Conditional notes are left to judgement, hint by hint. Recommendation: add those pages (or mark the files "no text change"), and add a "shown when" column, written in terms of draft fields, to every keep / move / remove list.
4.  **The `info` prop misses the input wrappers.** The tabs render `CurrencyInput`, `PercentInput`, `AgeInput` and `TextInput`, which pass only `label`, `term`, `hint` and `path`. Recommendation: add them to UX-P2.
5.  **The rename misses text that still says "Withdrawals":**
    *   `HouseholdTab.tsx:283`, `ResultsTab.tsx:271` and `SpendingTab.tsx:670`;
    *   the warning title "Withdrawals force extra income" (`definitions.ts:76`);
    *   comments in `labels.ts`, `styles.css` and `src/ui/README.md`.

    Recommendation: list each with its new text. Derive tab labels from `TABS` instead of keeping three maps by hand.
6.  **The landing page's "empty" and "started" rules break the New flow, and the `renderApp` claim is false.**
    *   `started` is held only in memory, and "empty" checks only balances and birth years. After New, a plan with only names counts as empty, so a reload shows the landing page again, and Sample or Import replace it without asking.
    *   `renderApp`'s flag only suppresses the dialog. The ui tests still click "New" on the welcome screen.
    *   The menu's "Start a new plan" (`NewPlanButton`, with its confirmation) isn't planned.

    Recommendation:
    *   Define "started" (a saved flag, or "not empty" redefined to include names), and name the function.
    *   Say what the menu's New does.
    *   Correct the `renderApp` claim, and add `compareScenarios.test.tsx`.
    *   Give `openApp` a "Sample or New" parameter.
7.  **`Landing.tsx` can't import the plan buttons without an import cycle.** `SampleButton`, `NewPlanButton`, `ReplacesAll`, `ImportButton` and `useEmptyPlan` are private to `App.tsx`. Recommendation: move them to `src/ui/planButtons.tsx`, or pass them in as props.
8.  **The ⋯ menu isn't a menu on desktop.** `PlanMenu` folds only on a phone, so "About this planner" and "Take the tour" would become two more header buttons on desktop, and the tour's menu step would have no target. Recommendation: decide where they go on desktop (a real ⋯ menu at every width, a footer link, or Settings), and list the CSS and `App.tsx` changes.
9.  **The shared-field `aria-describedby` needs a change to `Field`'s contract.** The callers own the `<input>`. Recommendation: either pass a `describedBy` into the render callback and list every caller, or put the hidden text inside the `<label>` and list the affected tests. Add an assertion on the accessible description.
10. **The age picker targets the wrong component and leaves bounds unset.**
    *   Retirement age is the private `RetirementAge` component (`HouseholdTab.tsx:56-87`, ages 40–80), not `AgeInput`, and `AgeInput` serves about 15 fields that aren't ages.
    *   "The schema's maximum" is a year.
    *   Life expectancy is limited to 60–105, so a retirement age of 55 would offer 55–59, which then fail validation.
    *   The disabled "Enter the birth year first" state and an empty "Choose" option aren't specified.

    Recommendation: replace `RetirementAge` with `AgePicker`, switch only the life-expectancy call, leave `AgeInput` alone, keep 80 or name a constant, start life expectancy at max(60, current age + 1), and specify the empty and disabled states.
11. **UX-P4 misses the shared e2e helper.** `enterCouple` calls `.fill()` on both age fields, which throws on a `<select>`, and ten specs use it; `single.spec.ts:32` does too. Recommendation: add `tests/e2e/helpers.ts` and `single.spec.ts`, using `selectOption`, and rewrite `ui.test.tsx:178-190`.
12. **Folded Home groups break links to fields.** A closed group renders no fields, so the focus code finds nothing. Recommendation: build the folds as `Section` with `focusPaths`, say whether a group starts open when it holds a value, and test a link into a fold.
13. **The plan isn't declared a closed file list.** Stages C, R and SC each say an agent changes no other file without asking; UX doesn't. Some named files have nothing to change:
    *   `AccountBars.tsx`;
    *   FP Canada in `SpendingTab.tsx`;
    *   `returns.test.ts`, `store.test.ts`, `warnings.test.ts` and `settingsSections.test.ts`.

    "The tab files" isn't a list. Recommendation: add the closed-list sentence and a rule for tests that assert removed text, trim the unneeded files, and name the tab files.
14. **No exit checks for each step or by hand, and "no pixel change" is unsupported.** The e2e suite has no screenshot comparisons. Recommendation: add a "Stage UX verification" part and a short exit check for each of UX-P1 to UX-P5:
    *   the commands;
    *   screenshots at 1280 px and phone width;
    *   the contrast check;
    *   keyboard and screen-reader checks;
    *   an empty `git diff tests/fixtures config`.

    Reword UX-P1's first commit as "same values; the author compares before and after screenshots of each tab".
15. **Mockups could override text quoted in a decision.** Recommendation: text quoted in UX1 to UX13 is used word for word; otherwise the mockup wins.
16. **"Stage" is overloaded, and "M1" collides with existing ids.** Recommendation: call the parts "Step UX-0" … "Step UX-P5", say "spending phase", and always write "UX-M1"–"UX-M4", with a slice column.
17. **"Documentation changes in every stage" lists work already done and isn't tied to steps.** Recommendation: split it into "done 2026-12-17" and "still to do, by step"; quote each status line; name all five stage tags for AGENTS.md.

## Minor (presentation track)

1.  **`theme.test.ts`:** hex values remain in `Goals.tsx`, `SavingsTab.tsx` and `WithdrawalsTab.tsx`. Its regex isn't specified, and it must not match ARGB values or `#` anchors.
2.  **Fonts aren't named properties.** Add `--font-body` and `--font-display`. A new font family means a new package and licence.
3.  **The UX-0 mockups can't load `@fontsource` or fetch the JSON.** The made-up couple 7+ years apart isn't defined.
4.  **Phone width is 390 px here but 393 px in SC.** Pick one.
5.  **Only `RETURNS_NOTE` names FP Canada,** and nothing uses it, so delete it.
6.  **The "rules changed" notice:** how it combines with the other notices, which Settings filter it opens, the singular form, and whether it hides on Settings aren't stated.
7.  **The `DISCLAIMER_VERSION` format and migration from today's `'1'` aren't specified.**
8.  **`startPlan` is described the wrong way round:** `emptyPlan` already has two spouses.
9.  **The tour has about 11 targets against "about eight steps",** and when it starts isn't stated.
10. **Reuse `PlanMenu`'s outside-tap and Escape logic** for the popover.
11. **Name `PensionsSection`'s summary** and the fields the pension row shows.
12. **The stage-table UX row** has no status and no date on its gate, and is long.
13. **Use the bulleted "Stage placement" form** of neighbouring stages.
14. **Vague wording:** "small popover", "two or three charts", "about eight steps", "simplified", "rarely used groups".
15. **`SettingsScreen.tsx` and `App.tsx` each have two rows.** Merge them.
16. **"Updated for removed or moved text" should say what each test now checks.**
17. **Notation:** "conditional, never 'you should'", and the `var(--chart-…)` / `var(--…)` slash.

## Model track (only matters if it stays in Stage UX)

1.  **Four reference tests exist,** and their inputs are engine inputs, so running them through `migrate` doesn't type-check.
2.  **No `v3.json` fixture is listed,** nor the persistence, export and scenario-store tests. Version 2 is hard-coded in two places.
3.  **UX-M4's keys need Settings names and a section,** and the CPP override fields overlap.
4.  **Reuse `LEGACY_KEY`, `readSaved`, `singleScenario`, `isPlanFile` and `withDbPensionIds`.**
5.  **No slice regenerates the snapshot.**

## Reviewer summaries

*   **egm-implementation-readiness:** not ready under the zero-decision rule; all its findings are small and local.
    *   UX-0: the snapshot is undecided.
    *   UX-P1: nearly ready.
    *   UX-P2: needs a "shown when" column.
    *   UX-P3: needs the empty and started rules and the desktop menu.
    *   UX-P4: needs the describedby wiring, the age bounds and the e2e helper.
    *   UX-P5: needs the focus rule for folded groups.

    It supports moving the model track out.
*   **egm-codebase-details:** most references check out; it gave a verified table. The file boundaries for UX-P2 to UX-P4 can't yet be trusted as a complete list: wrappers, the `Field` contract, `RetirementAge`, `enterCouple`, private buttons, the snapshot's conversion step, and lists that are too wide or too narrow.
*   **egm-style:** follows SC's table style. It departs from neighbouring stages in five ways: no closed list, "stage" and "M1" overloaded, no verification part, mockups overriding quoted text, and a documentation list of done work.
