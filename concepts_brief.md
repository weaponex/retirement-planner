# Canadian Retirement Planner (Ontario, Version 1)

* **Author:** weaponex
* **Date:** 2026-11-17
* **Amended:** 2026-11-26 (Assets tab; see each section's "Assets tab" part); 2026-12-03 (one-person plans); 2026-12-04 (borrowing against property; long-term care); 2026-12-05 (a range of outcomes); 2026-12-15 (saved scenarios, built 2026-12-16); 2026-12-17 (simpler screens, designed as Stage UX)

## Overview

A free retirement planner that runs entirely in a desktop web browser. It is for Canadians who want to see how three groups of decisions affect each other:

1. **Spending:** how much a couple plans to spend in three retirement phases (active early years, slower middle years, late years), plus how much they want to leave to their children after tax.
2. **Investing with taxes in mind:** which kinds of investments to hold in which accounts (RRSP/RRIF, TFSA, non-registered, workplace defined-contribution pension), and how to shift from growth investments toward safer ones as retirement nears and progresses.
3. **Withdrawals:** which accounts to draw from and in what order, when to start CPP and OAS, required RRIF minimum withdrawals, splitting pension income between spouses, the OAS clawback, and the tax bill when the second spouse dies.

The user can move freely among the three areas, change any input, then press **Recalculate** to rerun the whole plan. Market returns vary from year to year in the model, so the user can see the risk of a bad market early in retirement and what moving to safer investments does about it. After each run, the app warns when something is at or near a known threshold (for example, the OAS clawback or running out of money), and says which inputs affect that warning.

The tool teaches. It does not give personal advice and never moves money. Nothing the user types leaves the browser. Plans save automatically in the browser and can be exported to a file and imported again.

**First users:** the author and a few trusted friends and family, all modelled as an Ontario couple; since the amendment of 2026-12-03 a plan can also be for one person. **Long-term intent:** share it free with all Canadians.

**Why build it when paid tools exist:** the goal is not to beat paid tools. It is to offer a free, private tool that calculates, in after-tax dollars on the user's own plan, what tax-aware investing and withdrawal choices are worth.

**Amended 2026-11-26: Assets tab.** A new Assets tab in the Ontario retirement planner, for things the couple owns besides their savings accounts. It holds:

- the home, moved from the Estate tab and still free of capital gains tax as a principal residence;
- cottages or second homes;
- rental properties;
- vehicles;
- a generic "other asset" (a value, a growth rate and optional income, with no special tax rules).

Each asset has:

- an owner: spouse 1, spouse 2, or both;
- a value today and a yearly rise or fall that the user enters;
- an optional mortgage, paid from cash flow;
- its own yearly costs, which move off the Spending tab so nothing is counted twice;
- an optional purchase year and sale year.

Rentals: rent less expenses and mortgage interest is taxed as the owner's income each year and adds to each year's cash. On a sale, the mortgage is paid off, tax is worked out, and what is left goes into savings: TFSA room first, then non-registered. At the second death, every asset except the home is taxed as if sold. Businesses, collectibles and annuities, each with its own tax rules, are left for later.

The value for the user: the plan finally sees money tied up in property, income from it, and the tax on it, including the most common late-life move, which is selling or downsizing the home.

**Amended 2026-12-03: one-person plans.** A plan can be for one person who never married, is divorced or is widowed, not only for a couple (design decisions A13 and S1 to S4). Everything a couple's plan does still applies to that person, as it already does for a survivor after the first death: tax as a single filer, no pension splitting, one death, and the estate and probate at that death.

- **Choosing:** the Household tab switches between one person and a couple. Switching to one person is refused while spouse 2 owns anything (an account, a pension, or a share of an asset); the tab lists each with a link, so the user deletes it or changes its owner. Nothing is hidden or moved automatically.
- **Widowed:** a CPP survivor benefit and a workplace pension survivor share already being paid are entered as yearly amounts, not worked out from the late spouse's record. CPP rises with inflation and the pension share by its own indexing percent. Once the person's own CPP starts, the two CPP amounts together are capped at the combined maximum from the config, the same cap used at a first death.
- **What drops away:** survivor spending, joint ownership, pension splitting and the "Survivor tax jump" warning, which have no meaning for one person.
- **Checks:** a third protected reference plan, a made-up widowed person with a survivor pension, a home, a rental and a death age; and a property test that a one-person plan gives the same years as the survivor's years of a couple plan in which spouse 2 has died and left everything to them.

The value for the user: single, divorced and widowed people, who were shut out entirely, can make a plan.

**Amended 2026-12-04: borrowing against property.** When savings run out, a plan can borrow against real estate instead of showing a shortfall (design decisions D1 to D17).

- **What can be set up:** on a home, cottage or rental, one loan: a home equity line of credit (HELOC) or a reverse mortgage, with its limit as a share of the property's value, its rate, what is already owed on it today and, for a reverse mortgage, the age it opens from. A mortgage can renew at a new rate; its payment is worked out again so it still ends on time.
- **How it works:** the plan borrows only in a year the accounts can't cover, HELOCs first. Interest is charged monthly, and borrowing and repaying are worked out month by month within each year. A HELOC's interest is paid each month, and money left over repays it. A reverse mortgage takes no payments; its interest builds until the property is sold or the plan ends. Interest on money borrowed for spending is not deducted. A HELOC can also carry an amount already borrowed to invest: it is interest only, counts against the same limit, and its interest is deducted from the income of whoever owns the investments. A sale repays the loan; the estate and probate take off what is owed.
- **Results:** a year paid for by borrowing counts as covered, with a warning that says when the plan borrows and what it owes at the end.
- **Real estate only:** vehicles and "other asset" are no longer offered; a vehicle is a lease payment under Spending. Older plan files that have them still load and run.
- **Left out:** refinancing, a purchase mortgage larger than the price, and loans for later vehicles.
- **Checks:** a fourth protected reference plan, a made-up retired couple whose savings run out, with a HELOC, a reverse mortgage and a renewal; and property tests that a loan changes nothing in a plan that never falls short, and that no draw goes over the limit.

**Amended 2026-12-05: a range of outcomes.** Beside the plan with the same return every year, the planner shows what could happen when markets and lifespans vary (design decisions R1 to R10).

- **How it works:** after the main results, the plan runs 500 times. Each run draws a return for each asset class every year, centred on the plan's own returns, with volatility and correlations from FP Canada's 2026 Addendum (20 years, 2006–2025), and a death age for each person from Canadian pensioner mortality (CPM2014 with improvement Scale B, FP Canada's basis). The same inputs always give the same range.
- **Results:** on the Results tab, the chance that spending is covered every year to the end (borrowing against property counts as covered), savings over time at low, middle and high outcomes, the legacy at those three levels, and the typical first short year in runs that fall short.
- **Left out:** named stress paths, random inflation, and a warning tied to the chance of success.
- **Checks:** worked unit and property tests, including that a run with no volatility and the entered death ages gives the main plan exactly, and that the mortality tables reproduce FP Canada's life-expectancy ages.

**Amended 2026-12-14: What if replaces the range of outcomes.** The 500 random runs are removed. The Results tab instead runs the plan once more for each of five named scenarios (design decisions WI1 to WI6):

- **The scenarios:** returns 1% lower every year; everything invested falls 20% in the year of the first retirement; inflation at 3.5% for the whole plan; both people live 5 years past their targets; retirement spending 15% higher.
- **Results:** a table with the plan and each scenario (spending covered or the first short year, the total shortfall, the after-tax legacy and its difference from the plan) and a chart of total savings by year, one line per run.
- **A third goal (2026-12-15):** "Pass the stress test" sits beside the spending and legacy goals; each scenario's size (1%, 20%, 3.5%, 5 years, 15%) can be changed in Settings. A scenario passes when spending is covered every year and its legacy meets the legacy goal. The table and chart are the Charts card's "What if" tab.
- **Combined stress tests (2026-12-15):** the five stresses are paired into three realistic tests, and Goal 3 passes when all three do: **Stagflation** (lower returns and higher inflation), **Bad timing** (a market fall at retirement and a longer life) and **Lifestyle creep** (higher spending and a longer life). Each test has its own tab in the Charts card (design decision WI11).
- **Saved scenarios (built 2026-12-16):** one plan holds up to 3 named scenarios of the same household, so a user can compare life choices such as selling an asset or keeping it. Each scenario is a full copy of the plan apart from the household details they share. The app always shows which scenario is open, and Results compares the open one with the others on the three goals and lists the inputs that differ. See "Saved scenarios" under Analysis.

**Amended 2026-12-04: long-term care.** A plan can include a period of care at the end of each person's life (design decisions C1 to C7).

- **What can be set up:** on the Spending tab, for each person, a number of years of care before their death age and a monthly cost in today's dollars, which starts at Ontario's long-term care co-payment for a basic room. On the Assets tab, a home can be sold when care starts.
- **How it works:** while one spouse is in care and the other lives at home, usual spending drops to the survivor share; when nobody is left at home it stops, and only asset costs carry on. The care cost is a medical expense: the medical expense credit, federal and Ontario, is claimed on whichever spouse's return saves more tax.
- **Results:** Total spending gains a "Care" column for each change in who is in care, and the year breakdown shows the care cost.
- **Left out:** the odds of needing care (one fixed path, like the rest of the plan), and the disability tax credit, which can't be claimed with full nursing-home fees.
- **Checks:** worked unit tests, a new set of medical expense credit tax cases checked in a tax calculator, and property tests that a plan without care is unchanged and that the credit never raises tax.

The value for the user: the plan answers the question many retirees with a paid-off home ask: if the money runs out, can the house carry us?

**Starting point:** a clean rewrite built with AI coding agents. Only `retirement-planner-context.md` carries over, and only as a record of decisions and past defects. Its "intended spec" section (§4) conflicts with this brief in several places and must not be treated as the specification (see Analysis, item 10).

## Analysis

Seven independent reviewers looked at this concept, each from a different angle. They agree that the idea holds up, but it is not ready to hand to coding agents. The three things that broke the prototype are still unresolved in the concept: units were never defined, the yearly calculation was never written down step by step, and nothing was ever actually run as a test. The scope also bundles three hard products into one: a full Canadian tax calculator, a variable-return simulator, and a tool that teaches which investments to hold in which account.

**Caveat:** the reviewers' tax and benefit figures come from model memory and were not checked against CRA or Service Canada. They show that the old figures are wrong. They are not replacement values.

### Blocking problems

1. **Today's dollars versus future dollars is still undefined.** Some amounts are naturally in future (nominal) dollars: the original purchase cost of investments (used to compute capital gains), RRIF minimums, probate, and tax brackets that rise with inflation each year. Spending, the legacy goal and the warning thresholds are entered in today's dollars. If the engine works only in today's dollars, it cannot tax capital gains correctly, because inflation alone creates taxable gains. The old document also adjusts for inflation starting from retirement instead of from today.
   **Fix the reviewers agree on:** the engine calculates everything in future dollars. Today's-dollar inputs are converted once on the way in, and results are converted back once for display, measured from today. Each tax constant records whether it rises with inflation. (Ontario's $150k and $220k bracket thresholds, the surtax structure and the $50k probate threshold do not.) The code should use separate types for "today's dollars" and "future dollars" so mixing them fails to compile. Every chart and warning is labelled with its unit.

2. **Each year's tax and withdrawal calculation depends on itself.** How much you withdraw sets your taxable income. Taxable income sets tax, the OAS clawback and how pension income is split. Those in turn set how much you have to withdraw to cover spending. The prototype dropped tax at exactly this point.
   **Fix:** one isolated function solves each year, in a written order: fixed income and required minimums first, then extra withdrawals in the chosen order. It finds the right gross withdrawal by repeatedly halving the search range (bisection), which always converges here because no one pays more than 100% tax at the margin. It has a tolerance, an iteration limit and a defined behaviour on failure. Any money forced out by a RRIF minimum beyond what's needed is reinvested (TFSA if there's room, otherwise non-registered), never lost. The step order within a year is written as pseudocode before any code: contributions, returns, minimums, needed withdrawals, rebalancing, tax. Ages are counted at January 1 and rows are calendar years.

3. **What happens at each death is missing, so the legacy figure would be invented.**
   * **First death:** registered accounts and non-registered investments (at their original cost) roll over to the spouse; the TFSA passes to the spouse as successor holder. The deceased's OAS stops. The survivor gets the CPP survivor benefit (capped) and the $2,500 death benefit, files as a single person with no more income splitting (often a large tax jump), and usually spends 60–75% of what the couple spent.
   * **Second death:** the whole RRIF counts as income on the final return, non-registered investments are taxed as if sold, and Ontario's probate tax applies to assets that pass through the estate.
   * **Fix:** a set death age for each spouse (or run both orders), a survivor spending percentage, and a "plan to age" input instead of "life expectancy". Planning to the average life expectancy means roughly a 50% chance of living longer than the plan.

