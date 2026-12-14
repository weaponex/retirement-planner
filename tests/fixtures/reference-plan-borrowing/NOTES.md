# Borrowing reference plan (Stage D): notes on the design's ambiguities

This folder holds the fourth protected reference plan (design: decision D12, entry DD10,
"Borrowing against property (Stage D)"):

- `inputs.json`: a made-up retired Ontario couple (`PlanInputs`, schema version 1, plan start 2026).
- `calculator/`: an independent calculator in plain Node JavaScript, written from
  `docs/designs/retirement-planner.md` (decisions D1 to D19, "Borrowing against property (Stage
  D)", the Stage D data contracts and DD1 to DD10), `config/2026/*.json` and `config/SOURCES.md`.
  It starts from a copy of the assets reference plan's calculator
  (`tests/fixtures/reference-plan-assets/calculator/`, itself built without the engine) and adds
  the Stage D rules. **No file under `src/`, `tests/unit/` or `tests/property/` was opened.**
  - `run.mjs` (entry point) writes `expected-rows.csv`.
  - `plan.mjs`: the year loop; Stage D adds the call to `loanMonths` after the solve, the surplus
    after HELOC repayment, the household identity with the loans, and the estate's loans.
  - `assets.mjs`: Stage D adds renewals (`monthsLeft`, `renewedPayment`), each loan's limit, a
    HELOC's interest on the January 1 balance, the loan payoff at a sale, `loanMonths` and the
    loan identity checks.
  - `tax.mjs`, `config.mjs`, `check-tax.mjs`: unchanged copies until Stage G (see [GIS (Stage G)](#gis-stage-g-2026-12-14)) (`check-tax.mjs`: 21/21 within $1).
  - Checks that throw if they fail, every year, to $0.05: each account's identity; each asset's
    value and mortgage identities; **each loan's identity** (start + interest − interest paid +
    drawn − repaid − payoff = end, never below 0); **a draw never leaves a loan above its
    limit**; no loan on a property not held; the household identity with Stage D's terms (draws +
    fixed income + `assetCashInNom` + `borrowedNom` − tax − deposits − contributions −
    (`assetCashOutNom` − `purchaseShortfallNom`) − `loanRepaidNom` − `loanExtraInterestNom` =
    need − `shortfallNom`). All pass.
  - Before the household was written, the modified calculator was run on the assets reference
    plan's inputs: every one of that file's 212 columns came out identical, and the 44 new loan
    columns were all 0.
- `expected-rows.csv`: one row per year, 2026 to 2052 (27 rows, 175 columns since Stage G).

Notes are numbered `[Dxx]` and referred to from the code. `[Axx]` and `[Nxx]` are carried over
from `tests/fixtures/reference-plan-assets/NOTES.md` unchanged.

## Regenerating

```sh
node tests/fixtures/reference-plan-borrowing/calculator/run.mjs            # writes expected-rows.csv
node tests/fixtures/reference-plan-borrowing/calculator/run.mjs --summary  # and prints each year
node tests/fixtures/reference-plan-borrowing/calculator/check-tax.mjs      # tax cases, 21/21
npx vitest run tests/reference/referencePlanBorrowing.test.ts
```

## The household

Morgan and Robin, a retired couple in Ontario. Their savings are small next to their home and
their spending, and they hold a cottage with a mortgage and a HELOC.

| | Morgan (spouse index 0) | Robin (spouse index 1) |
|---|---|---|
| Born | June 1955, F (71 in 2026) | January 1960, M (66 in 2026) |
| Retired | 2016 (the first retirement: phases count from it) | 2020 |
| Life expectancy target | 79: dies at the end of 2034 (first death) | 92: dies at the end of 2052 (last death) |
| CPP | $1,400/month at 65, started at 65 | $1,000/month at 65, deferred to 70 (2030) |
| OAS | 65, 40 years in Canada | 70 (2030), 32 years in Canada (partial) |
| Accounts | `rrsp-0-1` $60,000 (already a RRIF: conversion age 65), `tfsa-0-1` $20,000 (room $10,000), `nonreg-0-1` $15,000 (Canadian stocks $10,000 at cost $8,000; bonds $5,000 at cost) | `rrsp-1-1` $30,000 (RRIF at 71), `tfsa-1-1` $10,000 (room $8,000), `nonreg-1-1` $5,000 cash at cost |

Spending: one total, $3,000 a month, phases from year 15 (2031) at 80% and from year 25 (2041) at
70%; `assetCostsExcluded: true`; survivor spending 100%. Investing: the Balanced mix, `steady`
shape, `bonds_sheltered_first`, rebalancing on, **the advisor fee level** (2%). Strategy
`registered_last`. No rule overrides, no DB pension, no one working.

