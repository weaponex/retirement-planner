# stressTests

## Overview

Goal 3's stress tests (design: What if, WI11 and EV12): the user's plan run once as entered and
once for each of three stress tests, and Early death when it applies, for the Results tab. It replaced the random runs of
Stage R on 2026-12-14.

## Interface

- `stressTests.ts`: `runStressTests(plan, configFor, jurisdiction, inflationYear)` returns the `plan`
  outcome, the three stress tests in `STRESS_TEST_IDS` order, and `early_death` when it runs; `outcome(id, plan, cfg, jurisdiction,
  returnsFor?)` runs one; `declineYearIndex(plan)` (the first retirement, or year 0);
  `scaleRetirementSpending(plan, k)` (RA3's rule on `PlanInputs`); `withInflation(plan, rate,
  defaultTaxYear)`; `stressSizes(cfg)`, the sizes from `planning.stress.*` (WI9, editable in Settings).
- `longerLife` (EV20), `StressSizes` (what `stressSizes` returns) and `ConfigFor` (makes a run's config
  from its rule changes).

## Invariants

- The `plan` outcome is the main result's own run: the same legacy, shortfall and years.
- Each test pairs two changes (WI11): lower returns and high inflation; a fall at retirement and a
  longer life; higher spending and a longer life. `longerLife` adds the years to the last survivor
  only (EV20). Returns, inflation and death ages pass through the same
  hooks the main plan uses (`runPath`'s `returnsFor`, a `market.inflation` rule override,
  `lifeExpectancyTarget`).
- Each outcome is in its own run's today's dollars (the inflation run's at 3.5%).

## Future plans (Stage EV)

- `earlyDeath(plan, age)` (EV12): for a couple with a single-life or joint first-death policy in
  force at `planning.stress.early_death_age` (70), who dies early (the largest such policy, then the
  older spouse); or why it is skipped (the age is at or below the insured's age now, or at or after
  the planned death), which `runPlan` reports as the `early_death_skipped` notice. It takes a
  draft too, so the screens name the spouse. The run sets that spouse's life expectancy target to
  the age.
