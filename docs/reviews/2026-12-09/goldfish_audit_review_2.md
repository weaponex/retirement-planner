# Goldfish review of the audit workbook, round 2 (a busier test plan)

**Target:** the audit workbook for a made-up couple, Dev and Priya, built to use what the sample plan does not:
- an early first death (end of 2032), leaving a survivor under 65;
- CPP at 60 while still working;
- partial OAS (Dev arrived at 28);
- the OAS clawback;
- the "Fill lower brackets first" strategy;
- a rental with a mortgage renewal and a sale;
- a downsize;
- a HELOC holding money borrowed to invest;
- a vehicle;
- a DC pension;
- the 50% LIF unlock;
- non-registered savings with gains at the start;
- TFSA room;
- long-term care;
- spending as one total;
- inflation changed in Settings.

The plan builder is `private/goldfish/plan2.ts` (ignored by git).

**Status: open.** All six areas reported **qualified with exceptions**. The income tax reviewer was re-run after a first attempt was stopped.

**Tax reproduced.** The income tax reviewer rebuilt each person's tax with its own calculator from official rules and matched the workbook to within a few cents in every year it tested:
- the working years and the tax on pay;
- the 2030 pension split;
- the survivor under 65;
- the rental sale;
- the clawback years;
- the three care years;
- the final return (979,562.96 against 979,562.77).

That also suggests round 1's $740 final-return gap (E4) was that reviewer's own error.

## Fixed during the review

| ID | What was wrong |
| --- | --- |
| F3 | **The workbook's need check failed in every care year.** "Spending need, worked out here" did not know that usual spending drops during care (C2): the survivor share while one spouse is in care, and nothing once nobody is at home. A "Usual spending kept during care" column now feeds the formula, with the care cost from the Tax sheet. There is a test. All 3,646 formulas recalculate to the app's values. |

## Confirmed in the code

| ID | Severity | Finding | Reviewers | Check |
| --- | --- | --- | --- | --- |
| E11 | Major | **The CPP survivor's pension leaves out the s.58(2) reduction.** A survivor who also gets their own CPP should lose the lesser of 40% of the survivor's pension and 40% of their own. Only the combined cap is applied. Here the cap never binds, so Priya's CPP is about $108k (today's dollars) too high over the plan. The switch to the 65+ rate also applies to the whole year she turns 65, not from the month after. | GB1, GB2 | Confirmed (`benefits/survivor.ts`). Extends round 1's E3: this is no longer small. **Fixed 2026-12-09:** a new rule value, `federal.cpp.survivor.own_pension_offset` (40%, CPP s. 58(2); unvalidated until the author checks it), and the deceased's pension at 65 (s. 58(3)). Priya now gets $496.92 a month under 65 and $414.00 at 65 or over (today's dollars), the reviewer's figures. The protected reference plans are unchanged, because the cap binds in their survivor years. The whole-year switch at 65 (GB2) remains. |
| E12 | Major | **RRSP and RPP contributions from pay are not deducted, and there is no Canada employment amount.** Priya's tax is $8,630–$9,648 a year too high while she works: $36.4k nominal over 2026–2029. RRSP room is also not checked against the pension adjustment. | RA1, AR2, RA4, TX1, TX2 | Listed in the design as not modelled (line 120). The cost is now sized. |
| E13 | Major | **Accounts keep their id's type and their input owner.** At Dev's death his LIRA correctly becomes an RRSP, but keeps the id `lira-0-1`. In 2040 the unlocked half of Priya's LIRA goes there, and it is drawn correctly as RRIF money. But the workbook, the Account bars and the Balances chart group by the id's prefix, so they show it as "LIRA/LIF", owned by Dev. The 2040 move between accounts has no column, so that account's roll-forward breaks. | RA2, AR1, AR4, ES6 | Confirmed (`groupOf` in `charts/data.ts` uses the id; `AccountYear` has no type or owner). The money is right; the labels are wrong. **Fixed 2026-12-11:** `AccountYear` carries the year's `type`, `owner` and `movedInNom`; the charts and the Accounts sheet group and label by them, and the sheet checks last year's end + the move = January 1. |
| E14 | Minor | **The car is never replaced.** The yearly replacement share is charged, but the value keeps falling to $38, and the estate counts no newer car. | AS6, ES2, AR3 | By design (A10: "no vehicle purchases"). The workbook doesn't say so. |
| E15 | Minor | **Home costs don't change at a downsize.** They stay at $19,800 a year (today's dollars) for a home of $700k, down from $1.2M. | ES1, AS7, AR6 | By design (A9: "keeps the old home's costs unless edited"). The test plan didn't edit them. |
| E16 | Minor | **The TFSA limit is unrounded.** In some years it is above the rounded legal limit, so the plan over-contributes about $424 by 2035, and the excess grows. | RA3 | Round 1's E5, now shown to over-contribute. |

## Income tax: other findings

| ID | Severity | Finding | Check |
| --- | --- | --- | --- |
| TX3 | Minor | **The whole care cost is claimed as a medical expense.** That holds only for a nursing home, or with the disability tax credit; in a retirement home only the attendant-care part counts. At $7,000 a month, tax in 2063–2065 may be understated by $15–20k a year. | By design (C4: "full-time care in a nursing home: all regular fees"). The workbook doesn't state the condition. |
| TX4 | Nit | **Ontario's third bracket.** Once its indexed threshold passes the unindexed $150,000, the 11.16% band disappears. | By design (the design's "Bracket thresholds never fall"). Worth stating in the workbook. |
| TX5 | Nit | **The pension split is searched in 5% steps.** In 2030, 43% beats 45% by $41. | By design (round 1 E7). |
| TX6, TX7 | Nit | **Small items not modelled:** no CCA on the rental (so no recapture, which is conservative); no CPP death benefit; the CPP earnings ceilings indexed at CPI rather than wages. | Recorded limitations. |

## Not yet checked

- **"Fill lower brackets first" fills before the pension split.** Priya ends up in the second bracket (RA5).
- **The investing mix in Inputs says balanced while the accounts hold growth (AS2).** This is likely the test plan builder: it set `mixId` without `mix`.
- **The working-years spending is unused** because it stops at the first retirement (AS9; by design, A5).
- **Several plan-level assumptions are not shown:** the inflation override and what it indexes, the care inputs, and Dev's life expectancy of 70 (AS1, AS3, AS4, AS5).
- **The final-return tax** is 0.4% above one reviewer's rebuild (ES4).
- **Probate leaves out the registered accounts and the TFSA,** which assumes named beneficiaries; this is not stated (ES3).

## Confirmed correct (highlights)

- **Benefits:** partial OAS (37/40); CPP at 60; OAS at 75; the clawback in 26 years, including the full-OAS cap.
- **Registered accounts:** all 125 RRIF and LIF minimums and LIF maximums; conversions at 71; the 50% unlock amount; the rollovers at the first death.
- **Mortgage:** half-yearly compounding, and the renewal re-amortized.
- **Rental:** net rent with only interest deducted; the sale, its gain and selling costs.
- **Downsize:** the principal residence exemption, the HELOC repaid, buying costs.
- **HELOC:** the interest deduction (20(1)(c)).
- **Estate:** probate base, deemed gains, and the next year's factor, judged "sensible and consistent".
