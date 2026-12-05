# random

## Overview

The range of outcomes (Stage R; design: Range of outcomes, R1 to R10): the user's plan run many
times with random yearly returns and random death ages, beside the fixed-return plan, which stays
the main result. Future dollars inside a run; the summary is in today's dollars.

## Interface

- `rng.ts`: `makeRng(seed)` (`next()`, uniform in [0, 1); `normal()`, standard normal by
  Box–Muller), `runSeed(seed, run)` (each run's own seed, splitmix32).
- `returns.ts`: `cholesky(m)`; `returnModel(cfg, investing)` (each class's `ln(1 + g)`, its
  log-scale volatility `sqrt(ln(1 + (v / (1 + g))²))`, the correlation's Cholesky factor and the
  plan's fee); `drawReturns(model, rng)`, one year's `ClassReturns`.
- `lifespans.ts`: `mortality(cfg)` (`q(sex, age, year)`: CPM2014 × the CPM-B improvements from
  2015, the 2030 rates after 2030; 1 at age 115); `drawDeathAge(q, rng, sex, birthYear,
  fromYear)`; `survivalAge(q, sex, age, year, share)`.
- `range.ts`: `randomRun(plan, cfg, jurisdiction, seed)`; `runWith(plan, cfg, jurisdiction, rng?)`
  (a run with the plan's death ages as given, and drawn returns or, without `rng`, the fixed
  ones); `summarize(outcomes)`; `runRange(plan, cfg, jurisdiction, runs, seed)`; `percentile`
  (nearest rank).

## Invariants

- `[range.ts]` The same plan, runs and seed give the same `RangeResult`. A run draws both death
  ages first, then each year's returns as the year is solved.
- `[range.ts]` A run without draws gives the main plan's savings, coverage and legacy; with zero
  volatility, the same.
- `[returns.ts]` Each class's log return has mean `ln(1 + g)`, so the draws compound to the main
  plan's return (R10); the fee comes off as in `classReturns`.
- `[range.ts]` A year's percentiles count only the runs alive that year.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Tests: `tests/unit/random.test.ts`, `tests/property/range.test.ts`.
