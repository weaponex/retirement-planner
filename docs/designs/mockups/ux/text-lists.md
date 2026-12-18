# Text lists for every screen (Stage UX, step UX-2)

Each hint, note and notice on each screen, marked under the keep / move / remove rule (UX10). Inventoried 2026-12-18 from the source; 132 pieces of text. Step UX-3 applies these lists. A line's number is where the text is in today's source, to find it, not a contract.

*   **Keep:** it stops a wrong input or explains a result someone will act on. Kept as short as possible: the new text is given where it changes.
*   **Move:** it explains how something works. It becomes an ⓘ note, opened on demand.
*   **Remove:** it repeats what the screen shows, or isn't needed to act.
*   **Notice:** it applies only sometimes. Shown only while its condition holds, written in plan fields.

Text quoted in a decision (UX1 to UX14) is used word for word. FP Canada leaves guidance text everywhere except Settings (UX10).

## Landing page

New screen; its text is in [landing.html](landing.html). It replaces the welcome card's text (`App.tsx`, `Welcome`), all of which is removed.

## Household (`src/ui/tabs/HouseholdTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 65 | "Enter the birth year first." (retirement age) | Keep | `birthYear === null` | as today |
| 112 | "Default: the average CPP at 65 ($858 a month, Service Canada), adjusted to start at 70. Enter your own estimate to replace it." | Keep, shorter | own CPP empty | "Blank uses the average CPP ($858 a month at 65)." |
| 150 | "Marginal tax rate … take-home pay … Used only for the years before this spouse retires." | Keep, shorter | pay entered | "Take-home $72,625 a year · marginal rate 29.7%" |
| 181 | Spouse summary when folded ("Not filled in yet" …) | Keep | phone, folded | as today |
| 260 | "Default: the age a man of 61 has a 25% chance of reaching (FP Canada 2026). A lower age raises the risk of outliving the plan." | Move | | ⓘ "The default is the age a man of 61 has a 25% chance of reaching. A lower age raises the risk of outliving the plan." |
| 271 | "Leave empty if born in Canada." (arrival year) | Keep | | as today |
| 277 | "My Service Canada shows the estimate at each start age … OAS counts years in Canada after age 18 …" | Move | | ⓘ, with the Service Canada link |
| 311 | "Same in every scenario" | Remove | | replaced by the link mark (UX8) |
| 337 | "A couple, taxed as two people, with the survivor's years after the first death." | Remove | | the switch moves to the bottom (UX9) |
| 354 | "Leave empty if none. Enter what is paid today, as on the latest statement." (survivor pension) | Keep, shorter | | "As on the latest statement; blank if none." |
| 361 | "Rises with inflation. Once your own CPP starts, the two together are capped at the CPP maximum." | Move | | ⓘ |

## Savings (`src/ui/tabs/SavingsTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 114 | "Every account follows this mix. Changing another account's mix turns this off …" | Move | the shared-mix switch is on | ⓘ |
| 159 | "Move one slider and the others adjust to keep the total at 100%." | Remove | | |
| 309 | "As CRA's My Account shows it." (TFSA room) | Keep | | as today |
| 337 | "What was paid for the investments, for capital gains. Empty: the balance." | Keep, shorter | | "For capital gains. Blank uses the balance." |
| 432 | "Enter each balance in today's dollars. Edit an account to change its mix … A workplace DC pension goes under Workplace pensions." | Keep, shorter | | "Balances in today's dollars. A workplace DC pension goes under Workplace pensions." |
| 580 | "Taken from pay." (DC employee) | Remove | | the label says it |
| 585 | "Paid in by the employer, not from pay." | Remove | | |
| 598 | "On leaving the employer, a DC pension moves to a LIRA …" | Move | | ⓘ |
| 687 | "A defined benefit pension pays a set amount for life; a defined contribution pension is an invested balance." | Move | | ⓘ on "Workplace pensions" |
| 741 | "Amounts in today's dollars." / "Amounts as on the pension statement, at the start age." | Keep | by indexing | as today |
| 800 | "FP Canada: 6.3%" (default return beside each class) | Keep, reworded | | "Default 6.3%" |
| 856 | "Expected returns default to FP Canada's 2026 long-term estimates, before fees. Each class earns the same return every year." | Move, reworded | | ⓘ "Defaults are long-term planning estimates, before fees; sources are in Settings. Each class earns the same return every year." |
| 880 | "What you pay in fund fees and advice … Fees compound like returns, so this matters." | Move | | ⓘ |
| 905 | "Applied to all your investments. The values behind each choice are set in Settings." | Remove | | |
| 973 | "Whether each account's stock share stays the same or shifts toward bonds over time." | Move | | ⓘ |
| 1001 | "With rebalancing off, nothing moves money between classes, so a shape has no effect." | Notice | `investing.rebalance === false` | as today |
| 1005 | "Dashed line: your first retirement. Each class earns the same return every year …" | Move | | ⓘ on the shape chart |
| 1017 | "Open a section to change it. The line beside each title sums up what's inside." | Remove | | |