4. **The tax model needs credits and Ontario-specific items, and the old figures are wrong.** Required: basic personal amount, age amount and its income-based reduction, pension income credit, dividend gross-up and credit (federal and Ontario), Ontario surtax, Ontario Health Premium, and the OAS recovery tax. Reviewers found errors in the old document: the bottom federal rate (it is not 15% for 2025 or 2026), the federal bracket thresholds, the year of the OAS clawback threshold, the RRIF table, stale CPP and OAS amounts, and a risk that agents will "remember" the cancelled two-thirds capital gains inclusion rate.
   **Fix:** agents never supply constants from memory. Each constant is stored with its value, tax year, source link, date retrieved, and whether it rises with inflation. The UI shows the tax year.

5. **There is no independent check on the numbers.** Tests written by the same agent that writes the engine only confirm what that agent believes.
   **Fix:**
   * Check tax against outside calculators (for example TaxTips.ca and CRA tables) at 20 or more income levels with mixed income types, including a year of death.
   * The author builds a year-by-year spreadsheet for one couple with fixed returns, and the engine must match it within $1 per row.
   * Agents can't edit these reference files.
   * Tests run automatically on every change.
   * Basic rules are checked on every run, for example:
     * after-tax money is conserved;
     * original cost is never negative;
     * the same random seed gives the same result;
     * higher spending never raises the chance of success.

6. **A manual Recalculate button means tabs will show stale results.** That directly threatens the second success criterion ("see the effect in other areas"). **Fix:** one shared plan behind all three tabs. Results are tagged with the inputs they came from. When inputs change, every result on every tab dims and says "Inputs changed — Recalculate". The button appears on every tab. After each run, the app shows what changed, for example "Success 78% → 84%; legacy −$62k; clawback years 3 → 7".

7. **Random results must repeat, and comparisons must use the same market history.** Without a fixed random seed, pressing Recalculate twice with no changes gives different answers. The benefit of putting investments in the right accounts is often only a few percent of the estate, which is smaller than the random noise. If the two choices are compared on different random markets, a user could learn the wrong lesson. **Fix:** store the seed in the plan, run every comparison on identical market paths, and report the difference path by path (the typical case and the bad case).

8. **"Success", "typical" and "bad markets" are undefined.** **Fix:** success means every year's spending is covered. The legacy goal is reported as a separate probability. "Bad" is a named percentile (for example, the worst 10% of outcomes). Each warning states what it is measuring and over which years.

9. **Saved plans have no version number or upgrade path.** Agents will change the data format often, and users will hold exported files. **Fix:** a version number on every save, tested upgrade steps from each older version, validation on load, a backup kept before any upgrade, and only inputs saved (never results).

10. **The CPP input is wrong for someone who stops working at 55.** "Average" and "Maximum" assume contributions continue to 65. Retiring at 55 adds about 10 years with no contributions, and the newer CPP enhancement has no rule to drop low years. **Fix:** start from the user's Statement of Contributions estimate and reduce it for the years without contributions.

### Major problems

* **Too much to build at once with agents.** Build in stages, each one tested before the next starts (see Key Decisions).
* **The growth-to-safety shift and account placement pull against each other.** The shift changes the investment mix over time, but placement wants each kind of investment to stay in a particular account. RRIF minimums also shrink the account holding the bonds, and rebalancing in a non-registered account triggers capital gains. With no written rules, agents will make them up. See contradiction C3 below.
* **A fixed withdrawal order is too narrow, and the old "tax-optimal" label is wrong.** Retiring at 55 and starting CPP and OAS at 70 is the classic case where drawing the RRSP down early, while income is low, wins. Ship two named withdrawal strategies and show the dollar difference between them.
* **A workplace DC pension is not a freely drawable pot.** In Ontario it becomes a LIRA and then a LIF, which has a *maximum* yearly withdrawal as well as a minimum, plus a one-time option to unlock 50%. Pension income splitting only applies to RRIF and LIF income at 65 or older; regular RRSP withdrawals, CPP and OAS don't qualify. So the model must treat the RRSP and the RRIF as separate, with the conversion age as an input.
* **Investment fees are missing.** Fees often cost more than most tax tweaks save.
* **The ">7% real return" warning is too loose.** FP Canada's planning guidelines imply roughly 5% above inflation for stocks and 2% for bonds.
* **Speed.** One thousand simulated market paths may take 1–20 seconds depending on design. Set a target (for example, under 3 seconds on a mid-range laptop), run it off the main screen thread with a progress bar and cancel, and let the user choose the number of paths.
* **Warnings will fire constantly and contradict each other.** The old test plan would trigger five of the eleven at once. Drawing the RRSP early (to shrink the tax bill at death) works against avoiding the OAS clawback. The "high early withdrawal" warning always fires for someone intentionally drawing down savings before CPP and OAS start. "Near the next tax bracket" should instead measure where the real jumps in tax per extra $1,000 occur (surtax, age-amount reduction, clawback, health premium). Additions worth considering: running out of money before CPP and OAS start, the survivor's tax jump, the LIF maximum limiting withdrawals, and the non-registered account running out of original cost.
* **The context document mixes spec, history and defects.** Its §4 contradicts this concept: it splits a couple's tax 50/50, fixes the withdrawal order, uses one CPP/OAS age for both, mixes units, and treats variable returns as optional. Its §6 default values are the author's personal finances and must not ship as defaults. Turn them into a test case or a "load sample plan" option.
* **Jargon.** Most users won't know RRIF, cost base, deemed disposition, glide path, sequence risk or percentile, and will confuse "asset location" (which account holds what) with "asset allocation" (the overall mix). One glossary should feed all tooltips. Label the spending input as after-tax, with a line showing the tax added on top. Show the estate as a step-down chart from total assets to what the children receive.
* **The test friends may not fit the scope.** Defined-benefit pensions (OMERS, HOOPP, teachers' plans) and single people are common. If a test friend has one, they can't finish a plan. A simple "other income from age X to Y" input is cheap.
* **Leaving out the home makes the legacy warning misleading.** The home is often the largest asset left to children. It's exempt from capital gains tax but subject to probate.
* **Browser storage can disappear.** It can be lost to browser cleanup (Safari can clear it after 7 days without a visit), in private windows, or when two tabs overwrite each other. Keep the last several autosaves, ask the browser to keep the data, remind the user to export, and handle running out of storage space.
* **Advice-sounding language.** Use only conditional, comparative wording ("under these assumptions, X left $Y more"), never "you should". Show the disclaimer on first run, in the footer and in exports. Check Ontario's FSRA expectations before any release beyond family.

### Built-in trade-offs and how to remove them

* **C1. Today's dollars versus future dollars.** The engine uses future dollars only. Today's dollars exist only at input and display, enforced by the compiler. *Ideal result:* code that mixes the two can't be written.
* **C2. Random returns versus a precise placement effect.** Generate one set of random markets per recalculation. Run the user's plan and a simple comparison case (for example, "same mix in every account") on those same markets automatically, and show the difference along with a fixed-return version for teaching. *Ideal result:* every recalculation shows "what this placement is worth to you" with no extra steps.
* **C3. Shifting the mix over time versus keeping each investment in its best account.** Placement becomes a yearly rule, not a fixed setup. The user picks a placement approach. Each year the engine works out what each account holds, rebalancing inside registered accounts first and the non-registered account last (realizing gains when it does), and shows the result. *Ideal result:* the user states intent, and the engine keeps both goals consistent and shows the tax cost.
* **C4. Free movement between tabs versus a manual Recalculate.** One shared plan, stale results dimmed everywhere, and a summary of changes after each run. *Optional:* the fast fixed-return projection updates live while the slow random-return run waits for the button. The two would be labelled, since they will differ.
* **C5. Tax accuracy versus speed.** Exact tax schedules or bisection for each year; a simple rule for pension splitting (equalize incomes, capped at 50%); run off the main thread. *Ideal result:* one exact pass per year, with "after-tax income equals spending" checked every time, so tax can never be silently dropped again.
* **C6. Specific warnings versus a plan with random outcomes.** Each warning is a rule written down as data. It names:
  * what it measures (one representative path, or the share of all paths);
  * which years it covers;
  * whether it applies to each spouse or the household;
  * its units and its trigger levels;
  * how serious it is;
  * which input fields it links to.

  Repeated years collapse into one line ("first at age 72, 6 years"). Tips can be computed by nudging each input and seeing which ones move the warning.
* **C7. Realistic market history versus enough data.** Either resample chunks of real history (realistic, but there are few long Canadian windows and the data may carry licensing limits), or use generated returns plus 2–3 named historical stress tests (no licensing issue, easy to explain). Reviewers split.
* **C8. Large scope versus agent-written code.** Small modules (about 300 lines each) with reference tests written first. The engine checks its own accounting at runtime and refuses to show a broken result. Always rewrite whole functions rather than patching them. Tag every passing milestone.
* **C9. Ontario now versus other provinces later.** No Ontario-specific values hard-coded in the engine. Whether a full province interface is worth building yet is disputed.
* **C10. Browser-only privacy versus durability.** Version numbers, upgrade steps, rolling backups and export reminders.

**Trade-offs to leave visible, not "solve":** spending more now versus leaving more; higher expected returns versus lower downside risk; starting CPP/OAS early versus late; drawing the RRIF early versus paying more tax and clawback while alive. Presenting one "optimal" answer would also read as advice.

**Ideal final result:** one engine working in future dollars, driven by one versioned plan file. Each Recalculate generates one seeded set of markets, runs the plan and its comparison cases on those same markets, computes tax exactly, checks its own accounting, and returns one result. The three tabs are views of that result. They show when they're stale and what changed after each run. Warnings carry a computed likelihood and the inputs that drive them. The plan explains what each tax decision is worth, and the engine, not the user, catches wrong numbers.

### Assets tab (amendment, 2026-11-26)

Seven review lenses read the idea, the design and the code with no knowledge of this conversation. They agreed on the main problems, listed here from most to least serious.

#### Problems that block building as stated

1. **It reverses written decisions.** The design's Non-Goals exclude "one-time events such as selling a home"; decision O16 defers any "other income" stream, which a rental or an income-producing "other asset" is; mobile layout is a Non-Goal; and goal G1 says five input tabs. AGENTS.md makes an agent stop when the code and the design disagree, so these need a dated decision from the author, and a place in the stage plan (before stage 6 warnings, which read the home, or after stage 8).

2. **There is no original cost, so capital gains can't be worked out.** With only today's value, a cottage bought in 1995 for $120,000 and worth $800,000 today shows almost no gain, which understates the tax at death by six figures. Every taxable asset needs "what you paid, plus major improvements". The non-registered accounts already track value and cost; assets can reuse that.

3. **The protected reference test must keep passing.** The reference plan's inputs include `estate.homeValueToday`, and its expected rows include the home in the estate. The test builds its column list from the engine's row types. Removing the home field, or adding columns to those row types, breaks files AGENTS.md forbids editing. Asset detail has to live in a new part of the year row that the reference test ignores, and the engine has to keep reading the old home field. A second reference plan with assets would need to be built separately from the design, as the first one was.

4. **Saved plans need a migration.** Plan files are version 1, with a strict shape, so an exported plan with a home value would no longer load once the field moves. Options: a version 2 with a migration that turns the home value into a home asset; an optional asset list added to version 1; or folding everything into version 1 before any tester has saved a plan. A migrated plan must give the same results as before.

5. **Moving costs off Spending clashes with the spending categories.** Category ids must never change once plans are saved. Several categories mix asset costs with living costs: "Mortgage and rent" covers both a mortgage and a renter's rent, "Home and auto insurance" covers both, "Auto payment" is a car loan, and a group amount or one-total mode can't be split at all. The reviewers agreed on keeping every category, never moving amounts automatically, and showing the overlap. One option: a category whose cost is now on an asset shows "Counted on Assets", held at $0, with the old amount kept for switching back.

6. **Years before retirement have no cash-flow model.** Before the first retirement the plan has no spending need and no withdrawals; pay is assumed to cover living costs. Nothing there pays a mortgage, asset costs or a purchase, or receives rent or sale money. Suggested rule: pay covers asset costs and mortgage payments while working, as it does living costs; net rent and sale gains are taxed at the working rate and saved; and purchases are allowed only from the first retirement year, or drawn from non-registered savings and then the TFSA.

7. **"A yearly rise you enter" is ambiguous, and leaving it empty quietly changes the home.** Today the home rises with inflation, including any change made in Settings. Is the rate before or after inflation? An empty rate either blocks the plan or freezes the home's price, so it loses about 2% a year in today's dollars and the legacy drops with no explanation. Suggested: a choice of "with inflation", "inflation plus or minus X%", or "fixed X% a year". Following inflation is a convention, not a rule value, so it doesn't break the config rule. A migrated home would use "with inflation".

#### Problems to settle in the design

- **Where asset events fall within a year.** A suggested order: the first-death handover; sales before purchases, so downsizing works; rent and sale gains counted as fixed income before the withdrawal search; asset costs added to what the year must pay; sale money saved; values and mortgages moved forward; the deemed sale at the second death. Open question: does sale money pay that year's needs and the sale's own tax first? If it is only saved, the plan draws taxable RRIF money while depositing to the TFSA, which raises tax.
- **Asset costs are not spending.** If they joined the spending need, the slower-spending phases and the survivor percentage would also shrink property tax and mortgage payments. They need their own amount, outside Goal 1's spending need and outside the dashed line on the Withdrawals chart.
- **Purchases.** "Paid from savings" doesn't say which account. Suggested: draw through the chosen withdrawal strategy, so tax and the OAS clawback are counted; the purchase always happens; any money missing is shown as a labelled shortfall, apart from Goal 1. The purchase price grows to the purchase year at the asset's own rate.
- **Who gets sale money.** Today's routine that saves a surplus splits it by the year's income shares, not by owner. Sale money must go to the owner (or 50/50 for joint), sharing TFSA room with that year's other surplus.
- **Joint ownership.** Accounts have one owner. Assets need an ownership share per spouse. A joint asset passes to the survivor directly at the first death: no probate and no deemed sale.
- **Tax rules needing a decision:**
  - Can a rental loss reduce other income, as Canadian rules allow, or is it floored at zero?
  - A loss on a vehicle or cottage must not offset later investment gains; it should be floored at zero before it reaches the plan's gains.
  - A loss on selling a rental is allowed and carries forward.
  - Is the generic "other asset" personal-use or an investment?
  - Rent is not pension income, so it can't be split, but it counts toward the OAS clawback.
- **Mortgages are fixed contracts.** Unlike spending, a mortgage payment doesn't rise with inflation. Balance, rate and payment are entered as they are; interest is worked out monthly; a payment at or below the first month's interest is refused; the payoff year shows on the card. Check case: $100,000 at 6% with $1,000 a month has $500.00 of interest in the first month.
- **One principal residence per couple per year.** At most one home at a time, with a sell-then-buy downsize allowed. The home is fully exempt and a cottage fully taxable, a simplification to state openly. Optional: show what tax at death would be if the cottage were the one designated.
- **Death, estate and probate.** The final return adds asset gains (home exempt, personal-use losses at zero); the estate adds asset values less mortgages; and Ontario probate deducts only debts secured on real property, which is a rule for the Ontario module. Is a vehicle loan deducted? Probate stays at the second death only; property outside Ontario is out of scope.
- **Assets are not accounts.** They must not be placed, rebalanced or counted in the investment mix. They need their own state, and a code name that doesn't clash with "asset class", for example `realAssets`, while the tab stays "Assets".
- **Results and warnings.**
  - The Withdrawals breakdown has a fixed 11 rows and needs a rent row; the author must approve changing it.
  - Should Balances show property less mortgages?
  - "Money runs out" ignores assets, and each asset card says it is only sold in the year set, never to cover a shortfall.
  - The Estate chart gets property and mortgage bars.
- **Screen.** One list like Savings' Accounts: an Add menu by kind, Edit and Remove on each row, closed at first, fields driven by one table of kinds. Tab position: after Savings, before Spending. The Estate tab's home field becomes a pointer to Assets. No mockup exists yet.
- **Checks and speed.** New balance checks for assets and mortgages, and new property tests: an asset that is only held changes only the estate; swapping the spouses along with their assets changes no totals; the home never pays capital gains tax. The 100 tip runs already take about 2 seconds, so cap the number of assets (for example 6) and add a timing case.
- **Vehicles and "other asset" earn little.** A vehicle almost never has a gain, so its tax path would never run. The real cost is replacing it every few years, which one purchase year can't express, and its running costs already sit in Spending. Options: drop vehicles, count only their falling value in the estate, or model a purchase every N years. "Other asset" invites entering a business or collectibles, whose rules it doesn't follow.

#### Smaller points

- No new config values are needed if land transfer tax, HST, selling commissions and property outside Ontario are declared out of scope. The capital gains inclusion rate already in the config is reused at 50% for every gain size. Rules with no number, such as the principal residence exemption and the personal-use loss rule, need written sources in the design.
- Rent and costs rise with inflation while the value follows its own rate; the help text says so.
- Edge rules: the sale year must come after the purchase year; no sale after the second death; a sale in the second-death year replaces the deemed sale; a vehicle's value never goes below $0; rent stops in the sale year.

#### The ideal final result (inventive lens)

The tab is a thin list of presets over one general asset model with a few tax flags: whether it's a principal residence, whether it's for personal use, whether it earns income, and whether it loses value. One function turns every asset into yearly amounts: extra money needed, money coming in per owner, taxable income per spouse, and estate value, probate base and gain at death. The year solver reads those amounts through the paths it already has and never learns what a cottage is. A version 1 plan loads with identical results. A plan with no assets keeps every test file identical. Every simplification is listed in Known gaps instead of hidden.

### Saved scenarios (amendment, 2026-12-15)

**The problem.** The planner holds one plan. To compare "sell the cottage" with "keep it", the author exported each version, imported them one at a time and wrote the inputs and results on paper. Two browser tabs are not a safe workaround: both save to the same place in the browser, so the last tab edited overwrites the other's plan.

**The idea as the author framed it.**
- A plan holds at most 3 named scenarios of one household (one person or a couple).
- Names, sex and birth dates are shared; everything else is a full copy in each scenario. A shared base with per-scenario overrides was rejected as too hard to manage when the base and a scenario disagree.
- Editing works as it does today. The open scenario's name is always visible.
- A **Manage Scenarios** button lists the scenarios to load, rename, clone or delete. A plan starts with no scenario: a **Create Scenario** button asks only for a name, which the plan as it is takes (SC17, 2026-12-16).
- Each input tab has a **Copy to other scenarios** button. It lists that tab's fields that differ from the other scenarios, with the user's recent edits already ticked, and the user picks which scenarios receive them. Copying the whole tab was rejected because it would overwrite the very choice a scenario tests (for example, "sell in 2030").
- Results gains a section comparing the open scenario with the others on the three goals, with the inputs that differ.
- Constraint: as few inputs as possible, but the user must always know what is the same and what differs between scenarios.

Seven review lenses read the idea and the code with no knowledge of this conversation ([full report](docs/reviews/2026-12-15/scenarios-brainstorm.md)). None found it unworkable. The points below were checked against the code.

#### Problems that block building as stated

1. **"Scenario" already means something.** The stress-test runs are called scenarios in the code (`PlanState.scenarios`, `ScenarioId`, `ScenarioOutcome`) and the design (WI1–WI11). Settled by the author: the saved versions keep the name "scenario", and the stress-test runs are renamed in the code and design.
2. **More must be shared than names, sex and birth dates.** Whether the plan is for one person or a couple, the plan's start year and the Settings values (including the stress-test sizes) have to be the same in every scenario, or Goal 3 compares different tests. A birth-year edit also moves other fields: it changes the retirement year and fills the life expectancy default, in every scenario.
3. **Accounts, assets and pensions can't yet be matched across scenarios.** Account and asset ids are reused after a delete (`nextAccountId` and `addOwnedAsset` pick the lowest free number), and DB pensions have no id; they are found by position. Comparing or copying needs ids that are never reused and survive copying a scenario.
4. **"Differs" isn't defined.** How deep nested fields are compared, which fields only make sense copied together (an account's mix and the account it follows; the spending mode and its amounts), and which tab each field belongs to.
5. **"Recent edits" has nothing behind it.** The store's edit list is cleared about half a second after typing stops, when the plan recalculates. Pre-ticking needs its own record of edit times, and a careless rule could pre-tick the very difference a scenario exists for.

