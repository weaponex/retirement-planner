# One-person reference plan (Stage S): notes on the design's ambiguities

This folder holds the third protected reference plan, for Stage S (design decision S4, "One-person
plans (Stage S)", SS8):

- `inputs.json`: a made-up widowed Ontario person (`PlanInputs`, schema version 1, plan start
  2026, `spouses` with one entry). No real household data.
- `calculator/`: an independent calculator in plain Node JavaScript, written from
  `docs/designs/retirement-planner.md` (One-person plans, S1–S4, SS1–SS8, Data contracts, Death and
  estate, Assets at death, The year solver, Verification), `docs/units-and-conventions.md`,
  `config/2026/*.json`, `config/SOURCES.md` and `tests/fixtures/tax-cases*.json` only. It starts
  from a copy of `tests/fixtures/reference-plan-assets/calculator/` (its `assets.mjs`, `tax.mjs`
  and `config.mjs` unchanged); no engine code, engine tests, reference tests or e2e tests were
  read, and the app was not run.
  - `run.mjs` (entry point) writes `expected-rows.csv`:
    `node tests/fixtures/reference-plan-single/calculator/run.mjs` (add `--summary` for a
    per-year printout).
  - `plan.mjs`: the year loop, with the Stage S changes marked `[Sxx]`; `assets.mjs`, `tax.mjs`,
    `config.mjs`: as in the assets plan.
  - `check-tax.mjs` checks `tax.mjs` against `tests/fixtures/tax-cases.json` and
    `tests/fixtures/tax-cases-assets.json` (a net income below 0 kept as a non-capital loss, and
    `lossDeductionNom` deducted at line 25200): **25/25 within $1**.
  - `plan.mjs` and `assets.mjs` run every yearly check the assets calculator runs, to $0.05, and
    throw if one fails: each account's identity; each asset's value identity and mortgage identity
    (never below 0); a sold or not-yet-bought asset holds $0; the Stage A household identity (draws
    + fixed income + pay after tax + cash yield + `assetCashInNom` − tax − deposits −
    contributions − (`assetCashOutNom` − `purchaseShortfallNom`) = need − `shortfallNom`); cash
    meets the solve target unless a shortfall is recorded; no negative balance, cost or TFSA room.
    **All pass in every year.**
- `expected-rows.csv`: one row per year, 2026 to 2053 (**28 rows, 116 columns**), with the same
  column scheme as `reference-plan-assets/expected-rows.csv` (both spouse slots; the assets plan has
  212 columns only because it has more accounts and assets). Every `spouse.1.*` cell is `0.00` or
  `false` in every row.

Notes are numbered `[Sxx]` and referred to from the code. Notes carried over from the assets
plan keep their `[Axx]` and `[Nxx]` numbers (see `../reference-plan-assets/NOTES.md`; they are not
repeated here). **(high impact)** marks a reading that moves a cell by more than $1 if the engine
reads the design differently.

## The person

| | Robin (spouse index 0) |
|---|---|
| Born | June 1960, F; 66 in the 2026 row |
| Widowed | before the plan start; survivor income already being paid |
| Retires | `retirementYear` 2026: retired for the whole plan, no working years, no pay |
| Life expectancy target | 93: dies at the end of 2053 (the plan's last year) |
| Own CPP | $800/month at 65, **deferred to 70** (starts July 2030); $1,136/month today at 70 |
| CPP survivor benefit | `survivorIncome.cppMonthlyToday` $480 (with own CPP, $1,616/month today, over the $1,531.56 cap) |
| Workplace pension survivor share | `survivorIncome.dbAnnualToday` $9,000, `dbIndexing` 'fixed', `dbIndexRate` 1.5% |
| OAS | started at 65 (already paid), 40 years in Canada; the 75+ increase from July 2035 |
| Accounts (all owner 0) | `rrsp-0-1` $380,000 (RRIF at 71, in 2031); `tfsa-0-1` $95,000 (room $12,000); `nonreg-0-1` $140,000 (Canadian stocks $60,000 at cost $38,000; U.S. stocks $40,000 at cost $30,000; bonds $40,000 at cost $41,000). No contributions. |
| DB pensions of their own | none (`dbPensions` empty) |

Spending in "one total" mode, $3,900 a month, phases from year 10 at 85% (2036) and year 20 at
75% (2046); `assetCostsExcluded: true`; no `workingMonthlyToday` (nobody works). Estate:
`survivorPct` 70 kept in the file but not used (One-person plans, "Inputs"), legacy goal $200,000
(not used by the rows). Investing: the Balanced mix, `steady` shape, `bonds_sheltered_first`
preset, rebalancing on, index-ETF fees, no return override. Strategy `registered_last`. No rule
overrides.

### Owned assets (both owner 0; no joint ownership, no events)

| id | Kind | Inputs | What it exercises |
|---|---|---|---|
| `home-1` | home | owned now, $780,000, growth with inflation; property tax $4,800, insurance $1,500, maintenance $3,000 a year | Costs indexed; the principal residence (no deemed gain at death); a sole-owned home passing through the estate (in the probate base) |
| `rental-1` | rental | owned now, $520,000, `originalCostPaidNom` $310,000, growth with inflation; **mortgage held at the start: $180,000 at 4.79%, $1,400/month (nominal)**; rent $2,300/month, other expenses $1,200, property tax $3,600, insurance $1,300, maintenance $2,000 a year | Half-yearly compounded schedule on a held, never-indexed mortgage; interest deducted from rent (operating income $11,144.81 in 2026, rising); the mortgage paid off in 2040 with the last payment capped ($16,652.69 of payments that year), then no payments; the deemed sale at death with a $620,516.59 capital gain |

### What the rows exercise

A one-person plan carried as two slots with slot 1 never alive (SS "How one person is carried");
survivor CPP rising with inflation from the plan start; **the combined cap binding from 2031** (own
CPP $15,124.75 + survivor CPP capped to $5,266.50 = $20,391.26, the cap × 12 × inflation) and in
every year after; the workplace survivor share growing at its fixed 1.5% and taken as eligible
pension income (pension credit); single-filer tax with no split search (`splitShare` 0 every
year); non-registered draws first (2026–2030), then RRSP draws taxed as ordinary income (2030–2031),
the RRIF opening in 2031 with no minimum, and RRIF minimums from 2032 (forced draws); surplus years
from 2041, after the rental mortgage is paid off, with the surplus deposited to the TFSA within
room; the spending phases in 2036 and 2046; and the person's death as "the second death" in 2053:
deemed registered income $131,440.12, deemed gains $620,516.59 (the rental), final-return tax
$214,506.77, probate $34,144.37 on the home and the rental, after-tax legacy $3,114,372.69.

Not exercised: shortfalls (`shortfallNom` 0 every year), purchases, sales, downsizing, A30's
selling and buying costs, a non-registered balance at death (the account is empty from 2030 and
every surplus fits in the TFSA's room), the OAS clawback, a rental operating loss, survivor
indexing 'full' or 'none', a person who is still working, and the other two strategies. The
calculator throws rather than guess for a plan with two spouses, any account or asset not owned by
the person, a survivor DB share not indexed 'fixed', or a DB pension of their own.

## Most important readings (high impact)

1. **The survivor DB share's amounts [S06].** With 'fixed', `dbAnnualToday` is the amount paid
   in the plan's first year (2026: $9,000.00), not converted with the deflator, and it grows by
   `dbIndexRate` each year after (2027: $9,135.00; 2053: $13,453.20). Reading it as today's
   dollars that also grow with inflation (as 'full' does) changes every `dbNom` cell from 2027.
2. **The cap in own CPP's first year [S05].** Own CPP starts in July 2030 and pays 6/12 of the
   year ($7,406.83). The design's rule is `min(survivorCpp, max_combined − ownCpp)` on the year's
   amounts, so in 2030 the survivor benefit is not cut ($6,259.30 + $7,406.83 is below the yearly
   cap of $19,971.85). Capping month by month for the six months both are paid would cut 2030's
   `cppNom` by about $551. The cap binds from 2031 on either reading.
3. **The CPP survivor benefit is paid for the whole year from the plan start [S04].** Step 3's
   "survivor benefits (first year pro-rated by birth month)" is read as applying to a survivor
   benefit that starts after a first death in the plan, not to income already being paid. Pro-rating
   2026 by birth month would halve the survivor CPP and DB share in 2026 ($7,380 less).
4. **Where survivor income is reported [S07].** The survivor CPP is in `cppNom` (with own CPP),
   and the DB share is in `dbNom`. SS4 says "CPP as CPP income, the DB share as eligible pension
   income"; an engine that keeps either out of the row's `cppNom`/`dbNom` moves those cells by the
   full amount (the tax and every other cell agree either way).
5. **The absent slot's age is 0 [S02].** The design says slot 1 is "`alive: false` in every year"
   but gives it no birth year, so its `age` is written 0 (with every money cell 0). An engine that
   writes another value there differs in that cell in every row.
6. **No non-registered account for the absent slot [S09].** "A spouse with no non-registered
   account gets an empty one at the plan start" is read as applying to a person who is present:
   slot 1 owns nothing (SS "How one person is carried"), so there is no `nonreg-1-*` account and no
   column for one.

## All Stage S notes

- **S01. One person as two slots.** Slot 1 is absent: never alive, its death year 2025 (the year
  before the plan start), owning nothing, with no pay, CPP, OAS, pension, TFSA room, carried loss or
  non-capital loss. There is no first death: no first-death transfer, no handover of assets, no
  "sell at the first death", no computed survivor benefit, no survivor percentage on the need, and
  last year's split is never set. The split search is skipped (both spouses are never alive).
- **S02. The absent slot's row cells (high impact for `spouse.1.age`).** `age` 0, `alive` false,
  every money cell 0, `splitShare` 0, in every row.
- **S03. Survivor CPP growth.** `cppMonthlyToday` × 12 × (1 + inflation)^(year − 2026): $5,760.00
  in 2026, $5,880.96 in 2027 (SS2: "the CPP amount × 12 as a yearly amount"; SS3: "grown with
  inflation from `planStartYear`").
- **S04. No first-year pro-rating of survivor income (high impact):** finding 3. Both the CPP
  survivor benefit and the DB share are paid for all of 2026 and every year to the death year
  (they "stop at the person's death", which is at the end of the death year, so 2053 is paid in
  full).
- **S05. The combined cap (high impact for `cppNom` in 2030):** finding 2. The cap is
  `federal.cpp.survivor.max_combined` × 12 (monthly config, N41), indexed like other indexed values
  (rebased to 2026, then the deflator). It applies only in years when own CPP is above 0: the
  survivor amount becomes max(0, min(survivor, cap − own CPP)), and own CPP is never reduced.
  Before 2030 the survivor benefit is uncapped. Values: 2031 $5,266.50 survivor + $15,124.75 own;
  2053 $32,211.45 in total.
- **S06. The DB share's indexing (high impact):** finding 1. "The DB share as a DB pension's
  indexing" (SS2) and "With `fixed` or `none`, they are the nominal amounts on the pension
  statement at the start age; `fixed` then grows by `indexRate` each year after the start"
  (Accounts, DB pension): the start is taken as the plan start, since the share is already paid.
  The `Today` suffix of `dbAnnualToday` is read as "the amount paid today", as for a 'fixed' DB
  pension's statement amount, not as an amount to convert.
- **S07. Survivor income in the row and in tax (high impact for the row cells):** finding 4. The
  survivor CPP is CPP income (`cpp` in the return; no pension credit) and the DB share is eligible
  pension income at any age (the pension credit; it would also be splittable, but no one is there
  to split with). Both count as fixed income in the surplus shares (all to the one person anyway)
  and in the household identity's fixed income.
- **S08. The person's death is the second death.** In 2053, after the price returns: the final
  return on the year's income plus deemed registered income (the RRIF) and deemed gains (the
  non-registered account, empty here, plus the rental's end value − its original cost; the home
  adds 0), taxed with `personalTax` as a single filer, less the year's step 5 tax; probate on
  non-registered balances + property − real-property mortgages; the after-tax legacy as in Death
  and estate step 5. Rows end at the person's death year (Units: "to the year the second spouse
  reaches their life expectancy target").
- **S09. Accounts of the absent slot (high impact for the column set):** finding 6. Only the
  person's three accounts exist.
- **S10. Retirement at the plan start.** `retirementYear` 2026 means no working year (a spouse
  works when the year is before their retirement year), so the need is the retirement spending
  from 2026, and spending phases and the growth-to-safety shape count from 2026 (year 0): 85% from
  2036, 75% from 2046.
- **S11. Benefits already started at the plan start.** OAS with `oasStartAge` 65 below the 2026
  row age is paid for the full year in 2026 with no deferral increase; the 75+ increase is
  pro-rated in 2035 (6/12, born in June). Own CPP at 70 is pro-rated in 2030 (July to December,
  6/12).
- **S12. The rental's held mortgage.** A mortgage held at the plan start, owned now, is a nominal
  amount and never indexed (Units, Assets); it is paid down from January 2026 on the half-yearly
  compounded schedule, the last payment capped at the balance plus that month's interest [A08];
  the end balance is 0 in 2040 and no mortgage cells are non-zero after. Operating income = rent −
  costs − other expenses − mortgage interest, all of it the person's `otherOrdinary`.
- **S13. A sole-owned home.** `owner: 0` (joint is not offered for one person). Principal
  residence: no gain on the deemed sale; its end value is in `propertyNom` and the probate base.
- **S14. Tax cases.** `check-tax.mjs` now also runs `tax-cases-assets.json` (the assets plan's
  checker ran only `tax-cases.json`), applying the line 25200 deduction and the floor at 0 with a
  kept loss as `plan.mjs` does.
