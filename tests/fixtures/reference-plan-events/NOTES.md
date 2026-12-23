# Future plans reference plan (Stage EV): notes on the design's ambiguities

This folder holds the fifth reference plan (design: decision EV17, commit EV-2 of "Stage EV
(future plans) files"):

- `inputs.json`: a made-up retired Ontario couple (`PlanInputs`, schema version 1, plan start
  2026) with every Stage EV event kind.
- `calculator/`: an independent calculator in plain Node JavaScript. It starts from a copy of the
  borrowing reference plan's calculator (`tests/fixtures/reference-plan-borrowing/calculator/`,
  itself built without the engine) and adds the Stage EV rules from
  `docs/designs/retirement-planner.md` only:
  - "Decisions for future plans (EV, from 2026-12-22)", EV1 to EV19 (mainly EV4 to EV10 and
    EV12), and the known gaps EVR-1 to EVR-7;
  - "Future plans (EV)" in the Technical Plan (Data flow, Plan inputs, Engine);
  - "Future plans (Stage EV) data contracts" (field names, `When` / `EventWhen`,
    `YearRow.events`, the fifth reference file's columns, `isShortYear`);
  - the Stage EV files entries (EV-1 `units.ts`, EV-3 `step.ts` and `yearSolve.ts`, EV-3/EV-4
    `invariants.ts`), and the borrowing rules D1 to D23 that the HELOC's event part extends;
  - `concepts_brief.md`, "Future plans (amendment, 2026-12-22)", for background only (the design
    wins where they differ);
  - `config/2026/*.json` for every rule value (none is typed in).

  **No file under `src/`, `tests/unit/` or `tests/property/` was opened, listed or searched, and
  no git history of those folders was read.** The only test files read were
  `tests/reference/referencePlan.test.ts` and `referencePlanBorrowing.test.ts`, for the CSV's
  header and comparison.

  Files:
  - `run.mjs` (entry point) writes `expected-rows.csv`; `--summary` prints each year and Goal 1's
    short years.
  - `plan.mjs`: the year loop. Stage EV adds the year's cash events, premiums in the need, event
    costs in the target, taxable money in as income, the rental deduction, the gap's order
    (purchase cash, event costs, event-part interest, living), `interestBorrowedNom` (EV8), the
    all-or-nothing judging of event costs (EV6), cash in by owner for the surplus, the payout to
    a beneficiary in the legacy, `row.events`, and the household identity's Stage EV terms.
  - `assets.mjs`: `resolveWhen`, inherited properties, renovations (value and tax cost, after the
    limits), the HELOC's event part and deductible parts, event draws in `loanMonths`, repayment
    in proportion, the six new per-asset fields, and the event part's checks.
  - `events.mjs` (new): `normalizeEvents`, the cash events (money in, extra costs, premiums,
    payouts).
  - `csv.mjs` (new): the reference file's columns, with and without the Stage EV ones.
  - `check-borrowing.mjs` (new): the borrowing plan through this calculator (see Self-checks).
  - `tax.mjs`, `gis.mjs`, `config.mjs`, `check-tax.mjs`: unchanged copies.
  - The CPP survivor benefit in `plan.mjs` was changed by the 2026-12-22 rebuild (see the end of
    this file).
- `expected-rows.csv`: one row per year, 2026 to 2047 (22 rows, 212 columns).

Notes are numbered `[Exx]` and referred to from the code. `[Axx]`, `[Dxx]`, `[Gx]` and `[Nxx]`
are carried over from `tests/fixtures/reference-plan-borrowing/NOTES.md` unchanged.

## Regenerating

```sh
node tests/fixtures/reference-plan-events/calculator/run.mjs            # writes expected-rows.csv
node tests/fixtures/reference-plan-events/calculator/run.mjs --summary  # and prints each year
node tests/fixtures/reference-plan-events/calculator/check-borrowing.mjs
node tests/fixtures/reference-plan-events/calculator/check-tax.mjs      # tax cases, 21/21
```

## The household

Alex and Jordan, a retired couple in Ontario with a home, a rental condo, modest savings and
two life insurance policies.

| | Alex (spouse index 0) | Jordan (spouse index 1) |
|---|---|---|
| Born | March 1957, F (69 in 2026) | July 1961, M (65 in 2026) |
| Retired | 2020 (the first retirement: phases count from it) | 2024 |
| Life expectancy target | 90: dies at the end of 2047 (last death) | 78: dies at the end of 2039 (first death) |
| CPP, OAS | $900/month at 65, from 65; OAS from 65, 40 years | $1,100/month at 65, from 65; OAS from 65, 40 years |
| Accounts | `rrsp-0-1` $60,000 (already a RRIF), `nonreg-0-1` $30,000 cash at cost | `rrsp-1-1` $50,000 (RRIF at 71), `nonreg-1-1` $10,000 cash at cost |

Spending: one total, $5,000 a month, 80% from year 15 (2035), 70% from year 25 (2045);
`assetCostsExcluded: true`; survivor spending 70%. Investing: Balanced, `steady`,
`bonds_sheltered_first`, rebalancing on, the robo fee level. Strategy `registered_last`. No rule
overrides, no DB pension, nobody working, no TFSA.

| id | Kind, owner | Inputs |
|---|---|---|
| `home-1` | home, joint | $700,000, growth with inflation; costs $9,000 a year; **HELOC**: limit 15% of the value, 6%, nothing owed at the start |
| `rental-1` | rental, joint | $400,000, original cost $250,000, growth with inflation; rent $2,000/month; costs $4,200 and other expenses $1,000 a year; no loan |
| `cottage-1` | cottage, Alex | **inherited** when Alex is 75 (`{ inherited: { age: 75, spouse: 0 }, valueToday: 300000 }`, 2032); costs $2,800 a year; **sold in 2036** |

| id | Event | Lands in |
|---|---|---|
| `ev-1` | renovation of `home-1`: $40,000, adds $20,000 | 2027 (paid from savings) |
| `ev-2` | life insurance on Jordan: $100,000, $1,200 a year, end age 80 (single-life term) | premiums 2026–2039; payout to Alex in 2039 (Jordan dies at 78) |
| `ev-3` | life insurance, joint second death: $50,000, $900 a year, no end age | premiums 2026–2047; payout to a beneficiary in 2047 |
| `ev-4` | extra money in "Consulting", $6,000 today, taxable, Jordan, every 2 years from 2028 until Alex is 84 (2041), grows with inflation | 2028, 2030, …, 2038 to Jordan; 2040 to Alex (Jordan has died, EV5) |
| `ev-5` | renovation of `rental-1`: $50,000, adds $25,000 | 2030 (savings, then the home's HELOC: the deductible part) |
| `ev-6` | extra cost "Help with a grandchild's home", $120,000, untied | 2032: **left out** (savings and HELOC room can't pay it) |
| `ev-7` | inheritance in cash, $50,000, for Jordan when Jordan is 72 | 2033 |

**Early death (EV12)** applies: Jordan is 65 in 2026 (below 70), his planned death age is 78
(above 70) and the term policy (end age 80) is in force at 70; the joint second-death policy
does not qualify. The stress test would have Jordan die at 70 (2031). **This file covers the
plan run only**, not the stress tests; the term notice (`term_ends_before_death`) does not fire
(end age 80 is after the planned death at 78).

## Which year exercises which rule

| Rule | Year | What the rows show |
|---|---|---|
| Renovation on a home, paid from savings (EV6) | 2027 | `home-1.improvementNom` 20,420.00 (= 20,000 × 1.021), `eventCostNom` 40,840.00, `growthNom` 15,437.52 (= (714,700 + 20,420) × 2.1%: the added value grows that year, [E04]); `events.costsPaidNom` 40,840.00, `helocDrawnNom` 0 |
| The limit set before renovations (EV6, D2) | 2028 | `home-1.loanLimitNom` 112,583.63 = 15% × 750,557.52, the value with the renovation |
| Renovation on a rental, savings then HELOC; the deductible part (EV6, EV7) | 2030 | `rental-1.improvementNom` 27,167.08, `eventCostNom` 54,334.16 (tax cost raised by it); savings run out: `home-1.eventDrawnNom` 23,381.76 (the rest of the cost, all deductible for `rental-1`); `loanDrawnNom` 24,035.59 includes 653.84 of interest on the year's draws, borrowed as living (`loanExtraInterestNom`) [E07]; `interestBorrowedNom` 0 (the January 1 event part is 0: the draw year doesn't fail by itself, EV8) |
| Interest on the event part borrowed (EV8) | 2031 | `eventInterestNom` 1,402.91 (= 23,381.76 × 6%), all of it borrowed: `interestBorrowedNom` 1,402.91; `shortfallNom` 0; the rental deduction 701.46 for each spouse [E05] |
| Inherited property (EV3) | 2032 | `cottage-1.inheritedNom` 339,840.95 (= 300,000 × 1.021^6), also its tax cost; `purchaseNom` 0 |
| A cost left out (EV6, all or nothing) | 2032 | `ev-6` costs 135,936.38 (= 120,000 × 1.021^6); the HELOC could lend only part of it after the living gap: `events.unaffordableNom` 62,632.59, `costsPaidNom` 0, nothing drawn for it; `interestBorrowedNom` 1,402.91 as well |
| Cash inheritance; repayment in proportion (EV7) | 2033 | `moneyInNom` 57,829.60 (50,000 × 1.021^7); the money left over repays 38,907.47 of the 53,805.04 owed, of which `eventRepaidNom` 16,907.80 (the event part's 43.46% share); event part 23,381.76 → 6,473.96 and its deductible entry with it |
| EVR-7 | 2034, 2035 | the borrowing is mostly for living costs, but the event part's 388.44 interest is borrowed, so both are short years |
| Sale of the inherited property; HELOC repaid in full | 2036 | `cottage-1.gainNom` 29,458.51 (= 369,299.46 − 339,840.95, Alex's); the proceeds repay the home's HELOC (32,898.98, event part 6,473.96) and the rest is saved |
| Term payout to the survivor (EV10) | 2039 | `payoutToSpouseNom` 100,000.00 (fixed dollars, EV9), saved in Alex's accounts; premiums 2,100 |
| Taxable money in for a spouse who has died (EV5) | 2040 | `taxableBySpouseNom.0` 8,026.23; premiums 900 (the term policy has stopped) |
| CPP survivor benefit with the own-pension reduction (rebuild 2026-12-22) | 2040 | `spouse.0.cppNom` 20,803.99: Alex's own CPP plus 60% of Jordan's pension at 65, less 40% of that part (the lesser of the two 40% shares); below the combined cap |
| Payout to a beneficiary (EV10) | 2047 | `payoutToBeneficiaryNom` 50,000.00, added to `estate.afterTaxLegacyNom` (2,406,316.33) and not to the probate base |

**Goal 1** (`isShortYear`): short in 2031 (interest borrowed 1,402.91), 2032 (a cost left out,
62,632.59 short, and interest borrowed 1,402.91), 2034 and 2035 (interest borrowed 388.44 each).
`shortfallNom` is 0 in every year. **After-tax legacy:** $2,406,316.33 in 2047 (nominal), with
the $50,000 payout to the beneficiary; probate $37,302.26.

**Not exercised:** an event timed after the plan ends or on a property not held (`noYearIds`), a
renovation in a downsize year, several event costs in one year, a repeat of an extra cost, money
in with `growsWithInflation: false`, a tied extra cost, a reverse mortgage, the D20 investment
part, a sold rental's deductible entries, a sale of a property whose HELOC has an event part,
joint first-death policies, an end age on a joint policy, a policy that lapses before its
insured's death, money in after the second death, working years (A28's exception), purchases and
downsizes, and the stress tests (Early death included).

## Self-checks (all pass)

Checks that throw if they fail, every year, to $0.05 (and in every trial solve of a year):

- each account's identity (unchanged);
- each asset's identity with Stage EV's terms: start + purchase + **inherited + improvement** +
  growth − sale = end; the mortgage identity;
- each loan's identity, every part included: start + interest − paid + drawn − repaid − payoff =
  end, never below 0, never drawn above the limit; and **the event part's own identity**: event
  start + event drawn − event repaid − event payoff = event end, within the balance, with the
  deductible entries within the event part; event draws and repayments within the loan's; no
  event part on a reverse mortgage; the event interest within the HELOC's January 1 interest;
- the household identity with the Stage EV terms: draws + fixed income + yield +
  `assetCashInNom` + **`events.moneyInNom` + `events.payoutToSpouseNom`** + `borrowedNom` (event
  draws included) − tax − deposits − contributions − (`assetCashOutNom` −
  `purchaseShortfallNom`) − **event costs paid** − `loanRepaidNom` − `loanExtraInterestNom` =
  need (premiums included) − `shortfallNom`;
- the year's event gaps are all drawn or reported unmet; a kept cost is paid in full after the
  judging; `interestBorrowedNom` within the year's event interest and its living-and-interest
  gap; no event draw in a year with money left over; `helocEventEndNom` equals the event parts.

**The borrowing plan through this calculator** (`check-borrowing.mjs`): the borrowing reference
plan's `inputs.json` (no events) gives a file without the Stage EV columns that is
**byte-identical** to `tests/fixtures/reference-plan-borrowing/expected-rows.csv` (27 rows, 175
columns, 0 differing cells), and all 24 new columns (6 per asset × 2 assets + 12 `events.*`) are
0 in every row (648 cells), with no event ids. `check-tax.mjs`: 21/21 tax cases within $1.

## Readings of the design

**(high impact)** marks a reading that changes cells by more than $1 if the engine reads the
design differently.

1. **[E01] Timing.** `resolveWhen`: `{ year }` is that year; `{ age, spouse }` is that spouse's
   birth year + age, alive or not ("Plan inputs": "An age resolves to `birthYear + age` whether
   or not that spouse is still alive"). Ages are row ages (year − birth year), as elsewhere.
   `{ whenCareStarts }` is not exercised; `{ atFirstDeath }` keeps the borrowing calculator's path.
2. **[E02] Order of a year's asset events.** By year, then sales, then purchases and inherits,
   then renovations, each kind in list order (EV-1 `units.ts`: "Sorting: by year, then sales,
   then purchases and inherits, then renovations").
3. **[E03] The HELOC's parts.** The calculator keeps the whole balance and tracks the event part
   (and the deductible map) inside it; the contract keeps `loanEventNom` beside the spending
   part. Every Stage D column (`loanStartNom` … `loanEndNom`) and `estate.propertyLoansNom` cover
   every part ("Every place that sums a loan's parts adds `loanEventNom`"), so the CSV is the
   same either way.
4. **[E04] (high impact) When a renovation's value is added.** On January 1, after the year's
   sales, inherits, purchases, renewals and the limits, and before growth, so the added value
   grows in its first year ("the HELOC limit is set first …, then renovations are applied";
   CUJ 10, "the home's value rises by $30,000 … from 2029"). `growthNom` is growth on the
   value after the renovation and the inherit; the contract says only that it "excludes
   improvementNom and inheritedNom". Adding the value at year end would change 2027's
   `home-1.growthNom` by 428.82 and every later value cell.
5. **[E05] (high impact) The rental deduction.** Interest on each deductible entry's **January 1**
   balance (× 12 × the HELOC's monthly rate), split by the rental's owner shares that year, is
   taken off each owner's operating income in the solve, as D20's is (the EV-3 `step.ts` entry
   puts it "beside D20's (~267)", which is the January 1 base interest; D20: "passed in with a
   rental's operating income"). So nothing is deducted in the draw year (2030) and interest on
   draws during a year is never deducted; the asset's `operatingIncomeNom` column is unchanged
   (the deduction is per spouse, `bySpouse[o].interestDeductionNom`). Deducting interest month
   by month would change 2030–2036 taxable income and tax.
6. **[E06] Repayment in proportion.** Each month's repayment of a HELOC is split between the
   spending and event parts in proportion to their balances that month; the deductible entries
   fall with the event part in proportion (EV7). The parts then stay in the same ratio.
7. **[E07] (high impact) The months.** The event-cost gap is spread evenly over the 12 months,
   like the living gap (D19; "`loanMonths` takes the year's event-cost gap beside the living
   gap"). Each month: interest on the opening balance; then the living need (its share of the
   living gap plus the HELOC interest beyond the January 1 balance's, D19) draws HELOCs, then
   reverse mortgages; then each event gap draws its tied HELOC, then the other HELOCs in list
   order, each up to its limit less the whole balance. **Interest on money drawn during the year
   for an event is part of the living need** (as all such interest is in D19), so it goes to the
   spending part and to `loanExtraInterestNom`, not to the event part: in 2030 653.84 of the
   24,035.59 drawn is spending part. Adding it to the event part would change
   `helocEventEndNom`, `eventInterestNom` and `interestBorrowedNom` from 2031.
8. **[E08] Repeats.** Occurrences are the first year, then every `everyYears`, up to `until`
   inclusive; an amount that grows with inflation (the default for repeating money in) is
   today's amount × the inflation factor of each occurrence's year. `ev-4` (from 2028 every 2
   years until 2041) lands in 2028 to 2040.
9. **[E09] Judging left-out costs.** A cost is "paid in full" when what the HELOC couldn't lend
   for it is at most $0.000001. When some cost isn't, each of the year's costs is judged in list
   order with the costs already kept, from the year's starting state, and the year is worked
   out again without the rest. "What was missing for it in the solve that first included it"
   is read as the year's first solve (with every event). In 2032 there is only one cost, so the
   readings agree.
10. **[E10] Events outside the plan** (a year before the start or after the last death) are
    dropped. Not exercised.
11. **[E11] Premiums.** Paid from the plan start in each year the policy is in force: while the
    insured is alive (the death year included, since a spouse is alive in their death year),
    both alive on a joint first-death policy, either alive on a second-death policy, and only in
    years before the one in which the insured (the older spouse on a joint policy) reaches the
    end age. The payout's "a death in the year the insured reaches the end age doesn't pay" uses
    the same row age.
12. **[E12] (high impact) Where money in is saved.** Every money in, taxable or not, and a payout
    to a spouse join "cash in by owner" under their recipient (the survivor if the recipient has
    died, EV5) for step 6's surplus. The EV-3 `yearSolve.ts` entry says "Each cash event's money
    in joins cash in, placed by recipient"; the Technical Plan's Engine section names only
    tax-free amounts. In this plan it changes which spouse's account gets the deposit in 2039
    (the payout, to Alex either way) and in years where taxable money in leaves a surplus.
13. **[E13] (high impact) Premiums in `spendNeedNom`.** The year's need includes premiums (data
    flow step 3: "need = living (premiums included, EV6)"), added after the phase and survivor
    scaling and never scaled. An engine that keeps premiums out of `spendNeedNom` would differ in
    that cell by 2,100 (2026–2039) or 900 (2040–2047).
14. **[E14] The gap's order and where event-part interest is borrowed.** What savings can't pay
    goes to purchase cash, then event costs, then the event parts' interest, then living (EV6);
    `interestBorrowedNom` = min(event interest, max(0, gap − purchase cash − event costs)) (EV8).
    The interest part and living are drawn together as the living gap (HELOCs, then reverse
    mortgages, to the spending part): only event costs are `eventGaps`.
15. **[E15] Several costs in a gap year.** The event gap falls on the last costs in list order
    (savings pay the earlier ones first). Not exercised.
16. **[E16] The payout to a beneficiary** is in the row of the death year (2047) and added to
    `afterTaxLegacyNom` there, outside probate; no estate field is added (EV15).
17. **[E17] Columns.** The borrowing file's columns, then each asset's `improvementNom,
    inheritedNom, eventCostNom, eventInterestNom, eventDrawnNom, eventRepaidNom` after its
    `loanEndNom`, then the twelve `events.*` columns after `loanExtraInterestNom`, in the
    contract's order. Assets in id order (`cottage-1`, `home-1`, `rental-1`), as before.
    `eventCostNom` is on the renovated (or tied) property; `eventInterestNom`, `eventDrawnNom` and
    `eventRepaidNom` on the HELOC's property. `helocDrawnNom` is event draws only;
    `borrowedNom` keeps every draw. Event costs are outside `spendNeedNom` and
    `assetCashOutNom`.
18. **[E18] `COVERED_TOLERANCE`** is in `src/engine/constants.ts`, which this session may not
    open; the short-year list above uses $1, and every short year is hundreds of dollars or more.
19. **[E19] `eventRepaidNom`** is repayment from money left over only; a sale's repayment of an
    event part is in `loanPayoffNom`. Not exercised (the home is never sold).
20. **[E20] Inherited property.** Its `owner` inherits (the survivor if that spouse has died);
    its value × that year's inflation factor is its value and tax cost; it has costs from that
    year; no cash changes hands. Its sale follows the existing sale rules (personal-use gain
    floored at 0).
21. **[E21] Taxable money in** is the recipient's `otherOrdinary` income: in total and net income
    (so in next year's income for GIS and in the OAS clawback base), never split. The plan's
    first year has none, so G2's first-year income for GIS doesn't need a reading.

## Rebuild 2026-12-22 (author-approved)

One rebuild under the Stage EV fixture exception in `AGENTS.md`, approved by the author on
2026-12-22. The calculator's CPP survivor benefit (`cppSurvivor` in `calculator/plan.mjs`)
predated a design rule; it now follows the "CPP survivor benefit" bullet of
`docs/designs/retirement-planner.md` (Technical Plan, around line 955), read in full:

- **New: the own-pension reduction.** "While the survivor's own CPP is paid, the percentage part
  (not the flat amount) is reduced by the lesser of `federal.cpp.survivor.own_pension_offset`
  (40%) of it and the same share of the survivor's own pension at 65, for the months the own
  pension is paid" (CPP s. 58(2)(a) and (c)). The calculator takes the lesser of offset × the
  percentage part and offset × the survivor's own pension at 65 (indexed, without their early or
  late start adjustment), times the months of the year the own pension is paid / 12 (0 before
  the start age, 12 − birth month in the start year, 12 after). The flat amount is never
  reduced. The value is read from `config/2026/federal.json`
  (`federal.cpp.survivor.own_pension_offset`, 0.4; `config/SOURCES.md`: CPP s. 58(2)(a)(i)(B)(I)
  and 58(2)(c)(i)(A)); none is typed in. Then the combined cap (`max_combined`) applies as before.
- **Changed: the deceased's pension is their pension at 65**, "without their early or late start
  adjustment (CPP s. 58(3) and s. 57(2)(c))". [N12] used the deceased's CPP at their own start
  age; the calculator now uses `cppAt65Today` × 12, indexed (new helper `cppAnnualAt65`). Jordan
  starts at 65 here, and so does the borrowing plan's first to die, so no cell changes from this.
- **Already done, unchanged:** the 65-or-older rate for the whole year the survivor turns 65
  (ages are row ages, year − birth year, so the test `age >= 65` already covers that year); the
  base and enhanced parts not split (the calculator has one CPP amount); the cap at
  `federal.cpp.survivor.max_combined`, not `federal.cpp.max_at_65`.

**What changed in `expected-rows.csv`:** only 2040 to 2047, the years after Jordan's death
(2039); 2026 to 2039 are byte-identical. Before, Alex's own CPP plus 60% of Jordan's reached the
combined cap; with the reduction (40% of the percentage part, smaller than 40% of Alex's own
pension at 65) it stays below the cap. `spouse.0.cppNom` in 2040: 24,585.31 → 20,803.99 (about
3,800 to 4,400 less each year to 2047). Following from it: Alex's `taxableIncomeNom`, `taxNom`,
`gisIncomeNom` (from 2041), `realizedGainsNom` and non-registered withdrawals; the
`nonreg-0-1` and `nonreg-1-1` account columns (`startNom`, `depositsNom`, `drawsNom`,
`priceReturnNom`, `endNom`) and `balancesEndNom`; `afterTaxCashNom` and `surplusNom`; and in
2047 the estate (`deemedGainsNom`, `finalReturnTaxNom`, `probateNom` 37,776.44 → 37,302.26,
`afterTaxLegacyNom` 2,434,224.67 → 2,406,316.33). 9 to 20 cells a year, 140 in all; no column
was added or removed (22 rows, 212 columns). Goal 1's short years are unchanged.

**Self-checks after the rebuild:** every check in "Self-checks" passes in every year;
`check-borrowing.mjs`: 27 rows, the file without the Stage EV columns byte-identical (175
columns, 0 differing cells), 0 of 648 new cells not 0, no event ids (the borrowing plan's
survivor stays at the combined cap with the reduction, so the rule doesn't bind there);
`check-tax.mjs`: 21/21 within $1. `npx prettier --write` left every file unchanged and
`run.mjs` rewrote `expected-rows.csv` byte-identical after it.

As in the first build, **no file under `src/`, `tests/unit/` or `tests/property/` was opened,
listed or searched, and no git history of those folders was read** during this rebuild. No file
outside this folder was changed.
