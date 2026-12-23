# Home reference plan (Stage HC): how it is built, and the design's unclear points

This folder is the sixth reference plan (design decision HC9, "Changes to the home (HC)"):

- `inputs.json`: a made-up Ontario couple (`PlanInputs`, schema version 1, plan start 2026).
- `calculator/`: an independent calculator in plain Node JavaScript, written from
  `docs/designs/retirement-planner.md`, `concepts_brief.md` and `config/2026/*.json` only.
  **No file under `src/`, `tests/unit/`, `tests/property/`, `tests/e2e/` or `tests/reference/` was
  opened, searched or run.** It starts from a copy of `tests/fixtures/reference-plan-borrowing/calculator/`.
  - `run.mjs` (entry point) writes `expected-rows.csv`; `plan.mjs` is the year loop; `assets.mjs` the
    properties; `tax.mjs` adds the Canada employment amount [H09]; `config.mjs` and `gis.mjs` are
    unchanged copies; `check-tax.mjs` differs in a comment only.
- `expected-rows.csv`: one row per year, 2026 to 2054 (29 rows, 170 columns).

Notes `[H01]` to `[H10]` are below. `[Dxx]` and `[Gx]` in the code are in
`tests/fixtures/reference-plan-borrowing/NOTES.md`, `[Axx]` and `[Nxx]` in
`tests/fixtures/reference-plan-assets/NOTES.md`.

## Regenerating

```sh
node tests/fixtures/reference-plan-home/calculator/run.mjs            # writes expected-rows.csv
node tests/fixtures/reference-plan-home/calculator/run.mjs --summary  # and prints each year
node tests/fixtures/reference-plan-home/calculator/check-tax.mjs      # tax cases, 21/21
```

## The household

| | Harper (spouse index 0) | Quinn (spouse index 1) |
|---|---|---|
| Born | April 1961 (65 in 2026) | September 1964 (62 in 2026) |
| Retired | 2024 (the first retirement: phases count from it) | 2030; gross pay $62,000 until then |
| Dies | end of 2043, at 82 (first death) | end of 2054, at 90 (last death) |
| CPP | $1,150/month at 65, started at 65 | $950/month at 65, started at 66 (2030) |
| OAS | 65, 40 years in Canada | 65, 40 years in Canada |
| Accounts | non-registered $650,000 (cost $490,000), RRSP $420,000 (a RRIF from 2026), TFSA $95,000 | non-registered $400,000 (cost $360,000), RRSP $380,000 (a RRIF from 2035), TFSA $80,000 |

Spending: one total, $7,000 a month, 85% from year 15 (2039), 75% from year 25 (2049); 70% for the
survivor. Balanced mix, `steady` shape, `bonds_sheltered_first`, the `robo` fee level,
`registered_last`. No DB pension, contributions, future events, care or rule overrides.

| id | Inputs |
|---|---|
| `home-1`, joint | $900,000 now, growth inflation + 1%; property tax $5,600, insurance $1,900, maintenance $3,000 a year; mortgage $210,000 at 4.6%, $1,450/month, renewed in 2033 at 5.2%; HELOC, limit 50%, 6.9%, $40,000 owed; **rented out in 2028** at $3,600/month, other expenses $2,400 a year; **sold in 2038**, selling costs 5% |
| `home-2`, joint | **bought in 2028** for $640,000 today, buying costs 2.5%; growth with inflation; property tax $4,300, insurance $1,500, maintenance $2,200; **downsized in 2041** to $430,000 today, selling costs 4.5%; **sold when Quinn turns 83 (2047)**, later selling costs 5.5%; then **rent of $2,300/month** (`housingAfter`) |

Timeline: 2028 move and purchase, 2030 second retirement, 2033 renewal, 2038 first sale, 2041
downsize, 2043 first death, 2047 second sale and first rent, 2054 last death.

### Why these numbers

