# Reference plan: notes on the design's ambiguities

This folder holds the stage 3 reference plan (design file 53), rebuilt for Stage A on 2026-11-30
(design decision A7; see [Stage A rebuild](#stage-a-rebuild-2026-11-30)):

- `inputs.json`: a made-up Ontario couple (`PlanInputs`, schema version 1, plan start 2026).
- `calculator/`: an independent calculator in plain Node 22 JavaScript, written from
  `docs/designs/retirement-planner.md`, `docs/units-and-conventions.md`, `config/2026/*.json`,
  `config/SOURCES.md`, `AGENTS.md` and `tests/fixtures/tax-cases.json` only (the Stage A rebuild also
  read the existing files in this folder). No engine code, engine
  tests, tools or git history were read.
  - `run.mjs` (entry point) writes `expected-rows.csv`:
    `node tests/fixtures/reference-plan/calculator/run.mjs` (add `--summary` for a per-year printout).
  - `check-tax.mjs` checks `tax.mjs` against `tests/fixtures/tax-cases.json`: all 21 cases match
    within $1 (`node tests/fixtures/reference-plan/calculator/check-tax.mjs`).
  - `assets.mjs` is the owned-asset step (Stage A): only what this plan exercises; anything else throws.
  - `plan.mjs` checks the account, asset and household identities from the design's Verification
    section every year, to $0.05, and throws if one fails. They all pass.
- `expected-rows.csv`: one row per year, 2026 to 2059 (34 rows, 145 columns since Stage G).

Where the design was unclear I took the most literal reading I could find and recorded it below.
Each note gives the reading used and, where it matters, the alternative. Code comments in
`plan.mjs` point here as `[Nxx]`. The notes marked **(high impact)** change cells by more than $1
if the engine reads them differently.

## The couple

| | Avery (spouse index 0) | Jordan (spouse index 1) |
|---|---|---|
| Born | February 1964 | August 1967 |
| Retires | 2028 (age 64): the first retirement | 2030 (age 63) |
| Life expectancy target | 85: dies at the end of 2049 (first death) | 92: dies at the end of 2059 (second death) |
| CPP | $1,050/month at 65, starts at 65 (2029) | $900/month at 65, deferred to 70 (2037) |
| OAS | deferred to 67 (2031), 40 years in Canada | starts at 65 (2032), 32 years in Canada (partial OAS) |
| Gross pay while working (Stage A) | $0 (works 2026–2027 with no pay) | $70,000 (2026–2029) |
| Accounts | RRSP $380k (converts at 71, 2035), TFSA $95k, non-registered $190k (Canadian stocks with a $50k gain, bonds with a $1k loss, U.S. stocks with a $12k gain) | RRSP $310k (converts at 65, 2032), LIRA $150k (converts to a LIF at 66, 2033, with the 50% unlock), TFSA $80k, non-registered $40k |
| DB pension | $28,000 lifetime + $6,000 bridge to 65, from 64; `fixed` indexing at 1.5%; 60% to the survivor | none |

Household: spending in "one total" mode, $8,600 a month (phases at years 10 and 20 at 90% and 80%),
living costs while working $5,000 a month (2026, 2027), survivor spending 40%, a joint home
worth $650,000 (owned asset `home-1`, growing with inflation), a $500,000 legacy goal (not used by the rows). Investing: a
custom mix (20/20/10/5/35/10), `gradual_shift` shape, `bonds_sheltered_first` preset, rebalancing
on, index-ETF fees, one return override (U.S. stocks 6.6%, within the optimistic-return margin).
Withdrawal strategy `registered_last`.

What the rows exercise: two working years (2026, 2027) run through the year solver (Stage A), with
living costs, pay after tax, contributions paid from the year's cash and the non-registered accounts
no longer drawn to pay them (A28: their gap is a shortfall), and the first rebalance realizing a gain and a loss; two mixed years (2028, 2029)
with Jordan still working, paid, taxed under A8 and contributing; RRSP → RRIF (2032, 2035); LIRA → LIF with
the unlock into an existing RRIF (2033); an unconverted RRSP drawn as a lump sum (2034); the
non-registered accounts drawn down first (2028–2035); registered draws pro rata across both spouses
(2034–2037) with the LIF capped at its maximum (2035); RRIF and LIF minimums; the pension split in
both its eligibility cases (DB at 64–65, RRIF from 65); surpluses into the TFSA and, once room is
full, the non-registered account (2054–2059); the DB bridge and its last partial year; birth-month
pro-rating of CPP, OAS, DB and the OAS 75+ increase; the first death with the inherited RRIF, LIF,
TFSA and non-registered accounts, the capped CPP survivor benefit and the DB survivor share; the
final return with deemed registered income, deemed gains and a clawback recomputed on the full
return; the home as an owned asset (growth, the joint handover at the first death, its end-of-year
value in the estate) and probate without the final-return tax (A12).

Not exercised: TFSA draws, shortfalls in retired years, purchase shortfalls, the clawback in a living year, `fill_brackets`,
`early_rrsp`, rebalancing off, same-year deaths, stage 2 decisions 11 (unlock with no RRSP/RRIF) and
12 (a spouse with no non-registered account), spending categories, rule overrides, `full` and
`none` DB indexing, and a plan start later than the config's tax year (`rebaseConfig` is
implemented, but its factor is 1 here). The calculator throws rather than guess for decisions 11
and 12 and same-year deaths.

## Most important findings

The Stage A findings come first, in [Stage A rebuild](#stage-a-rebuild-2026-11-30). The list below
is from the stage 3 build; items 2 to 4 describe the working-year path that Stage A removed.

1. **(high impact) Ties in the split search are decided by floating-point noise [N30].** In
   2042 and 2043, transferring 25% or 30% of Avery's pension income gives the same household tax
   (both spouses in the same bracket, all credits fully used); the difference is rounding noise.
   With an exact `<` comparison the calculator picks 30%; with a tie tolerance it picks 25% (the
   design's "on a tie, the smaller transfer"). Household tax is the same either way, but each
   spouse's `taxNom` and `taxableIncomeNom` move by about $826 and $3,175, and `splitShare` differs.
   The design needs a tie tolerance (the calculator uses $0.000001). Ties like this will be common:
   any year where both spouses face the same marginal rate.
2. **Tax at the working marginal rate [N06] — decided by the author on 2026-11-24.** The rate
   applies to taxable amounts (gains at the inclusion rate; eligible dividends at their cash amount,
   not grossed up), floored at 0. The first version used the full gain.
3. **(high impact) Contributions [N05].** "Land at the end of the year" conflicts with the working-
   year list, where contributions (step 5) come before price returns (step 6). The calculator adds
   them after price returns. Contributions also stop at the first retirement for both spouses,
   because only the working-year path has a contribution step, so Jordan's contributions in 2028
   and 2029 are dropped.
4. **(high impact) The working-year cash yield after tax [N07]:** recorded as a deposit (so the
   working-year household identity holds), not as `reinvestedYieldNom`.
5. **Sheltered yields in working years [N08]** are not listed in the working-year steps; the
   calculator reinvests them as in retired years (otherwise every RRSP would earn only its price
   return before retirement).
6. **Per-spouse columns the design names but doesn't define:** `splitShare` [N02],
   `realizedGainsNom` [N24], `taxableIncomeNom` [N25], `afterTaxCashNom` [N26], the dead spouse's
   `age` [N03], and whether survivor benefits go in `cppNom` and `dbNom` [N12, N14].
7. **The order of reinvested yield, surplus deposits and price returns [N21]**, and whether the
   unlocked LIRA half counts in the RRIF's minimum that year [N11].

## All notes

### CSV and columns

- **N01. Number format.** "Numbers are plain decimals with at least 2 places": every numeric cell
  is written with exactly 2 places, including `year`, `age` and `splitShare` (so `2026.00`,
  `62.00`, `0.25`). `-0.00` is written `0.00`. Booleans are `true`/`false`. Values are rounded to
  cents only when written; all intermediate values keep full precision.
- **N02. `splitShare` is per spouse.** The `YearRow` lists `splitShare` inside each spouse. The
  transferring spouse's cell holds the share (0 to 0.5) and the receiving spouse's cell holds 0. No
  split, a dead spouse or a working spouse gives 0 in both. The share is `k × SPLIT_STEP`, so it
  can be 0.15000000000000002 internally; written with 2 places it is exact. A test that compares
  this cell "exactly" should compare the written value.
- **N03. A dead spouse's columns.** `alive` is false and every money cell is 0. `age` keeps counting
  (year − birth year), because the design says the row age is "the age they reach during that year".
  Withdrawals from accounts the survivor inherited are in the survivor's `withdrawals.<id>` columns.
- **N04. Working years (before the first retirement). Superseded in Stage A by N51 and N56.** `payNom` is 0 (pay is outside the plan until
  the first retirement). `spendNeedNom`, `afterTaxCashNom`, `surplusNom` and `shortfallNom` are 0,
  because the year has no spending need and the design defines no after-tax cash for it.
  `cashYieldNom` is the non-registered yield, as in retired years.

### Working years

- **N05. Contributions. Changed in Stage A, see N57.** Added at the end of the year, after price returns, so they earn nothing in
  the year they land. Each account gets its own contribution (indexed by the deflator): an
  unconverted RRSP or LIRA keeps it, a converted one sends it to the owner's non-registered
  account (decision 9b), a TFSA takes it within room and sends the rest to the owner's first
  non-registered account by id, a non-registered account keeps it. All of these are
  `contributionsNom` of the account that receives them. Contributions happen only in working
  years (years before the first retirement), for both spouses: the retired-year solver has no
  contribution step. A still-working spouse's contributions after the first retirement are dropped.
- **N06. (Removed in Stage A: no working marginal rate; see N52.) Tax at the working marginal rate — decided by the author on 2026-11-24.** The base is
  pension-eligible + OAS + CPP + other ordinary + eligible dividends (the cash amount, not grossed
  up) + foreign dividends + capital gains × `federal.capital_gains.inclusion_rate`, with the gains
  taken after the year's losses and the carried-forward loss are netted, and the base floored at 0
  (`workingBase` in `calculator/tax.mjs`). It applies in working years and to a spouse still
  working in a retired-household year (C2), whose income includes their share of non-registered
  income and draws. (The first version used the full gain; with the included half, 2026's tax no
  longer exceeds the yield, so no working year has a forced sale [N07].)
- **N07. (Removed in Stage A: working years run through the year solver.) The yield after tax in a working year.** Per spouse: tax = rate × the working base of
  (yield + net taxable gain) [N06]. If the yield covers it, the rest is a deposit (`depositsNom`)
  into that spouse's non-registered account, in proportion to its holdings, before price returns.
  If not, the shortfall is sold from the same account (`drawsNom`, and the spouse's
  `withdrawals.<id>`), at average cost. That sale's gain is not taxed that year (decision 9a), but
  it is realized: it is in `realizedGainsNom` and nets against the carried-forward loss [N24]. It is
  not in `taxableIncomeNom`, because it is not taxed. This plan no longer exercises the forced sale;
  a scratch run with the old full-gain base gives Avery 11,226.06 in 2026 (a $226.06 sale gain). Using `depositsNom` keeps the design's working-year
  household identity true; `reinvestedYieldNom` is kept for sheltered accounts.
- **N08. Sheltered yields in working years** are reinvested, net of foreign withholding, before
  price returns, as in retired years.
- **N09. TFSA room.** The yearly limit (indexed, unrounded) and last year's TFSA withdrawals are
  added on January 1 of every year after the first, in working and retired years alike (step 0),
  not at the end of a working year. No limit is added in 2026 (decision 7). Room is per spouse and
  shared by their TFSAs.
- **N10. Step 0 runs in working years too** (conversions can happen before the first retirement;
  the stage 2 note says minimums are taken then). An account converts on January 1 of the first
  year its owner's row age is at least min(conversion age, `federal.rrif.latest_conversion_age`).

### Accounts, conversion and minimums

- **N11. The LIRA unlock.** Half of each holding moves, at its value, to the owner's first RRSP or
  RRIF by id (here `rrsp-1-1`, a RRIF since 2032), on January 1, before that RRIF's minimum is
  measured. So the RRIF's 2033 minimum (and its `startNom`) includes the unlocked amount. Every
  account's `startNom` is its balance after the first-death transfer, conversions and the unlock.
- **N12. CPP survivor benefit.** "A percentage of the deceased's pension" is read as the deceased's
  own CPP as it would be paid in that year: the full-year amount at their start age, indexed. The
  survivor's own CPP for the year plus the benefit is capped at `federal.cpp.survivor.max_combined`
  (indexed). The benefit is paid for full years from the year after the death (not pro-rated) and
  is included in the survivor's `cppNom` (and taxed as CPP).
- **N13. DB `fixed` indexing.** The lifetime and bridge amounts are the statement amounts at the
  start age and grow by `indexRate` for each year of the member's age above the start age. The first
  year pays (12 − birth month)/12 of both. The bridge's last year (the year of `bridgeEndAge`) pays
  birth month/12 of the indexed bridge (decision 13a).
- **N14. DB survivor share.** `survivorPct` × the lifetime amount (no bridge) as it would be in that
  year had the member lived (for `fixed`, indexed by the member's would-be age). Paid in full from
  the year after the death, included in the survivor's `dbNom` and counted as pension-eligible
  income.
- **N15. OAS.** Base × residence fraction × (1 + deferral rate × deferral months) × first-year
  fraction × (1 + 10% × the 75+ fraction), where the 75+ fraction is 0 before 75,
  (12 − birth month)/12 in the year of 75, and 1 after. So the 75+ increase applies to the deferred,
  partial-residence amount.
- **N19. A LIF's previous-year earnings** (for next year's maximum) = its reinvested yield − foreign
  withholding + price return. The design says "yield plus price return, after fees"; withholding is
  subtracted because it is a real loss to the account.
- **N20. Registered draws, pro rata.** The pro-rata weights are the balances after the year's
  minimums. A LIF's capacity is its maximum minus its minimum. A LIF's excess over its cap goes to
  the same owner's RRSP/RRIFs (in proportion to balance, each capped at its balance), then to the
  other spouse's registered accounts (same rule). An unconverted RRSP is part of the pool (a lump
  sum taxed as `otherOrdinary`, as in 2034).
- **N22. Deposits into an account** (surplus, working-year net yield, contributions) follow its
  current holdings in proportion; an empty account takes the year's overall mix. With rebalancing on
  this only affects that year's price return.
- **N23. Rebalance mechanics.** Targets come from `targetHoldings` at face value: classes in the
  fill order (cash, bonds, emerging, international, U.S., Canadian), each class filling the preset's
  groups in order, split across a group's accounts in proportion to each account's room not yet
  assigned. In a non-registered account each class is sold or bought separately: a sale realizes
  value − proportional cost for that class (average cost within the class), a purchase adds its cost.
  So the 2026 rebalance sells Avery's bonds at a $1,000 loss and U.S. stocks at a $12,000 gain.
- **N39. Initial state.** A non-registered account's `positions` set its holdings and cost (its
  `balanceToday` is ignored; here it equals the positions' total). RRSP, LIRA and TFSA balances are
  placed by the first rebalance. Each spouse's room is the sum of their TFSAs' `tfsaRoomToday`.

### The retired-year solve

- **N16. Pension splitting.** Eligible income = DB payments (lifetime, bridge) plus RRIF and LIF
  draws (minimums and solved draws) when the transferring spouse's row age is at least
  `federal.split.min_age_rrif`. The transferred amount moves from the transferor's
  `pensionEligible` to the receiver's `pensionEligible`, so the receiver gets the pension credit on
  it whatever their age. The search runs only when both spouses are alive and neither is working.
- **N17. Search candidates.** A direction is skipped when the transferor has no eligible income.
  Candidates are tried in order: 0, then for each share 5%…50%, spouse index 0 transferring then
  spouse index 1; a candidate replaces the best only if its household tax is lower by more than the
  tie tolerance [N30]. That gives "the smaller transfer, then spouse 1 transferring" on a tie
  ("spouse 1" is read as the first spouse, index 0).
- **N18. Household tax** in the search is the sum of both spouses' tax including the clawback; a
  working spouse's working-rate tax is included but does not change with the split.
- **N21. Order after the solve:** the year's draws are taken, then the sheltered yields (worked out
  on the January 1 holdings, decision 4) are added, then the surplus is deposited, then price
  returns apply to everything, including the reinvested yield and the surplus.
- **N26. `afterTaxCashNom`** = fixed income (including pay) + all draws + the non-registered cash
  yield − tax, before surplus deposits. With a surplus it is the need plus the surplus.
- **N27. Bisection** on [0, everything available], halving while the bracket is wider than $0.01
  (at most 40 steps) and returning the upper end, so cash meets the need and exceeds it by under a
  cent. A surplus exists only when no extra withdrawal was needed (W = 0); otherwise `surplusNom` is
  0 and the sub-cent excess is not deposited.
- **N28. Spending need** = 12 × the monthly total × the phase's `keepPct` × the deflator; phases
  count from the first retirement (2028 = year 0); the survivor percentage applies from the year
  after the first death.
- **N29. Split passes.** Pass 1 solves with last year's split (none in the first retired year);
  the search runs at the solved draws; if the best split differs, the year is solved again with it,
  up to 3 solves. If the third solve's search still prefers another split, the third solve's split
  and results stand. The year's split carries to next year.
- **N30. Tie tolerance in the split search: $0.000001** (see finding 1). Without it, 2042 and 2043
  differ (an exact comparison picks 30%).
- **N31. A spouse still working** (Stage A: taxed and paid as in N52) (C2) is not excluded from "registered last" draws: Jordan's
  non-registered account is drawn in 2028 and 2029, and its income is taxed at his working rate.
  His pay is `afterTaxPayToday` × the deflator.
- **N32. Surplus.** Split by each spouse's share of the year's RRIF and LIF minimums
  (`forcedDrawsNom`); with no minimums, by each living spouse's CPP, OAS, DB and pay (decision 10).
  Each share goes to that spouse's first TFSA by id within their room, then their first
  non-registered account by id. After the first death the survivor owns every account, so deposits go
  to `tfsa-0-1` first (decision 14).
- **N33. Forced draws** are the RRIF and LIF minimums only (the non-registered cash yield is not a
  draw).
- **N24. `realizedGainsNom`** = the year's net realized gain (gains − losses) from the rebalance and
  from sales, before the carried-forward loss is applied; it can be negative. Deemed gains at death
  are not in it. Decided by the author on 2026-11-24: a working-year forced sale's gain (the sale
  that pays tax above the yield) counts here and in the year's netting with the carried-forward
  loss, though it is not taxed again that year (decision 9a) [N07].