| id | Kind, owner | Inputs |
|---|---|---|
| `home-1` | home, joint | $900,000, growth with inflation; property tax $5,500, insurance $1,800, maintenance $2,500 a year; **reverse mortgage**: limit 50% of the value, 6.8%, from age 70 |
| `cottage-1` | cottage, Morgan | $220,000, original cost $150,000, growth inflation + 0.5%; property tax $2,200, insurance $1,000; **mortgage held at the start** $70,000 at 3.4%, $1,400/month, **renewed in 2028 at 5.9%**; **HELOC**: limit 65% of the value, 7.2%, **$55,000 owing at the start**; **sold in 2038** |

### Why these numbers

- **Small savings, large costs.** About $140,000 of savings against a $36,000 need, about $13,000
  of property costs, $16,800 of cottage mortgage payments and the HELOC's interest: the accounts are
  drawn down in 2026 to 2028 and run out during 2029, so the loans start in 2029.
- **Robin defers CPP and OAS to 70 and the phases drop in 2031.** From 2031 the couple's income
  (both CPPs and OASes, Robin's increased for the deferral) exceeds the need at 80% plus the costs,
  and the cottage mortgage is paid off in 2030, so 2031 to 2034 have money left over, which repays
  the HELOC (D3).
- **Robin's own CPP at 70 ($1,420/month today) is near the cap on own CPP plus survivor benefit**
  (`federal.cpp.survivor.max_combined`, $1,531.56/month), so Morgan's death adds almost no survivor
  benefit while her CPP and OAS stop; with survivor spending at 100%, Robin is short from 2035 and
  borrows on the HELOC again until the cottage is sold.
- **The cottage is small next to its HELOC** at the 2038 sale ($299,725 against $167,305 owed), so
  the money left after the sale's gain tax lasts Robin about ten years; the advisor fee level keeps
  growth low enough for it to run out in 2049.
- **The reverse mortgage opens at 70** for Robin, the youngest owner, a few years after the start
  (2030); the limit (50%) and the HELOC's (65%) are far above what is ever owed, so no draw is
  stopped by a limit and the "HELOCs first" order alone decides which loan is drawn.

## Which year exercises which rule

| Rule | Years | What the rows show |
|---|---|---|
| D18: a HELOC owing at the start | 2026 | `cottage-1.loanStartNom` 55,000.00; its interest on the January 1 balance, 3,740.00 (= 55,000 × 7.2%), in `assetCashOutNom` and paid by the accounts in 2026 to 2028 |
| D6: a renewal of a mortgage held at the start | 2028 | payment from $1,400 to $1,443.99 a month (`mortgagePaymentsNom` 17,327.87); the mortgage still ends in 2030 as before (8,608.70 paid that year) |
| D1, D19: a year the accounts can't cover, borrowed month by month | 2029, 2030, 2035–2037, 2049–2052 | `borrowedNom` = the gap + `loanExtraInterestNom` (interest on what is drawn during the year); `shortfallNom` 0 |
| D5: a reverse mortgage before its age | 2026–2029 | `home-1.loanLimitNom` 0 while Robin is under 70; in 2029 the gap is drawn from the HELOC only |
| D4: HELOCs first | 2030, 2035–2037 | the reverse mortgage is open (`home-1.loanLimitNom` > 0) but every draw is on the HELOC |
| D3: a HELOC repaid from money left over | 2031–2034 | `loanRepaidNom` 4,491.47, 5,079.91, 5,715.37, 6,401.28; `surplusNom` 0 (all of it repays the HELOC); `loanExtraInterestNom` below 0, the interest saved by repaying during the year |
| D15: a first death with the loans carrying on | 2034 → 2035 | Morgan dies; the cottage (hers) passes to Robin (`ownerShare1` 1) with its HELOC ($90,979.07 owed), which carries on and is drawn again in 2035 |
| D14: a sale repays the loan | 2038 | `loanPayoffNom` 167,305.01 from the cottage's $299,725 sale; `saleProceedsNom` 132,420.92; the gain (149,725.94) taxed to Robin; the rest of the year's money saved (`surplusNom` 98,493.30) |
| D2: the limit follows the value | every year | `loanLimitNom` = limit share × January 1 value; 0 for the cottage from its sale |
| D3, D19: a reverse mortgage takes no payments | 2049–2052 | drawn once the accounts are empty again (2049 has both account draws and a draw); its interest, compounded twice a year, is added to the balance (`loanInterestPaidNom` 0) |
| D16: the last death with what is owed taken off | 2052 | `estate.propertyLoansNom` 42,837.58, taken off the probate base and the after-tax legacy (1,512,278.64) |

**Not exercised:** a draw stopped by a limit (so a shortfall left after borrowing), a balance
owed at the start above its limit, two loans of the same kind, a loan on a rental, a loan on a
property bought during the plan, a renewal of a mortgage taken at a purchase or downsize, a
renewal before a mortgage starts or after it ends, a downsize, a sale for less than what is owed
(A21), the reverse mortgage's youngest owner changing at a death, years when every living spouse
works (A28: no borrowing for living costs), purchases, DB pensions, rentals, and `fill_brackets` or
`early_rrsp`.

## Readings of the design

**(high impact)** marks a reading that changes cells by more than $1 if the engine reads the
design differently. The engine was matched (see the end): every reading below agrees with it.

- **D01. Monthly rates.** A HELOC's monthly rate is `rate ÷ 12` (D19, DD2); a reverse mortgage's
  is `monthlyRate(rate)` = (1 + rate/2)^(1/6) − 1, as for a mortgage.
- **D02. Renewals (high impact for the 2028–2030 mortgage cells).** On January 1 of the renewal
  year, after the year's events and before the year's schedule: `n = −ln(1 − i·B/P) / ln(1 + i)`
  with the January 1 balance B, the old monthly rate i and the old payment P, **not rounded to whole
  months**; the new payment is `B·i′ / (1 − (1 + i′)^−n)` at the new monthly rate i′. Rounding n
  would change the 2028 payment by a few dollars a month.
- **D03. "The youngest living owner".** The owners are the spouses with a share in the property
  who are alive that year; the age is the row age (year − birth year). Robin is the younger owner
  and outlives Morgan, so this and DD2's `fromYear` (latest owner birth year + `fromAge`) agree.
- **D04. A HELOC's interest on the January 1 balance (high impact).** `loanBaseInterestNom` = 12 ×
  balance × `rate ÷ 12` = balance × rate, worked out after a sale on January 1 (so 0 in the sale
  year), included in `assetCashOutNom` and so in the solve's target.
- **D05. The months (high impact).** After the solve, the year's gap (what the accounts can't
  cover, after the purchase shortfall) or its money left over (only when W = 0 [N27]) is divided
  by 12. In each month: interest is charged on every loan's opening balance first (a HELOC's is
  paid; a reverse mortgage's is added to its balance); the month's need is its share of the gap +
  each HELOC's interest − its January 1 share (`loanBaseInterestNom` ÷ 12), less its share of the
  money left over; a need above 0 is drawn from HELOCs, then reverse mortgages, in list order,
  each up to its limit less what it owes after this month's interest; a need below 0 repays
  HELOCs in list order up to what each owes, and the rest is left over.