## Assets (`src/ui/tabs/AssetsTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 848 | "A home, cottage or rental property you own or plan to buy, in today's dollars. Rent and costs count … A car is a spending category …" | Keep, shorter | | "Homes, cottages and rentals, in today's dollars. A car goes under Spending." |
| 162 | "The dollars actually paid." (original cost) | Keep | | as today |
| 177 | "Rises with inflation to the purchase year." | Move | | ⓘ |
| 193 | "Land transfer tax, legal fees and other closing costs …" | Move | | ⓘ |
| 205 | "Real estate commission, legal fees and other costs …" | Move | | ⓘ |
| 359 | "At each renewal the payment changes so the mortgage is still paid off when it would have been." | Move | | ⓘ on Renewals |
| 501 | "The most that can be owed, as a share of the property's value each year." | Keep, shorter | | "As a share of the value each year." |
| 508 | "From the statement; empty means nothing." | Keep | | as today |
| 515 | "The youngest owner's age when the lender allows it." | Keep | | as today |
| 524 | "Borrowed to buy investments that earn income. Its interest is deducted …" | Move | | ⓘ |
| 631 | The sale-when-care-starts note | Notice | the sale is set to care | as today |
| 740 | Kind label in the collapsed row | Keep | | as today |
| 779, 798 | "At most 3 assets." / "Up to 3 assets." | Notice | at the limit | "Up to 3 assets." |
| 80 | Group notes in the Home form | Keep | per group | per the [Home form mockup](assets-home.html) |

## Spending (`src/ui/tabs/SpendingTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 562 | "Everything the plan spends each month, in today's dollars: your living costs … Living costs follow each stage's share; asset costs don't." | Remove | | the table shows it; the headers say "a month, today's dollars" |
| 575, 576 | "from 2027" / who is at home, under each column header | Keep | | moved into the header as "2027–2041" and a second line (see the [Spending mockup](spending.html)) |
| 666 | "Asset costs are as entered on the Assets tab … A mortgage payment stops when the mortgage is paid off …" | Move | | fine print under the table (UX, the asset-costs section) |
| 674 | "A Care column starts each time who is in care changes …" | Move | a Care column exists | ⓘ on the first Care header |
| 713 | "Your assets' costs are added to each year's spending from the Assets tab. Show which categories" | Notice | asset costs exist and `assetCostsExcluded !== true` | fine print under the table, with its switch |
| 267 | "after tax" (section title) | Keep | | in the title: "Monthly spending, after tax" |
| 327, 392, 442 | "$X a year" under each amount | Remove | | the summary shows yearly totals |
| 377 | "Not sure? Switch to "By category" to add it up." | Keep | mode is one total | as today |
| 387 | "From first retirement" (Active tile) | Remove | | the tile says "From 64" |
| 397 | "Slide left to spend less than in the active years …" | Move | | ⓘ on Slower and Later |
| 411 | "Survivor spending and the legacy goal are on the Estate tab." | Remove | | |
| 435 | "Until the first of you retires. Pay after tax and savings cover it." | Keep, shorter | anyone still works | "Until Alex retires." |
| 97 | "Slower $X · Later $Y · Different later?" (category row) | Keep | by category | as today |
| 142 | "Enter one amount for the whole group, or fill in the items below. Entering one clears the other." | Move | | ⓘ on the group |
| 180 | "One amount" / "3 of 6 used" (group summary) | Keep | | as today |
| 493 | "Care from 2055 to 2059, $25,550 a year in today's dollars." | Keep | care set | as today |
| 524 | "The cost starts at Ontario's long-term care co-payment …" | Move | | ⓘ |

