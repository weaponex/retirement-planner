# Assets reference plan (Stage A): notes on the design's ambiguities

This folder holds the second reference plan of Stage A (design: "Assets (Stage A) verification",
SA6, OA1):

- `inputs.json`: a made-up Ontario couple (`PlanInputs`, schema version 1, plan start 2026).
- `calculator/`: an independent calculator in plain Node JavaScript, written from
  `docs/designs/retirement-planner.md`, `docs/units-and-conventions.md`, `config/2026/*.json`,
  `config/SOURCES.md` and `tests/fixtures/tax-cases.json` only. It starts from a copy of the
  pre-Stage A reference plan's calculator (`git show HEAD:tests/fixtures/reference-plan/calculator/…`,
  commit d461c9c); no engine code, engine tests or the working-tree reference plan were read.
  - `run.mjs` (entry point) writes `expected-rows.csv`:
    `node tests/fixtures/reference-plan-assets/calculator/run.mjs` (add `--summary` for a
    per-year printout).
  - `plan.mjs`: the year loop; `assets.mjs`: the asset module (kinds, mortgage schedule, gains,
    the three yearly calls, the deemed sale); `tax.mjs`: one return, the line 25200 deduction
    and the payroll `incomeTax`; `config.mjs`: config loading and indexing (unchanged).
  - `check-tax.mjs` checks `tax.mjs` against `tests/fixtures/tax-cases.json`: 21/21 within $1.
  - `plan.mjs` and `assets.mjs` check every year, to $0.05, and throw if one fails: each
    account's identity; each asset's value identity and mortgage identity (never below 0); a sold
    or not-yet-bought asset holds $0; a left-out property is never held (every amount of its
    record is 0 in every year) and its year is short; purchase shortfall and purchase debt are 0; the Stage A household identity (draws + fixed income + pay
    after tax + cash yield + `assetCashInNom` − tax − deposits − contributions −
    (`assetCashOutNom` − the unpaid purchase cash, 0 in every row) = need − `shortfallNom`); cash meets the solve
    target unless a shortfall is recorded; no negative balance, cost or TFSA room. All pass.
- `expected-rows.csv`: one row per year, 2026 to 2051 (26 rows, 235 columns).