- **The first sale comes before the downsize.** Money left over repays a HELOC (D3), and a downsize
  leaves a lot of money. This order lets the HELOC stay owed for all ten rental years, with no
  repayment hiding its interest.
- **Every year before 2038 draws from savings** beyond the required minimums, for the same reason.
- **Quinn still works in 2028 and 2029,** so rental income is also taxed on top of pay (A8).
- **Home-1 grows faster than inflation** and all three selling costs differ, so a mix-up shows.
- `workingMonthlyToday` ($7,000) is filled because the design asks for it while someone works. It
  is never used: the first retirement is before the plan starts.

## Which year tests which rule

| Rule | Years | What the rows show |
|---|---|---|
| Before the move, the home has no rent and its mortgage interest isn't deducted | 2026–2027 | `home-1.rentNom`, `operatingIncomeNom` 0 |
| HC2, HC7: the move | 2028 | no sale, gain or money moved; value, mortgage and HELOC carry on |
| HC2: a rental's income from the move | 2028–2037 | `operatingIncomeNom` = rent − costs − other expenses − mortgage interest, half to each spouse |
| D13: HELOC interest is paid but never deducted | 2028–2037 | `loanInterestPaidNom` 2,760.00 each year, not in `operatingIncomeNom` |
| D6: a mortgage renewal survives the move | 2033 | payments from 17,400.00 to 17,903.56 a year |
| PU1, A30: a purchase paid in full, with buying costs | 2028 | `home-2.purchaseCashNom`; `purchaseShortfallNom` 0 |
| HC7: only growth after the move is taxed | 2038 | `home-1.gainNom` 279,267.08 |
| A downsize, with selling and buying costs | 2041 | both in one `home-2` record; `gainNom` 0 |
| HC1: a sale after a downsize, with its own costs | 2047 | 5.5% off, not 4.5%; `gainNom` 0 |
| HC5: housing rent | 2047–2054 | `housingRentNom`; 0 in every earlier year |
| HC5: rent isn't scaled for a survivor or by the spending steps | 2047–2054 | rent grows 2.1% in 2049, when the spending step cuts the need |
| The end of the plan with no property | 2054 | `estate.propertyNom`, `mortgagesNom`, `propertyLoansNom` 0 |

**Not tested:** a move that can't be paid for (HC4), a downsize left out (PU3, HC6), a sale at the
first death or when care starts, rent stopping for care or for another home, dying while the home is
a rental, `{ none: true }`, a rental loss, a renovation, a new mortgage at a purchase or downsize.

## Hand check of the key years

Worked out again from `inputs.json` with closed formulas, not with the calculator, and compared
with the CSV: every figure below matches to the cent, except where rounding of the CSV's own cells
adds one. f(y) = 1.021^(y − 2026); home-1's growth
factor is 1.021 × 1.01 = 1.03121.

**2026, Quinn's pay**

| Figure | Working | Result |
|---|---|---:|
| Canada employment amount | 1,501 (below the $62,000 pay) × 14%, off federal tax | 210.14 |
| `payNom` | 48,416.01 without it + 210.14 | 48,626.15 |

**2028, the move**

| Figure | Working | Result |
|---|---|---:|
| Home-1's value, and its new tax cost | 900,000 × 1.03121² | 957,054.66 |
| Mortgage owed | $210,000 after 24 payments | 193,634.05 |
| Rent | 3,600 × 12 × f | 45,033.45 |
| Costs and other expenses | (10,500 + 2,400) × f | 13,447.49 |
| Mortgage interest | 17,400 paid − 8,758.42 of balance repaid | 8,641.58 |
| Operating income | rent − costs and other expenses − interest | 22,944.39 |
| Home-2's price | 640,000 × f | 667,162.24 |
| Paid for home-2 | price × 1.025 | 683,841.30 |
| `assetCashOutNom` | 683,841.30 + 13,447.49 + 17,400 + 2,760 HELOC interest + 8,339.53 home-2 costs | 725,788.31 |