- **N25. `taxableIncomeNom`** = the T1 taxable income after the split: total income with dividends
  grossed up and gains at the inclusion rate, minus the OAS recovery tax. For a spouse taxed at the
  working rate it is the same T1 total (no clawback), even though their tax base is the working
  base [N06]. Confirmed by the author on 2026-11-24, as is N04 (working years have
  `afterTaxCashNom` and `surplusNom` of 0).
- **N34. Capital losses.** Each spouse's realized gains and losses for the year are netted first;
  a net gain is reduced by the carried-forward loss; a net loss adds to it. The update is made once,
  at the end of the year, with the final draws.

- **N46. Bracket thresholds never fall — decided by the author on 2026-11-24.** The top two
  Ontario thresholds are not indexed, so the indexed third threshold overtakes $150,000 in the 2040s
  and the table goes out of order (the first version then added a negative slice). After indexing,
  each row's `from` is at least the previous row's, in every bracket table (`makeCtx().brackets` in
  `calculator/config.mjs`). In this plan only the 2059 final return reaches those thresholds: the
  11.16% band is empty and 12.16% starts at the indexed third threshold, which lowers the final
  return tax by $998.35 compared with no floor.

### Deaths and the estate

- **N35. First-death transfer** happens on January 1 of the year after the death, before the
  conversions (decision 5). The deceased's carried loss is dropped; the survivor's TFSA room is
  unchanged; last year's split is reset to none.
