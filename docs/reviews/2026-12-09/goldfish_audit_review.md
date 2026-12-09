# Goldfish review of the audit workbook (sample plan)

**Target:** the audit workbook (A17) for the sample plan ("Load sample plan": Alex and Sam, a made-up Ontario couple), strategy Registered last, built 2026-12-09.

**Question:** can independent reviews qualify the workbook's results and assumptions?

**Method:**
- Each sheet was written out as a text table, with each formula shown beside its value.
- Every formula (2,737) was recalculated with an independent spreadsheet engine and compared with the app's value.
- Six reviewers then worked separately, each with no memory of the project and no access to the source code. Each read only the workbook and checked its area against official sources (canada.ca, CRA, ontario.ca, the Acts, FP Canada / IQPF).
- The six areas were: arithmetic and ties; income tax; CPP and OAS; registered accounts and withdrawals; estate and assets; and assumptions and readability.
- Their findings were then checked against the design and the engine.

**Status: open.** The author decides the items in "For the author".

## Verdict

**Qualified with exceptions, in all six areas.** No reviewer found a blocker.

- **Recomputed results.** Reviewers rebuilt them by hand or by script, from the workbook's own rule values:
  - Each spouse's tax, every year from 2027 to 2064, to within $0.01. The 2026 pay after tax also matches to the cent.
  - CPP and OAS, every year, including partial first years, the step at 75 and the survivor year.
  - Every RRIF and LIF minimum and LIF maximum, and the RRSP and LIRA conversions.
  - The mortgage, which uses Canadian half-yearly compounding.
  - Probate and the deemed sale at the second death.
  - Every identity the Read me promises: 39 years and 312 account-years.
- **Rule values confirmed against official sources.** These include:
  - the 2026 federal and Ontario brackets and credits;
  - the Ontario Health Premium and tax reduction;
  - the OAS recovery threshold;
  - the CPP early and late adjustments and the 2026 amounts;
  - the OAS amount, deferral and increase at 75;
  - the RRIF minimum factors;
  - the 2026 FP Canada / IQPF return and inflation assumptions.
- **The exceptions.** They are modelling simplifications, most of them recorded author decisions, and presentation gaps in the workbook. They are listed below.

**Limits of this review:**
- The reviewers are AI models. They are independent of this project's context, but they are not licensed professionals.
- Some official pages (FSRA, ontario.ca) blocked automated fetching, so those values rest on the workbook's cited sources or the reviewer's knowledge.
- One sample plan exercises only part of the engine. It has:
  - no rent or sales;
  - no borrowing;
  - no OAS clawback in any year;
  - no GIS;
  - no one-person plan.

## Fixed during the review

The recalculation found 319 formulas whose recalculated value differed from the app's. Excel recalculates on opening, so it would have shown the wrong numbers. Both causes were fixed and a test was added (`auditWorkbook.test.ts`, "points the Read me totals and the account bars at the right columns"). All 2,737 formulas now recalculate to the app's values.

| ID | Where | What was wrong |
| --- | --- | --- |
| F1 | Account bars, every "drawn" and "December 31" column | Summed Accounts columns K and L ("Balance worked out here", "Difference") instead of I and J ("Draws", "December 31 balance"). These were left behind when the Contributions and Deposits columns were added. |
| F2 | Read me rows 8 and 9 | "Spending not covered" summed Today dollars column V (Total out), so it showed $3.7M instead of $0. "Tax over the plan" summed R (Contributions), so it showed $28,000 instead of $363,844. The column numbers were fixed in the code and became wrong when Stage D added a money-in line. They are now worked out from the sheet's own lists. |

## Findings

Severity is the reviewers'. **Check** says what the design and the engine show.

### The workbook (presentation)

| ID | Severity | Finding | Reviewers | Check |
| --- | --- | --- | --- | --- |
| W1 | Major | **The Estate sheet values December 31 balances with the death year's factor; the Account bars sheet uses the next year's.** The same 2064 balances show as $1,527,729 on one sheet and $1,496,306 on the other. A home growing at inflation shows as $867,850, not $850,000. The after-tax legacy would be about $47,900 (2.1%) lower under the Account bars basis. | AR1, ES2, AS5 | Confirmed. The design says a year-end balance is in the next year's dollars (AR2-R1). The estate's `afterTaxLegacyToday` divides by the death year's factor, and the screens show the same figure. **Fixed 2026-12-09:** the estate now uses the next year's factor (decision 1). |
| W2 | Minor | **The owner is unchanged after the first death.** From 2060, Alex's accounts still show "Alex" and receive the survivor's TFSA and non-registered deposits. The Tax sheet gives the same draws to Sam. | AR2, AS7, RA4, ES5 | Confirmed: labels only. The numbers follow the successor annuitant and successor holder rules. |
| W3 | Major | **The Assumptions sheet leaves out the return, fees, mix and home growth.** The 4.935% net return has to be rebuilt from the Rules and Inputs sheets. The home grows at inflation (2.1%), below the 2026 guideline for housing (3.1%), and this is not stated. | AS1, AS8 | Confirmed. |
| W4 | Minor | **"Tax over the plan" and the Tax sheet leave out the tax on pay.** That is about $66k in today's dollars, 18% more. Only the Year by year header says so. | TX3, AR5 | Confirmed: by design (pay counts after tax, A8). The label doesn't say so. |
| W5 | Major | **The only caution about a fixed return is half a sentence. The $2.33M legacy (9× the goal) is never explained.** The range of outcomes isn't in the workbook. | AS2, AS3 | Confirmed. The legacy comes from DB + CPP + OAS at 70 exceeding later spending, and the surplus being saved. |
| W6 | Minor | **Realized gains appear with no draws or sales.** These are Sam's, 2048–2064, about 1% of the unrealized gain each year. | AR3 | Explained: the yearly rebalance (on by default) sells in non-registered accounts. The workbook doesn't say so. |
| W7 | Major | **"Registered last" is undefined, and it behaves as "TFSA last".** The order is non-registered, then RRSP/RRIF/LIF, then TFSA. The TFSA is never drawn. | RA1 | By design (the "Registered last" definition). "Registered" is read here as RRSP/RRIF/LIF, but many Canadians count the TFSA as registered. The name or a one-line definition is the author's call. |
| W8 | Minor | **The Estate sheet and Read me row 10 are typed values, not linked.** Which assets carry probate, the non-registered cost base and the final-return steps are not shown. | AS5, AS11, ES4 | Confirmed. |
| W9 | Minor | **The spending phases show only the monthly amounts.** The keep shares (70%, 60%) and the car payment dropping to $0 are hidden, so the real cuts (35.5%, 44.7%) can't be followed. | AS4 | Confirmed. |
| W10 | Nit | **Small display issues:** sub-cent leftovers shown to 6 decimals; internal references a reader can't use (A29, O30, "version review"); a stale "404" note on a link that now works; the Tax sheet counts the deceased's age after death; the life expectancy "comes from" cell is blank (it is the age with a 25% chance of survival). | AS6, AS9, AS10, AR6, AR7 | Confirmed. |