- **D06. What a draw can't cover** stays a shortfall (`shortfallNom`), month by month. It does not
  happen in this plan.
- **D07. `surplusNom` is what is saved:** the money left after December (after HELOC repayment).
  `afterTaxCashNom` stays the solve's after-tax cash. In 2031–2034 `surplusNom` is 0 because all
  of the money left over repays the HELOC.
- **D08. `loanExtraInterestNom` is signed** (high impact for those cells only): the year's HELOC
  interest − the interest on the January 1 balance. It is above 0 in a year that borrows and
  below 0 in a year that repays ("interest saved by repaying during the year adds to the money
  left over").
- **D09. A sale repays the loan on January 1,** after the mortgage (D14): `loanStartNom` is the
  balance before the sale and `loanPayoffNom` takes it to 0; no interest is charged on it that year.
  The proceeds (`saleProceedsNom`) are the value − the mortgage payoff − the loan payoff; the gain
  is on the full value as before [A14].
- **D10. The estate (high impact).** `estate.mortgagesNom` stays the mortgages alone;
  `estate.propertyLoansNom` is what the loans owe on properties still held. The probate base takes
  off both (DD4: `atSecondDeath` counts what is owed in `realPropertyMortgagesNom`), and the after-tax
  legacy takes off both. An engine that adds the loans into `estate.mortgagesNom` would differ in
  that cell by 42,837.58.
- **D11. Columns.** As in the other reference files, then: `estate.propertyLoansNom` after
  `estate.afterTaxLegacyNom`; each asset's `loanStartNom`, `loanLimitNom`, `loanInterestNom`,
  `loanInterestPaidNom`, `loanDrawnNom`, `loanRepaidNom`, `loanPayoffNom`, `loanEndNom` after its
  `ownerShare1`; and the row's `borrowedNom`, `loanRepaidNom`, `loanExtraInterestNom` after
  `purchaseShortfallNom`. `tests/reference/referencePlan.test.ts` builds the same order with
  `differences(dir, { loans: true })`.
- **D12. The loan fields of a property with no loan** are 0, and a sold property's are 0 after its
  sale year, like the other asset fields [A17].

## Result against the engine (2026-12-04)

`npx vitest run tests/reference`: all four reference tests pass. Every cell of this file matches the
engine within $1; the largest difference is $0.12, in the reverse mortgage's balance in 2052
(`home-1.loanEndNom` and `estate.propertyLoansNom`), from the solver's $0.01 precision carried
through four years of compounding.

## GIS (Stage G) (2026-12-14)

Design amended 2026-12-13: "GIS and GAINS (Stage G)", decisions GS1 to GS5, the `YearRow` contract
(`gisNom`, `gainsNom`, `gisIncomeNom` after `oasNom`) and "Reference file". Built by a separate
session from those sections and `config/2026/federal.json` / `ontario.json` (`federal.gis.*`,
`ontario.gains.*`, `federal.oas.base_at_65`) only; no file under `src/` was opened. No rule value
is typed in. `inputs.json` is unchanged; the CSV now has 175 columns (three more per spouse).
`check-tax.mjs` still passes 21/21 and every account, asset, loan and household identity still
holds to $0.05. The same rules were built into `tests/fixtures/reference-plan/calculator/` (notes
N67 to N69 there); `gis.mjs` is the same file in both.

**What changed in the calculator.** New `gis.mjs` (`incomeForGis`, `gisCase`, `gisAndGains`).
`tax.mjs`: a `gis` income field, in total and net income, and taxable income = net − GIS − the
line 25200 loss. `plan.mjs`: GIS and GAINS before the solve, from the income carried from last
year; both in the fixed income of the solve and of the household identity; after the solve, the
income for GIS that next year uses.

- **G1. The rule as built.** As N67 in the couple plan's notes: the case from who is alive and
  whose OAS is paid this year (couple case in the first-death year, single from the next); GIS for
  the months OAS is paid (`12 − birthMonth` in the start year), GAINS for the same months; income
  for GIS = line 15000 total income after the split, less OAS (gross), GIS, all employee CPP, CPP2
  and EI and the employment exemption, never below 0; GIS in total and net income but deducted
  on line 25000, before line 25200: **the non-capital loss used is capped at net income − GIS**
  (also in the final return), so taxable income is never below 0. GAINS is not income.
- **G2. Readings taken.**
  - **(high impact) The first year** (GS4) uses that year's CPP, OAS (then taken off), DB, pay,
    rental operating income and cash yield, worked out before the solve: no RRIF minimum (an
    account withdrawal), no realized gain, no split. Morgan already gets OAS in 2026, so this sets
    2026's GIS: income for GIS $16,800.00 (CPP only), GIS $10,154.30, GAINS $147.75. Counting the
    RRIF minimum, or the solved year's whole income, would give much less.
  - GAINS is not subtracted from total income (never in it); the surplus split stays CPP, OAS, DB
    and pay (as worded); `gisIncomeNom` is written for every living spouse every year (their own
    last-year income), 0 for a dead spouse. As N68.
- **G3. What the rows exercise.** All three cases:
  - **spouse gets no OAS:** Morgan 2026, 2027 and 2029 (Robin's OAS starts in 2030);
  - **both get OAS:** 2030 (Morgan and Robin), Robin's first year 11 months (born January);
  - **single:** Robin from 2035 (Morgan dies at the end of 2034), every year to 2052 except 2039
    (2038's income is high: a large draw that year).

| Spouse, year | `gisIncomeNom` | `gisNom` | `gainsNom` |
|---|---:|---:|---:|
| Morgan 2026 (first GIS year) | 16,800.00 | 10,154.30 | 147.75 |
| Robin 2026 | 0.00 | 0.00 (no OAS until 2030) | 0.00 |
| Robin 2030 (her first GIS year) | 0.00 | 3,459.77 | 0.00 |

GIS years: Morgan 2026, 2027, 2029, 2030; Robin 2030, 2035–2038, 2040–2052. No GIS for Morgan in
2028 (2027's combined income, $30,967.77 + $27,687.75, is above the spouse-gets-no-OAS cut-off)
or 2031–2034 (both-get-OAS case: combined income above its cut-off). GAINS is paid only in 2026.

319 cells change, from 2026 to 2052. Estate (2052): probate $22,910.77 (was $22,268.20),
after-tax legacy $1,664,367.21 (was $1,512,278.64).

**Result against the engine:** `npx vitest run tests/reference` passes: every cell of this file
matches within $1. (An early run differed in 2026 only: the first-year income left OAS out of
total income but still took it off, giving $7,650; fixed in the calculator, not to match the
engine: the design takes OAS off a total that includes it.)