- **N36. Final return.** On end-of-year balances: deemed registered income = every RRSP, RRIF, LIRA
  and LIF balance (`otherOrdinary`); deemed gains = max(0, Σ(value − cost) over non-registered
  positions − the carried-forward loss after this year's update); these are added to the deceased's
  income for the year (as taxed in step 5, after any split; here single) and taxed once with
  `personalTax` at the row age, the clawback recomputed. Final-return tax = that total (federal +
  Ontario + clawback) − the step 5 tax (also including the clawback). `deemedGainsNom` is the amount
  after the loss offset. The deceased's `taxNom` in that row is the step 5 tax only.
- **N37. Probate. Replaced in Stage A by N58 (A12).** Base = end-of-year non-registered balances + the home (`homeValueToday` × the
  year's deflator) − final-return tax, not below 0. The threshold is not indexed (`CAD`,
  `indexed: false`). After-tax legacy = every account balance + the home − final-return tax −
  probate.

### Tax and config

- **N40. Tax.** Implemented exactly as the Tax scope section describes, including the federal basic
  amount phase-down between the fourth and fifth bracket starts, and the single
  `max(0, …)` around federal bracket tax − credits − dividend credit. The Ontario age amount uses
  `federal.credits.age.min_age`, because there is no Ontario key for it. The Health Premium schedule
  is not indexed (its entry says `indexed: false`); the surtax thresholds are. All 21 tax cases
  match within $1.
- **N41. Monthly config amounts** (OAS, CPP maximum, survivor flat rate, combined maximum) are
  multiplied by 12 on load; indexed values then grow with the deflator from the plan start.
- **N42. RRIF minimum** uses the row age − 1; below 71, 1 ÷ (`federal.rrif.min_factor_base_age` −
  age). No minimum in the opening year. A LIF's maximum uses the same start-of-year age; in its
  opening year it is the table factor alone.
- **N43. Returns.** Price return = gross return − fee − yield, so cash (2.4% return, 2.4% yield,
  0.2% fee) loses 0.2% a year in price, and bonds lose 0.47%. This is the literal formula.
- **N44. Shape.** The config stores `stockChange` as fractions (−0.1), not percentage points; the
  change is shape(t) − shape(t₀) with t₀ = 2026 − 2028 = −2, applied to the user's stock share and
  spread within stocks and within bonds and cash in the user's proportions.
- **N45. First-year fractions** for CPP, OAS, DB and the OAS 75+ increase are
  (12 − birth month)/12 ("start the month after the start birthday").

## Stage A rebuild (2026-11-30)

Rebuilt by a separate session from the amended design (the "Stage A" sections, decisions A1–A12,
The year solver, Death and estate, the data contracts and their "Reference file" bullets),
`docs/units-and-conventions.md`, `config/2026/*.json`, `config/SOURCES.md` and
`tests/fixtures/tax-cases.json`. No engine code, engine tests or git history were read.

**What changed in the inputs.** `estate.homeValueToday` is gone; the home is `ownedAssets[0]`
(`home-1`, joint, owned now, $650,000, growth "with inflation", no costs, mortgage or events).
`workingMarginalRate` and `afterTaxPayToday` are gone from both spouses. `schemaVersion` stays 1.

**Made-up amounts.**

- **Jordan's `grossPayToday`: $70,000.** A round amount whose pay after income tax, CPP and EI in
  2026 ($53,576.13) is close to the $52,000 after-tax pay the old fixture entered, so the rebuilt
  plan stays near the old one.
- **Avery's `grossPayToday`: $0.** Avery works until 2028 (her retirement year), and the design
  requires a gross pay while working; the old fixture gave her no pay ($0 after-tax pay), and the
  rebuild brief named only the still-working spouse for a real amount. She is "working" in
  2026–2027 with no pay (N59).
- **`spending.workingMonthlyToday`: $5,000.** Below the $8,600 retirement spending: with Avery
  unpaid, $60,000 a year plus $41,000 of contributions is already drawn largely from the
  non-registered accounts in 2026–2027; a larger amount would only draw them down faster. It is
  used in 2026 and 2027.

**What changed in the calculator.** One year solve for every year (`solveYear` in `plan.mjs`; the
old working-year path is gone); `incomeTax` and `payrollContributions` in `tax.mjs`; the asset step
in `assets.mjs`; the new columns in `run.mjs`. `check-tax.mjs` still passes 21/21 (the payroll
arguments default to none). Every year the calculator checks, to $0.05, each account's identity,
each asset's and mortgage's identity, and the Stage A household identity (draws + fixed income +
pay after tax + cash yield + asset cash in − tax − deposits − contributions − (asset cash out −
purchase shortfall) = need − shortfall). All pass.

**Columns** (139): the 113 old ones with `estate.homeNom` replaced by `estate.propertyNom`,
`estate.mortgagesNom` and `estate.purchaseDebtNom` (in the `EstateYear` order), then the 21
`ownedAssets.home-1.<field>` columns in `OwnedAssetYear` order, then `assetCashInNom`,
`assetCashOutNom` and `purchaseShortfallNom`.

### Readings taken (Stage A)

The ones marked **(high impact)** change cells by more than $1 if the engine reads them
differently. Where the alternative was run in a scratch copy, its size is given.

- **N50. (high impact) The payroll treatment in `incomeTax`.** The design names `tax/payroll.ts`'s
  `incomeTax` "with the payroll deductions and credits" but gives no formula. Taken from the config
  keys and Known gap B5-3: pensionable earnings = min(pay, YMPE) − the basic exemption (not below
  0); CPP = `federal.payroll.cpp.rate` × that; the `base_rate` part is a federal non-refundable
  credit (line 30800) and the rest (the first additional CPP) is deducted in arriving at net income
  (line 22215); CPP2 = `cpp2.rate` × (min(pay, `cpp2.ceiling`) − YMPE), also a line 22215
  deduction; EI = `ei.rate` × min(pay, `ei.max_insurable`), a federal credit (line 31200). The
  federal credits are at the first federal bracket rate. Pay is employment income, counted like
  `otherOrdinary` (no pension credit). Choices the design leaves open:
  - **An Ontario credit for base CPP and EI, at the first Ontario bracket rate** (changed
    2026-11-30 at the coordinator's request). The design I may read does not say this: B5-3 names
    only federal credits, and the Tax scope's Ontario step 2 lists the basic, age and pension
    amounts. The coordinator quoted payroll text giving the credits "at the lowest federal and
    Ontario rates", which is not in `docs/designs/retirement-planner.md` or
    `docs/units-and-conventions.md`. The source checked is CRA's T4127, Payroll Deductions
    Formulas,
    https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html,
    Chapter 4, Steps 4 and 5, and the Table 3.1 glossary: factor K2P = the lowest provincial rate ×
    (base CPP contributions + EI premiums), the provincial counterpart of the federal K2 at 0.14.
    That page now shows the January 2027 edition (base ratio 0.0475/0.0575); the formula's
    structure is what is used here, and the values stay the 2026 config keys. Form ON428 (2025),
    https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5006-c/5006-c-fill-25e.pdf, could
    not be read as text (its content streams did not decompress). So its line numbers for
    these credits (expected to be the Ontario counterparts of lines 30800 and 31200) are not
    confirmed here. The ON428 page in CRA's "Ontario tax information for 2025" guide (5006-PC)
    explains no CPP or EI line, because it covers only the lines that need explaining. Effect of
    the change against the federal-only reading: 1,409 cells differ, 1,178 by more than $1;
    Jordan's 2026 pay after tax rises from $53,353.18 to $53,576.13; the after-tax legacy rises
    from $3,415,856.57 to $3,419,269.72.
  - **No Canada employment amount** (no config key for it; values never come from memory).
    Superseded 2026-12-11: see N65.
  - **The line 22215 deduction** lowers net income (so the clawback base, the age amount and the
    Health Premium) and taxable income. Without it, 1,218 cells change.
  - No CPP or EI age limits or exemptions (Jordan is 59–62 and draws no CPP while working).
- **N51. (high impact) The need before the first retirement** = 12 × `workingMonthlyToday` × the
  year's inflation factor (2026: $60,000; 2027: $61,260), × the survivor percentage after a death
  (not exercised). `spendNeedNom` holds this need alone, not the contributions (the design: the
  spending-need line "stays the need alone").
- **N52. (high impact) A working spouse's pay, tax and columns** (A8; 2026–2029 here).
  - Gross pay in year t = `grossPayToday` × the inflation factor. The design says only that
    `normalizeInputs` sets a plan-start `grossPayNom`; I read pay as rising with inflation, as the
    old after-tax pay did. Flat pay instead changes 1,303 cells and the legacy by −$19,457.70.
  - Pay after tax = gross − `incomeTax(gross pay alone)` (federal + Ontario + clawback) − CPP, CPP2
    and EI. **`payNom` holds pay after tax**, not gross pay, because the household identity names
    "pay after tax" and `payNom` is the only pay column.
  - **`taxNom` is the A8 difference** `incomeTax(gross + other) − incomeTax(gross)` (its total,
    including the clawback difference), not the tax on the whole return; `clawbackNom` is the
    clawback difference. With `payNom` this keeps the household identity true.
  - **`taxableIncomeNom` includes pay:** the full return's taxable income, net of the line 22215
    deduction and the clawback.
  - The other income taxed this way is everything the spouse has in the year: their non-registered
    yield, net taxable gains (rebalance and sales, after the carried loss), registered draws and
    benefits, at their real age.
  - A spouse still working stays out of the split search (as before), so 2026–2029 have no split.
- **N53. Surplus shares with no forced draws** use each living spouse's CPP + OAS + DB + pay after
  tax (+ rent, none here). No surplus occurs while anyone works in this plan, so this has no effect
  here.
- **N54. Asset start of year.** The first-death handover happens in the year after the death,
  with the account transfers: from 2050 the joint home's `ownerShare0` is 0 and `ownerShare1` is 1;
  the 2049 row still shows 0.50 and 0.50. `startNom` is the value after the handover and before
  events. `ownerShare0` and `ownerShare1` are written with 2 places like other numbers, and compared
  exactly.
- **N55. (high impact) Asset growth and value at death.** The home's plan-start value is $650,000
  at factor 1 and grows by `market.inflation` in every year, 2026 included (`growthNom` = start ×
  0.021, after price returns). At the second death `propertyNom` is the end-of-year value,
  650,000 × 1.021^34 = $1,317,615.17 (the old fixture used 650,000 × 1.021^33, the 2059 deflator).
  A start-of-year value would lower `propertyNom` by $27,100.80.
- **N56. (high impact) Working-year solve columns.** The base data contract still carries the old
  comment "In a working year, `afterTaxCashNom` and `surplusNom` are 0". Under A5 working years have
  a solve, so I fill them as in retired years: `afterTaxCashNom` = fixed income + pay after tax +
  all draws + the non-registered cash yield + asset cash in − tax, before surplus deposits. In every
  year it therefore includes the cash that pays contributions and asset costs: when solved, it
  equals need + `assetCashOutNom` + contributions (2026: $101,000 = $60,000 + $41,000). The
  alternatives (0 in working years, or net of contributions) move these cells by the full amounts.
- **N57. (high impact) Contributions** (replaces N05). Each spouse still working in a year
  contributes that year: Avery in 2026–2027, Jordan in 2026–2029 (the old fixture dropped Jordan's
  2028–2029 contributions). Each account's `annualContributionToday` × the inflation factor is
  added to the solve's target (paid out of the year's cash) and lands at the end of the year, after
  price returns and asset growth, with the old routing: an unconverted RRSP or LIRA keeps it; a
  converted one sends it to the owner's first non-registered account; a TFSA takes it within the
  owner's room and sends the rest to their first non-registered account; a non-registered account
  keeps it. Contributions are `contributionsNom`, never `depositsNom`, and earn nothing in their
  first year. No RRSP deduction is modelled (Non-goals). Superseded 2026-12-11: see N65.
- **N58. (high impact) Probate (A12)** (replaces N37). Base = end-of-year non-registered balances +
  `propertyNom` − mortgages on real property (none), not below 0; the final-return tax is not
  deducted. The threshold is not indexed. After-tax legacy = all account balances + `propertyNom` −
  `mortgagesNom` − `purchaseDebtNom` − final-return tax − probate. With the old deduction, probate
  would be $1,845.40 lower. (Not ambiguous; listed for its size.)
- **N59. Avery working with no pay** (2026–2027). With gross pay $0, `incomeTax(0 + x) −
  incomeTax(0)` is `personalTax(x)` at her real age, so she pays no tax on her 2026–2027 income
  (it is under the basic amount). If the engine treats $0 gross pay as "not working", only her split
  exclusion differs, and she has no split-eligible income in those years, so no cell changes.
- **N60. Draws in working years** follow the chosen strategy ("registered last"), from both
  spouses' non-registered accounts pro rata, and their gains are taxed in the year (the old
  decision 9a rule of untaxed forced sales went with the working-year path).