### The engine and the rules

| ID | Severity | Finding | Reviewers | Check |
| --- | --- | --- | --- | --- |
| E1 | Major | **No interest or dividends are taxed in non-registered accounts.** Reviewer estimate: about $20k (today's dollars) of tax deferred to the final return, and the legacy overstated by the same amount. | TX1 | Author decision A29 (2026-12-03): every return is growth. The cost is now sized. |
| E2 | Major | **Surplus goes to the earning spouse's non-registered account while the other spouse has TFSA room.** Sam saves $428k nominal to non-registered while Alex has $110k+ of room. A spouse can give the cash to fill the other's TFSA, and attribution does not apply inside a TFSA. | RA2 | By design (surplus split per spouse, then that spouse's TFSA). A possible improvement: fill any living spouse's TFSA room first. |
| E3 | Minor | **The CPP survivor's pension uses 60% and a combined cap, not the s.58 formula.** The legal formula offsets 40% of the survivor's own pension, ignores the survivor's own early or late adjustment, and treats the enhanced portions separately. The effect here is about $45 a year (today's dollars), but it can be much larger for other households. The cap also grows with inflation, not wages. | GB1 | Author decision S3. The legal formula is a candidate for later work. **Fixed 2026-12-09** (round 2, E11). |
| E4 | Minor | **The final-return tax looks about $740 (today's dollars) low.** | ES1 | The reviewer's suggested cause (the clawback tested after the repayment deduction) is ruled out: `federal.ts` tests line 23400 income. The gap is **not yet explained**: to check. |
| E5 | Minor | **The TFSA limit is indexed unrounded.** CRA indexes the $5,000 base and rounds to the nearest $500. In a year the rounded limit is lower, the model could over-contribute. | RA3, AR4 | By design (unrounded, stated in the design). The reviewers disagree on the direction for 2027. Worth matching CRA's rounding. |
| E6 | Minor | **There is no Canada employment amount in working years.** About $850 over 2026–2028. | TX2 | Out of scope by design ("other credits"), but it is a common credit. |
| E7 | Nit | **The pension split is searched in 5% steps** and sometimes misses a better split, by up to $86 a year. | TX4 | By design (`SPLIT_STEP`). |
| E8 | — | **Not modelled by design (Non-goals):** the CPP death benefit ($2,500), the younger spouse's age for RRIF minimums (about $357 a year less forced income here), and GIS. | GB2, RA5 | Listed in the design's Non-goals. |
| E9 | Nit | **Recorded conventions:** benefits for the full death year; probate not rounded up to the next $1,000 ($7 here); the LIF maximum table only (not "or last year's earnings"); the RRSP treated as a RRIF from January 1 of the conversion year. | GB3, ES3, RA7, TX5 | All stated in the Rules or Read me, or harmless here. |
| E10 | Nit | **Sample inputs:** possibly double-counted utilities (home costs and hydro); steep spending cuts by phase. | ES6, AS4 | Sample plan choices. |

### Not a finding

- **GB4** ("no input for years lived in Canada"): the input exists (Household tab, "Year you arrived in Canada"). The sample leaves it empty, which means a full OAS pension.
- **RA6** (a LIRA draw in 2039): it is lawful as a LIF in its first year. The workbook doesn't show the conversion, which is covered by W8 and W10.

## For the author

1. **W1: decided and fixed (author, 2026-12-09).** The estate uses the next year's factor (AR2-R1), as for any December 31 balance. This is the constant-dollar rule (divide by the price level on the valuation date), and heirs are paid in the following year anyway. The sample plan's legacy is now $2,279,989 (was $2,327,869), its savings $1,496,306 (the same as the Account bars) and its home $850,000. The range of outcomes' yearly savings and legacies follow the same rule. The nominal estate and the protected fixtures are unchanged.
2. **W7:** keep the name "Registered last" and define it, or rename it (for example "TFSA last").
3. **E2:** fill any living spouse's TFSA room before non-registered.
4. **E1:** whether A29 stands, now that the cost is sized.
5. **E4:** look into the $740 gap on the final return.
6. **W2–W6, W8–W10:** presentation fixes to the workbook (labels, the Assumptions sheet, a sentence each on the legacy, the fixed return, rebalancing gains and the tax on pay).
7. **E3, E5, E6:** rule refinements for later.