## Retirement income (`src/ui/tabs/WithdrawalsTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 123 | "Starting later means bigger payments for life." | Keep | | as today |
| 166 | "Minimum withdrawals start the year after conversion." | Move | | ⓘ |
| 167 | "Add an RRSP or LIRA on the Savings tab." | Notice | no RRSP or LIRA | as today |
| 225 | The note that strategies move in opposite directions | Move | | ⓘ |
| 255 | Each strategy's tagline | Keep | | as today |
| 295, 301 | A strategy's note and figures | Keep | | as today |
| 452 | "To TFSA $X · Clawback years N" | Keep | | as today |
| 457 | "Results appear when the plan is complete." | Notice | plan incomplete | as today |
| 528 | "Before tax · today's dollars" | Keep | | as today |
| — | Section "Which accounts pay for your spending" | Rename | | "Withdrawal order", ⓘ "Advisors call this a decumulation strategy." (UX11) |

## Estate (`src/ui/tabs/EstateTab.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 89 | "Default 70%: a single person needs about 71% of a couple's spending …" | Move | | ⓘ |
| 127 | "Leave at 0 if you have no target." | Keep | | as today |

## Results (`src/ui/tabs/ResultsTab.tsx`, `src/ui/results/`)

| Where | Today | Decision | Condition | New text |
|---|---|---|---|---|
| ResultsTab top | "All amounts in today's dollars, assuming deaths at the target ages (Alex 94, Sam 96) and the same return every year." | Keep, shorter | | under the verdict: "Today's dollars · deaths at the target ages (Alex 94, Sam 96) · the same return every year." |
| Goals.tsx 77 | "Assuming deaths at the target ages and the same return every year. Real markets go up and down …" | Move | | ⓘ on Goal 1; the line above already states the assumptions |
| Goals.tsx 171 | "In today's dollars, including the home, after final-return tax and probate. Change goal" | Keep, shorter | | "After final-return tax and probate. Change goal" |
| Goals, each tile | The long sentence under the big number | Keep, shorter | | Goal 1 "Every year to 2064"; Goal 2 "Goal $250,000"; Goal 3 the three tests' names |
| WhatIf.tsx | "Working out …" / "could not be worked out" | Notice | while running / on error | as today |
| Adjusters.tsx 204 | "Move the sliders, then Update to change your plan; the other tabs show the new values." | Keep, shorter | | "Move a slider, then update the plan." |
| Adjusters.tsx 124 | "Living costs in retirement, in today's dollars. Every category moves by the same share …" | Move | | ⓘ |
| Adjusters.tsx 165 | "The plan leaves $X after tax, in today's dollars." | Remove | | Goal 2 shows it |
| Adjusters.tsx 234 | "Not applied yet." | Notice | a slider moved | as today |
| WarningsList.tsx 37, 51, 75 | "Finding tips…", "None of the related inputs …", "No warnings under these assumptions." | Notice | as today | "No warnings" hides the section instead |
| ResultsTab 185 | Chart subtitle ("Today's dollars · "Registered last"") | Keep | | as today |
| ResultsTab 239 | Balances note ("Balances at the end of each year. Total …. A LIRA … cannot be drawn …") | Move | | ⓘ on the chart; the totals stay as the chart's caption |
| ResultsTab 270 | "Before tax. The same chart and table as on the Withdrawals tab …" | Remove | | |
| ResultsTab 298 | Tax note ("Federal and Ontario income tax … Income tax over the plan: $X …") | Keep, shorter | | "Income tax over the plan: $X." The rest becomes ⓘ |
| ResultsTab 331 | Estate note ("At Sam's death in 2064, in today's dollars: each amount is divided …") | Move | | ⓘ; caption "At Sam's death in 2064" |

## Settings (`src/ui/settings/SettingsScreen.tsx`)

| Line | Today | Decision | Condition | New text |
|---|---|---|---|---|
| 830 | Intro listing the sources (CRA, Service Canada, Ontario, FP Canada …) | Keep, shorter | | "Tax year 2026 rules. Change a value to try a different one; Reset puts it back." Sources stay on each value (G9). |
| 621 | "Shown read-only for now; "Custom" on the Savings tab takes any fee." | Keep | the fee section | as today |
| 635 | "Bracket starts grow with inflation." | Move | | ⓘ |
| 695 | Returns note ("… FP Canada 2026 …") | Keep | | as today; FP Canada stays a source here |
| 720 | Stress-test note | Move | | ⓘ |
| 139, 201, 318, 858, 911, 929, 936 | Row labels, "Changed", counts, "No rule matches", section intros | Keep | | as today |