- **N61. Not exercised:** a deceased spouse still working, same-year deaths, purchases, sales,
  rent, costs, mortgages, vehicles, other assets, purchase shortfalls, spending shortfalls outside the A28 years (2026–2027) and sale
  money in a surplus. The calculator throws rather than guess if any occurs.
- **N62. Config.** The current `config/2026` values, including `federal.oas.base_at_65` at $762.50
  a month (so the old `AS_BUILT` pin no longer applies).

## A28 rebuild (2026-12-03)

Rebuilt by a separate session for design decision A28 ("No savings for living costs while
working"), with the author's approval, as for A7. Read only the files listed at the top of these
notes (the A28 row of the decisions table, the A28 bullet under step 5 of the year pseudocode and
"Step 5, the solve" in "Assets in the year"). No engine code, engine tests, tools or git history
were read. `inputs.json` is unchanged; the CSV header (139 columns) is unchanged.

**What changed in the calculator** (`plan.mjs` only). A year in which every living spouse still
works (`allWorking`; here 2026 and 2027, before Avery retires in 2028) no longer bisects for W.
`solveAllWorking` takes C0, the after-tax cash at W = 0 (pay after tax, the non-registered cash
yield, any RRIF/LIF minimums and asset cash in, less tax), and sets W so that after-tax cash =
C0 + max(0, P − max(0, C0 − (target − P))), with P the year's purchase cash. This plan has no
purchases, so P = 0 and W = 0; the shortfall is max(0, target − C0). The calculator still throws on
a purchase (not exercised) and on a shortfall in any other year. `check-tax.mjs` still matches
21/21, and every account, asset and household identity still holds to $0.05.

**Rows that changed.** 1,491 cells, in every year from 2026 to 2059:

| | 2026 before | 2026 after | 2027 before | 2027 after |
|---|---:|---:|---:|---:|
| Avery's non-registered draw (`nonreg-0-1`) | 35,785.88 | 0.00 | 35,854.93 | 0.00 |
| Jordan's non-registered draw (`nonreg-1-1`) | 7,533.87 | 0.00 | 8,665.12 | 0.00 |
| Avery's `realizedGainsNom` | 20,417.34 | 11,000.00 | 10,476.04 | 0.00 |
| `afterTaxCashNom` | 101,000.01 | 57,680.26 | 103,121.00 | 59,519.97 |
| `shortfallNom` | 0.00 | **43,319.74** | 0.00 | **43,601.03** |
| `purchaseShortfallNom` | 0.00 | 0.00 | 0.00 | 0.00 |

- **2026:** no draws while both work. After-tax cash is Jordan's pay after tax ($53,576.13) + the
  cash yield ($4,600.00) − tax ($495.87) = $57,680.26 against a target of $101,000 (living costs
  $60,000 + contributions $41,000), so $43,319.74 is not covered. Avery's realized gain is now the
  first rebalance's alone ($11,000). The non-registered accounts end the year higher (Avery
  $197,790.00, was $160,536.90; Jordan $46,640.00, was $38,797.24).