#### Problems to settle in the design

- **Saving and files.** The saved layout, the storage key and old files are undecided. The reviewers suggest loading an old single-plan file or saved plan as one scenario.
- **Copying can break the target.** It can exceed the item caps, or leave a target pointing at an account or asset it doesn't have. Copy whole items, and check the target afterwards.
- **The comparison needs its own runs.** The engine client stops a run in progress when a new one starts, so runs for the other scenarios would keep being stopped while the user types. They need their own queue or worker, with results kept per scenario. Each other scenario needs its main run (for lifetime tax, added to the comparison by the author) and its stress tests, but no tips (design SC13).
- **Two tabs get worse.** With every scenario under one storage key, "keep this version" in one tab would overwrite all of them. This stays a known gap; the feature does not fix it.
- **Cues.** The open scenario's name must stay visible on a phone. Fixing a typo in one scenario leaves the others wrong unless copied. The comparison needs plain pass or fail words, cards on a phone, and a grouped, folded list of differences.
- **The brief and the design need rewording** where they describe one plan: the overview, saving, export file names and the risks. Done in the design on 2026-12-15 (its overview, Persistence, Results tab and Risks).

#### The ideal final result (inventive lens)

What is shared is worked out by comparing the scenarios, not stored, so nothing can conflict. A difference can't be missed, and keeping a fact the same everywhere costs one action, not one per scenario.

### Simpler screens (amendment, 2026-12-17; built as Stage UX)

**What it is.** A redesign of how the app looks and reads, so it feels simpler. Family and friends who tried it found it "busy, complicated, too much to read". What the app can do stays the same, and it stays Ontario only. A few changes go beyond presentation and change how inputs are entered (see "Changes that touch the numbers" below). Nothing is built until the author has seen detailed mockups and several look-and-feel options; today's look is too plain. Success is the author's judgement.

**Decided with the author (2026-12-17):**

1. **Less text everywhere.** Remove labels and explanations that don't guide something the user does. Remove references to FP Canada from the input tabs.
2. **A conversational landing page** replaces the first-run "I understand" dialog. It says what the app is: a simple calculator to sketch a Canadian retirement plan, compare scenarios, stress test them, and learn what each lever does so you can ask an advisor better questions. It also says what the app is not: not advice, not precise enough for urgent or critical decisions, and not to be used alone. It shows live charts drawn from the sample plan and names the areas the app covers.
   - **Sample:** a way to look around without entering anything.
   - **Import:** with a short welcome-back note.
   - **New:** asks whether the plan is for one person or a couple, and their names. There is no province question.
3. **The "Tax year 2026 · default values" chip goes.** Its two messages, that the rules may be out of date and that rule values were changed in Settings, become notices shown only when they apply.
4. **Household:**
   - The one-person/couple choice moves to the start.
   - Retirement age offers only ages from the current age up; life expectancy offers only ages from the retirement age up.
   - The CPP amount is no longer a required input: **CPP is estimated from gross pay, with an optional override.**
5. **Shared fields** lose their "Same in every scenario" text. Instead, with two or more scenarios, they get a distinct outline and a one-time tooltip explaining it.
6. **Savings:**
   - The collapsed workplace-pension row shows the yearly contributions.
   - **DC contributions become a % of pay**, with **the employer matching the employee's % up to a limit**. Saved plans convert their dollar amounts to percentages of current pay.
   - A **simple returns mode** takes one expected return, after fees. Switching back keeps the mix as it was.
7. **Assets:** the Home form is redesigned from mockups.
8. **Spending:**
   - The Total spending summary line and column headers are simplified, from mockups.
   - With "One total", its box sits in the Active years tile, and that tile loses its outline.
   - The Before retirement box uses the same font as the other tiles.
   - Slower and Later years start **"From age"**. One age applies to both spouses, and the household switches stage when the first spouse reaches it. Saved plans convert.
   - The tab's last section (asset costs) becomes fine print by the Total spending table.
9. **Withdrawals** is renamed "Income", and "Which accounts pay for your spending" is renamed "Decumulation strategy". **Changes to the strategies themselves are deferred:** no new strategy, and no tying CPP or OAS start ages to a strategy.

**What the Goldfish review found (2026-12-17).** Seven independent reviewers found 10 blocking problems, 19 major and 9 minor.