The gains taxed that year (136,872.30 and 47,821.95) come from selling investments to buy home-2,
none from the move.

**2038, the first sale**

| Figure | Working | Result |
|---|---|---:|
| Sale price | 900,000 × 1.03121¹² | 1,301,391.30 |
| Selling costs | 5% | 65,069.57 |
| Mortgage repaid | balance after 144 payments, 60 of them at the renewed $1,491.96 | 86,333.66 |
| HELOC repaid | | 40,000.00 |
| `saleProceedsNom` | price − costs − mortgage − HELOC | 1,109,988.08 |
| **Taxed gain** (`gainNom`) | 1,236,321.74 after costs − 957,054.66 | **279,267.08** |

Each spouse reports half, 139,633.54, inside `realizedGainsNom` (141,463.40 and 140,724.27; the rest
is from rebalancing). Tax is 25,398.38 and 25,575.62. $1,047,855.79 is left over and saved.

**2041, the downsize**

| Figure | Working | Result |
|---|---|---:|
| Sale price | 640,000 × f | 874,110.03 |
| `saleProceedsNom` | × 0.955 | 834,775.08 |
| New home | 430,000 × f | 587,292.68 |
| Paid for it | × 1.025 | 601,975.00 |
| `gainNom` | a home | 0.00 |

**2044, Quinn's first year as survivor**

| Figure | Working | Result |
|---|---|---:|
| Quinn's own CPP | 950 × 12 × f × 1.084 (started at 66) | 17,963.77 |
| Percentage part | 60% × Harper's pension at 65 (1,150 × 12 × f) | 12,036.32 |
| Reduction | 40% × the lesser of 12,036.32 and Quinn's pension at 65 (16,571.74) | −4,814.53 |
| `cppNom` | below the combined cap of 1,531.56 × 12 × f = 26,716.44 | 25,185.56 |

**2047, the second sale and the first year of rent**

| Figure | Working | Result |
|---|---|---:|
| Sale price | 430,000 × f | 665,287.00 |
| `saleProceedsNom` | × 0.945, all to Quinn | 628,696.22 |
| `gainNom` | a home | 0.00 |
| `housingRentNom` | 2,300 × 12 × f | 42,702.14 |
| `spendNeedNom` | 84,000 × 85% × 70% × f | 77,328.01 |

In 2049 the need falls to 71,126.37 (75% step) while rent rises to 44,514.46.

**2054, the last death**

| Figure | Working | Result |
|---|---|---:|
| `housingRentNom` | a full year | 49,388.96 |
| Accounts at the end | | 5,127,946.23 |
| Final-return tax | from the calculator, not worked again by hand | 625,488.67 |
| Probate | 1.5% × (3,589,757.57 non-registered − 50,000) | 53,096.36 |
| After-tax legacy | accounts − final-return tax − probate | 4,449,361.19 |

## Checks

- The calculator stops with an error if any of these fails in any year, to $0.05: cash in equals cash
  out; each account, property, mortgage and loan adds up within the year, and starts the next year
  where it ended; sale proceeds equal the price less costs and what is repaid. It also stops if a
  year is short, a purchase can't be paid, GIS or GAINS is paid, two homes are held, or a home has
  rent or a taxed gain (HCR-4).
- Cash in and out was added up again from the CSV alone: at most $0.02 off in any year (rounding).
- Run on the borrowing plan's inputs, with the "no GIS" and "no short year" stops off and its columns
  restored, the calculator gives that plan's `expected-rows.csv` byte for byte. That run can't test
  H09 or H10: nobody works there, and its survivor is at the combined cap with or without the reduction.
- `check-tax.mjs`: 21/21 within $1.

## Readings of the design

**(unclear)** marks a point the design leaves open or states in two ways.

- **H01. The kind is read from the state.** Rent, other expenses and the taxed gain follow the kind
  in the year's state, so `rentOut`'s amounts count from the move only. All of the property's yearly
  costs are deducted from then on, as for any rental.
