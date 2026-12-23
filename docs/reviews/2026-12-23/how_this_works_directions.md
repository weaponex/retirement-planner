# "How this works": checking the "more" and "less" tags (HW4)

2026-12-23. Worked cases for the five entries whose direction can be tested. "More" and "less" compare the money left over (HW3). Figures are the after-tax legacy in today's dollars, from the engine and the rule values in `config/2026/`, on the made-up sample plan unless stated. The sample plan leaves $2,428,865.

| Entry | Tag before | Result | Tag after |
| --- | --- | --- | --- |
| 3. Spending changes only in set steps | Likely less | Care leaves less; the size of the steps cuts both ways | Could go either way (author) |
| 4. CPP is the figure you enter | Likely less | Rests on an assumption no official page confirms | Could go either way |
| 5. Withdrawals follow one order every year | Likely more | Backed, and small | Likely more |
| 6. Tax and probate come mostly at the last death | Likely less | Backed, and small | Likely less |
| 7. Taxable investments are taxed only when sold | Likely less | Backed for every built-in mix | Likely less |

## Entry 3: spending steps

| Case | Left over | Difference |
| --- | --- | --- |
| Spending never slows (100%, 100%) | $1,810,949 | −$617,916 |
| Spending slows further (40%, 20%) | $3,025,855 | +$596,990 |
| Sam needs 3 years of care at $6,000 a month | $2,324,163 | −$104,702 |

The two cases the design named both leave less. The added opposite case leaves about as much more. The starting percentages are the author's own estimate, with no source, so nothing shows which way they are likely to be wrong. Only the missing care costs point one way. The author chose "Could go either way" (2026-12-23).

## Entry 4: CPP

| CPP for both, against the average | Left over |
| --- | --- |
| 20% lower | $2,262,907 |
| 10% lower | $2,346,761 |
| The average | $2,428,865 |
| 10% higher | $2,505,969 |
| 20% higher | $2,581,562 |

"Less" needs the entered estimate to assume work until 65. The canada.ca pages on [the amount](https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html), [the Statement of Contributions](https://www.canada.ca/en/services/benefits/publicpensions/cpp/statement-contributions.html) and [the calculator](https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html), read 2026-12-23, don't say what an estimate assumes about future work, and two searches found no source. A blank CPP uses the average, which can be too high or too low.

**Open:** the ⓘ note under CPP on Household says the estimate "assumes contributions continue to 65". That has no confirmed source either.

## Entry 5: one order

Each fixed order, against the best single switch between two orders, in any year, with no more shortfall.

| Plan | Registered last | Fill brackets | Early RRSP | Best switch | Gain over the best order |
| --- | --- | --- | --- | --- | --- |
| Sample | $2,428,865 | $2,461,026 | $2,341,250 | $2,470,447 | $9,421 |
| Large RRSPs ($900,000 and $300,000) | $3,443,447 | $3,485,565 | $3,462,617 | $3,487,876 | $2,312 |
| Smaller savings | $1,835,055 | $1,848,497 | $1,815,444 | $1,848,562 | $65 |
| Large non-registered (Alex $400,000) | $3,191,618 | $3,214,951 | $3,098,136 | $3,239,632 | $24,682 |

The design's bar is a gain above $1,000. Three of the four plans pass it, by 0.1% to 0.8% of the legacy. A plan adjusted every year can only match or beat one switch. "Slightly more" fits.

## Entry 6: probate at the first death

Ontario's fee on assets that one person owns alone and leaves through a will: $150 on $60,000, $3,750 on $300,000, $8,250 on $600,000. The planner charges none at the first death, so real life can only cost more.

## Entry 7: yearly tax on taxable investments

$100,000 held for 25 years, then sold, at one tax rate throughout and a 0.2% fee. "Taxed yearly" taxes each class's yield from `config/` every year and reinvests the rest; Canadian dividends get the dividend credit. Foreign tax withheld is taken as fully credited.

| Mix | Tax rate | Planner | Taxed yearly | Difference |
| --- | --- | --- | --- | --- |
| All bonds | 29.6% | $193,163 | $165,128 | −14.5% |
| All cash | 29.6% | $161,577 | $145,571 | −9.9% |
| Conservative | 29.6% | $275,459 | $251,015 | −8.9% |
| Balanced | 29.6% | $320,192 | $296,466 | −7.4% |
| Growth | 29.6% | $363,977 | $341,330 | −6.2% |
| Canadian stocks only | 29.6% | $389,105 | $393,165 | +1.0% |

The built-in mixes also leave less at 19.1% and 37.2%. The one exception is Canadian stocks alone at the two lower rates, because of the dividend credit. "Probably less, most of all for bonds and cash" fits.

## Not tested

Entries 1, 2, 10, 11, 12 and 14 are already tagged "Could go either way". Entries 8, 9 and 13 are scoring rules, not forecasts.