#### Problems that block building as stated

1. **"Presentation" hides model changes.** The CPP estimate, DC as % of pay, the simple return, "From age" stages, the age limits and moving the couple choice all change the plan's inputs or results. The four reference plans and the independent calculators in `tests/fixtures/` use the old fields (`fromYear`, DC dollars, CPP amounts), and they can't be edited.
   - Split the work into a **presentation track**, which never changes the plan's inputs, the file format or the fixtures, and a **model track** of separate slices, each with its own dated decision.
   - Model slices add new optional fields and resolve them when the inputs are read, as AR-H2 and AR-H4 did, so the engine and the fixtures don't change.
2. **Recorded decisions are reversed.** Each reversal needs a dated decision before any code:
   - the tax year shown on screen (G9, PH1, the brief's settled point);
   - the disclaimer kept in a first-run dialog (RA7, PH8; O20 is still open);
   - CPP entered by the user (O10, blocking problem 10);
   - the couple switch on Household (S2);
   - the "Same in every scenario" text (G-SC2, SC3, SC11);
   - FP Canada named on screen;
   - spending stages counted from retirement (O27);
   - the age limits (A25, RA2);
   - no colour themes (a Non-Goal; this is one new house style, not a theme switcher).
3. **The mockup gate has no defined deliverables.** Proposed: a no-code stage UX-0 that ends with the author's dated approval. It contains:
   - 3 to 4 look-and-feel options, each a set of colour and type tokens applied to the same static HTML pages;
   - each option judged on the same hard screens: the landing page, Spending for a couple 7+ years apart, the Home form, and simple-mode returns;
   - real numbers from the sample plan, at desktop (1280 px) and phone (390 px) widths;
   - empty, stale, error and two-scenario states;
   - a contrast table for each palette;
   - a keep / move / remove list for each screen's text.
4. **The landing page as the disclaimer.** Scrolling past text isn't acknowledgement. Someone who picks Sample or Import, or who has a saved plan, may never see it, and the "same return every year" caveat is missing. It needs a short line by the buttons ("By starting, you agree this is a learning tool, not advice"), the same text as exports, a lasting "About this planner" item in the ⋯ menu, and "Ontario only" and "same return every year" on the page.
5. **The CPP estimate is a new benefit model.** Config has the earnings ceiling, the maximum and the average at 65, but not the replacement rates, the enhancement phase-in, the drop-out share or the contributory start. A plan can't know past earnings, so assuming today's pay for a whole career overstates CPP for late starters, people who took time off and immigrants. It needs a written formula, new validated config keys, test cases checked against Service Canada's calculator, and a known gap. The alternative: keep today's average-at-65 default and fold the input behind "Have your Service Canada estimate? Enter it".
6. **DC dollars can't always become "a match up to a cap".** A match can't express an employer paying more than the employee, a non-contributory plan or a 50% match. Converting also needs pay, which may be blank. Proposed: employer = base % + match ratio × min(employee %, cap %). Keep the dollar amounts while pay is missing.
7. **One return empties the app's core lesson.** With every asset class equal, these stop meaning anything:
   - the placement comparison and presets;
   - the growth-to-safety shapes;
   - "Use this mix for every account".

   The optimistic-returns warning, the returns tip and the fee also break. Proposed: simple mode is an overlay. It stores the mode and one rate, and never touches the mixes or the fees, so switching back costs nothing. The starting rate is the current mix's after-fee average, so turning it on changes no number. The mix, shape and fee controls hide while it's on.
8. **The "From age" default is a validated config value counted in years after retirement.** The couple rule also needs writing down: the trigger year is the earliest of each spouse's birth year plus the age, alive or not. It needs rules for an age at or before retirement, for Later below Slower, and for a spouse in care. It also changes how the retirement tips and the "Retire sooner or later" slider move spending.
9. **No plan for saved-file versions.** The plan schema is strict, so new fields would stop testers' saves from loading. The author picks either a version 3 file with a conversion step on import and start-up, or optional fields inside version 2. Both keep a backup copy, show a one-time "what was converted" notice, and are tested to give the same results within $1.
10. **The live sample charts conflict with the store.** Loading the sample through the store autosaves it and hides the landing page, and it runs the tips and stress tests too. Two remedies:
    - a results snapshot built at build time, checked in CI against a fresh run;
    - a separate read-only engine run that starts after the page appears and never touches the store or autosave.

#### Problems to settle in the design

- **The couple switch still needs a home** for marriage, divorce, widowhood and mis-clicks, for example a "Change household…" menu action using the S2 refusal list.
- **The age pickers must not break retired plans.** They need an "already retired" choice; saved values out of range still show, flagged; the rule lives in the store, not just the picker.
- **The shared-field outline alone fails accessibility** (colour as the only cue, contrast, nothing for screen readers), and a one-time tooltip is easy to miss and can't be brought back. Proposed: the outline plus a small link mark, hidden text for screen readers, and a one-line key by the scenario name while there are two or more scenarios.
- **The "rules changed" notice** must count real rule values only, not the stress-test sizes (WI9) that also live in rule overrides. It needs a link to Settings, which the chip gave.
- **Some explanations prevent wrong input:**
  - spending is after tax and in today's dollars;
  - don't count asset costs twice;
  - a later CPP start means bigger payments;
  - lifetime tax excludes tax on pay.

  A written rule: keep text that prevents a wrong input or explains a result someone acts on; move how-it-works text behind ⓘ; remove the rest. Prefer notices that appear only when they apply.
- **FP Canada** stays as a source in Settings, the audit workbook and SOURCES.md, as G9 requires; it comes out of guidance text only.
- **The asset-costs section** holds the "costs are not included" switch, which guards against double counting. That switch has to stay reachable.
- **"Decumulation strategy"** is jargon. Suggested: "Withdrawal order" or "Which savings to use first", with the advisors' term in the glossary.
- **"Income"** clashes with the "Income by source" chart and with pay. Suggested: "Income in retirement", or a subtitle.
- **"Sample" as a tour** would be a new feature (steps, positions, dismissal). Suggested: Sample simply loads the sample.
- **Colours are hard-coded** in about 80 to 130 places across the charts and styles, so no new look can reach the charts until they move into shared tokens. That's one commit with no visible change.
- **Offline:** any chosen font must be self-hosted with its licence, because the app blocks outside fonts.

#### Smaller points

- "More precise than free web tools" isn't checked. Say instead what the app does: works out tax and withdrawals year by year.
- New fields are per scenario. A field name ending in "Pct" is read as a whole-number percent, so a fraction field must not be named that way.
- The collapsed pension row can reuse the accounts' "saving $X a year" pattern.
- Estate stays as a tab.
- Fix drift in the same commit: the brief's dates, a stale "three tabs" and "range of outcomes", and the SC status.

#### The ideal final result (inventive lens)

Ship the presentation track first, then show it to the same family and friends again. If it already feels simpler, each model slice has to justify itself. Every explanation that stays is either a notice that appears only when it applies or behind ⓘ, so a first-time user reads almost nothing they don't need.

#### Decisions after the review

- **Presentation first** (author, 2026-12-17): the presentation track ships first and never changes inputs, results, the file format or the fixtures. The model changes follow as separate slices, one at a time, each with its own dated decision.
- **CPP is estimated from pay** (author, 2026-12-17; open question 2): a model slice with a written formula, new config values fetched from Service Canada and validated by the author, test cases checked against Service Canada's calculator, and a known gap for people who started late, took years off or arrived as adults (the arrival year shortens the contributory period). The override stays, folded behind "Have your Service Canada estimate? Enter it".
- **Acknowledge by starting** (author, 2026-12-17; open question 1): one line by Sample, New and Import, "By starting, you agree this is a learning tool, not advice"; an "About this planner" item in the ⋯ menu that reopens the page's text; "Ontario only" and "same return every year" on the page. Exports keep the disclaimer text.
- **A simple match** (author, 2026-12-17; open question 3): the employee enters a % of pay; the employer matches it one for one up to a cap % of pay (one employer field). A saved plan whose employer amount equals the employee's converts exactly, with the cap set to that %. Any other plan converts approximately (the employer's % becomes the cap, matched up to it) and is listed in the one-time "what was converted" notice so its numbers can be checked. With no pay entered, the dollar amounts stay until pay is entered.
- **Simple returns is a layer** (author, 2026-12-17; open question 4): it stores the mode and one rate per scenario and never changes the mixes or fees, so switching back costs nothing. The rate is after fees and **before inflation** (nominal), with inflation shown beside it. It starts at the current mix's after-fee average, so turning it on changes no number. The mix, shape and fee controls hide while it is on; the returns stress test lowers the one rate.
- **"From age" counts living spouses** (author, 2026-12-17; open question 5): the household switches stage in the first year a living spouse has reached the age; after a death, the survivor's age decides. The pickers offer only ages after the first retirement, and Later only ages after Slower. Saved plans convert from years after retirement to the matching age of the older spouse.
- **The household switch is a link on Household** (author, 2026-12-17; open question 6): "Add a spouse" or "Remove Spouse 2" at the bottom of the tab, with today's S2 checks (it applies to every scenario and is refused while spouse 2 owns anything). The retirement-age picker starts with **"Already retired"**, then the current age and up.
- **Shared fields get an outline and a link mark** (author, 2026-12-17; open question 7): with two or more scenarios, each shared field has a distinct outline (unlike the focus and error outlines) and a small link mark beside its label, with hidden text "Same in every scenario" for screen readers. One short key by the scenario name in the header explains the mark. No one-time tooltip.
- **Plainer names** (author, 2026-12-17; open question 8): the Withdrawals tab becomes "Retirement income" and its section "Withdrawal order", whose help text says advisors call this a decumulation strategy. The tab's internal id stays `withdrawals`.
- **Keep, move, remove** (author, 2026-12-17; open question 9): keep text that stops a wrong input or explains a result someone will act on, as short as possible; move how-it-works text behind an ⓘ; remove the rest. Where it can, a note shows only when it applies. The mockups carry a keep / move / remove list for each screen.
- **Version 3 with a conversion step** (author, 2026-12-17; open question 10): on start-up and import, version 1 and 2 plans are converted once to the new fields and the old ones dropped; the save is copied to a backup first, and a one-time notice lists what was converted. A rolled-back app version can't open a version 3 file. The protected reference plans keep their old fields, so the reference tests run them through the same conversion before the engine; the property test checks that conversion leaves results within $1 wherever the change is exact.
- **Landing charts from a build-time snapshot** (author, 2026-12-17; open question 11): the sample's results are worked out when the app is built and shipped with it; a test checks they match a fresh engine run. The page never loads the sample into the store, so nothing is saved. The charts are labelled "Sample plan" and have a table alternative for screen readers.
- **Sample starts a guided tour** (author, 2026-12-17; open question 11): after the sample loads, a few steps point out each tab and the Results charts, with Next and Skip, on desktop and phone. Skipping or finishing is remembered in this browser, and the ⋯ menu can restart it. The tour is a new feature in the presentation track; it changes no input or result. (This replaces the non-goal "a guided tour".)
- **Three look-and-feel options, one round, mixing allowed** (author, 2026-12-17; open question 12): each option is a colour palette, type style and chart palette applied to the same mockup screens (landing page, Spending for a couple 7+ years apart, the Home form, simple returns) at 1280 px and 390 px, with a contrast table. The author may combine parts of different options; one combined version then goes for approval.

All twelve open questions above are answered.

#### Decisions after the design review (2026-12-17)

The review in [docs/reviews/2026-12-17/](docs/reviews/2026-12-17/) led the author to narrow Stage UX:

- **The model track moves out.** Stage UX is presentation only. Phases stored as ages, DC stored as % of pay with a match, a single return, CPP from pay and plan file version 3 wait for a later stage that starts after the testers re-test Stage UX; the decisions above are its starting scope.
- **No tour for now.** Sample is a plain load.
- **Landing screenshots** of the sample plan's most colourful charts replace the snapshot and its test. Disclaimer versioning is dropped; "About this planner" is a footer link.
- **Life expectancy** offers ages from one year above the current age, so a death while working stays possible.
- **Entry aids** that write today's fields: phase ages that store years after retirement, "≈ % of pay" beside DC dollars, and the investment presets first.
- **The look options are judged in the real app,** after a step that names every colour without changing any; static mockups only for the screens whose layout changes.

#### Proposed order