- **2027:** the same; shortfall $43,601.03. The larger non-registered balances raise the cash
  yield ($4,888.60, was $3,986.68) and move the rebalance targets, so every account's yield,
  withholding and price return shift slightly.
- **2028 onward:** Avery has retired, so the usual solve draws again (2028 non-registered draws
  $37,043.57 and $9,653.53, were $37,992.67 and $10,676.07). With about $92,600 more saved at the
  end of 2027, taxes, splits and draws differ in every later year; the first surplus
  is still in 2038 but larger ($9,082.89, was $2,390.08).
- **Estate (2059):** deemed registered income $336,090.96 (was $272,322.02), deemed gains
  $30,440.68 (was $7,847.80), final-return tax $163,111.79 (was $123,519.36), probate $22,457.60
  (was $20,432.51), after-tax legacy $3,732,431.96 (was $3,419,269.72).

No purchase shortfall occurs in any year (there are no purchases). Dollar amounts quoted in the
earlier sections (for example N56's 2026 after-tax cash of $101,000) are from the Stage A build;
the CSV is the reference.

- **N63. (high impact) The A28 shortfall falls on the need, and contributions are still made in
  full.** The design says the year's income pays the need, asset costs and contributions, and that
  a shortfall goes to purchases first, then to the need (`shortfallNom`). The calculator therefore
  keeps the target at need + asset cash out + contributions, lands the full $41,000 (2026) and
  $41,861 (2027) of contributions at the end of the year, and records the whole gap as
  `shortfallNom`, so the household identity reads … − contributions = need − shortfall (2026:
  $16,680.26 of the $60,000 need is covered). If the engine instead cut contributions before
  leaving living costs unmet, 2026 would contribute nothing and still be short $2,319.74 (C0 <
  $60,000), so `contributionsNom`, `shortfallNom` and every later balance would move by about
  $41,000 a year. Worth the author's look: under this reading the plan reports a living
  shortfall in a year in which it still puts $41,000 into savings.
- **N64. "Every living spouse still works"** is read per spouse (`alive` and before their own
  retirement year), not as `year < firstRetirement`; the two agree here.

## A29 rebuild (2026-12-03)

Design decision A29 (author, 2026-12-03): every return is growth that stays in the account, in
every account and whatever the mix. `classReturns` in `plan.mjs` now gives each class yield 0 and
price = total; nothing else in the calculator changed, and the yield code it keeps carries zeros.
The rows were regenerated with the author's approval; the header is unchanged (34 rows, 139
columns). `check-tax.mjs` still passes 21/21.

