# warnings

## Overview

The warnings and notices (`ORDER` in `definitions.ts` lists them) and their computed tips (design file 39;
[Warnings](../../../docs/designs/retirement-planner.md#warnings-o14) and its Warning contract,
M1). A warning says when the plan is at or near a known threshold and which inputs affect it;
a tip says how much a one-step change to one of those inputs moves it. The engine writes every
title, text and tip, so the screens only lay them out. The numeric triggers come from
`warnings.triggers` and the nudge steps from `warnings.nudge_steps` in the config.

## Interface

- `definitions.ts`: `Finding { code, about, years, measure, facts }`, `Definition { code, basis,
  unit, title, text, inputPaths }`, `DEFINITIONS` (one per code), `ORDER` (the list order) and
  `money` (whole Canadian dollars).
- `evaluate.ts`:
  - `WarningScan(inputs, cfg)`: `add(row)` for each year, then `finish(spendingCovered):
    Finding[]`; `runPath` runs one on every path;
  - `factsOf(findings)`: each firing warning's measure by id, for `PlanSummary.warningFacts`;
  - `warningId(finding)`: the code, plus `:<spouse>` or `:<accountId>`;
  - `collapse(years, age?)`: "in 2041" or "first in 2041 (age 72), for 6 years";
  - `evaluate(rows, spendingCovered, inputs, investing, names, cfg, extraFindings?,
    futureNames?): Warning[]`, the Result's
    warnings, the plan warnings followed by `optimistic_returns` (from the inputs).
- `gisDeferral.ts` (Stage G, GS5): `gisDeferralFindings(rows, inputs, cfg, jurisdiction)`, the
  `gis_lost_to_oas_deferral` findings from one rerun per spouse with that spouse's OAS at 65;
  `runPlan` passes them to `evaluate`.
- `tips.ts`:
  - `nudges(plan, steps)`: every nudge that stays inside its input's range;
  - `computeTips(inputs, result, cfg): Tips`, which `runTips` returns.

## Invariants

- `[evaluate.ts]` Dollar amounts are compared in today's dollars (÷ the year's deflator). The OAS
  recovery threshold is read for each year from the config, never typed in.
- `[evaluate.ts]` The bridge-years and LIRA warnings skip years in which every living spouse
  still works (`year < retirementYear`, A28), since savings are not drawn then.
- `[evaluate.ts]` `money_runs_out` fires only when every year is covered; a shortfall is
  Goal 1's, not a warning's.
- `[evaluate.ts]` `borrows_against_property` (Stage D, D11) names the years that borrow against
  a property and what is still owed at the end; its measure is that amount in today's dollars.
- `[gisDeferral.ts]` The GIS warning reruns the plan only for a spouse whose OAS starts after 65
  and who gets GIS in the first year it is paid; it has no tips, since its measure already comes
  from a rerun.
- `[tips.ts]` Each distinct nudge is one summary run; warnings are compared by `warningFacts`
  only. A nudge that leaves spending not covered, when it was covered, is dropped. At most three
  tips per warning, the largest effects first, each above its unit's `MIN_EFFECT`.
- `[tips.ts]` The LIRA tip is the latest conversion age (down to 55) that covers the most of the
  warning's years. The returns line lowers every class's return by `planning.override_margin`; it
  goes in `Tips.notes` and is never ranked.
- `[tips.ts]` A rerun that fails is logged and dropped; the other tips are still returned.

## Status and Testing

- Tests: `tests/unit/warnings.test.ts` (each trigger at and around its threshold, collapsed years,
  the text) and `tests/unit/tips.test.ts` (nudge ranges, ranking, the LIRA conversion age).
- On the screen: `tests/unit/ui.test.tsx` (Results) and `tests/e2e/warnings.spec.ts`.

## Future plans (Stage EV)

- Five notices: `event_left_out` (a cost savings and HELOC room can't pay, left out),
  `event_interest_borrowed` (the HELOC lends the event part's interest), `event_no_year` (an event
  in no plan year, or on a property not held), `term_ends_before_death` (a term policy that pays
  nothing in the plan) and `early_death_skipped` (from `runPlan`, EV12).
- Two about having no home: `no_home_after_sale` (a home sold whose next one can't be paid, PU3)
  and `no_home` (no home and no housing cost entered, HC).