The plan was last rebuilt for Stage PU: see [Stage PU rebuild](#stage-pu-rebuild-2026-12-23).

Notes are numbered `[Axx]` (Stage A) and referred to from the code. Notes carried over from the
pre-Stage A plan keep their `[Nxx]` numbers. **(high impact)** marks a reading that changes cells
by more than $1 if the engine reads the design differently.

## The couple

| | Dana (spouse index 0) | Sam (spouse index 1) |
|---|---|---|
| Born | March 1965, F | November 1963, M |
| Retires | 2030 (works 2026–2029) | 2028 (works 2026–2027): the first retirement |
| Gross pay (`grossPayToday`) | $135,000 | $30,000 |
| Life expectancy target | 81: dies at the end of 2046 (first death) | 88: dies at the end of 2051 (second death) |
| CPP | $1,100/month at 65, starts at 65 (2030) | $950/month at 65, deferred to 70 (2033) |
| OAS | 65 (2030), 40 years in Canada | 70 (2033), 40 years in Canada |
| Accounts | `lira-0-1` $420,000 (a former employer's DC pension, `dcPension`, LIF at 65 with the 50% unlock), `rrsp-0-1` $45,000 (RRIF at 65; $3,000 a year while working), `tfsa-0-1` $30,000 (room $8,000; $2,000 a year), `nonreg-0-1` $30,000 (Canadian stocks $20,000 at cost $14,000; bonds $10,000 at cost $10,300) | `tfsa-1-1` $25,000 (room $6,000, no contribution), `nonreg-1-1` $2,000 cash at cost |
| DB pension | none | none |

Household: spending in "one total" mode, $4,000 a month in retirement (phases from year 15 at
80% and year 25 at 70%; only the first is reached, from 2043), **living costs while working**
$5,500 a month (`workingMonthlyToday`), `assetCostsExcluded: true` (the A4 tick: Spending holds no
asset cost), survivor spending 70%, legacy goal $300,000 (not used by the rows). Investing: the
Balanced mix (20/25/10/5/35/5), `steady` shape, `bonds_sheltered_first` preset, rebalancing on,
index-ETF fees, no return override. Strategy `registered_last`. No rule overrides.

### Owned assets (6, the most allowed)

| id | Kind, owner | Inputs | What it exercises |
|---|---|---|---|
| `home-1` | home, joint | owned now, $1,100,000; growth inflation + 0.5%; property tax $5,000, insurance $1,800, maintenance $2,500 a year; **downsize in 2040 to $650,000 today with a new mortgage of $200,000 today at 4.5%, $1,400/month today** | Costs indexed to inflation; the principal residence (gain 0 on the sale); the downsize shortcut as a sale and a purchase under one id in 2040, with the new home's price and mortgage at the 2040 inflation factor, the costs and growth carried over, cost = price; the sale money paying the purchase and the year, the rest saved 50/50 by owner share; a new mortgage running to the end, deducted in probate and the legacy |
| `cottage-1` | cottage, Dana | owned now, $420,000, original cost $180,000 (nominal); growth inflation + 1%; property tax $2,500, insurance $900; **mortgage held at the start: $90,000 at 4.4%, $750/month (nominal)**; **sold in 2034** | Half-yearly compounded mortgage schedule; a sale paying off its mortgage on January 1; a personal-use gain ($357,064) taxed to Dana in 2034 (it brings in the OAS clawback); sale money first paying the year, then saved by owner (Dana's TFSA within room, then her non-registered account) |
| `rental-1` | rental, Sam | **bought in 2028** for $630,000 today with a **new mortgage of $460,000 today at 4.9%, $3,300/month today**; growth with inflation; rent $2,400/month, other expenses $1,500, property tax $4,000, insurance $1,400, maintenance $2,500 a year | **A purchase that savings pay in full (PU2)**: $177,214.97 of cash in 2028, with $9,119.16 of the $215,670.68 available left undrawn; rent and costs indexed; mortgage interest deducted from rent; **two operating-loss years** (2028: −$2,630.85; 2029: −$1,292.20), after which the operating income grows; the losses larger than Sam's net income (Sam is retired with no benefits yet) kept as **non-capital losses** ($2,505.13, then $1,292.20 more: $3,797.33) and deducted in 2030; the mortgage paid off in 2045 with the last payment capped; the deemed sale at the second death with a capital gain |
| `rental-2` | rental, Dana | **bought in 2036** for $750,000 today with a new mortgage of $100,000 today at 4.9%, $700/month today; growth with inflation; rent $2,800/month, other expenses $1,200, property tax $4,500, insurance $1,500, maintenance $3,000 a year; **sold in 2044** | **A purchase that can't be paid in full, left out (PU1)**: it needs $800,148.84 of cash in 2036 and is $377,180.75 short with everything available ($437,870) drawn. No price, mortgage, rent, costs or later sale: every amount of its record is 0 in every year. 2036 is short through `events.unaffordableNom`, with `shortfallNom` 0 |
| `vehicle-1` | vehicle, joint | owned now, $32,000; growth fixed −15%; replacement $42,000 every 10 years | A falling value counted in the estate (no tax, not deducted in probate); the yearly replacement cost $4,200 today × the inflation factor (A10) |
| `other-1` | other, Dana, `otherUse: investment` | owned now, $80,000, original cost $50,000; growth fixed 4%; **sold at the first death** | The first-death handover at cost to Sam, then the "sell at the first death" sale on January 1, 2047 with Sam's $132,301 gain (and a clawback) |

### What the rows exercise

Two **working years** (2026, 2027) through the year solver with the need = 12 × living costs ×
inflation, pay after tax as cash, asset costs and contributions paid from the year's cash, and the
surplus saved; two **mixed years** (2028, 2029) with Dana still working while household spending has
started; a working spouse's other income taxed as `incomeTax(gross + other) − incomeTax(gross)`
(including a small negative difference from Sam's eligible dividends in 2026–2027, and Dana's
drained RRSP and realized gains in 2028); contributions of each still-working spouse at year end,
including Dana's in the mixed years (RRSP, then TFSA within the room the surplus left); a year
that draws most of what is available for a purchase (2028); a year worked out again without a purchase
that can't be paid (2036, PU1); the LIRA's 50% unlock into the RRSP that converts the
same day (2030); pension splitting from Dana (2030–2046); the OAS clawback from a sale gain (Dana
2034, Sam 2047); the first death with the accounts, the assets and the CPP survivor benefit moving
to Sam; the final return with deemed registered income, deemed gains on the non-registered account
and the rental, the probate base of A12, and the after-tax legacy less mortgages.

Not exercised: shortfalls of the need (`shortfallNom` is 0 every year), a purchase paid partly from a
HELOC (PU2), several purchases in one year (PU6), a left-out downsize (PU3), buying costs, DB pensions, a rental
**capital** loss, a personal-use loss floored at 0, an asset owned now with a held mortgage on the
home or rental, a non-capital loss older than 20 years, a non-capital loss on the final return, the
clawback while working, `fill_brackets`, `early_rrsp`, rebalancing off, same-year deaths, spending
categories and rule overrides. The calculator throws rather than guess for a working spouse with
negative net income or kept non-capital losses, a loan against an asset, buying costs, future events,
several purchases in a year in which one can't be paid, a left-out downsize, a deceased spouse still working, a negative final
return and same-year deaths.

## Most important readings (high impact)

1. **`payNom` is pay after income tax, CPP, CPP2 and EI [A02].** The identity names "pay after tax"
   as one term, so the row's `payNom` holds it, and the working spouse's `taxNom` is only the tax
   on their other income [A03]. If the engine writes gross pay in `payNom` (or puts the tax on pay
   in `taxNom`), every working-year `payNom` and `taxNom` cell differs by tens of thousands.
2. **The payroll `incomeTax` [A20].** The design names `tax/payroll.ts`'s `incomeTax` "with the
   payroll deductions and credits" but does not define it. Reading: the pay is employment income
   (`otherOrdinary`); the first additional CPP contribution (rate − base rate) and CPP2 are
   deducted from net income (line 22215); the base CPP contribution and the EI premium are
   non-refundable credits, **in both the federal and the Ontario calculation** (ON428 has the same
   two credits), at each one's lowest bracket rate; no Canada employment amount (no config key;
   superseded 2026-12-11, see A40).
   Leaving out the Ontario credits lowers Dana's 2026 `payNom` by about $366 (surtax included).
   (The coordinator reported on 2026-12-01 that the rebuilt protected plan reads it the same way,
   citing CRA T4127; this plan was built before that message and needed no change.)
3. **Working years have an after-tax cash and a surplus [A07, A22].** The pre-Stage A contract
   comment ("In a working year, afterTaxCashNom and surplusNom are 0") contradicts A5 (working
   years go through the same solver, gaps drawn, surplus saved). The calculator fills both, as in
   retired years: `afterTaxCashNom` = CPP + OAS + DB + pay after tax + draws + cash yield +
   `assetCashInNom` − tax, and `surplusNom` = that − (need + `assetCashOutNom` + contributions)
   when no withdrawal was needed.
4. **"Sell at the first death" is sold on January 1 of the year after the death, after the
   handover, so the gain is the survivor's and taxed in that year [A10].** The design's order
   (`startOfYear` "hands the deceased's assets to the survivor at their cost …, runs 'sell at the
   first death' sales, then this year's events") gives this. Selling it on the deceased's final
   first-death return instead would move a $132,301 gain (most of his $35,368.87 tax, including a $1,934.44
   clawback) out of Sam's 2047 row.
5. **Asset gains are in `realizedGainsNom` [A14],** because the design adds them to
   `setup.rebalanceGains`, which is what the row's realized gains report. Dana 2034: $357,064;
   Sam 2047: $138,066 (with his account gains).
6. **The TFSA room is used by the surplus before the contributions [A23].** The surplus is
   deposited in step 6; contributions land in step 7 after the price returns. In 2026 Dana's
   surplus share fills her $8,000 of room, so her $2,000 TFSA contribution goes to
   `nonreg-0-1` (`contributionsNom` 2,000 there, 0 in `tfsa-0-1`); the reverse order moves $2,000
   (and the year's price return on it) between the two accounts' cells.
7. **Surplus shares use pay after tax and gross rent [A15, A24].** "Each living spouse's CPP,
   OAS, DB and pay" reads pay as `payNom`; "each spouse's rent added to their fixed income" reads
   rent as gross rent by owner share. Using gross pay moves about $660 of the 2026 surplus from
   Sam's accounts to Dana's.
8. **Asset records exist every year for every asset, and `ownerShare0`/`ownerShare1` are shown
   even when the asset is not held [A17]** (the rental before 2028 shows 0/1, the cottage from
   2034 to 2046 1/0, the woodlot after 2047 0/1; the never-held `rental-2` follows the same rule, A45). These cells are compared exactly; an engine that drops
   the record of an asset not held gives 0/0.
9. **The non-capital loss [A12].** The floor is tested on the spouse's net income after the
   split; the excess is the amount by which net income is below 0. Sam's 2028 `taxableIncomeNom`
   is 0 (not −2,630.85 + his other income) and his loss is $2,505.13. In 2029 his net income is below
   0 again, so nothing is deducted and $1,292.20 joins the kept losses. In 2030 the deduction is
   min(kept, net income) = $3,797.33, all of it, so his `taxableIncomeNom` is $42,858.11.
10. Notes carried over from the pre-Stage A plan that still change cells: the split-search tie
    tolerance [N30], contributions after price returns [N05], bisection returning the upper end
    and a surplus only when W = 0 [N27], the LIRA unlock before the RRIF's start balance [N11].

## All Stage A notes

### Working years and pay

- **A01. Who is working.** A spouse works in a year when alive and the year is before their
  `retirementYear`. Years before the first retirement (2026, 2027) use the living costs as the
  need; from 2028 the need is the retirement spending, though Dana still works until 2030.
- **A02. Pay after tax (high impact).** `payNom` = gross × inflation factor − `incomeTax(gross)`
  − CPP − CPP2 − EI [A20]. It is cash in the solve and in the household identity.
- **A03. A working spouse's tax (high impact).** `taxNom` = `incomeTax(gross + other)` −
  `incomeTax(gross)`, at the spouse's row age; it can be negative (Sam 2026: −$3.30, the eligible
  dividend credit on his yield exceeds the tax on it). `clawbackNom` is the clawback difference
  (0 here). `taxableIncomeNom` is the combined return's line 26000: other income + gross pay −
  the line 22215 deduction − the clawback (A8 "`taxableIncomeNom` includes pay").
- **A04. Gross pay grows with inflation:** `grossPayToday` × (1 + inflation)^t, like every other
  today's-dollar input (normalizeInputs gives `grossPayNom` at the plan start).
- **A05. The working need** = `MONTHS_PER_YEAR` × `workingMonthlyToday` × inflation factor (×
  the survivor percentage after a death, not reached here).
- **A06. Contributions.** Each still-working spouse's accounts receive their
  `annualContributionToday` × inflation factor at the end of the year, after the price returns and
  `assets.endOfYear`, in the mixed years too ("the contributions of each spouse still working").
  Routing as before [N05]: an unconverted RRSP or LIRA keeps it; a converted one sends it to the
  owner's non-registered account; a TFSA within room, the rest to non-registered. The total is
  part of the solve target ("paid out of the year's cash"), so in 2028 it is paid from the
  draws with the purchase.
- **A07. After-tax cash** = CPP + OAS + DB + pay after tax + all draws + non-registered cash
  yield + `assetCashInNom` − tax. The solve target is need + `assetCashOutNom` + contributions.
- **A20. Payroll (high impact).** CPP = `federal.payroll.cpp.rate` × (min(pay, YMPE) − basic
  exemption), its base part (`base_rate`) a credit and the rest a line 22215 deduction; CPP2 =
  `cpp2.rate` × (min(pay, `cpp2.ceiling`) − YMPE), a line 22215 deduction; EI = `ei.rate` ×
  min(pay, `max_insurable`), a credit. Credits in both federal and Ontario tax. The OAS clawback
  base is total income less the line 22215 deduction. YMPE, the CPP2 ceiling and EI maximum are
  indexed (config); the basic exemption is not.
- **A22. Working-year `afterTaxCashNom` and `surplusNom` (high impact):** filled, not 0 (see
  finding 3).
- **A23. TFSA room order (high impact):** surplus first, contributions after (finding 6).

### Assets in the year

- **A08. Mortgage schedule.** Monthly rate (1 + rate/2)^(1/6) − 1; each month interest = balance
  × that rate, payment = min(payment, balance + interest), so "the last capped at the balance"
  pays off the balance and that month's interest (rental 2045: $5,059.96 of payments). Capping at
  the balance alone would differ by the last month's interest (a few dollars).
- **A09. Shortfall order (changed by PU).** When everything available is drawn and cash is still
  short of the target, the gap goes first to the purchase, min(gap, Σ `purchaseCashNom`), the rest
  to `shortfallNom`. An unpaid part of a purchase leaves the purchase out (A43); there is no
  purchase debt, and `purchaseShortfallNom` and `estate.purchaseDebtNom` are always 0.
  "Everything available" is the registered-last pool: non-registered, RRSP/RRIF, LIF up to its
  maximum, TFSA; a LIRA is never drawn, so Dana's DC pension stays intact in 2028
  and can't pay for the rental.
- **A10. Sell at the first death (high impact):** finding 4. The sale is in the `OwnedAssetYear`
  of 2047 (`saleNom`, `saleProceedsNom`, `gainNom`), with `ownerShare1` = 1.
- **A11. The handover** on January 1 after the first death: any asset in which the deceased had a
  share becomes the survivor's alone (shares 0/1), at the same cost; a joint asset keeps its cost
  too. No deemed sale, no probate at the first death.
- **A13. Non-capital losses expire** when more than 20 years old: a loss of year *y* is usable
  through *y* + 20 (SOURCES.md, "Rules without numbers"). Not reached here.
- **A14. Gains (high impact for `realizedGainsNom`):** per asset on a sale: home 0, vehicle 0,
  personal-use (cottage, personal "other") max(0, proceeds − cost), rental and investment
  "other" proceeds − cost (may be negative). Proceeds for the gain are the gross sale value (the
  January 1 value, before the mortgage payoff); cost is `originalCostPaidNom`, or the nominal
  price for a purchase. Each owner's share is added to the year's rebalance gains, so it nets
  with the account gains and the carried capital loss, and appears in `realizedGainsNom`.
- **A15. The surplus.** Sale money's part = min(surplus, Σ `saleProceedsByOwner`), split by
  `saleProceedsByOwner` (proceeds after payoff, gross of any purchase in the same year: in the
  2040 downsize all of the surplus goes 50/50 although the purchase used part of the proceeds);
  the rest by the forced-draw shares, or with none by CPP + OAS + DB + pay after tax + gross rent
  [A24], or equally. Each spouse's share goes to their first TFSA within room, then their first
  non-registered account.
- **A16. Rent, costs and other expenses** are counted for a whole year in the purchase year (the
  purchase is on January 1) and not at all in a sale year (the sale is on January 1).
  `operatingIncomeNom` is the asset's whole operating income (rent − costs − other expenses −
  mortgage interest); each owner's share goes to their `otherOrdinary`. Only rentals have one.
- **A17. Asset records (exact cells):** finding 8. A record for every asset in every row; amounts
  0 when not held; owner shares as the asset state holds them.
- **A24. Rent in the surplus shares:** gross rent × owner share (finding 7).
- **A25. Asset events before the rebalance.** Events are on January 1 after the first-death
  transfers; they touch no account, so their order against the conversions and the rebalance does
  not matter.
- **A26. Downsize record.** One `OwnedAssetYear` for `home-1` in 2040: `startNom` and `saleNom`
  the old home's January 1 value, `purchaseNom` the new price, `growthNom` the new home's growth,
  `mortgageStartNom` 0 (the old home had none), `mortgageNewNom` the new balance, 12 payments that
  year, `purchaseCashNom` = price − new mortgage, `saleProceedsNom` = old value − payoff, `gainNom`
  0.
- **A27. Vehicle.** No costs, no mortgage, no sale. Its value falls 15% a year and is never reset
  by a replacement (A10 "keeps a falling value"); the replacement cost (price ÷ years ×
  inflation factor) is paid every year the vehicle is held, from the plan start, also after the
  first death.
- **A28. `gainNom`** is the sale's taxable gain after the kind's rule (home 0, personal-use floor,
  vehicle 0); the deemed sale at the second death is not written in `gainNom`, only in
  `estate.deemedGainsNom`.
- **A12. Non-capital loss mechanics (high impact for Sam's 2028–2029 cells):** finding 9. In a
  year with a kept loss, `lossDeductionNom` = min(Σ kept, net income), taken from the oldest; it
  lowers taxable income (brackets, the Health Premium, and the federal basic amount's phase-down,
  which the design states on taxable income [A21]) but not net income (the age amount, the
  clawback). Losses are updated once, after the final solve of the year. Dropped at the first
  death.
- **A21. Federal basic amount on taxable income:** the design says "up to taxable income equal
  to …"; with a line 25200 deduction this differs from net income (no effect in this plan).

### Death and estate

- **A18. Final return.** Deemed gains = max(0, Σ non-registered (value − cost) + Σ asset deemed
  gains − the carried capital loss), where the asset deemed gains follow A14 on the end-of-year
  value (here only the rental: $424,720.63; the home and vehicle add 0). The non-capital losses
  kept at the start of the death year are deducted on the full return (none left here).
  Final-return tax = tax on the full return − the year's step 5 tax.
- **A19. Probate and legacy (decision A12).** Probate base = end-of-year non-registered balances
  + `propertyNom` (gross end values of the assets held, the vehicle included) − mortgages on real
  property (every asset except vehicles), not below 0; no deduction for the final-return tax. After-tax legacy = all account balances + `propertyNom` − `mortgagesNom` −
  final-return tax − probate (`estate.purchaseDebtNom` is 0, PU).

## Notes carried over from the pre-Stage A plan

These readings are unchanged from `tests/fixtures/reference-plan/NOTES.md` at commit d461c9c and
are only summarized here:

- **N01** every number written with 2 places, `-0.00` as `0.00`; booleans `true`/`false`.
- **N02** `splitShare` in the transferring spouse's cell, 0 in the other's; 0 when no split, a
  dead spouse or a working spouse.
- **N03** a dead spouse: `alive` false, money 0, `age` keeps counting.
- **N05** contributions land after the price returns and earn nothing that year (now A06).
- **N09** TFSA room: no yearly limit in 2026; from 2027 the indexed, unrounded limit plus last
  year's withdrawals on January 1.
- **N10** conversions on January 1 of the year the owner's row age reaches the conversion age.
- **N11** the LIRA unlock moves half of each holding to the owner's first RRSP/RRIF by id before
  its start balance is measured; here both convert on January 1, 2030, so neither has a minimum
  that year.
- **N12** the CPP survivor benefit from the deceased's full-year CPP at their start age, indexed,
  capped with the survivor's own CPP at `max_combined`, in the survivor's `cppNom`.
- **N15** OAS with the 75+ increase on the deferred, partial amount, pro-rated by birth month.
- **N16–N18, N29, N30** pension splitting: eligible = DB plus RRIF/LIF draws at 65+; search in
  both directions in 5% steps, tie tolerance $0.000001 (smaller share, then spouse index 0); up
  to 3 solves; only when both are alive and neither works.
- **N19** a LIF's previous-year earnings = reinvested yield − withholding + price return.
- **N20** registered draws pro rata across both spouses' RRSP/RRIF/LIF, LIF capped at max − min.
- **N21** order after the solve: draws, sheltered yields, surplus deposits, price returns.
- **N22** deposits follow the account's current holdings (an empty account takes the year's mix).
- **N23** rebalance mechanics; non-registered sales at average cost per class.
- **N24** `realizedGainsNom` = net realized gains before the carried loss (now with asset gains,
  A14).
- **N25** `taxableIncomeNom` = line 26000 (now with the line 25200 deduction, A12, and pay, A03).
- **N27** bisection on [0, everything available] to $0.01, returning the upper end; a surplus only
  when W = 0.
- **N33** forced draws = RRIF and LIF minimums.
- **N34** capital losses: same-year netting, carried forward against gains only.
- **N35** first-death transfer before the conversions; the deceased's carried loss dropped; last
  year's split reset.
- **N36** final return on end-of-year balances, the clawback recomputed (now with A18).
- **N40–N46** tax as in Tax scope (21/21 cases), monthly config × 12, RRIF minimum at row age − 1,
  price return = gross − fee − yield, shape changes as fractions, first-year fractions
  (12 − birth month)/12, bracket thresholds never fall.

## A29 rebuild (2026-12-03)

Design decision A29 (author, 2026-12-03): every return is growth that stays in the account, in
every account and whatever the mix. `classReturns` in `plan.mjs` now gives each class yield 0 and
price = total; nothing else in the calculator changed, and the yield code it keeps carries zeros.
The rows were regenerated with the author's approval; the header is unchanged (26 rows, 212
columns). `check-tax.mjs` still passes 21/21.

- **No cash yield, no withholding:** `cashYieldNom`, every `reinvestedYieldNom` and every
  `withholdingNom` are $0 in every year (2051's cash yield was $32,402.93).
- **2026:** no tax on investment income (was $152.27 and −$3.30).
- **Estate (2051):** final-return tax $393,837.29 (was $331,932.26), more unrealized gains being
  deemed sold; after-tax legacy $4,296,972.82 (was $4,283,942.48).

## E12 amendment (2026-12-11)

Design amended 2026-12-11 (goldfish review E12): the "Employment income detail" bullet, the
"Canada employment amount" bullet in "The federal calculation" and the paragraph "A spouse still
working in a retired-household year". Rebuilt by a separate session that read only the design,
`docs/units-and-conventions.md`, `config/2026/*.json`, `config/SOURCES.md`, `AGENTS.md`, the tax
cases and this folder; no engine code, engine tests or git history. `inputs.json` and the CSV
header (26 rows, 212 columns) are unchanged. `check-tax.mjs` still passes 21/21, and every
identity `plan.mjs` checks still holds. `federal.credits.employment.amount` ($1,501, indexed) is
used as configured, though it is still marked unvalidated.

**What changed in the calculator.** `incomeTax` and `payAfterTax` in `tax.mjs` take the
spouse's deduction for contributions from pay and give the pay the Canada employment amount;
`plan.mjs` works out the deduction in step 3 (`fixed[i].payDeduction`) and passes it to
`payAfterTax` and to both `incomeTax` calls in `spouseTax`.

- **A40. The rule as built.** For a spouse still working, the deduction is the year's own
  contribution (`annualContributionToday` × the inflation factor) to each of their accounts that
  is an RRSP not yet a RRIF (line 20800) or a LIRA with `dcPension` not yet a LIF (line 20700, the
  owner's contribution only; the employer's is never deducted), checked after the January 1
  conversions. TFSA and non-registered contributions are not deducted; RRSP room is not checked.
  The Canada employment amount is a federal credit amount of min(gross pay,
  `federal.credits.employment.amount` × the inflation factor), with the other federal credits at
  the first federal rate; none in Ontario. In this plan only Dana deducts anything: her $3,000 RRSP
  contribution (indexed) in 2026–2029 (`rrsp-0-1` converts in 2030, the year she retires). Her
  DC pension (`lira-0-1`) and Sam take no contribution, and her TFSA's is not deducted. Both earn
  the employment amount while working.
- **A41. Readings taken.**
  - **(high impact) The deduction is in both returns of A8.** It is part of
    `incomeTax(gross pay)` (so of `payAfterTax`) as well as `incomeTax(gross pay + other)`; its
    saving shows in `payNom`, not in `taxNom`. Putting it only in the combined return would move
    about $1,300 of Dana's 2026 gain from `payNom` into a lower `taxNom`.
  - **Where it is deducted:** with line 22215, before net income, so it also lowers the clawback
    base, the age amount's reduction and the Health Premium's income (no effect in the working
    years here).
  - **Capped at the income left** (total income − line 22215), so net income never goes below 0.
    Not reached here.
  - **The employment amount uses gross pay** (`employmentIncomeNom`, before CPP and EI).

**Rows that changed.** 813 cells, in every year from 2026 to 2051.

| 2026 (year 1) | Before | After |
|---|---:|---:|
| Dana `taxableIncomeNom` | 133,873.00 | 130,873.00 |
| Dana `taxNom` (tax on her other income, A8) | 0.00 | 0.00 |
| Dana `payNom` (pay after tax) | 95,621.19 | 97,133.62 |
| Sam `taxableIncomeNom` | 29,735.00 | 29,735.00 |
| Sam `taxNom` | 0.00 | 0.00 |
| Sam `payNom` (pay after tax) | 25,272.00 | 25,482.14 |

Sam's gain is the employment amount alone ($1,501 × 14% = $210.14); Dana's is that plus the
$3,000 deduction at her marginal rate.

- **Estate (2051):** final-return tax $394,313.44 (was $393,837.29), probate $60,250.15 (was
  $60,195.28), after-tax legacy $4,306,875.19 (was $4,296,972.82).

## Stage PU rebuild (2026-12-23)

Design decisions PU1 to PU7 (author, 2026-12-23): a purchase that can't be paid in full is left out
of the plan and its year counts as short, instead of going ahead on interest-free debt. Rebuilt once
under PU7 by a separate session that read only `AGENTS.md`, the design,
`docs/units-and-conventions.md`, `config/`, the tax cases and the reference-plan folders. It opened no
engine code, engine tests or their diffs; one `git diff --stat` run for the whole repository listed
the names and changed-line counts of engine files another session was editing, not their content.
`check-tax.mjs` still passes 21/21. The figures in the two dated sections above are those of their
own rebuilds.

**Inputs.** `rental-1`'s new mortgage goes from $420,000 to $460,000 (today's dollars) and its payment
from $3,000 to $3,300 a month, at the same 4.9%; it is still paid off in 2045. `rental-2` is new. With
$450,000 and $3,200 the purchase is $54.32 short; with $455,000 and $3,250 it is paid with about
$4,500 left; $460,000 leaves $9,119.16, all in the two TFSAs, so in after-tax cash.

**Calculator.** `runPlan` keeps each year's January 1 state, works the year out with every purchase,
and if one can't be paid in full works it out again from that state without it. With `rental-1`'s new
mortgage and no `rental-2`, the calculator before this change gives the same rows. `rental-2` changes no
cell of any other column except 2036's two `events` cells.

### Readings

- **A42. How a purchase is paid (PU2).** From the year's cash and savings only: no asset here has a
  HELOC, and the calculator throws if one has.
- **A43. (high impact) Judging and the amount short.**
  - A purchase is paid in full when its unpaid part is at most $0.000001.
  - The amount short is the first working-out's: the cash missing from the solve target after
    everything available is drawn (the registered-last pool of A09), up to the purchase's cash. It
    includes the tax those draws cause and the year's other needs. The price's cash less the
    January 1 savings would give a different figure ($362,279 instead of $377,180.75).
  - The year is short when `shortfallNom` or `events.unaffordableNom` is above the tolerance.
    `COVERED_TOLERANCE`'s value is in the engine, so the check uses $1. The left-out amount is not
    added to `shortfallNom`.
  - EV6's work list takes a left-out cost's amount from the solve that first included it, and PU from
    the first working-out. With one purchase in the year they are the same.
- **A44. Columns.** `events.unaffordableNom` (the events plan's name) and `events.leftOutAssetIds` come
  last, after `purchaseShortfallNom`. The ids are separated by spaces, and the cell is empty when
  nothing is left out. The design's fifth reference file has no id column; this one was asked for by
  the rebuild's task.
- **A45. (exact cells) A never-held property's owner shares.** A record exists every year (A17) with
  the shares of its entered owner, 1/0, and 0/1 from 2047, because the first-death handover changes
  the shares of every asset the deceased had a share in, held or not. This is the calculator's
  existing rule, as for `cottage-1`.

### Rows that changed

910 cells of the existing columns, in every year from 2028; none in 2026 and 2027. All of it comes from
`rental-1`'s larger mortgage and the end of the purchase debt.

| | Before | After |
|---|---:|---:|
| 2028 `purchaseShortfallNom` | 28,825.69 | 0.00 |
| 2028 `rental-1` `purchaseCashNom` | 218,912.61 | 177,214.97 |
| 2029 `rental-1` `operatingIncomeNom` | 603.69 | −1,292.20 |
| 2036 `events.unaffordableNom` | (no column) | 377,180.75 |
| 2051 final-return tax | 394,313.44 | 379,822.39 |
| 2051 probate | 60,250.15 | 58,778.73 |
| 2051 `purchaseDebtNom` | 28,825.69 | 0.00 |
| 2051 after-tax legacy | 4,306,875.19 | 4,262,987.15 |

The legacy is lower although the debt is gone: the larger mortgage's payments take more from savings
every year until 2045.

### Found, not changed

- The calculator does not apply A28 (no savings for living costs while every living spouse works).
  It has no effect here: 2026 and 2027 have a surplus and draw nothing.
- The calculator does not apply A30's selling costs, and doesn't refuse them; buying costs now throw.
  This plan has neither.
- The design's list of what this plan covers says "one operating-loss year" and "a purchase that
  savings can't fully cover"; it now has two loss years and a left-out purchase. The second loss
  year follows from the larger mortgage.