- **No cash yield, no withholding:** `cashYieldNom`, every `reinvestedYieldNom` and every
  `withholdingNom` are $0 in every year.
- **2026:** the $4,600 non-registered yield no longer pays toward living costs while both work
  (A28), so the shortfall is $47,868.62 (was $43,319.74).
- **Estate (2059):** final-return tax $153,428.59 (was $163,111.79), after-tax legacy
  $3,756,421.25 (was $3,732,431.96).

## E12 amendment (2026-12-11)

Design amended 2026-12-11 (goldfish review E12): the "Employment income detail" bullet, the
"Canada employment amount" bullet in "The federal calculation" and the paragraph "A spouse still
working in a retired-household year". Rebuilt by a separate session that read only the files
listed at the top of these notes; no engine code, engine tests or git history. `inputs.json` and
the CSV header (34 rows, 139 columns) are unchanged. `check-tax.mjs` still passes 21/21 (the tax
cases have no pay), and every account, asset and household identity still holds to $0.05.
`federal.credits.employment.amount` ($1,501, indexed) is used as configured, though it is still
marked unvalidated.

**What changed in the calculator.** `incomeTax` in `tax.mjs` takes the spouse's deduction for
contributions from pay and gives the pay the Canada employment amount; `plan.mjs` works out
that deduction (`payDeductionFor`) and passes it to both `incomeTax` calls.