- **H02. Order on January 1:** sales, the move, purchases, then the renewal, loan limits and the
  mortgage schedule. So 2028 is a full year of rent, of home-2's costs and of deducted interest.
- **H03. The tax cost at the move** is the January 1 value, before that year's growth, with no
  selling cost taken off.
- **H04. Purchases** are paid in full from savings (2028) or sale money (2041), so nothing is judged
  under PU1.
- **H05. Which selling cost applies (unclear for the downsize).** HC names only
  `laterSellingCostPct`, for the sale after a downsize. Reading: `sellingCostPct` stays the downsize's
  own (A30), and is also the later sale's when there is a `rentOut`. The one `buyingCostPct` covers
  both the 2028 purchase and the downsize's new home, as A30 says.
- **H06. Is housing rent in `assetCashOutNom`? (unclear; the one to check first.)** The contract's
  list for that column doesn't name it. But HC says rent is paid "the way a home's yearly costs
  are", the work list says "housing rent in the year's cash out", and the solve's target is the need +
  `assetCashOutNom` + contributions, with no other term. Reading: **it is included**, and also shown
  alone in `housingRentNom`. It is not in `spendNeedNom`. If the engine keeps it apart, only
  `assetCashOutNom` in 2047 to 2054 differs, by exactly `housingRentNom`; no other cell changes.
- **H07. Whose rent, and from when (unclear).** `housingAfter` sits on each home. Reading: the home
  left last decides, so home-2's is used. Home-1 has none, because another home is bought in the
  year of its move. Rent is a full year's in the year of the sale (January 1) and in the year of the
  last death (deaths are at year end).
- **H08. Columns (partly unclear).** The borrowing file's, in its order, for this plan's ids, then
  `housingRentNom` last; the design gives no place for it, so this follows the task. The borrowing
  file's `gisNom`, `gainsNom` and `gisIncomeNom` are **left out**, because this plan gets neither
  benefit (design, "Reference file"). No column shows selling or buying costs (A30), the change of kind
  or the tax cost.
- **H09. The Canada employment amount** (design, "The federal calculation", line 31260): a federal
  credit amount of min(gross pay, `federal.credits.employment.amount`), with the other credits. It is
  in both returns of A8, so it raises `payNom`. The tax on other income moves only because less has
  to be drawn. Nobody contributes from pay in this plan, so the E12 deduction isn't built; the
  calculator stops if an RRSP or LIRA would receive a contribution.
- **H10. The CPP survivor benefit** (design, "CPP survivor benefit"): from the deceased's pension at
  65, without their start adjustment. While the survivor's own CPP is paid, the percentage part falls
  by 40% (`federal.cpp.survivor.own_pension_offset`) of the lesser of itself and the survivor's own
  pension at 65; then the combined cap applies, to the survivor's own pension as paid.

## Correction (2026-12-23)

The first version copied two rules from the borrowing plan's calculator that are older than the
design: it had no Canada employment amount, and no reduction of the survivor benefit. The session
that asked for this plan named the two rules, and gave no figures. Both were rebuilt from the design
and `config/` alone. `inputs.json` didn't change. In the rows, 1,078 cells changed: 2026 to 2043
because Quinn's higher pay means smaller draws, 2044 on mainly because Quinn's CPP is lower (25,185.56
in 2044, was 26,716.44, which was the cap). The after-tax legacy is 4,449,361.19 (was 4,461,771.04).
No property, housing rent or spending figure changed.

The other copied rules this household uses were read against the current design, and no other
difference was found: CPP and OAS amounts and first years, the 75+ increase, the clawback, federal
and Ontario tax, payroll deductions, returns and fees, rebalancing, RRIF conversion and minimums,
TFSA room, the order of draws, pension splitting, surplus, spending steps and the survivor share, the
first-death transfers, the final return, probate and the legacy.
