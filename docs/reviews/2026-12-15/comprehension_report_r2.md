# Comprehension Report: Stage 6, re-run

**Target:** `docs/designs/retirement-planner.md` (FeatureRange 1-2381, DetailedRange 2382-3662), after the fixes to [comprehension_report.md](comprehension_report.md)
**Date:** 2026-12-15
**Reviewer:** a new `egm-comprehension` reviewer, reading the document alone. It edited nothing. This is the stage's one allowed re-audit.

**Verdict:** no Blockers. 4 Majors and 10 Nits. Every first-run finding is resolved; these are new.

## What the feature does (my paraphrase)

The document designs a free retirement planner for Ontario couples (and, since Stage S, one person). It runs entirely in a desktop browser.

- **Inputs:** six tabs, plus a Settings screen where every tax and benefit rule value can be overridden.
- **Engine:** one deterministic engine works year by year in nominal dollars. Every asset class earns a fixed return. It computes federal and Ontario tax per spouse, three withdrawal strategies side by side, both deaths and the estate, owned property (with mortgages, HELOCs and reverse mortgages), long-term care, GIS/GAINS and threshold warnings with computed tips.
- **Results:** three goals (spending covered every year, the legacy goal, passing three combined stress tests) and charts.

The open proposal is **Stage SC, saved scenarios**:

- One plan holds 1 to 3 named scenarios of the same household. Each is a full copy of the inputs.
- The spouses' identity facts (name, sex, birth year and month, year of arrival), one-person-or-couple, `planStartYear` and the Settings overrides are always shared. An edit to any of them is written to every scenario.
- The header always names the open scenario, which opens a Manage scenarios dialog (new as a copy of the open one, open, rename, delete).
- With 2 or more scenarios, Results shows a "Compare scenarios" table: spending covered, legacy against the goal, stress tests x of 3, and lifetime tax including tax on pay. Under it, a list of the inputs that differ, matched by id and grouped by tab.
- One export file and one storage key (`rp.plan.v2`, format version 2) hold every scenario. A version 1 file or save opens as "Scenario 1".
- The stress-test code currently named "scenarios" is first renamed "stress tests".

## How it will be built (my paraphrase)

**Today:**

- A Zustand store holds the inputs and a revision counter.
- 500 ms after the last edit it sends the inputs to a Web Worker, which posts three messages in order: the main result (the plan, the placement baseline and the other strategies), then the warning tips, then the stress tests.
- A newer edit terminates the Worker, and stale replies are dropped by revision.
- `normalizeInputs` converts today's dollars to nominal. The year solver bisects for the withdrawal W each year. A separate asset module steps property. Invariants block any result that fails them.
- The plan autosaves to `rp.plan.v1` as a version 1 envelope.

**SC builds on this in four commits:**

1. The SC5 rename.
2. DB pensions get ids, and account, asset and pension ids are never reused across scenarios.
3. Store, file format and second Worker: `PlanState` gains `scenarios`, `openScenarioId` and `others`; every input change goes through `change()`, which calls `syncShared`; a plan-wide revision counter with a per-scenario `changedAt` decides whether a result is current; a second `EngineClient`/Worker runs stale non-open scenarios one at a time, without tips, after the open scenario's first message for each edit; the engine gains only `PlanSummary.payTaxNom` and `payTaxToday`.
4. The screens: header button, dialog, `CompareScenarios`, the "Same in every scenario" hint in `Field`.

## Findings

### Major

**1. The second Worker's gate can stall, and its edge cases are undefined.** Saved scenarios §4 "When it starts" (line 1065), G-SC5 (985), the `othersQueue.ts` row (3595). Nothing says what opens the gate when no first message will come: the open scenario fails readiness (nothing is sent), the open run ends in an `EngineError`, or the edit is a plan load or start-up. Read literally, the other columns stay on "Working out…" for good. Fix: the gate also opens on an error reply, when the open scenario isn't ready, and on load or start-up; test these.

**2. The Overview and Goals still promise a placement comparison the screens no longer show.** Overview (18), G5 (91), Comparisons (1106-1111), Screens (1722), against CUJ 3 (212), lines 774-775 and 1755. Fix: rewrite them to match AR-S3; if the baseline stays only inside the engine, say so once.

**3. Superseded rules are still stated as current, with no marker.** Examples: yields and withholding (steps 4 and 6, lines 838-840, 863-866; 764; 627; 750) against A29 (319) and 766; vehicles and "other" assets (A10, A14, Fields-by-kind, Glossary, Spending notice) against D8-D10; the Withdrawals breakdown row count (2936, 1794, 3183, 3203, 3389, 3475); Goal 1's span (2846, 3041 against A6 and 1399); file 42 (`inputsRevision`), file 45 (disclaimer in the footer, RA7), file 46 (working marginal rate, A8), file 47 (Goals' lifetime-tax line, RA8); the warnings count (1122, G6); "sequence risk not shown" (Risks, Glossary) now that Bad timing models a crash at retirement. The "entry wins" rules (3085, 3227, 3328, 3553) cover file entries only. Fix: mark each passage superseded or delete it; settle the row count and Goal 1's span in one place each.

**4. Two different types are both called `PlanState`.** §3 (1047), SC5 (479), Commits 1 and 3 (3565, 3594) use it for the Zustand store's state; Data contracts (1415) defines it as the engine's per-year state. A reader may think SC adds scenarios to the engine state. Fix: name the store type on first use, or rename one.

### Nit

5. `openScenario` (1054, 1058): what shows when the target's result is stale or running on client #2, whether that run is dropped, whether the open scenario keeps an `others` entry, and what `summary` is (not in file 42).
6. Compare table states (1088, SC8 482): a column whose run errored, stress tests posted as `null`, and whether the open column waits for its stress tests.
7. "The work is in seven places" (1002) doesn't match the eight numbered subsections.
8. `workingTax(...).payTax`, `StoreOptions.connect` and `fillLifeExpectancy` are not defined in the document (Design values names `defaultLifeExpectancy`).
9. `arrivedInCanadaYear` is shared, but the alternative `yearsInCanadaAt65` (1287) isn't mentioned.
10. "`rp.plan.v1` is read once": the converted plan is written to v2 only at the next autosave, so v1 may be read on every start-up until an edit.
11. `scenarioDifferences` doesn't say how arrays without ids are compared (mortgage `renewals`, spending `phases`).
12. Id prefixes SA/SS/DD/DC/DR, "E12" and "goldfish review" are unexplained; `BD-1` collides with `BD1`; line 729 cites "G3" for GS3.
13. "Spouse 1/2", `owner: 0 | 1` and "slot 1" are never mapped to each other.
14. The SC section says "approved" while the header and SC table say "Proposed"; Commit 4 omits `src/ui/phone.tsx` (the phone header) and `src/state/labels.ts` (receives `tabFor`); the `PlanSummary` block has two comments run together.