- **N65. The rule as built.** For a spouse still working, the deduction is the year's own
  contribution (`annualContributionToday` × the inflation factor) to each of their accounts that
  is an RRSP not yet a RRIF (line 20800) or a LIRA with `dcPension` not yet a LIF (line 20700),
  checked after the January 1 conversions. TFSA, non-registered and plain-LIRA contributions are
  not deducted; RRSP room is not checked. The Canada employment amount is a federal credit amount
  of min(gross pay, `federal.credits.employment.amount` × the inflation factor), taken with the
  basic, age, pension, base CPP and EI amounts at the first federal rate; there is none in Ontario.
  In this plan: Jordan deducts his $12,000 RRSP contribution (indexed) in 2026–2029, Avery her
  $10,000 in 2026–2027; neither RRSP converts while its owner works, so the RIF exclusion and the
  DC pension are not exercised.
- **N66. Readings taken.**
  - **(high impact) The deduction is in both returns of A8.** "Deducted from that pay's taxable
    income" is read as part of `incomeTax(gross pay)` as well as `incomeTax(gross pay + other)`,
    so its saving shows in `payNom` (pay after tax), not in `taxNom`. Putting it only in the
    combined return would instead lower Jordan's 2026 `taxNom` by about the $3,700 that `payNom`
    rises.
  - **Where it is deducted:** with line 22215, before net income (lines 20700 and 20800 come before
    line 23400 on the T1), so it also lowers the clawback base, the age amount's reduction and the
    Health Premium's income. None of these differ in the working years here (no OAS or age amount
    yet).
  - **Capped at the income left:** the deduction is limited to total income minus the line 22215
    deduction, so net income never goes below 0 (in real returns the unused deduction would be
    carried forward, which the plan does not model). This only matters for Avery, who works with
    $0 pay: her 2026 `taxableIncomeNom` is $0.00 (her $5,500 taxable gain is under her deduction);
    uncapped it would be −$4,500.00. Her tax is $0 either way.
  - **Avery's contribution counts as "from pay" though her pay is $0** (N59): she is a working
    spouse and her contribution is paid out of the year's cash like any other.
  - **The employment amount uses gross pay** (`employmentIncomeNom`, before CPP and EI), and is 0
    for Avery.

