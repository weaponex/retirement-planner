# scenarios

## Overview

What if (design: What if, WI1 to WI6): the user's plan run once as entered and once for each of
five stress scenarios, at fixed returns, for the Results tab. It replaced the random runs of
Stage R on 2026-12-14.

## Interface

- `scenarios.ts`: `runScenarios(plan, configFor, jurisdiction, inflationYear)` returns six
  `ScenarioOutcome`s in `SCENARIO_IDS` order after `plan`; `outcome(id, plan, cfg, jurisdiction,
  returnsFor?)` runs one; `declineYearIndex(plan)` (the first retirement, or year 0);
  `scaleRetirementSpending(plan, k)` (RA3's rule on `PlanInputs`); `withInflation(plan, rate,
  defaultTaxYear)`; the scenario constants `LOWER_RETURN`, `MARKET_DECLINE`, `SHOCK_INFLATION`,
  `EXTRA_YEARS` and `SPENDING_FACTOR`.

## Invariants

- The `plan` outcome is the main result's own run: the same legacy, shortfall and years.
- Only one thing changes per scenario; returns, inflation and death ages pass through the same
  hooks the main plan uses (`runPath`'s `returnsFor`, a `market.inflation` rule override,
  `lifeExpectancyTarget`).
- Each outcome is in its own run's today's dollars (the inflation run's at 3.5%).