1. Design amendment, with dated decisions.
2. UX-0 mockups and look-and-feel approval.
3. Colours into tokens; self-hosted fonts.
4. Text-only changes: removed text, renames, chip to notices, one total in the Active tile, fine print, pension row.
5. Landing page and the New flow.
6. Shared-field mark.
7. File versioning.
8. Model slices, one at a time: From age, DC %, simple returns, CPP from pay.
9. The Home form.

#### Goals and non-goals for this amendment

- **Goals:**
  - The app feels simpler to a first-time user.
  - Fewer words on every tab.
  - A landing page that explains what the app is and isn't.
  - One new house style, chosen from options.
  - Inputs closer to how people think: % of pay, ages, one return.
- **Non-goals:**
  - Other provinces.
  - Changes to the withdrawal strategies.
  - A theme switcher.
  - Changing any result for a plan whose inputs didn't change.

#### Alternatives weighed

- **A province question on New.** Rejected by author: the rules exist only for Ontario.
- **One national-average CPP for everyone.** Rejected by author: it understates CPP badly for high earners.
- **Re-enter DC contributions** instead of converting them. Rejected by author: saved plans convert.
- **Blending the two stages' spending while only one spouse has reached the age.** Rejected by author: the household switches when the first spouse reaches it.
- **Screenshots or drawings for the landing page.** Rejected by author: the charts are live from the sample plan.
- **Keeping the first-run dialog alongside the landing page.** Rejected by author: one place for the message.
- **Leaving users unaware which fields are shared.** Rejected by author: shared fields get a visual mark.

#### Open questions (one at a time, before the mockups)

1. Must the landing page count as an acknowledgement (O20), and how do returning and importing users see the disclaimer?
2. CPP: build the estimate from pay (new config keys), or keep the average default with the override folded away?
3. The employer match: cap unit, a match ratio other than 100%, a flat employer base, and plans with no pay.
4. Simple returns: an overlay as proposed? Is the rate before or after inflation?
5. "From age": confirm the earliest spouse to reach it, alive or not, and the rule for an age at or before retirement.
6. Where the couple switch lives after New, and how "already retired" is entered.
7. The shared mark: outline plus mark plus key, or outline plus a one-time tooltip?
8. Wording for "Decumulation strategy" and "Income".
9. The keep / move / remove rule for explanations.
10. Saved files: version 3 with conversion, or optional fields in version 2?
11. Live charts: build-time snapshot or a separate live run? Sample as a tour or a plain load?
12. How many look-and-feel options, whether parts can be mixed, and whether a second round is allowed.

### Future plans (amendment, 2026-12-22; built as Stage EV, 2026-12-23)

Designed 2026-12-22 in [the design](docs/designs/retirement-planner.md) (decisions EV1 to EV20).

**Changed in the design review (2026-12-22), where the design wins over the points below:** there is no new loan; an event cost that savings and HELOC room can't cover is a shortfall, and a year whose HELOC must draw to pay interest on money borrowed for event costs fails Goal 1 (EV6 to EV8). Early death runs only for a plan with a policy (EV12). The Spending "Life insurance" line is kept, hidden at $0 (EV13). One `When` type, sales included (EV4). Future plans sits right after Assets (EV1). Each event has a Copy to other scenarios button (EV16). A fifth reference plan checks the stage (EV17). After the comprehension test: an event cost that can't be paid in full is left out of the plan and fails Goal 1 that year; premiums are living costs; a deductible part tracks rental renovations on any HELOC; only sales are timed by the first death or the start of care (EV4 to EV8). After the critic review: plan files become version 3 under a new storage key, so a rolled-back app opens the last version 2 save (EV19); premiums are fixed and never scaled; several unaffordable costs in one year are judged in list order; the rental deductible part is tracked per rental. After the implementation-readiness test: the data contracts are written before the fifth reference plan, which gets a Stage EV fixture exception in AGENTS.md until the tag; the Early death age is 70.

**The problem.** Future plans are hidden inside the property cards on the Assets tab: a later purchase, a sale and a downsize. The planner also has no way to model other future events: a renovation, an inheritance, a life insurance payout, or anything users suggest later. The author wants these on their own tab so they are easy to find, without crowding the view of what is owned today.

**The idea as the author framed it.**
- A new **Future plans** tab right after Assets, before Spending (placed exactly in the design review, 2026-12-22). It shows every event by year, with an Add button for each kind.
- The **Assets** tab keeps only the properties owned at the plan start (real estate only) and what they cost every year: value, original cost, growth, property tax, insurance, upkeep, utilities, rent, the mortgage and its renewals, and the HELOC or reverse mortgage.
- Event kinds in the first version:
  - **purchase, sale and downsize**, moved from Assets;
  - **renovation**;
  - **inheritance**, of cash or a property;
  - **life insurance**;
  - a generic **extra cost** and a generic **extra money in**.
- Every event is timed by a calendar year or by a spouse's age. Results charts get a labelled marker for each event.

Seven review lenses read the idea and the code with no knowledge of this conversation ([full report](docs/reviews/2026-12-22/future_plans_brainstorm_review.md)). They found 8 blockers, 16 majors and 14 minors. The author kept the full scope and settled each blocker below; the points were checked against the code.

#### Problems that blocked building as stated, and how each was settled

1. **How a cost is paid was described wrongly.** A purchase is paid from savings, and what savings can't cover becomes interest-free purchase debt (A9, `src/engine/solver/yearSolve.ts:778`). A HELOC is drawn only for other shortfalls, across properties in list order (D4), and never while anyone works (A28). Settled: purchases keep A9, so no existing result changes. New costs (renovation, extra cost) follow the spending rule:
   1. savings pay first;
   2. then any unused HELOC room that is not the borrowed-to-invest part (D20);
   3. then a **new loan** covers the rest, and a notice says so.
2. **A planned HELOC draw had no loan model.** Settled: there is no "borrow on purpose" amount. The new loan from point 1 is repaid the way the ordinary HELOC is: from money left over in later years (D3), else at a sale or from the estate. Its rate is the HELOC rate of the property the cost is tied to; otherwise the first property with a HELOC, in list order; with no HELOC at all, the event asks for a rate.
3. **Goal 1 and the new loan.** A loan that is always there could hide a cost the household can't afford. Settled: Goal 1 passes while the household pays the new loan's interest. A year in which they must borrow more to pay that interest fails Goal 1.
4. **Moving the stored data would clash with the protected test files.** The reference plans and their independent calculators store sale, downsize and purchase on each property and read them without a loader. Settled with a decision framework: first the user-visible difference, then the risk to existing results, then whether the choice can be undone, then the cost of future kinds, then the cost now. Sale, downsize and purchase **stay stored on each property**; Future plans is a view that edits the same fields, and Assets hides them. Moving them into an event list later stays possible.
5. **One property list.** A property bought or inherited later stays in the one property list, marked with the year it arrives, and is hidden on Assets. Future plans shows and edits it completely, costs included. Property order and ids, which drive HELOC draw order and the reference column names, don't change.
6. **New result figures would change the protected reference tables**, whose columns come from every field of a year's result. New figures go into a part of the result the reference tests don't compare.
7. **Timing.** Saved files use "at the first death" and "when care starts" for sales. One shared "When" serves every event kind: a year, a spouse's age, at the first death, or when care starts.
8. **Shared and per-scenario events in one list don't fit how shared fields work**, and sharing would block "what if the inheritance never comes?" and "buy the policy or not?". Settled: **every event is per scenario**. The brainstorm assumed an existing "Apply to other scenarios" button; it was deferred in Stage SC (SC4) and never built. The author added a **Copy to other scenarios** button on each event instead (2026-12-22).
9. **Units.** Every plan amount is in today's dollars. Settled: life insurance payouts and premiums are fixed dollars, as on the policy, with no inflation. Every other event amount is in today's dollars.

#### Event rules settled with the author

- **Renovation:**
  - the cost, plus a required "adds to value" amount with no default (so nobody assumes $0 by accident);
  - the added value raises the property's value from that year and grows with it;
  - on a cottage or rental the full cost is also added to its tax cost.