**Rows that changed.** 1,124 cells, in every year from 2026 to 2059.

| 2026 (year 1) | Before | After |
|---|---:|---:|
| Jordan `taxableIncomeNom` | 70,835.00 | 58,835.00 |
| Jordan `taxNom` (tax on his other income, A8) | 444.75 | 367.53 |
| Jordan `payNom` (pay after tax) | 53,576.13 | 57,267.05 |
| Avery `taxableIncomeNom` | 5,500.00 | 0.00 |
| Avery `taxNom` / `payNom` | 0.00 / 0.00 | 0.00 / 0.00 |
| `shortfallNom` (A28) | 47,868.62 | 44,100.48 |

- **Estate (2059):** final-return tax $156,746.98 (was $153,428.59), probate $22,324.89 (was
  $22,143.49), after-tax legacy $3,784,395.32 (was $3,756,421.25).

## GIS (Stage G) (2026-12-14)

Design amended 2026-12-13: "GIS and GAINS (Stage G)", decisions GS1 to GS5, the `YearRow` contract
(`gisNom`, `gainsNom`, `gisIncomeNom` after `oasNom`) and "Reference file". Built by a separate
session from those sections and `config/2026/federal.json` / `ontario.json` (`federal.gis.*`,
`ontario.gains.*`, `federal.oas.base_at_65`) only; no engine code, engine tests or git history.
No rule value is typed in. `inputs.json` is unchanged; the CSV now has 145 columns (three more per
spouse). `check-tax.mjs` still passes 21/21 and every account, asset and household identity
still holds to $0.05.

**What changed in the calculator.** A new `gis.mjs` holds the rules (`incomeForGis`, `gisCase`,
`gisAndGains`). `tax.mjs` has a `gis` income field: in total and net income, taken off again to
reach taxable income. `plan.mjs` works out GIS and GAINS before the solve from the income carried
from last year, adds both to the year's cash (and to the household identity's fixed income) and,
after the solve, works out the income for GIS that next year uses.

- **N67. The rule as built.**
  - **Case:** for a spouse whose OAS is paid this year: single if the other spouse is not alive
    this year; both get OAS if the other's OAS is paid in some month; otherwise spouse gets no OAS.
    So the first-death year uses the couple case (both are alive that year).
  - **Months:** the months OAS is paid: 12, or `12 − birthMonth` in the OAS start year (the same
    pro-rating as OAS). GIS = (base paid + top-up paid) × months; GAINS × months ÷ 12.
  - **Income for GIS** of a spouse, from a return: line 15000 total income (after the pension
    split; grossed-up dividends and taxable gains as the return has them), less the E12 deduction
    as `incomeTax` takes it, OAS (gross, before the clawback), GIS, all employee CPP, CPP2 and EI
    contributions, and the employment exemption on pay less those contributions; never below 0.
  - **Tax:** GIS is in total and net income (so in the clawback base, the age amount's reduction)
    and taken off on line 25000, so not in `taxableIncomeNom`, the brackets, the basic amount's
    phase-out or the Health Premium. GAINS is not income.
  - **Cash:** GIS and GAINS are in the year's fixed income for the solve, so they cover spending.
- **N68. Readings taken.**
  - **GAINS is not subtracted** from total income for GIS: s. 2(c)(i) lists it, but it was never
    in total income for tax, so there is nothing to take off.
  - **The line 22215 part of CPP is taken off too.** The design's base is total income "after the
    E12 contribution deductions" only, so all CPP and EI contributions are "not already deducted"
    and come off; the employment exemption is then on pay minus all of them. No spouse here works
    in a year whose income feeds GIS, so this changes no cell.
  - **The plan's first year** (GS4) uses CPP, OAS (then taken off), DB, gross pay, rent and the
    cash yield of that year, worked out before the solve: no withdrawal, minimum, realized gain or
    pension split (the split is only known after the solve). No one gets OAS in 2026 here, so it
    only shows in `gisIncomeNom` for 2026.
  - **`gisIncomeNom` is written for every living spouse every year:** the spouse's own income from
    last year (from the first-year rule in 2026), whether or not their OAS is paid, since it is
    their part of the combined income; 0 for a dead spouse.
  - **The surplus split** stays as the design words it: CPP, OAS, DB and pay; GIS and GAINS are
    not counted. No surplus year here has GIS, so this changes no cell.
  - **Partial OAS:** GIS as for a full pensioner (Known gaps GS-1); Jordan's partial OAS does not
    change his GIS.
- **N69. What the rows exercise.** One GIS year: **2031**, Avery, the spouse-gets-no-OAS case
  (Jordan's OAS starts in 2032), 10 months (born February, OAS from 67).

| 2031 | Avery (0) | Jordan (1) |
|---|---:|---:|
| `gisIncomeNom` (2030 income) | 39,566.42 | 15,865.47 |
| `gisNom` | 1,193.37 | 0.00 (no OAS yet) |
| `gainsNom` | 0.00 (combined income less half an OAS is above the cut-off) | 0.00 |

GIS in 2031 lowers the draws that year, so 986 cells change, in every year from 2031 to 2059.
Estate (2059): final-return tax $157,172.49 (was $156,746.98), probate $22,348.15 (was
$22,324.89), after-tax legacy $3,787,978.12 (was $3,784,395.32).

**Result against the engine:** `npx vitest run tests/reference` passes: every cell of this file
matches within $1.