- **Inheritance:**
  - cash or a property, with a named recipient;
  - cash arrives like sale money (it pays the year's needs and repays HELOCs before anything is saved, D3);
  - an inherited property enters at its value then, which is also its tax cost, and can be kept or sold in a set year.
- **Life insurance:**
  - the amount, who is insured, a yearly premium and an optional end age (term; blank means permanent);
  - joint policies paying at the first or the second death;
  - paid tax-free at the insured's death to the survivor, otherwise always to a named beneficiary outside probate;
  - the Spending "Life insurance" category is removed, and older files move its amount to another spending line so results don't change;
  - a notice shows when a term policy ends before the insured's planned death.
- **Early death stress test.** A fourth stress test, "Early death", with its age in Settings like the others. Narrowed after the design review (2026-12-22): it runs only for a plan with a policy, so no saved plan's Goal 3 changes. As first written: it changes Goal 3 for existing plans, since a plan that passes three tests today can fail the fourth.
- **Extra cost and extra money in:**
  - a name, an amount, and optional "repeats every N years until" a year or age;
  - money in can be taxable as ordinary income of a chosen spouse (no pension credit, no CPP contributions);
  - repeating money in can "grow with inflation". This reverses O16 (no general other-income stream), dated 2026-12-22.
- **After a death:** events still happen. An age works out to a calendar year, and money or property for the spouse who died goes to the survivor, or to the estate after the second death.
- **Results:** labelled markers on the year axis of the Results charts.

#### Problems to settle in the design

- **Order of events within a year:** sales before purchases, as today; where renovations, money in and the new loan fit.
- **Today's HELOC has no interest test.** It can lend for living costs with no Goal 1 effect, while the new loan fails Goal 1 once it borrows for its own interest. Decide whether the HELOC should follow the same rule; until then this is a known inconsistency.
- **Rental improvements and interest:** interest on money borrowed to improve a rental is deductible (Income Tax Act s. 20(1)(c)), and the rule needs a cited source in config.
- **Notices:** an event that can't happen (for example dated after both deaths) shows a notice instead of being skipped silently.
- **Removing spouse 2** checks every event that names them.
- **Checks and exports:** the integrity checks, audit workbook and export cover the new fields.
- **Decisions to record with dates:** the Non-Goal "one-time events such as selling a home" and the inheritance Non-Goal, O16, D1 and D7 (planned draws stay excluded; the new loan is not a planned draw), and D8 (a repeating extra cost can model a vehicle replacement as spending). Decision ids for this amendment use the prefix **EV**.
- **Chart markers:** one reviewer reports the A15 sale markers no longer exist in the chart code; check before building markers.

#### Smaller points

- Name the sections by what they hold: Property, Money in, Money out, Insurance.
- A review lens suggests running the G-UX13 re-test with family and friends before adding this much. The author kept the full scope.

#### The ideal final result (inventive lens)

Future plans is a view over one set of records, so nothing is stored twice and no saved file has to change shape. Every event, old or new, is timed the same way and is compared across scenarios like any other input.

#### Goals and non-goals for this amendment

- **Goals:**
  - Every future event is on one tab, in year order.
  - The Assets tab shows only what is owned at the plan start and its yearly costs.
  - Renovations, inheritances, life insurance and generic costs and money in can be modelled.
  - Old plan files load with the same results, except where the Early death stress test changes Goal 3.
- **Non-goals:**
  - Planned HELOC draws (D1 stands).
  - Moving the stored sale, downsize and purchase data.
  - Sharing events across scenarios.
  - Vehicles or other non-real-estate assets.

#### Alternatives weighed

- **A section at the bottom of Assets, or a tab after Household.** Rejected by author: a tab right after Assets, before Spending (placed exactly in the design review, 2026-12-22).
- **Only generic cost and money in, or only named kinds.** Rejected by author: both named kinds and generic ones.
- **A renovation as money spent only, or always adding its full cost to value.** Rejected by author: a required "adds to value" amount.
- **Paying new costs by the purchase rule (A9 debt), or a choice per event.** Rejected by author: the spending rule with a new loan.
- **A "borrow on the HELOC" amount, or a scheduled loan.** Rejected by author: a new loan only when savings and HELOC room run out.
- **Goal 1 always passing, or failing whenever the new loan is used.** Rejected by author: it fails only when interest is borrowed.
- **A "borrowing rate" setting, or a rate on each event.** Rejected by author: the HELOC's rate.
- **Moving sale, downsize and purchase into an event list with a converter.** Rejected by author: it rewrites the most-tested engine code and adds a converter to keep forever; storage stays, and Future plans is a view.
- **Future properties edited on Assets.** Rejected by author: they are edited completely on Future plans.
- **Inheritance and life insurance shared across scenarios.** Rejected by author after the review: every event is per scenario.
- **An inflation switch on every amount.** Rejected by author: life insurance fixed, everything else in today's dollars.
- **Premiums under Spending, or the Spending category kept.** Rejected by author: premiums on the policy and the category removed.
- **A choice of beneficiary or estate.** Rejected by author: always a named beneficiary.
- **Events skipped after a death, or a choice per event.** Rejected by author: they still happen.
- **Limiting taxable money in to one-off amounts.** Rejected by author: O16 is closed, with an inflation option.

### How this works (amendment, 2026-12-23; built: Stage HW)

**The problem.** The app shows precise-looking results but nowhere says which of its shortcuts could change them, or why the author chose them. "About this planner" says what the tool is and isn't, and about 58 notes explain single fields. None of them says how far off a result could be, or in which direction.

**The idea as the author framed it.** A full page, "How this works", in plain words. It covers what makes this a sketch and not a real plan, how the tool turns inputs into each year's results, and the author's own decisions with the logic behind them.

**Decided by the author (2026-12-23):**
- **Purpose:** mostly so readers know the limits of their results; also so they know what the author decided and why.
- **What gets in:** decisions that can change a result, plus behaviour that surprises people.
- **One page for everyone,** readable with no plan. Entries that touch the reader's plan are marked. Nothing is hidden, and nothing is called safe to ignore.
- **Effect:** each entry gives a direction. Real numbers appear only where the tool already works them out.
- **Place:** it replaces "About this planner"; warnings, goals and charts link to the entry that explains them.

**Confirmed since:** the author approves every "why", and a missing one was asked for, never invented. **Assumed, not confirmed:** rates and amounts are read from the tool's settings, never typed; no result, saved data or plan file changes.

Seven review lenses read the idea and the code with no knowledge of this conversation ([full report](docs/reviews/2026-12-23/how_this_works_brainstorm_review.md)). They found 3 blockers, 8 majors and 6 minors, and judged the page worth building at about 15 entries, not 30 or more. The report's section 2 lists each candidate entry with its decision ids, recorded reason and likely direction.

#### Problems that block drafting

1. **The rule for what gets in does not limit length.** "Changes a result" admits about 30 entries. Proposed: an entry must be the author's choice (not the law or an input), must plausibly move a goal, tax or legacy or have been asked about, and must not already be answered on the screen where the question comes up. The approved list then is the rule.
2. **Nothing keeps an entry true.** A link test proves only that the entry exists. The insurance example went out of date within a day (EV20 fixed most of it). Proposed: each entry stores its decision ids and names a test that proves the behaviour, and AGENTS.md requires a changed decision to update its entry in the same commit.
3. **"Better" or "worse" does not say at what.** Tax and legacy can move in opposite directions. Proposed: "Real life would likely leave you with more (or less) than shown", a condition on every "either", and a separate label for scoring rules, such as borrowing counting as covered, which are not forecasts.

#### Problems to settle in the design

- **Missing reasons.** Of the 15 candidate entries, 6 have a recorded reason, 7 have part of one and 2 have none (D21, O10).
- **Losing the reader's place.** Leaving Results drops the chosen chart and slider moves not yet applied. Proposed: the page opens over the current screen, and closing it returns there.
- **What "In your plan" means.** Proposed: one yes or no check on the open scenario's inputs per entry, future purchases included. Entries that apply to everyone say "Affects every plan".
- **Links.** Proposed: a typed map gives every warning, goal and stress test an entry or an explicit "none".
- **Copies.** One content file holds each full explanation; other screens keep a short line and a link.
- **Earlier decisions it changes:** UX4 (the About link) and UX10 (how-it-works text goes in notes). The open disclaimer check (O20) would need to cover the page.

#### Found along the way, separate from the page

- The audit workbook's Estate sheet leaves life insurance paid to a beneficiary out of its check, so "Difference (0)" was not 0 for those plans. Fixed 2026-12-23.
- Twelve existing texts no longer matched the engine or the design (section 3 of the report), for example "Money runs out at…" when savings remain, and "Three bad-luck tests" when a fourth can run. Fixed 2026-12-23 (RA14 for the first).

#### Alternatives weighed

- **All calculation decisions, grouped by topic:** not chosen by the author; the review adds that more than 100 decisions would bury the ones that matter.
- **Showing only what applies to the reader's plan:** not chosen by the author; it hides the rest and needs a second version for someone with no plan.
- **Small, medium or large ratings:** not chosen by the author; the tool does not work these sizes out.
- **Keeping About beside the page:** not chosen by the author; the two could contradict each other.
- **More notes and no page:** leaves no single place for the limits, and people still asked about the HELOC although a note covers it.
- **Building entries from the design tables:** the tables are technical, include replaced rules and often give no reason.

#### Open questions (one at a time)

1. How many entries: **all 15**, now 14 since the purchase rule changed (author, 2026-12-23, after seeing the [mockup](docs/designs/mockups/ux/how-it-works.html)), plus the "Not in the planner" list.
2. What does "more or less" measure when tax and legacy differ? **Answered (author, 2026-12-23): the money the reader would have left over.** "Likely less than shown" means they would probably end up with less than the planner says. So "While you both work, savings don’t pay living costs" is tagged a scoring rule: in real life more years would be covered, with less left later.
3. The missing reasons (questions 1 and 5 to 12 of the report). Chosen by the author, each in answer to its own question; the wording is final only when the author approves the page:
   - **Money borrowed to invest is never paid down (D21), 2026-12-23.** Why: "I assumed that people borrow to invest because they expect the investments to earn more than the interest costs after the tax deduction. If they do, paying the loan down early leaves less money in the end." In real life, either way: "Paying it down is a certain saving, while returns aren’t. It can come out ahead if returns are low, interest rates rise, or a lower income makes the deduction worth less."
   - **CPP is the figure you enter (O10), 2026-12-23.** Why: "CPP depends on what you earned in every working year. Asking for all of that would make the planner much harder to fill in." Update the entry when CPP is estimated from gross pay (the later model slice).
   - **A year paid for by borrowing counts as covered (D11), 2026-12-23.** Why: "Many people have most of their wealth in their home and expect to lean on it late in life. Failing those years would ignore that."
   - **A purchase always happens, even if savings can’t pay (A9): no reason is recorded, because the author wants the rule changed (2026-12-23).** A purchase savings can’t pay in full would be left out and its year would count as short, like other future costs (EV6). This replaces the decision in Alternative AJ. **Done 2026-12-23 (Stage PU): the entry is merged into "Future costs are paid in full or left out", leaving 14.** What was known when it was chosen: `tests/fixtures/reference-plan-assets/` has such a purchase (28,825.69 short) and is protected, so the change needs the author’s exception and a rebuilt fixture; a downsize sells and buys together, so leaving out only the purchase would leave no home; and a later sale, renovation or HELOC on the property would have to be left out with it. The author chose to make this change before the page is built (2026-12-23).
   - **Taxable investments are taxed only when sold (A29), 2026-12-23.** Why: "One growth rate for each investment is easier to follow than tracking dividends, interest and foreign tax separately."
   - **No probate at the first death (O23, BA-3), 2026-12-23.** Why: "Getting probate right at the first death would mean asking how each asset is held and who each account names."
   - **Spending changes only in set steps (O27), 2026-12-23.** Why: "I assumed people slow down as they age: travel and activities tend to fall off, so flat spending would overstate what most need. The starting percentages are my own estimate, and you can change them."
   - **You die at the ages you set, 2026-12-23.** Why: "A plan with a set end is easier to understand and check than a range of odds. The starting age is one that about 1 in 4 people reach, and you can change it."
   - **The stress tests are harsh on purpose (WI3, WI11), 2026-12-23.** Why: "Bad things tend to come together, so each test pairs them the way they might happen. The sizes are my own judgement, and you can change them in Settings."
4. With no reason recalled, does an entry ship without one or wait? **Closed:** all nine missing reasons are settled; the purchase entry needed none, because its rule changed and the entry is gone.
5. Who checks the directions, especially on tax? **Answered (author, 2026-12-23):** each one that can be tested is tested with a worked case, then the author approves every tag. A tag that can’t be backed up becomes "could go either way".
6. Which "why did it do that?" questions have testers asked? **Answered (author, 2026-12-23):** none beyond those covered. The borrowed-to-invest entry also says that a downsize repays the loan, and that in today’s dollars the amount owed looks smaller over time.

7. Where do people find the page? **Answered (author, 2026-12-23):** the footer link that said "About this planner", the line under the headline on Results, and the "What it’s not" box on the landing page. It opens over the current screen, and closing it returns there with slider moves kept.
8. Which results link to an entry? **Answered (author, 2026-12-23):** only those an entry answers, listed in the design (HW6); the rest are recorded as needing none.

#### Order of the work

1. **Done 2026-12-23.** The purchase rule changed: Stage PU (decisions PU1 to PU7 in the design). The page has 14 entries.
2. **Written 2026-12-23** (HW1 to HW11 in the design), approved the same day. The page’s design, starting from the mockup and the reasons above, with dated decisions amending UX4 and UX10.
3. The page, its content file and the link map; then the links from warnings, goals and charts; then the "In your plan" marks.
4. The "more" and "less" tags are tested, and the author approves every entry before release.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * A correct, tested, tax-aware yearly engine for an Ontario couple, with each spouse modelled separately:
    * each spouse owns their own accounts, and has their own CPP and OAS start ages, retirement age and RRIF conversion age;
    * the RRSP and the RRIF are modelled separately;
    * DC pension handled as a LIRA/LIF with minimums and maximums;
    * DB pension for either spouse, entered from the pension statement (lifetime amount, bridge benefit, indexing, survivor percentage);
    * TFSA, and a non-registered account with original-cost tracking;
    * full federal and Ontario tax with credits;
    * OAS clawback based on actual taxable income;
    * pension splitting by a simple rule;
    * first and second death, and Ontario probate.
  * Variable returns with a stored random seed, showing the risk of a bad early market and the benefit of moving to safer investments.
  * The after-tax dollar value of putting investments in the right accounts, shown as a difference on identical markets. This is the core lesson.
  * Three tabs (spending, investing, withdrawals) over one shared plan, an explicit Recalculate button, a "results are stale" indicator, and a summary of what changed since the last run.
  * Threshold warnings with tips on which inputs affect them. Start with about 7–8 and grow the list through use.
  * Automatic saving in the browser plus file export and import, with version numbers and upgrade steps.
  * Reference tests that actually run, and accounting checks on every run.
  * Educational wording and a visible disclaimer.
  * **Assets tab (amendment, 2026-11-26):** the home (moved from the Estate tab, tax-free as a principal residence), cottages or second homes, rentals, vehicles and a generic "other asset"; an owner per asset (one spouse or joint); a value, a yearly change and an optional mortgage; asset costs on Assets, not Spending; optional purchase and sale years, with vehicles replaced every N years; net rent taxed as income and in the cash flow; capital gains tax on sales and at the second death (none on the home); and a full cash flow in the working years, with living costs while working.
  * **One-person plans (amendment, 2026-12-03):** a plan for one person who never married, is divorced or is widowed, with survivor pensions already being paid entered as yearly amounts.
  * **Borrowing against property (amendment, 2026-12-04):** a HELOC or reverse mortgage on a home, cottage or rental, drawn only when savings run short, and mortgage renewals; the Assets tab offers real estate only.
  * **A range of outcomes (amendment, 2026-12-05):** 500 runs with random yearly returns and random death ages beside the fixed-return plan, showing the chance spending is covered to the end and low, middle and high outcomes.
  * **Long-term care (amendment, 2026-12-04):** a care period before each death, with usual spending at the survivor share, a home sold when care starts, and the medical expense credit.
* **Out-of-Scope Non-Goals (version 1):**
  * Quebec/QPP and other provinces (the design leaves room for them).
  * RESP, Canada Child Benefit, or any child-related planning other than legacy.
  * Personal advice, automatic optimizers, or executing trades.
  * Accounts, sync, or sharing a plan between devices other than by file.
  * Colour themes, PDF export. (A responsive phone layout for every tab is now one of the last stages, by the amendment of 2026-11-26.)
  * Alternative minimum tax, tax-loss harvesting. (GIS and Ontario GAINS are in scope since the amendment of 2026-12-13.)
  * Annuities, spousal RRSP attribution rules, CPP pension sharing. Businesses and collectibles with their own tax rules (the Assets tab has only a generic "other asset").
  * Capital cost allowance and recapture on rentals; default growth rates for assets from the config.
  * Named stress paths, the odds of needing long-term care, an inheritance. (Random lifespans and returns are in scope since the amendment of 2026-12-05.) (A planned care period is in scope since the amendment of 2026-12-04.) (Selling or buying a home or other asset is in scope since the amendment of 2026-11-26.)
  * DB pension commuted value (taking a lump sum instead of the pension).
  * Dividends and interest: every return is growth that stays in the account (author, 2026-12-03), so there is no dividend income or foreign withholding tax to model.
  * Still disputed (see Key Decisions): general "other income" (rental and other-asset income are in scope since 2026-11-26), random inflation, basing the RRIF minimum on the younger spouse's age.
  * Proposed for the Assets tab, not yet decided: land transfer tax and HST worked out from the rules (since 2026-12-03 the user enters selling and buying costs as a share of the price), property outside Ontario, probate at the first death, tenants-in-common shares other than 50/50. (A HELOC and a reverse mortgage were added on 2026-12-04.)

* **Saved scenarios (2026-12-15, built 2026-12-16):**
  * **In scope:** up to 3 named scenarios of one household; create, open and delete; the open one always named; a Results comparison of the three goals and the inputs that differ; old single-plan saves and files load as one scenario.
  * **Out of scope:** scenarios of different households; more than 3; a shared base with per-scenario overrides; making two browser tabs safe.

## Alternatives Weighed

**Rejected during ideation:**

* **Phases that feed one into the next in one direction only.** Rejected by author: the point is to change any area and see the effect on the others.
* **Live recalculation on every change.** Rejected by author: the user edits inputs and presses Recalculate when ready. Reviewers suggest reconsidering a live fixed-return preview next to the button-driven random-return run (open below).
* **A fixed-return-only model.** Rejected by author: with fixed returns, moving to safer investments always looks worse, so the growth-to-safety strategy can't be shown honestly.
* **Explaining tax-efficient investing in text only.** Rejected by author: the app must calculate the dollar effect on the user's own plan.
* **Server storage, user accounts, multi-user plans.** Deferred by author: nothing leaves the browser in version 1.
* **RESP and Canada Child Benefit planning.** Rejected by author: children matter only for legacy planning.
* **Reusing the prototype code.** Rejected by author: clean rewrite; only the context document carries over.
* **Trying to beat paid tools on features.** Rejected by author: the aim is a free, private tool that teaches.
* **Planning for all provinces in version 1.** Rejected by author: start with an Ontario couple.
* **Export as the only way to resume.** Replaced by author agreement: automatic saving in the browser, with export as backup.

**Raised by reviewers, still open:**

* Generated random returns with named stress tests, versus resampled real history, versus "if you had retired in 1966" historical windows.
* Placement as 2–3 preset approaches compared with a baseline, versus a priority list the user edits, versus an automatic optimizer. The optimizer is heavy and reads as advice.
* A fixed withdrawal order, versus two named strategies including drawing the RRSP down early in low-income years.
* A full province interface now, versus only a rule against Ontario-specific values in engine code.
* Running the simulation off the main thread from day one, versus only after measuring.
* Hand-written warning tips linked to input fields, versus tips computed by nudging inputs.
* Which number measures the placement effect: after-tax legacy, lifetime tax, or sustainable spending.
* Using Optiml, ProjectionLab, TaxTips.ca and the Government of Canada calculator to check results, not as replacements.

**Assets tab (amendment, 2026-11-26):**

- **A smaller first slice (zoom-out lens).** Slice 1 is a property list with each property's value, original cost and growth ("with inflation" by default), counted only at the second death through the existing final-return and probate code: no change to the withdrawal solve, Spending or strategies, and an additive schema change. Slice 2 adds a sale year or downsizing, with costs that stop at the sale. Slice 3 adds net rental income for one owner. Vehicles, "other", general purchases, mortgage amortization and joint ownership wait. Rejected by author: build everything in one stage.
- **Assets as streams of yearly amounts (inventive lens).** One function turns assets into yearly need, income, tax and estate amounts, so the solver gains no asset logic, and asset kinds are presets over flags. Carried into the draft as a recommendation.
- **Downsizing as one field.** "Downsize in year Y to $X" becomes a sale plus a purchase, with only the difference moving into or out of savings. Not yet decided; general purchase years stay either way, so this would be a shortcut on top.
- **A sale tied to an event,** such as "sell the cottage at the first death" or N years after it. Not yet decided.
- **Each asset kind's full tax rules in version one** (business shares and the lifetime capital gains exemption, collectibles, prescribed annuities). Rejected by author: replaced by one generic "other asset".
- **Capital cost allowance on rentals.** Rejected by author: net rent only; to be listed as a known gap.
- **Config defaults for growth rates.** Rejected by author: the user enters each rate, with "with inflation" as one of three modes.
- **Pay covers asset costs while working** (no cash flow before retirement). Rejected by author: working years get a full cash flow.
- **Vehicles as value only, or no vehicles.** Rejected by author: vehicles are replaced every N years.

Saved scenarios (2026-12-15):

- **Shared base with per-scenario overrides.** Rejected by author: too complicated to manage when the base and a scenario disagree.
- **A switch that sends every edit to all scenarios.** Rejected by author in favour of an explicit copy button on each tab; a mode the user forgets is easy to get wrong.
- **Copy a whole tab to other scenarios.** Rejected by author: it would overwrite the choice a scenario tests.
- **Copy and compare only, with no copy button** (zoom-out and design lenses). Adopted by author for the first release; the copy button follows only if it proves needed. It removes most open questions (recent edits, choosing targets, half the item matching); with at most 3 scenarios, typing a new shared fact into each is cheap.
- **Edits go to all scenarios by default, with "keep different here"** (inventive lens). Not yet decided: fewest inputs, but it can surprise the user.
- **Extending What if or the sliders; a frozen snapshot beside the live plan; several plans under separate storage keys.** Rejected by the reviewers: the first can't express "sell the cottage in 2032", the second is no smaller and can't be refined, and the third doesn't share the household.

## Key Decisions & Staging for Next Steps

**Settled:**

* Free, desktop-first, browser-only; nothing leaves the browser.
* Version 1 audience is the author and a few trusted people; long-term intent is broad free release.
* Version 1 models an Ontario couple. Children matter only for legacy.
* Three linked tabs with free movement and an explicit Recalculate button.
* Variable returns are required.
* The app calculates, not just explains, tax-efficient placement and the growth-to-safety shift.
* Warnings flag thresholds that are near or crossed, with tips; the list grows through use. Starter list: running out of money, low chance of success, OAS clawback, tax jumps, unbalanced spouse incomes, RRIF minimum forcing extra income, large RRIF balance at second death, legacy target missed, high early withdrawal rate, contribution room exceeded, optimistic return assumptions.
* Automatic saving in the browser plus export and import.
* Built by the author with AI coding agents as a clean rewrite.
* **Rule values live in a config file, not in code (resolves objection 1).** Every value that calculations depend on (tax rates and brackets, credits, dividend gross-up and credit, capital gains inclusion rate, OAS and CPP amounts and age adjustments, clawback threshold, RRIF and LIF tables, probate rate, TFSA limit) is stored in a config file, one file per tax year. Each entry records: value, unit (yearly or monthly, dollars or percent), tax year, whether it rises with inflation, source link, where on the page it came from, date fetched, and validation status (who validated it and when).
  * Values are fetched from official sources (CRA, Service Canada, Ontario, FSRA) at build time, never from agent memory. A second, independent fetch must agree before a value is accepted. Disagreements go to the admin.
  * The app never fetches values while running. The config is bundled with the app, and the tax year in use is shown on screen.
  * An "admin" (the author for now) validates the config periodically. The minimum is once each January for the new tax year, plus each quarter for OAS amounts. The app shows a notice when any value in use is unvalidated or from an older tax year.
  * Coding agents may read the config but not change validated values. Changes go through the admin.
  * The app's users never check figures.
* **Death and survivorship (resolves objection 2; confirmed by author).** Each spouse has a life expectancy target that the user can edit. It is the age at which that spouse dies in the plan. Who dies first follows from the two targets and birth years, so no separate swap switch is needed. At the first death the plan models:
  * the rollover of registered and non-registered assets to the survivor (a LIRA or LIF left to the spouse is no longer locked in: it passes as an RRSP or RRIF, Reg. 909);
  * TFSA successor holder;
  * the deceased's OAS ending;
  * the CPP survivor benefit (capped) and the $2,500 death benefit;
  * the survivor taxed as a single filer with no pension splitting;
  * survivor spending as an editable percentage of the couple's.

  At the second death it models:
  * the full RRIF counted as income on the final return;
  * non-registered assets taxed as if sold;
  * Ontario probate.

  The legacy is measured after the second death, after tax and probate.
  * Default life expectancy target: the age with a 25% chance of survival from FP Canada's Projection Assumption Guidelines. This requires a sex-at-birth input for each spouse. The value is stored in the config with its source.
  * Default survivor spending: 70%. It is based on the square-root household equivalence scale (a single person needs about 1/√2 ≈ 71% of a couple's income), which Statistics Canada uses for its low-income measure. It is a general household scale, not a retiree study, and is stored in the config with its source.
* **How placement value is measured and shown (resolves objection 3; confirmed by author).**
  * Each recalculation uses a random seed stored in the plan, so the same inputs always give the same answer.
  * The user's placement and a simple comparison case (the same mix in every account) run on the identical set of simulated markets. The difference is reported path by path: the typical case and the worst 10% of markets. A fixed-return version sits next to it as a simple teaching example.
  * The headline is **lifetime tax paired with after-tax money left**. Lifetime tax includes the tax on the final return at the second death and probate. Example: "This placement pays $62k less tax over your lifetime and leaves $48k more after tax." When the two move in opposite directions, the app says so and explains why (for example, less tax because the money grew less). Lifetime tax is never shown alone, because the slowest-growing placement would always "win."
  * The comparison states whether the asset mix is counted in before-tax or after-tax dollars (an RRSP dollar is partly owed in tax, a TFSA dollar is not). The return assumptions that drive the result live in the config with sources.
* **Defined-benefit (DB) pensions are in version 1 (confirmed by author).**
  * Either spouse can have one, entered from their annual pension statement rather than calculated from plan rules. The app can't maintain a separate rulebook for each plan (OMERS, HOOPP, the Ontario teachers' plan, and so on).
  * Inputs:
    * lifetime pension amount and start age;
    * any bridge benefit and the age it ends (often 65);
    * indexing as full inflation, a fixed percentage, or none, with a note that conditional indexing is not guaranteed;
    * survivor percentage (often 60–66⅔%).
  * The engine treats DB payments as taxable pension income. They qualify for pension income splitting and the pension income credit at any age (unlike RRIF income, which qualifies at 65 or older). The survivor share continues after the first death.
  * While working, a DB pension reduces RRSP room, which matters to the contribution-room warning.
  * Out of scope for version 1: the commuted-value choice (leaving the plan with a lump sum instead of a pension).
* **Checking calculated results.** Tax results are checked against online tax calculators at fixed test cases, with the expected answers stored as test fixtures. Nothing published online can check the full year-by-year loop. It is checked by accounting checks the engine runs on every recalculation, a reference plan built by a separate AI session that never sees the engine code, and a rough comparison with one paid tool. This is weaker than a hand-built spreadsheet. A rule both AI sessions misunderstand can slip through. (Confirmed by author.)
* Success means the author and two friends each complete a full plan, change one area and see the effect on the others without help, and learn at least one tax-efficient investing idea they didn't know.

**Suggested build stages** (no screen work until stage 2 passes):

* **Stage 0:**
  * a short "Units and Conventions" document;
  * the saved-plan format;
  * 2026 constants with sources;
  * reference tax test cases from outside calculators;
  * the author's year-by-year reference spreadsheet.
* **Stage 1:** tax for one person.
* **Stage 2:** couple engine with fixed returns.
* **Stage 3:** deaths and estate.
* **Stage 4:** variable returns, within the speed target.
* **Stage 5:** tabs, stale indicator and change summary.
* **Assets stage (amendment, 2026-11-26):** the Assets tab, right after stage 5 and before warnings.
* **Stage 6:** warnings.
* **Stage 7:** saving, export and upgrades.
* **Stage 8:** test with the author and two friends.

**Open decisions for `/egm-draft`:**

* **Units and timing**
  1. Confirm the engine works in future dollars and converts from today's dollars. Fixed or random inflation? Are thresholds indexed to each path's inflation?
  2. Ages counted at January 1, one row per calendar year, when returns land within the year, and when tax is paid.
* **Returns and investing**
  3. Return method, asset classes (3–4), where the assumptions come from, the income-type split for each class, fees, and defaults (FP Canada guidelines suggested).
  4. Placement model (presets or a priority list), and whether the asset mix is counted in before-tax or after-tax dollars.
  5. Growth-to-safety settings: presets or 2–3 points, which spouse's age drives them, how often to rebalance, and whether rebalancing the non-registered account triggers capital gains (reviewers say yes).
  6. Foreign dividends and withholding tax: in or out.
* **Withdrawals, tax and benefits**
  7. Which withdrawal strategies ship and exactly how each one works; where extra money from RRIF minimums goes.
  8. Pension splitting rule; RRSP-to-RRIF conversion age as an input.
  9. DC pension as an Ontario LIF with minimum, maximum and the 50% unlock (automatic, optional or left out).
  10. How to estimate CPP for someone who stops working at 55.
  11. Which tax items are in or out. Also the config file format and the list of official source pages for each value.
* **Death and estate**
  12. Death ages for each spouse, who dies first (or both orders), survivor spending percentage.
  13. Probate assumptions (named beneficiaries, joint ownership) and whether the home counts toward legacy and probate.
* **Results and warnings**
  14. Definition of success, whether the legacy goal counts toward it, which percentiles mean "typical" and "bad".
  15. For each warning: what it measures, over which years, per spouse or household, trigger levels, priority, and how to show conflicting tips. Rework or drop "next tax bracket", "unbalanced incomes" and "contribution room". Change "high early withdrawal" so it doesn't fire for an intentional draw-down before CPP and OAS start.
* **Product and audience**
  16. Check the two test friends' situations first: couple only, or singles too? A general "other income" stream (for example part-time work) in or out? (DB pensions are now in scope.)
  17. Empty start with a "load sample plan" button. The author's personal numbers never ship as defaults.
  18. Spending categories: a simple adding aid, or deferred.
  19. Button-only, or a live fixed-return preview plus the button. Speed target and default number of simulated paths.
  20. Whether the placement lesson must ship in the first release or can follow once the engine is trusted.
* **Release and documents**
  21. Disclaimer wording and placement, neutral strategy names, and an FSRA check before any release beyond family.
  22. Split `retirement-planner-context.md` into a concept document, a design document, a decision log, a prototype post-mortem, a defect list, a constants registry and test fixtures. Do not carry its §4 forward as the spec.

**Assets tab (amendment, 2026-11-26).** Decided by the author during ideation:

1. The kinds are the home, cottage or second home, rental, vehicle, and a generic "other asset".
2. Any asset can have a sale year and a purchase year.
3. Any asset can carry a mortgage.
4. Rentals: net rent taxed as income, no capital cost allowance.
5. Growth rates are entered by the user; there are no config defaults.
6. Owner: spouse 1, spouse 2, or joint.
7. Asset costs move from Spending to Assets.
8. Build everything at once, in one stage, not in slices (2026-11-26).
9. Assets is a new stage right after stage 5, before stage 6 (warnings and tips), so warnings cover assets from the start. Stage 5 is tagged as it is first (2026-11-26).
10. Mobile: a responsive layout for every tab is one of the last stages. Assets is built for desktop now, like the other input tabs, and gets its phone layout in that stage (2026-11-26). The phone layout is stage PH, before stage 8, from the mockup the author approved on 2026-12-08 (`docs/designs/mockups/Phone.html`).
11. Plan files become version 2. Importing a version 1 file runs a migration that turns its home value into a home asset (joint, growing with inflation, no costs, mortgage or events), with identical results; version 1 exports keep loading (2026-11-26).
12. Original cost (price paid plus major improvements) is required for every asset except the home, entered in the dollars actually paid and never adjusted for inflation; the plan doesn't run until it is entered. A future purchase's cost is its purchase price (2026-11-26).
13. Growth has three modes: "with inflation", "inflation plus or minus X%", or "fixed X% a year" (negative allowed, for vehicles). A migrated home uses "with inflation", and the field shows the plan's inflation rate beside it (2026-11-26).
14. Spending overlap: when an asset carries a cost, the matching Spending category shows "Counted on Assets", held at $0, and keeps its old amount for switching back. Every category id stays; "Mortgage and rent" stays for renters (2026-11-26). Still to define in the draft: a group's own amount, or one-total mode, can't be held at $0 per category, so those cases show a notice instead.
15. Working years get a full cash flow (2026-11-26): pay, living costs and asset flows (costs, mortgage payments, rent, sale money, purchases) are all modelled before the first retirement, replacing "pay covers living costs". This goes beyond Assets: the plan needs living costs for the working years, and the yearly savings per account would interact with what is left over. Decided with it (2026-11-26): Spending gets its own monthly "living costs while working". Each working year, pay after tax less living costs, asset costs and the account savings you set is saved (TFSA room first, then non-registered); a shortfall is drawn from non-registered, then the TFSA. This replaces the working-year rule in the design's year solver and changes the reference plan's working years (a second reference plan is needed).
16. Sale money (after paying off the mortgage) first pays the sale's own tax and that year's needs; the rest is saved, TFSA room first, then non-registered (2026-11-26).
17. A purchase always happens. It is funded through the chosen withdrawal strategy, so its tax and any clawback are counted, and any money missing shows as a labelled "purchase" shortfall, apart from the spending goal (2026-11-26).
18. Mortgages use the balance, rate and fixed monthly payment from the statement, with interest compounded semi-annually (the Canadian rule) and no renewal changes. A purchase can carry a new mortgage. A payment at or below the interest is refused (2026-11-26).
19. Losses follow the tax rules (2026-11-26):
    - a rental's yearly loss reduces the owner's other income;
    - a loss on selling a rental carries forward like other capital losses;
    - a loss on personal-use property (a vehicle or cottage) counts as zero;
    - the "other asset" has a switch for personal-use or investment.
20. Principal residence (2026-11-26):
    - the home is the principal residence and fully tax-free;
    - a cottage is fully taxable;
    - at most one home at a time, with a sell-then-buy downsize allowed;
    - the Estate tab shows what tax at death would be if the cottage were designated instead.
21. Vehicles have a price, a yearly loss in value and a "replace every N years" setting. Each replacement is a purchase, net of the old vehicle's value, funded like any purchase. There is no tax, since a loss on personal-use property counts as zero (2026-11-26).
22. Probate at the second death uses Ontario's rule: property and accounts that pass through the estate, less mortgages on real property only, so a vehicle loan isn't deducted. The rule is cited from the Estate Administration Tax Act in the design (2026-11-26).

23. Screens and results (2026-11-26):
    - the Assets tab sits between Savings and Spending, laid out like the Savings Accounts list: an Add menu by kind, Edit and Remove on each row, closed at first;
    - the Withdrawals year breakdown gains rows for rent, asset costs, mortgage payments and sales or purchases;
    - Balances gains a "property less mortgages" band;
    - the Estate chart gains property and mortgage bars;
    - the Estate tab's home field becomes a pointer to Assets.

Recommendations carried into `/egm-draft`, and how the design settled them (2026-11-26; the design's "Stage A" sections hold the detail):

1. **Amend the design together.** Done: the Assets amendment is merged into [the design](docs/designs/retirement-planner.md), and its Non-Goals, G1, G10 and Known gaps (BA-1 to BA-7) are updated.
2. **Build the engine part as one function.** Replaced by the author: a stepped module (design decision A2). Asset state lives in the yearly state, and only `src/engine/assets/` changes it.
3. **Keep the protected reference plan unchanged.** Adopted, with a second reference plan and new tax cases as new fixtures.
4. **Keep asset costs out of the spending need.** Adopted. Asset costs ignore phases and the survivor percentage, and a purchase shortfall stays out of Goal 1. Changed by the author: Goal 1 counts working years when living costs while working are entered (design decision A6).
5. **Sale money goes to its owner,** and a joint asset passes to the survivor at the first death. Adopted.
6. **Cap the number of assets.** Adopted at 6 (design decision A3).
7. **Two shortcuts.** Adopted: both (design decision A2).
8. **Settle the screen's look.** Done: the mockup `docs/designs/mockups/Assets.html`, approved by the author on 2026-11-26 (design question OA6).
9. **Declare out of scope.** Adopted, as Non-Goals and Known gaps.

Also settled while drafting:

- The second reference plan uses a made-up couple built to exercise every feature once (design question OA1).

Changed at the review of 2026-11-26 (the author accepted every proposed fix that follows Canadian rules and is the simplest option; [docs/reviews/2026-11-26/](docs/reviews/2026-11-26/)):

- **Decision 11 reversed:** no migration and no plan file compatibility before the production release; the plan file stays schema version 1, changed in place, and the home is always an asset (design decision A7). The protected reference plan is rebuilt in Stage A.
- **Decision 14 reversed:** no Spending category is held at $0; one notice in every spending mode names the asset costs (design decision A4).
- **Decision 15 completed:** living costs while working are required while anyone works, and working years run through the same year solver (design decision A5); a working spouse's other income is taxed as the difference in tax with and without it, and a rental operating loss larger than other income carries forward (A8).
- **Decision 20 narrowed:** no cottage-designation comparison (A11).
- **Decision 21 simplified:** a vehicle keeps a falling value and its replacement is a yearly cost; no vehicle loans (A10).
- **Purchases:** cash out is the price less any new mortgage, which is entered in today's dollars and can't exceed the price; unfunded money is a debt in the estate (A9).

Added after the author's review of the results, 2026-12-02:

- **Results can be checked by hand:** an audit workbook (.xlsx) on Results holds every year's money in and out, each account's balance and the tax, with formulas that add them up again, the rules used and how the engine works out a year (design decision A17).
- **Sliders on Results adjust the plan in place:** "Retire sooner or later" for each person still working, "Spend more or less" for the retirement living costs, and the legacy goal. They change the same inputs as the other tabs, so every tab agrees (design decisions RA1–RA4). Red field messages are short and in the field's own units (RA5).
- **The income chart and its table show where the money went:** spending, asset costs, contributions, tax, savings, and any shortfall, the same on Results and Withdrawals (A18). A vehicle can only lose value (A19).

Saved scenarios, decisions before drafting (2026-12-15):

1. **Settled:** the saved versions are called "scenarios" on screen and in the code. The stress-test runs' internal name changes instead (for example to "stress runs"), so "scenario" has one meaning.
2. **Settled:** every scenario shares the names, sex and birth dates, whether the plan is for one person or a couple, the plan start year and Settings (including the stress-test sizes). A change to any of them applies to every scenario, and the app says so. A birth-year change keeps each scenario's retirement age, so its retirement year moves.
3. **Settled:** copy-and-compare ships first, with no copy button.
4. Deferred with the button: what "recent edits" means, what happens to items that exist in only one scenario, and whether there's a confirmation or an undo.
5. **Settled:** one file holds every scenario. Export saves the whole plan; import replaces all of it after a warning. A file or saved plan from before scenarios opens as a single scenario.
6. **Prerequisite:** accounts, assets and DB pensions get ids that are never reused and are kept when a scenario is copied.
7. **Settled:** the comparison is a table with one column per scenario, the open one first. Rows: spending covered (or the first short year), after-tax legacy against the goal, stress tests passed (x of 3) and lifetime tax. Under it, the inputs that differ, grouped by tab and folded on a phone. A scenario still calculating says "Working out…"; one with missing inputs says "Incomplete" and names what is missing.

## Selling after a downsize, and renting out the home (2026-12-23; built: Stage HC)

From user feedback: how to sell the home after downsizing, and how to turn the home into a rental and sell it later. Before Stage HC, both worked only as a sale plus a separate purchase in the same year. Screens approved by the author 2026-12-23: [home-changes.html](docs/designs/mockups/ux/home-changes.html).

**Decided by the author, 2026-12-23**

1. A home with a reverse mortgage can't be rented out: the form says the loan has to be repaid on moving out. Selling and downsizing already repay it.

2. If the plan can't pay for the home bought in the year of the move, neither happens: the household stays in its home, which isn't rented out (over renting it out with a warning, as PU5 does for a sale).

3. A later sale after a downsize needs no new decision (author): a downsize can't cost more than the current home (PU4), so it rarely fails. It still can when a large mortgage or HELOC is repaid from the sale; design default, for the author to check in the design: the later sale then sells the home still owned. The same holds when renting out the home was left out (2).

4. A new, sixth reference plan checks the numbers, worked out by a separate session from the design alone (over worked examples only).

All four are settled. The design: [Changes to the home (HC)](docs/designs/retirement-planner.md#changes-to-the-home-hc).
