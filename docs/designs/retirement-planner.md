# Canadian Retirement Planner (Ontario, Version 1)

*   **Author:** weaponex
*   **Status:** Built through stages 0 to 7, A, S, D, C, PH, G, WI, RA, SC, UX, EV, PU, HW and HC (Stage R was built, then removed by WI1). Stage HC (changes to the home) was designed and built 2026-12-23 (commits HC-1 to HC-3, tag `stage-hc`). Stage HW (the "How this works" page) was designed and built 2026-12-23 (commits HW-1 to HW-4, tag `stage-hw`). Stage PU (purchases that can't be paid) was designed and built 2026-12-23 (commits PU-1 to PU-3, tag `stage-pu`). Stage EV (future plans) was designed 2026-12-22 and built 2026-12-22 to 2026-12-23 (commits EV-1 to EV-7, tag `stage-ev`); timed on the reference desktop within every Performance target (see Performance, Stage EV check), not yet on the reference phone; EVR-1 to EVR-7 stay open. Stage UX (simpler screens) was built from 2026-12-18 to 2026-12-22; the re-test with the testers (G-UX13) comes next.
*   **Date:** 2026-11-17
*   **Last revised:** 2026-12-23 (Winters away: EV22); 2026-12-23 (the workbook's "Start here" and Inputs sheets: A17); 2026-12-23 (the tone of the app's text: UX22); 2026-12-23 (changes to the home, Stage HC, designed and built; its markers now read "changed by": [Changes to the home](#changes-to-the-home-hc)); 2026-12-23 (the author's feedback on the screens: UX17 to UX21); 2026-12-23 (the "How this works" page, Stage HW, designed and built: [How this works](#how-this-works-hw)); 2026-12-23 (purchases that can't be paid, Stage PU, designed and built: [PU](#purchases-that-cant-be-paid-pu); its markers now read "changed by"); 2026-12-23 (input forms redrawn in one layout, IF1 to IF5); 2026-12-23 (Stage EV built: the "to be changed by" markers now read "changed by"); 2026-12-22 (future plans, Stage EV, designed: [Future plans](#future-plans-ev)); 2026-12-22 (Stage UX built: the "to be replaced by" markers now read "replaced by"); 2026-12-17 (simpler screens, Stage UX: [Simpler screens](#simpler-screens-ux)); 2026-12-15 (saved scenarios, Stage SC: [Saved scenarios](#saved-scenarios-sc), from the brainstorm in [docs/reviews/2026-12-15/](../reviews/2026-12-15/)); before that 2026-11-26 (the Assets amendment, Stage A, and the resolution of its review, [docs/reviews/2026-11-26/](../reviews/2026-11-26/))
*   **Reviews:** one folder per date under [docs/reviews/](../reviews/). Findings still open are in [Known gaps from review](#known-gaps-from-review), which explains their id prefixes. Decisions the author made while the engine was built are recorded in [docs/history/build-decisions.md](../history/build-decisions.md); this document states the rules that resulted.
*   **Reading rule:** when a later dated decision and older text disagree, the later decision wins; superseded passages are marked with the decision that replaced them ("replaced by A29", "removed by RA8"). A stage whose status is "designed, not built" does not replace built text: "to be replaced by UX7, Stage UX" marks a change still to come, and the passage describes the app as it is until that stage is built.
*   **Brief:** [concepts_brief.md](../../concepts_brief.md). Open questions O1–O21 come from it; [Open Questions](#open-questions) lists the rest.

## Overview

A free retirement planner that runs entirely in a web browser, on a desktop or a phone (phones supported since 2026-12-15). It helps a Canadian couple see how three groups of decisions affect each other:

1.  **Spending:** what the couple plans to spend each month, after tax, by category, in three phases of retirement (active years, slower years, later years). What the survivor spends after the first death and how much the couple wants to leave to their children after tax are set on the Estate tab.
2.  **Savings and investing with taxes in mind:** the couple's accounts and workplace pensions, their overall investment mix, which kinds of investments to hold in which accounts (RRSP/RRIF, TFSA, non-registered, workplace pension accounts), and whether to shift toward safer investments as retirement goes on.
3.  **Withdrawals:** which accounts to draw from and in what order, when each spouse starts CPP and OAS, RRIF minimum withdrawals, pension income splitting, the OAS clawback, and the tax due at each death.

The app has seven input tabs (Household, Savings, Assets, Future plans, Spending, Retirement income, Estate) and a Results tab, all over one shared plan (one scenario of it at a time, Stage SC), plus a Settings screen where every tax and benefit rule value can be changed from its default. The user can change anything on any tab, and the whole plan recalculates as they edit. Each asset class earns the same compound return every year (FP Canada's long-run estimates by default, editable), so every result can be traced and repeated. The app warns when something is at or near a known threshold and says which inputs affect it. For the withdrawal strategy it shows what the choice is worth: lifetime tax paired with the after-tax legacy for all three strategies side by side. (A placement comparison against a same-mix-everywhere baseline was shown until the author's stage 5 review replaced placement presets with each account's own mix, AR-S3; the engine keeps the baseline run, which is the plan itself in that mode.)

The tool shows the effect of choices the user makes and explains why they differ. It does not give personal advice and never moves money. The app's security policy blocks it from sending network requests, so what the user enters stays in their browser; [Hosting](#hosting-and-repository-author) states the limits of that protection.

Version 1 is for the author and two friends, modelled as Ontario couples. The long-term intent is to release it free to all Canadians.

**One-person plans (Stage S, 2026-12-03).** A plan can be for one person who never married, is divorced or is widowed. Everything below that says "the couple" or "each spouse" applies to that one person as it already does to a survivor after the first death; [One-person plans](#one-person-plans-stage-s) lists what differs.

**Saved scenarios (Stage SC, built 2026-12-16).** A plan can hold up to 3 named scenarios of the same household, each a full copy of the inputs apart from the fields they share (SC3; retirement years and life expectancy targets are not among them), and Results compares them on the three goals and lifetime tax. Everything below that says "the plan" applies to the open scenario. See [Saved scenarios](#saved-scenarios-sc).

**Simpler screens (Stage UX, designed 2026-12-17, built 2026-12-22).** Family and friends found the app busy and hard to read. Stage UX redesigns how it looks and reads: a new look chosen in the real app, less text, a landing page, notices that show only when they apply, and entry aids in familiar units. It changes no stored input or result. Changes to how inputs are stored wait for a later stage, after the testers try Stage UX again. See [Simpler screens](#simpler-screens-ux).

**Assets (Stage A, 2026-11-26).** A sixth input tab, **Assets**, holds what the couple owns besides savings accounts and workplace pensions: the home, cottages or second homes, rental properties, vehicles, and a generic "other asset". Each asset changes in value every year, may cost money to keep, may carry a mortgage, may earn rent, and may be bought or sold in a chosen year. The plan counts all of that in each year's cash, in each spouse's tax, and in the estate at the second death.

The home is an asset on this tab, free of capital gains tax as the couple's principal residence. Before Stage A it was one number on the Estate tab that grew with inflation and counted only in the estate.

Stage A also gives the years before the first retirement a real cash flow: pay after tax, less living costs while working, asset costs and the account savings the user sets. Before Stage A the plan assumed pay covered everything until retirement.

**Future plans (Stage EV, designed 2026-12-22, built 2026-12-23).** A Future plans tab after Assets lists, in year order, what the plan expects to happen later: purchases, sales and downsizes (moved from Assets), and new renovations, inheritances, life insurance, extra costs and extra money in. See [Future plans (EV)](#future-plans-ev).

## The Problem

### What retirees face

A Canadian couple planning retirement makes many decisions that interact through the tax system:

*   Spending more in the early years means drawing more from savings, which raises taxable income, which can trigger the OAS clawback.
*   Holding growth investments in the RRSP makes it larger, which raises RRIF minimum withdrawals later and the tax bill when the second spouse dies.
*   Delaying CPP and OAS to 70 raises lifetime government income but means drawing down savings faster in the meantime.
*   When one spouse dies, the survivor is taxed as a single person on much of the same income, which can push them into higher brackets.

Each decision looks reasonable alone. Its effect is only visible when everything is calculated together, year by year, with tax.

### Why existing options fall short for this audience

As reviewed in November 2026:

*   **The Government of Canada's Canadian Retirement Income Calculator** estimates CPP, OAS and savings income, but treats each separately. It uses one spending figure and does not model withdrawal order, tax by account type, account placement, or what happens at each death.
*   **Paid planning tools** (for example Optiml, ProjectionLab) do much of this, but cost money, store the user's financial details on a company's servers, and are built to produce a plan rather than to explain why one choice beats another.
*   **Spreadsheets** can do anything in principle, but getting Canadian tax, RRIF rules, OAS clawback and death taxation right in a spreadsheet takes specialist knowledge.

### What went wrong last time

The author built a single-file prototype that went through about 30 rounds of patches. It failed for three reasons, recorded in the prototype's decision log (`docs/history/prototype-postmortem.md`):

*   it mixed today's dollars and future dollars in the same calculation;
*   tax was dropped from withdrawals during a rewrite and never restored;
*   nothing was ever run as a test; it was only checked by reading the code.

Its tax constants were also wrong or out of date (the lowest federal rate entered as 0%, an older year's OAS clawback threshold, an incorrect RRIF table). This design is a clean rewrite. The prototype's code is discarded; only its decision log carries over as history.

### What this design does about it

*   one calculation engine that works in future (nominal) dollars throughout, converting from and to today's dollars only at input and display;
*   every rule value (tax rates, benefit amounts, RRIF tables) stored in a versioned config file with its source, never written into code or supplied from an AI agent's memory;
*   tests that run automatically against answers from outside sources, plus accounting checks the engine runs on every recalculation and refuses to show a result that fails them.

### What the plan left out before Stage A (Assets)

For many Ontario couples, the largest things they own are not in an RRSP or a TFSA. Before Stage A the plan ignored them, or handled them wrongly (Stage A built what follows; the present tense below is kept from the amendment):

*   **Property tied up in the estate.** The home is one value counted at the second death. A cottage, a rental or anything else the couple owns can't be entered at all, so the after-tax legacy leaves it out. A cottage bought for $120,000 and worth $800,000 at the second death carries a capital gains tax bill of roughly $150,000, which the plan never shows.
*   **Downsizing, the most common late-life money move.** Selling the family home at 75 and buying a smaller one frees hundreds of thousands of dollars for spending or the TFSA. The design lists "selling a home" as a non-goal, so the plan can't show it.
*   **Rental income.** A rental's net rent pays part of each year's spending and is taxed as income. It can also push a spouse into the OAS clawback. None of this is modelled.
*   **Mortgages in retirement.** A mortgage payment is a fixed amount, not a cost that rises with inflation. The only place to enter it today is a Spending category, which grows with inflation, shrinks in the slower phases and drops to the survivor percentage, all of which is wrong for a mortgage.
*   **Working years.** Before the first retirement, the plan has no spending need and no cash flow. It can't pay a mortgage or a purchase, or receive rent, and it can't tell whether a still-working couple is saving more or less than the yearly amounts they entered.

The effect: for a couple with a cottage, a rental or a mortgage, both headline results are wrong. Their spending-covered result and their after-tax legacy can't be trusted, which is exactly what the tool is meant to get right.

### Comparing life choices (Saved scenarios, Stage SC)

The planner holds one plan, but users want to compare life choices for the same household: selling the cottage or keeping it, retiring at 62 or at 65. Before Stage SC that took exporting the plan, changing it, exporting again, then importing each file in turn and writing its inputs and goals on paper. Opening the plan in two browser tabs looks like a shortcut but isn't safe: both tabs save to the same place, so the last one edited overwrites the other. The stress tests and the Results sliders can't stand in for this: they change only returns, inflation, lifespan, retirement age, spending and the legacy goal, not a choice like "sell the cottage in 2032" (SC-E).

### Simpler screens (Stage UX)

Source: the "Simpler screens" amendment of 2026-12-17 in [concepts_brief.md](../../concepts_brief.md), reviewed in [docs/reviews/2026-12-17/](../reviews/2026-12-17/).

#### What the testers said

The family and friends who tried the planner (the testers) said it is busy, complicated and has too much to read. The app's sums are not the complaint; the screens are:

*   **Too much text.**
    *   Spending, Assets, Savings and Household alone carry 62 hints and notes: 21, 16, 15 and 10. These were counted on 2026-12-17 by searching the tab files for hint and note text.
    *   Some stop a wrong input, but many explain how the app works to someone who only wants to enter a number.
    *   Once a plan has two scenarios, "Same in every scenario" sits under every shared field.
*   **Clutter that isn't a decision.** The header carries a "Tax year 2026 · default values" chip that nobody acts on unless the rules are out of date or changed. The Total spending summary line and its column headers on Spending pack many numbers and names into one row.
*   **Inputs in units people don't use.** People know the percentage of pay they and their employer put into a workplace pension, not the dollars. They think of slowing down "at 75", not "15 years after retiring". Many think in a portfolio type (conservative, balanced, growth), not six asset classes.
*   **No welcome.** A first-time user sees a short welcome card, then a dialog to acknowledge, before anything else. Nothing shows what the app can do.

The author adds one point of their own: **the look is plain.** It suits a form more than an app meant to be explored.

#### What it costs

A first-time tester has to read a lot before knowing what to enter. The features that make the planner useful (scenarios, stress tests, the year-by-year breakdown) sit under that text. The author can't hand the app to someone new without sitting beside them.

#### Why not just delete text

Some text prevents real mistakes: spending is after tax and in today's dollars, asset costs must not be counted twice, a later CPP start means bigger payments. Some on-screen items also carry rules the design promised: telling the user which fields every scenario shares (SC3), showing the tax year in use (G9), and having the user acknowledge that the tool is not advice (RA7). This stage changes how those promises are kept, through dated decisions; it doesn't drop them silently.


### Future plans (Stage EV)

Source: the "Future plans" amendment of 2026-12-22 in [concepts_brief.md](../../concepts_brief.md), reviewed in [docs/reviews/2026-12-22/](../reviews/2026-12-22/future_plans_brainstorm_review.md).

Stage EV adds a **Future plans** tab right after Assets, before Spending. It lists, in year order, everything the plan expects to happen later:

* the purchase, sale and downsize of a property, which today are hidden inside the property cards on Assets;
* five new kinds of event: a **renovation**, an **inheritance** (cash or a property), **life insurance**, an **extra cost** and an **extra money in**.

The Assets tab then shows only the properties owned at the start of the plan and what they cost every year. Nothing already stored in a plan file moves: Future plans edits the same sale, downsize and purchase fields that Assets edits today, so every saved plan opens with the same results. For a couple with a single-life policy on either spouse or a joint first-death policy, the stage also adds a fourth stress test, **Early death**, so the policy has a case in which it pays.

#### Future plans are hard to find

Since Stage A a property can be bought in a later year, sold (in a set year, at the first death, or when care starts) or downsized. Each of these is a field inside that property's card on the Assets tab. To see what the plan expects to happen in 2031, a user opens every card and reads every field. The testers' main complaint, which led to Stage UX, was too much on each screen (Stage UX, "What the testers said"); the Assets tab now mixes "what we own" with "what we will do", and the second is the harder to find.

#### Common future events can't be entered

The plan has no way to enter a one-time cost or a one-time amount of money coming in. The design lists an inheritance as a Non-Goal ("Other life events"), and decision O16 left out a general "other income" stream. Plans often include:

* **A renovation:** a new roof or kitchen in a known year. There is no workaround: spending is a monthly amount per phase.
* **An inheritance:** money or a property expected from a parent. It can be large enough to change whether the plan passes.
* **Life insurance:** a payout at a death. The survivor's plan can depend on it, and its premiums are a real cost. Today the premium can only be entered as the Spending "Life insurance" category, and the payout not at all.
* **Anything else:** a wedding, a gift to a child, part-time income for a few years.

#### What a plain list would get wrong

* **Units.** Every amount in the plan is in today's dollars and grows with inflation. A life insurance payout is a fixed number on the policy: a $500,000 policy pays $500,000 in 2055, not about $900,000 (2% inflation for 29 years).
* **How a cost is paid.** A cost the household can't afford must not vanish into estate debt; the plan must fail Goal 1 when savings and HELOC room can't pay a cost (EV6), or when the year's cash, after living costs, can't pay the interest on money borrowed for one and the HELOC lends it (EV8). Once an event part is owed, a later year that borrows for living costs fails Goal 1 up to that part's interest; this is the author's rule and is recorded as EVR-7.
* **Deaths.** The plan uses one fixed death age per spouse. A term policy that ends before that age never pays in the plan, so it looks like premiums for nothing; the plan needs a case where a spouse dies early.
* **Saved data.** The protected test plans and their independent calculators read sale, downsize and purchase from each property. Moving those fields would change files the rules protect.

## Goals

### Product goals

*   **G1. Linked planning.** The user can change inputs on any of the input tabs (Assets added by Stage A; Future plans by Stage EV) and see the effect everywhere, without pressing a button: the plan recalculates as they edit. The Results tab listed what the last change did until 2026-12-15 (RA8); the goals, the sliders and the results bar now show the effect.
*   **G2. Tax-aware results for an Ontario couple.** Each year of the plan computes federal and Ontario tax for each spouse separately, including credits, the OAS clawback, and pension income splitting, based on actual taxable income by account type.
*   **G3. Both deaths modelled.** Each spouse has an editable life expectancy target. The plan handles the first death (rollovers, survivor benefits, single-filer tax, survivor spending) and the second death (final-return tax on the RRIF, investments taxed as if sold, Ontario probate) and reports the after-tax legacy.
*   **G4. Steady, traceable returns.** Each asset class earns one fixed compound return every year, from FP Canada's guidelines by default, and the user can override it. The same inputs and config always give the same results. Year-to-year market swings are not modelled in version 1 (see [Risks](#risks--mitigations)).
*   **G5. Show what the withdrawal strategy is worth.** (Placement was part of this goal until AR-S3 removed the placement comparison from the screens.) The app shows lifetime tax and the after-tax legacy for all three strategies side by side, and a year-by-year chart of where the money comes from under the selected one (see [Result definitions](#result-definitions)).
*   **G6. Threshold warnings.** On every result, the app shows warnings when a defined threshold is near or crossed, each with the inputs that affect it. The list started with 8 warnings and has 11 since the later stages; the author adds more after tester sessions.
*   **G7. Private, with a file to keep.** The app's page cannot send network requests, so plan data is not sent anywhere (limits in [Hosting](#hosting-and-repository-author)). The plan saves automatically in the browser, but browsers can clear that storage, so the export file is the copy to keep. Exports can be imported again, including into a newer version of the app. Export files are not encrypted.
*   **G8. Defined-benefit pensions.** Either spouse can enter a DB pension from their pension statement, and the engine includes it in tax, splitting and survivor calculations.
*   **G11. Assets in the plan.** The user can enter a home, cottages or second homes and rentals (vehicles and "other assets" were offered until D8–D10 hid them; the engine still runs them from older files). Each asset's value, costs, mortgage, rent, purchase and sale flow into the right year's cash, the owner's tax, and the estate.
*   **G12. Correct tax on assets.**
    *   A rental's net rent (rent less its costs and mortgage interest) is taxed as the owner's income. A **rental operating loss** (net rent below zero) reduces the owner's other income; any part larger than that income is carried forward to later years.
    *   A sale, and the deemed sale at the second death, are taxed as capital gains on the original cost. The home is exempt as the principal residence. A loss on personal-use property (a cottage, a vehicle, a personal-use "other asset") counts as zero; a **capital loss on selling a rental** or an investment "other asset" carries forward like other capital losses.
    *   Ontario probate deducts only mortgages on real property.
    *   Every tax figure comes from the config or from a rule cited from its source.
*   **G13. Downsizing and purchases.** (Changed by PU, Stage PU.) A sale and a purchase in the same year model a downsize. Sale money pays that year's needs first, then is saved. A purchase that savings and unused HELOC room can't pay in full is left out, and its year counts as short (PU1, PU2); a downsize is left out whole (PU3).
*   **G14. A cash flow in the working years.** Every year before the first retirement runs through the same year solver as retired years, with a need of 12 × the monthly "living costs while working" (required while anyone works), rising with inflation. Pay after tax counts as cash, asset costs and purchases are paid, and gaps are drawn by the chosen strategy. A short working year counts in Goal 1.
*   **G15.** Withdrawn at the review of 2026-11-26: plan files need no compatibility before the production release (decision A7).



### Correctness goals

*   **G9. Sourced rule values, editable by the user.** Every default rule value lives in a config file, one per tax year, with its unit, inflation indexing, source link, date fetched and validation status. The app shows which tax year its defaults come from and flags any unvalidated default. The user can change any rule value in Settings; a changed value is marked as changed, shows the default next to it, and is saved with the plan. Refreshing the defaults every year is optional, not a required yearly task. (the on-screen tax year replaced by UX7, Stage UX.)
*   **G10. Verified engine.** Tax results match an outside tax calculator within $1 per return on a fixed set of test cases. The full year-by-year loop matches, within $1 per cell, a reference plan built by a separate AI session from the written design; that session can share the design's misreadings (see [Risks](#risks--mitigations)). Stage A rebuilds that reference plan with its home as an asset and adds a second one with every asset feature (decision A7, OA1). The engine's accounting checks pass on every run in production, and a run that fails them shows an error instead of results.

### Saved scenario goals (Stage SC)

*   **G-SC1.** A user can keep up to 3 named scenarios in one plan and switch between them without exporting or importing.
*   **G-SC2.** The shared fields (SC3, the one list) are always the same in every scenario; retirement years and life expectancy targets, also on Household, are not shared. An edit to any of them changes every scenario, and each shared field says so before it is edited: "Same in every scenario" under it whenever there are 2 or more scenarios (author, 2026-12-15). A file whose scenarios disagree on them is refused and backed up (SC7, section 1).
*   **G-SC3.** (Changed by Stage EV: the stress-test count is 4 for a couple with a single-life policy on either spouse or a joint first-death policy; EV12.) Results shows, for every scenario: whether spending is covered every year (or the first short year), the after-tax legacy against the legacy goal, stress tests passed (x of 3) and lifetime tax, pay included (SC14), in today's dollars (the same for every scenario, because the start year and inflation are shared).
*   **G-SC4.** Results lists every input that differs between the scenarios, labelled as on the input tabs and grouped by tab. Accounts, pensions and owned assets are matched by id, so an item present in only one scenario shows as "only in <scenario>".
*   **G-SC5.** Typing in the open scenario never cancels the other scenarios' runs, and their columns fill in list order, each reading "Working out…" until its scenario is done. It promises the order of the work, not a time (author, 2026-12-15). How the second Worker is scheduled and stopped is in section 4.
*   **G-SC6.** The open scenario's name is always visible on every tab, on desktop and on a phone, even when it is the only one ("Alex and Sam · Scenario 1"). It is a button that opens Manage scenarios, where any scenario, the first included, can be renamed at any time (author, 2026-12-15). (Replaced by SC17: a plan with no scenario yet shows "Create Scenario"; once named, the name and a "Manage Scenarios" button.)
*   **G-SC7.**(Changed by EV19, Stage EV: version 3 under `rp.plan.v3`; then by HC8, Stage HC: version 4 under `rp.plan.v4`.)  One export file holds every scenario. A file or saved plan from before scenarios opens as one scenario with identical results. The new format is version 2 and saves under a new storage key, `rp.plan.v2`; the version 1 save is read once and left in place. An app from before scenarios refuses a version 2 file with its "newer version" message and doesn't see the new save, so it can never open one scenario and drop the others (author, 2026-12-15).
*   **G-SC8.** With one scenario, Results has no Compare scenarios section and shared fields show no "Same in every scenario" notice; nothing else differs from several. The header names the scenario, and results and the protected test files are identical to today's: the engine only gains the SC14 summary figure, which no existing test or reference file reads (author, 2026-12-15). (the "Same in every scenario" lines replaced by UX8, Stage UX.)

### Simpler screens goals (Stage UX)

Three words are used for on-screen text throughout Stage UX:
*   a **hint** is always visible under a field;
*   an **ⓘ note** opens under a field or heading when its ⓘ is pressed;
*   a **notice** shows only while its condition holds.

#### UX product goals

*   **G-UX1. Less to read.** Each tab keeps only text that stops a wrong input or explains a result someone will act on (UX10). The layout mockups list every hint, ⓘ note and notice on each screen as keep, move or remove, with the condition under which it shows; the built screens match that list.
*   **G-UX2. A landing page that sets expectations.** A first-time user sees, on one page:
    *   what the app is: a simple calculator to sketch a retirement plan in Ontario year by year, compare scenarios, stress test them, and see what each choice changes, in order to ask an advisor better questions;
    *   what it is not: not advice, not precise enough for urgent or critical decisions, not to be used alone, Ontario only, and the same return every year;
    *   screenshots of the sample plan's charts;
    *   the areas the app covers.

    Starting a plan counts as accepting that it is a learning tool (UX4).
*   **G-UX3. Three ways in, each explained.**
    *   **Sample** loads the made-up couple, so a user can look around without entering anything.
    *   **Import** welcomes back someone with a saved file.
    *   **New** asks whether the plan is for one person or a couple, and their names, before the tabs open.
*   **G-UX4. Notices only when they apply.** The tax-year chip goes. While the bundled rules are for the current year and no rule value was changed, the tabs show no tax-year text.
*   **G-UX5. Shared fields shown, not spelled out.** With two or more scenarios, every shared field has a mark the user can see before editing it (SC3 still holds), and screen readers announce it.
*   **G-UX6. One visual style.** The author picks a look from three options shown in the real app, possibly combining parts. Every colour and font on screen, the charts included, comes from one set of named values.
*   **G-UX7. Inputs in the units people use.** Entry aids show or set today's fields in familiar units (UX12): spending phases by age, DC contributions as "≈ % of pay", and returns by portfolio type first. Nothing stored changes.
*   **G-UX8. Ages limited to possible values.** Each age picker offers only ages the plan can use (UX9). A saved value outside that list still shows, marked, and is never changed silently.
*   **G-UX9. Works on a phone.** Every new or changed screen works at 393 px wide with no sideways scroll, as PH requires. The ⓘ notes work by touch.

#### UX correctness goals

*   **G-UX10. No number changes.** Every protected reference fixture and frozen saved-plan fixture gives the same results before and after Stage UX, with no edit to any fixture or config file.
*   **G-UX11. Plans open unchanged.** Stage UX doesn't change the plan file or the save. Plans and exports from before it open after it, as they are.
*   **G-UX12. Accessible.** In the chosen look:
    *   text meets WCAG 2.1 AA 1.4.3 (4.5:1);
    *   controls, outlines and chart marks meet 1.4.11 (3:1);
    *   nothing is shown by colour alone;
    *   hints, ⓘ notes, notices and the shared mark work by keyboard, touch and screen reader.
*   **G-UX13. A re-test.** After `stage-ux`, the testers try the app again. Stage UX succeeds if a first-time tester reaches a result without help and doesn't call the screens busy. The re-test also decides which input changes go into the later stage (UX1).


### Future plans goals (Stage EV)

* **G-EV1. One place for future events.** A Future plans tab, between Assets and Spending, lists every event of the open scenario in the order of the year it happens, with that year shown. An Add menu offers each kind, grouped as Property (purchase, sale, downsize, renovation, inherited property), Money in (inheritance in cash, extra money in), Money out (extra cost). Life insurance was in this list until 2026-12-23; it is now on Spending (EV21).
* **G-EV2. Assets shows what is owned now.** The Assets tab shows only properties owned at the plan start, with their value, original cost, growth, yearly costs, rent, mortgage and renewals, and HELOC or reverse mortgage. A property bought or inherited later, and every sale and downsize, are edited only on Future plans; a home's card shows one pointer line for its downsize ("Downsized in 2034, see Future plans") and for its sale ("Sold in 2034, see Future plans").
* **G-EV3. No stored data moves.** Sale, downsize and purchase stay stored on each property, and a property bought or inherited later stays in the one property list. A plan file or saved plan from before Stage EV opens with identical results, Goal 3 included: no saved plan has a policy, so none runs Early death (G-EV8). The Spending "Life insurance" line keeps its stored amount (G-EV9). The protected reference tables don't change.
* **G-EV4. New event kinds.** A user can enter:
  * a **renovation** on a property: its cost and a required "adds to value" amount; on a cottage or rental the cost also raises its tax cost;
  * an **inheritance** of cash, with a recipient, or of a property, entered with every property field and kept or sold in a set year;
  * **life insurance:** the amount, who is insured (one spouse, or both on a joint policy paying at the first or second death), a yearly premium and an optional end age, all in fixed dollars as on the policy, paid tax-free to the survivor or else to a named beneficiary outside probate;
  * an **extra cost** and an **extra money in:** a name, an amount, optionally repeating every N years until a year or age; money in can be taxable as one spouse's ordinary income and, when it repeats, can grow with inflation.
* **G-EV5. Timing.** A sale is timed by a year, a spouse's age, the first death, or the start of care (nobody living at home, C3). Every other event except life insurance is timed by a year or a spouse's age; a policy is listed first on Future plans, as "From the plan start". An event whose spouse has died still happens in its calendar year; money or property for that spouse goes to the survivor, or, after the second death, to the estate (it counts in the after-tax legacy and, for property and cash, in the probate base).
* **G-EV6. Costs the household can't pay are visible.** A renovation or extra cost is paid from savings, then from unused HELOC room (never the borrowed-to-invest part, never a reverse mortgage). If it can't be paid in full, it is left out of the plan, Goal 1 counts that year as short, and its row on Future plans says so ("Under these assumptions, savings and HELOC room can't pay this: $24,000 short in 2031, so it is left out of the plan"). HELOC money drawn for an event cost passes Goal 1 while the year's cash flow, after living costs, pays the interest on the event part (EV8); a year in which the HELOC has to draw to pay that interest fails Goal 1.
* **G-EV7. Events are per scenario.** Every event belongs to one scenario. Compare scenarios lists events that differ. Each event, other than the sale or downsize of a property owned now, has a **Copy to other scenarios** button that copies it, with its id, to the scenarios the user ticks (EV16).
* **G-EV8. Early death.** A couple with a single-life policy on either spouse, or a joint first-death policy, gets a fourth stress test, "Early death": the insured (the older spouse on a joint policy) dies at an age set in Settings. Goal 3 reads "x of 4" when it runs; every other plan, and a plan whose test is skipped, reads "x of 3" and keeps its results. It is skipped, with a notice, when that age is at or below the insured's age in the plan's first year, at or after the insured's planned death age, or when no qualifying policy is in force at that age.
* **G-EV9. Premiums counted once.** The Spending "Life insurance" line is hidden while it is $0 (and any later-phase amount is $0), so new plans enter premiums only on a policy. A plan with an amount in it keeps the line and its results, with a notice that premiums now go on the policy in Future plans.
* **G-EV10. Events on the charts.** Each year with an event that happened, other than a premium, has one labelled marker on the year axis of the Results charts; with several events it gives their count.

## Non-Goals

*   **Other provinces and Quebec.** Version 1 is Ontario only. No Ontario-specific values are hard-coded in the engine, so other provinces can be added later; Quebec (QPP, separate tax system) is not part of that promise.
*   **Child-related planning other than legacy.** No RESP, no Canada Child Benefit.
*   **Personal advice or open-ended optimization.** The app shows results of choices the user makes and compares them with simple baselines and with each other. It never says "you should", and it does not search for or pick a strategy.
*   **Accounts, sync, servers.** No sign-in, no cloud storage, no sharing except by exporting a file.
*   **Fetching rule values while running.** Default values are fetched at build time and bundled with the app; the user can change them in Settings.
*   **Colour themes, PDF export.** (Dark mode was added on 2026-12-24, UX26; other themes are still out.) (A printable report for an advisor was considered and dropped by the author on 2026-12-23; the workbook got a "Start here" sheet instead, A17.) (Phones are supported since 2026-12-15; see [Non-Functional Requirements](#non-functional-requirements).)
*   **Commuted value of DB pensions** (taking a lump sum instead of the pension).
*   **Tax features:** alternative minimum tax, tax-loss harvesting, spousal RRSP attribution rules, CPP pension sharing, the CPP death benefit, using the younger spouse's age for RRIF minimums.
*   **Employment income detail.** Payroll deductions are modelled from gross pay (item AR-H5 of the stage 5 review), and working years have a cash flow (G14). RRSP and DC pension contributions from pay are deducted, and pay earns the Canada employment amount (amended 2026-12-11, goldfish review E12); RRSP room is not checked against the pension adjustment.
*   **Other life events:** annuity purchases, random lifespans, the odds of needing long-term care. (An inheritance was listed here until 2026-12-22; Stage EV adds it, EV3.) (Selling and buying a home or other asset is in scope since Stage A; a planned care period since Stage C.)

**Added by the Assets amendment (Stage A):**

*   **Asset kinds with their own tax rules:** businesses (shares, the lifetime capital gains exemption), collectibles (listed personal property) and prescribed annuities. The generic "other asset" uses ordinary income and capital gains rules only.
*   **Capital cost allowance (depreciation) on rentals, and its recapture.** Net rent is taxed without it (Known gaps BA-1).
*   **Default growth rates for assets from the config.** The user enters each asset's growth, choosing among "with inflation", "inflation plus or minus X%" and "fixed X% a year".
*   **Choosing which property is the principal residence.** The home is always the principal residence and a cottage always taxable; the "plus one" year formula, splitting the exemption across properties and a comparison of the two are not modelled (BA-2).
*   **Probate at the first death,** and probate or tax on property outside Ontario (BA-3).
*   **Transaction costs worked out from rules:** land transfer tax from its brackets, and HST on new homes (BA-4). The user enters selling and buying costs as a share of the price (A30).
*   **Shared ownership other than 50/50,** and owners outside the couple (BA-5).
*   **Borrowing against property beyond stage D:** refinancing or a mortgage larger than a purchase's price (D7); a draw the user plans on a HELOC or reverse mortgage, which only covers a shortfall (D1); loans for later vehicles (D8). From stage D a property can carry a HELOC or a reverse mortgage and a mortgage can renew (D1 to D6).
*   **Plan file compatibility before the production release:** a plan exported before a schema change may not load after it (decision A7, BA-8).

**Added by saved scenarios (Stage SC):**

*   **Copying an edit to other scenarios** (SC4). Deferred; listed in Future Improvements.
*   **Scenarios of different households,** such as one with a spouse and one without. Household size is shared (SC3).
*   **More than 3 scenarios.**
*   **A shared base with per-scenario overrides** (SC2).
*   **Different Settings per scenario,** including the stress-test sizes (SC3).
*   **Making two browser tabs safe.** With every scenario under one storage key, "keep this version" in one tab overwrites every scenario; this stays a known gap.
*   **Importing one scenario into a free slot** or exporting one scenario alone (SC7).
*   **Comparing a scenario's year-by-year rows or charts.** The comparison shows the goals, lifetime tax and the inputs that differ; each scenario's charts are seen by opening it (author, 2026-12-15).
*   **Tips for the other scenarios.** Only the open scenario gets warnings' computed tips (SC9; author, 2026-12-15).

**Added by simpler screens (Stage UX):**

*   **Changes to how inputs are stored or calculated.** Spending phases by age, DC as a stored % of pay, a single expected return and a CPP estimate from pay move to a later stage that starts only after the re-test (UX1). See [Future Improvements](#future-improvements).
*   **Changes to the withdrawal strategies** (deferred; see UX-ALT-B). Only the names change (UX11).
*   **A guided tour** (deferred until after the re-test; UX6).
*   **A theme switcher.** Stage UX picks one look; "Colour themes" above still holds. (Light, dark or automatic was added on 2026-12-24, UX26.)
*   **Removing FP Canada as a source.** It stays the named source in Settings, the audit workbook and `config/SOURCES.md` (G9); only guidance text on the tabs stops naming it (UX10).

**Added by future plans (Stage EV):**

* **Planned borrowing, and loans beyond the HELOC.** A user can't plan a HELOC draw while savings could pay (D1 stands). No other loan is created for an event cost: a retired household with no savings and no HELOC room would rarely qualify for one (author, 2026-12-22).
* **Moving the stored sale, downsize and purchase fields** into an event list. Possible later; see Alternatives.
* **Events shared by every scenario.** Every event is per scenario (EV11, overturning the brief's first answer).
* **Vehicles and other non-real-estate assets.** Assets stays real estate only (D8). A repeating extra cost can stand in for replacing a car.
* **Random lifespans or the odds of dying early.** The Early death stress test uses one set age.
* **Insurance other than life insurance:** disability, critical illness, long-term care insurance.
* **Taxable income with its own rules.** Taxable money in is ordinary income only: no pension credit, no CPP contributions, no splitting.
* **Gifts made during life and their tax,** and a policy paid to the estate, with its probate.

## Success Criteria for Version 1

The author judges each tester. A tester passes when, without help, they:

*   complete a full plan for their household;
*   change one input and name one effect on another tab;
*   state one tax idea, with a dollar figure from their own results, such as the difference between two strategy cards or a CPP or OAS start age (the placement comparison this criterion first named was removed by AR-S3);
*   build two scenarios and name a goal that differs between them, without writing anything down (Stage SC);
*   enter a renovation on Future plans and name the year Goal 1 changes, or say why it doesn't (Stage EV).

Separately, the headline results and the withdrawal-strategy comparison update within 1 second, and warning tips within 2 seconds, measured from the end of the 500 ms pause after the last edit, on the reference machine (see [Performance](#performance)).

## Open Questions

O1–O21 come from [concepts_brief.md](../../concepts_brief.md); O22–O23 arose while drafting; O24–O31 arose from the screen mockups of 2026-11-19; OA1–OA7 arose with the Assets amendment (Stage A, 2026-11-26). A "mechanical default" is a choice the design made without asking the author, because the design's other rules left little room; the author may override it. "Needed before stage N" refers to the build stages in the [stage order](#detailed-implementation-plan).

**Ids in this design.** O1–O31 and OA1–OA7 are open questions. G1–G15 are goals, G-SC1–G-SC8 the saved-scenario goals (under Goals), and CUJ 1–10 user journeys. G-EV1–G-EV10 are the future-plans goals, EV1–EV21 its decisions and EVR-1–EVR-7 its known gaps; **EV-1 to EV-7 (with a hyphen) are its commits, EVn (no hyphen) its decisions.** Alternatives are lettered A–Y, then Z–BF for Stage A. **A1–A31** are the design decisions for the Assets stage ([Decisions for the Assets stage](#decisions-for-the-assets-stage-2026-11-26)). **BD1–BD23** are the numbered Assets decisions in the brief ([concepts_brief.md](../../concepts_brief.md), "Assets tab (amendment, 2026-11-26)", Key Decisions), and **BR1–BR9** the brief's Assets recommendations, carried into this design; wherever one is cited, the text beside it states the rule. **BA-1 to BA-9** are the Assets rows of [Known gaps](#known-gaps-from-review). **GS1–GS5** are the GIS decisions ([Decisions for the GIS stage](#decisions-for-the-gis-stage-gs-from-2026-12-13)), not goals. **UX1–UX22** are the simpler-screens decisions, **G-UX1–G-UX13** its goals, **UX-1 to UX-6** its steps and **UX-ALT-A to UX-ALT-X** its alternatives. **SC1–SC20** are the saved-scenario decisions ([Decisions for saved scenarios](#decisions-for-saved-scenarios-sc-from-2026-12-15)), **G-SC1–G-SC8** their goals, **SC-A–SC-N** their alternatives and **SC-1** their Known gap. In SC entries, "review M7" or "review N11" names a finding of the 2026-12-15 review in [docs/reviews/2026-12-15/](../reviews/2026-12-15/). Other decision families: **S**, **D**, **C**, **R**, **PH**, **GS**, **RA** and **WI**, each in its own Decisions table. Ids like "design-2-4" are findings of the 2026-12-15 review, `<reviewer>-<round>-<n>`, in [docs/reviews/2026-12-15/](../reviews/2026-12-15/). In the Assets decisions table, "finding C5" and the like name findings of the 2026-11-26 review, not the long-term care decisions C1-C7. **SA**, **SS**, **DD**, **DC** and **DR** prefix the file entries of Stages A, S, D, C and R. "Goldfish review" means a review by reviewers given only the document (EGM); "E12" and similar ids are findings of the 2026-12-09 goldfish review of the audit workbook. **BD-1** (a Known gap, with a hyphen) is not **BD1** (a brief decision). **P1–P4** are the stage 7 decisions. Ids with a hyphen after "AR" or "AR2" (for example AR-S3, AR2-S1) are items of the author's stage 5 reviews in [docs/reviews/2026-11-25/](../reviews/2026-11-25/).

| ID | Topic | Status |
|---|---|---|
| O1 | Inflation model | Resolved: one fixed rate ([Decisions](#decisions-made-for-this-plan)) |
| O2 | Calendar conventions | Resolved: [Units and conventions](#units-and-conventions) |
| O3 | Return method and asset classes | Resolved: six classes, fixed returns ([Asset classes and returns](#asset-classes-and-returns-o3)) |
| O4 | Placement model and mix counting | Resolved: presets, face value; replaced on the screens by AR-S3 (each account's own mix) |
| O5 | Growth-to-safety settings | Resolved: the user sets today's mix; a named shape changes the stock share over time ([Design values](#design-values-version-1)) |
| O6 | Foreign withholding tax | Resolved: one config rate ([Tax scope](#tax-scope-o11)) |
| O7 | Withdrawal strategies | Resolved: three strategies ([Withdrawal strategies](#withdrawal-strategies-o7-o8)) |
| O8 | Pension splitting | Resolved: a split search in both directions, repeated while the best split changes ([Withdrawal strategies](#withdrawal-strategies-o7-o8)) |
| O9 | DC pension as LIF | Resolved: LIF with optional 50% unlock |
| O10 | CPP estimate for early retirees | Resolved: user estimate plus help note |
| O11 | Tax items in or out | Resolved: [Tax scope](#tax-scope-o11) |
| O12 | Probate and home | Resolved: [Death and estate](#death-and-estate-o12-o23) |
| O13 | Success, typical, bad | Resolved: with fixed returns, one result: whether spending is covered every year ([Result definitions](#result-definitions)) |
| O14 | Warnings and tips | Resolved: [Warnings](#warnings-o14) |
| O15 | Empty start, sample plan | Resolved: [Persistence](#persistence) |
| O16 | (Changed by EV14, Stage EV: taxable extra money in can repeat and grow with inflation, so the general other-income stream is closed for ordinary income.) Test friends' situations | Resolved 2026-11-19 (author): all three test households are couples, and none needs a general "other income" stream; scope unchanged |
| O17 | Spending categories | Resolved 2026-11-19: monthly after-tax amounts by category, or one total ([Spending tab](#spending-tab)) |
| O18 | Recalculation mode | Resolved 2026-11-19: live, as the user edits ([Components and data flow](#components-and-data-flow)) |
| O19 | Placement lesson in first release | Resolved: yes, built in stage 4; replaced by AR-S3, which removed the placement comparison from the screens |
| **O20** | **Disclaimer and FSRA check** | **Open.** Must be resolved before the URL is shared beyond testers ([Hosting](#hosting-and-repository-author)). |
| O21 | Splitting the context document | Resolved: `docs/history/` ([file 18](#18-docshistorydecision-logmd-and-docshistoryprototype-postmortemmd-exists-stage-0)) |
| O22 | Volatility and correlation source | Withdrawn on 2026-11-18: version 1 uses fixed returns, so no volatility or correlation is needed ([Asset classes and returns](#asset-classes-and-returns-o3)) |
| O23 | Probate defaults | Resolved: confirmed by the author on 2026-11-17 ([Death and estate](#death-and-estate-o12-o23)) |
| O24 | Starting mixes | Resolved 2026-11-24 (author): 40%, 60% and 80% stocks ([Design values](#design-values-version-1)) |
| O25 | Fee levels | Resolved 2026-11-19 (author): 0.20%, 0.60% and 2.00% ([Design values](#design-values-version-1)) |
| O26 | Shapes relative to the user's mix | Resolved 2026-11-19 (author): the values in [Design values](#design-values-version-1), measured from the plan start |
| O27 | Spending phase defaults | Resolved 2026-11-24 (author): slower years from year 15 at 70%, later years from year 25 at 60% ([Design values](#design-values-version-1)) |
| O28 | Later spending above slower spending | Resolved 2026-11-24 (author): allowed, with a note ([Spending tab](#spending-tab)) |
| O29 | Rebalancing switched off | Resolved 2026-11-19 (author): holdings drift, no shape, placement at the plan start only ([Placement](#placement-and-the-growth-to-safety-shift-o4-o5)) |
| O30 | Yields for the asset classes | Resolved 2026-11-19 (author): yields are author decisions, not fetched rule values ([Asset classes and returns](#asset-classes-and-returns-o3)) |
| O31 | What "Let the planner pick" tries | Withdrawn 2026-11-24: the planner is cut from version 1 ([Future Improvements](#future-improvements)) |
| OA1 | Which test household has a cottage, a rental, a mortgage in retirement, a planned downsize or a vehicle that matters, for the second reference plan and the tester sessions | Resolved 2026-11-26 (author): a made-up couple built to exercise every feature once (a rental with a mortgage and a loss year, a cottage sold mid-plan, a joint home downsized, a vehicle replaced twice, living costs while working); real numbers never enter the repository |
| OA2 | Architecture: how the engine handles assets (BR2) | Resolved 2026-11-26 (author): a stepped module ([Decisions for the Assets stage](#decisions-for-the-assets-stage-2026-11-26)) |
| OA3 | Downsizing shortcut and "sell at the first death" (BR7) | Resolved 2026-11-26 (author): both |
| OA4 | Cap on the number of assets, for speed (BR6) | Resolved 2026-11-26 (author): 6 |
| OA5 | Spending group amounts and one-total mode, which can't be held at $0 per category when an asset carries the cost (BD14) | Resolved 2026-11-26 (author): one notice with a confirming tick, in every spending mode (A4, after the review) |
| OA6 | Screen look: a mockup for the Assets tab, or the Savings layout as stated (BR8) | Resolved 2026-11-26 (author): the mockup [Assets.html](mockups/Assets.html), approved by the author the same day |
| OA7 | Working-year living costs: whether the phases and the survivor percentage apply before retirement, and how they meet the retirement spending at the first retirement | Resolved 2026-11-26 (author): one flat amount, switching at the first retirement |

## Critical User Journeys (CUJs)

### CUJ 1: First plan

*   **Given**: A couple opens the app for the first time. No plan is saved in the browser.
*   **When**: They enter, tab by tab:(Changed by Stage EV: Future plans follows Assets, for anything planned for later.)  on Household, birth years and months, retirement years and life expectancy targets; on Savings, accounts, balances, DB pension (if any) and their investment mix; on Assets, their home and anything else they own (Stage A); on Spending, monthly spending by category or as one total; on Withdrawals, CPP and OAS start ages and a strategy; on Estate, the survivor spending percentage and legacy goal. Any value they don't enter keeps its default.
*   **Then**: Results appear as soon as the plan passes the readiness check (every required field set, the mix at 100%, and, while both spouses work, living costs, asset costs and contributions within their income (A26); until then the Results tab lists what is missing), and update as they go. The Results tab shows, in today's dollars, their three goals first (whether spending is covered every year, and the first year it isn't; whether the after-tax legacy meets their goal; whether the plan passes the stress test), then Compare scenarios when there are two or more, Try a change, any warnings, then charts of balances, income by source, tax by spouse and the estate. The plan is saved in the browser automatically.

### CUJ 2: Change one tab, see the others

*   **Given**: A plan with a warning that the OAS clawback starts at 72.
*   **When**: The user opens the Withdrawals tab and clicks through the three strategy cards, then picks "Early RRSP drawdown".
*   **Then**: Each card already shows its lifetime tax, after-tax legacy and difference from "Registered last", so the strategies can be compared without selecting each one. Selecting a card redraws the income chart below it; the cards, chart and year breakdown stay in place, so only the numbers and shapes change. Results on every tab follow within 1 second of the end of the 500 ms pause after the click. Each card shows the strategy's lifetime tax and clawback years (the Results tab's "What your last change did" was removed on 2026-12-15, RA8). While a calculation is running, the previous figures stay visible, faded, with "Updating…".

### CUJ 3: Change one account's mix

*   **Given**: A plan with results.
*   **When**: The user opens an account on the Savings tab and chooses a different mix for it (for example Conservative for an RRSP).
*   **Then**: The account shows its new mix, and the results update (the summary of what the last change did is no longer shown since RA8). (The author's review, AR-S3, replaced the placement comparison this journey used to cover.)

### CUJ 4: First death

*   **Given**: A plan where one spouse's life expectancy target is 78 and the other's is 94, with a DB pension that pays 60% to the survivor.
*   **When**: The user looks at the years after 78 on the Withdrawals chart and the Results tab.
*   **Then**: The deceased spouse's accounts move to the survivor without tax, the deceased's OAS stops, the CPP survivor benefit and the DB survivor share start, the survivor is taxed as a single person, and spending drops to the survivor percentage. The yearly charts mark the first death, so a jump in tax shows on the Tax by spouse chart, and the "Survivor tax jump" warning explains it when it passes its trigger.

### CUJ 5: Resume on another day

*   **Given**: A user built a plan last week and exported it to a file.
*   **When**: The browser storage has since been cleared, and the user imports the file into a newer version of the app.
*   **Then**: The plan loads with all inputs intact, including any rule values changed in Settings. A file with a newer schema version is refused with a message naming both versions. Results are recalculated with the current defaults plus the plan's own changes, and the app shows which tax year the defaults come from. (Where the tax year shows is replaced by UX7, Stage UX.)

### CUJ 6: A rule value changes, or the user wants to test one

*   **Given**: A plan, and a rule value the user wants different from the app's default: for example, a new year's OAS clawback threshold, or a "what if the threshold were $100,000" test.
*   **When**: The user opens Settings from the header, finds the value (each section lists the rules it holds, with the default and its source), and types a new value. A threshold shown on another screen (for example the TFSA yearly limit under Accounts on the Savings tab) has an Edit link that opens Settings at that value.
*   **Then**: The value is marked "changed", shows the default next to it with a "Reset" link, and the plan recalculates. The header chip reads "Tax year 2026 · 1 value changed" instead of "default values". The change is saved with the plan and in exports. (The chip is replaced by UX7, Stage UX.)

### CUJ 7: Downsize and see it everywhere (Stage A)

(Changed by Stage EV: the downsize is set on Future plans, not Assets; EV2.)

*   **Given**: A plan with a home on the Assets tab.
*   **When**: The user sets "downsize in 2041 to $600,000" on the home.
*   **Then**: The 2041 breakdown on Withdrawals shows the sale, the purchase and the money saved; and the after-tax legacy changes on Results.

### CUJ 8: A widowed person plans alone (Stage S)

*   **Given**: A new plan, and a widowed person who receives a CPP survivor benefit.
*   **When**: The user chooses "Just me" on the Household tab, enters their own details and the survivor benefit they receive each month, and adds their accounts.
*   **Then**: Results show one person's years, taxed as a single filer, with the survivor benefit rising with inflation and capped with their own CPP once it starts; the Estate tab has no survivor section, and the after-tax legacy is at their death.

### CUJ 9: Sell the cottage or keep it (Stage SC)

*   **Given**: A couple's plan with a cottage, in one scenario, "Scenario 1".
*   **When**: The user renames it "Keep the cottage", makes a new scenario from it named "Sell the cottage", and sets the cottage to sell in 2030 there.
*   **Then** (changed by Stage EV: the sale is set on Future plans and its difference is grouped there; EV2): The header names the open scenario; Results shows Compare scenarios with both columns (spending covered, after-tax legacy against the goal, stress tests passed and lifetime tax, pay included) and one difference, the cottage's sale, under Assets. Switching between them shows each one's own results at once, and a reload or an export and import keeps both.

### CUJ 10: Plan a renovation and an inheritance (Stage EV)

*   **Given**: A couple's plan with a home that has a HELOC, in one scenario; the user makes a second scenario from it (Manage scenarios).
*   **When**: In the first scenario, on Future plans, the user adds a $60,000 kitchen renovation in 2029 that adds $30,000 to the home's value, and a $200,000 cash inheritance for one spouse when that spouse is 70; then copies only the inheritance to the second scenario.
*   **Then**: Both events are listed in year order on Future plans. If savings, or savings and the HELOC, can pay the renovation, it is marked on the Results charts, the home's value rises by $30,000 (in today's dollars) from 2029, and any HELOC draw brings the existing borrowing warning (D11). If they can't pay it in full, it is left out, 2029 is a short year for Goal 1, and its row says so. Both scenarios have the inheritance; Compare scenarios lists the renovation as the one event that differs.

## Technical Plan (Architecture)

### Decisions made for this plan

| Topic | Decision | Chosen by |
|---|---|---|
| Returns (O3) | One fixed compound return per asset class every year, from FP Canada, editable; no random markets or stress paths | Author, 2026-11-18 |
| Inflation (O1) | One fixed rate for every year, from FP Canada guidelines, in the config | Author, 2026-11-17 |
| Account placement (O4) | Two named presets compared with a "same mix everywhere" baseline | Author, 2026-11-17 |
| How the overall mix is counted (O4) | Face value (balances as on statements); one sentence in the placement text explains the effect | Author, 2026-11-24 |
| Asset classes (O3) | Six: Canadian, U.S., international developed and emerging-market stocks, bonds, cash and GICs, each with FP Canada's return | Author, 2026-11-19 |
| Investment mix | The user sets today's mix across the six classes, starting from a named mix or their own; sliders keep the total at 100% | Author, 2026-11-19; presets to lead the screen per UX12, Stage UX |
| Fees | One yearly fee for all investments, chosen from named levels (index ETFs, robo-advisor, mutual funds with an advisor) or entered; the levels' values are shown read-only in Settings (P3), and the Custom fee covers other fees (O25) | Author, 2026-11-19 |
| Withdrawal strategies (O7) | Three: Registered last, Fill lower brackets first, Early RRSP drawdown; all three shown side by side | Author, 2026-11-19 and 2026-11-24 |
| Growth-to-safety shape (O5) | Three named shapes that change the user's own stock share over time (O26) | Author, 2026-11-19 |
| Warning tips (O14) | Computed by nudging related inputs and rerunning the plan | Author, 2026-11-17 |
| Screen framework | React | Author, 2026-11-17 |
| Recalculation (O18) | Live: the plan recalculates shortly after each edit; no Recalculate button | Author, 2026-11-19 |
| Screens | Tabs in this order: Household, Savings, Assets (Stage A), Spending, Withdrawals, Estate, Results (changed by EV1, Stage EV: Future plans after Assets); Settings from the header | Author, 2026-11-19 and 2026-11-26; the Withdrawals tab's name replaced by UX11, Stage UX |
| Rule values | Defaults from the config; the user can change single values in Settings, saved with the plan; no required yearly refresh | Author, 2026-11-19 and 2026-11-24 |
| Spending (O17) | Monthly, after tax, by category or as one total; three phases set as a share of active-years spending | Author, 2026-11-19 |
| Retirement timing | A retirement year for each spouse; household spending starts at the first; a still-working spouse enters after-tax pay (replaced by A8: gross pay, with tax and payroll deductions worked out) | Author, 2026-11-17 |
| Foreign withholding tax | One config rate on foreign dividends in the TFSA and registered accounts; unused since A29 (no dividends) | Author, 2026-11-17 |
| Fetch checks | Tax and benefit rules fetched twice and compared; market assumptions fetched once and spot-checked | Author, 2026-11-18 |
| Cash yields | One yield per class, an author decision; replaced by A29: no class pays a yield, every return is growth | Author, 2026-11-19 |
| LIF minimum and conversion deadline | The federal RRIF minimum and age-71 rule, which Ontario applies to LIFs and LIRAs; no Ontario keys of their own | Author, 2026-11-18 |
| First-year benefits | Birth month for each spouse; first year pro-rated | Author, 2026-11-17 |
| The final return | One return for the second death year; the extra tax is paid by the estate before probate | Author, 2026-11-24 |
| Design values | As listed in [Design values](#design-values-version-1) | Author, 2026-11-17 to 2026-11-19 |
| Public URL | Unlisted, `noindex`, shared only with testers until O20 | Author, 2026-11-17 |
| Repository name | `retirement-planner` | Author, 2026-11-17 |
| Points settled while building the engine | Stated in the sections they belong to | Author, 2026-11-24 |
| Everything else in this section | Mechanical defaults listed where they appear | Design; the author may override them |

Decisions of 2026-11-17 are recorded in [concepts_brief.md](../../concepts_brief.md) and the first review ([docs/reviews/2026-11-17/](../reviews/2026-11-17/)); those of 2026-11-18 and 2026-11-19 in the review folders of those dates; those of 2026-11-24 in [build-decisions.md](../history/build-decisions.md); those of 2026-11-26 (the Assets amendment) in the "Assets tab" parts of [concepts_brief.md](../../concepts_brief.md), in [Decisions for the Assets stage](#decisions-for-the-assets-stage-2026-11-26), and, for the review, in [goldfish_review_report.md](../reviews/2026-11-26/goldfish_review_report.md).

#### Decisions for the Assets stage (2026-11-26)

The design-level decisions for Stage A. "Drafting" means the author chose while this amendment was drafted; "Review" means the author's resolution of the review of 2026-11-26, where the author accepted every proposed fix that follows Canadian rules and is the simplest of its options ([goldfish_review_report.md](../reviews/2026-11-26/goldfish_review_report.md)).

| ID | Decision | Chosen by |
|---|---|---|
| A1 | **Stepped asset module.** Asset state is kept in the yearly plan state, but only `src/engine/assets/` changes it. The year solver calls it three times a year (start of year, income, end of year with the second death) and reads only what it returns. | Author, drafting |
| A2 | (Changed by HC, Stage HC.) **Two shortcuts:** "downsize in year Y to $X" on the home and "sell at the first death" on any asset. `normalizeInputs` turns them into plain sales and purchases in one ordered event list. | Author, drafting |
| A3 | **At most 6 assets** per plan. | Author, drafting |
| A4 | **One overlap notice.** When assets carry costs, Spending shows a notice naming them, in every spending mode; the user lowers the overlapping amounts and chooses "My amounts above already leave these out. Hide this." to hide it (a "Show which categories" link brings it back; it changes no figures). No category is held at $0 automatically (replaces BD14). | Author, review 2026-11-26, finding C5 |
| A5 | **Living costs while working:** one monthly amount, required while anyone works, rising with inflation. Working years run through the year solver like retired years. At the first retirement the need switches to the retirement spending; a death while working applies the survivor percentage. | Author, drafting; required and solver reuse at review 2026-11-26, finding C1 |
| A6 | (Changed by PU, Stage PU.) **Goal 1 counts working years** as well as retirement years. A purchase that can't be paid makes its year short, too (PU1); it stayed apart from Goal 1 before. | Author, drafting |
| A7 | **One home model, no plan file compatibility before release.** The home is always an asset, valued like every other asset. The plan file stays schema version 1 and is changed in place; there is no migration, and a plan exported before Stage A is refused with a message. The protected reference plan is rebuilt in Stage A with its home as an asset, and the author reviews the fixture diff before the `stage-assets` tag. Compatibility is handled after the production release. | Author, review 2026-11-26, finding CB1 |
| A8 | **Gross pay, and tax on a working spouse's other income.** `grossPayToday` is the only pay input; `workingMarginalRate` and `afterTaxPayToday` are removed. A still-working spouse's other income is taxed as `incomeTax(gross pay + that income) − incomeTax(gross pay)`, using `tax/payroll.ts`'s `incomeTax` (with the payroll deductions and credits) at the spouse's real age; the clawback difference fills `clawbackNom`, and `taxableIncomeNom` includes pay. A rental operating loss larger than the owner's net income is carried forward as a non-capital loss. | Author, review 2026-11-26, finding C2, detailed at the re-check |
| A9 | (Changed by PU, Stage PU.) **Purchases:** cash out = the price less any new mortgage; a new mortgage is entered in today's dollars and can't exceed the price; prices grow with inflation to the purchase year; money savings can't cover was a purchase shortfall and a debt in the estate, and is now PU1's left-out purchase; a downsize's new home keeps the old home's owner and costs unless edited. | Author, review 2026-11-26, finding C3 |
| A10 | **Vehicles:** a vehicle keeps a falling value, which counts in the estate, and its replacement is a yearly cost (the replacement price ÷ the years between replacements, rising with inflation). No vehicle loans, sales or purchases, and no tax on a vehicle. (Superseded on screen by D8–D10: vehicles are no longer offered; the engine keeps this rule for older files and the assets reference plan, BD-1.) | Author, review 2026-11-26, finding C6 |
| A11 | **No cottage-designation comparison** on the Estate tab (BA-2). | Author, review 2026-11-26, finding C7 |
| A13 | **Single households are their own stage,** built right after Stage A is tagged; the brief and this design are amended for a one-person plan first. Version 1 stays couples-only until then. | Author, 2026-12-02 |
| A14 | **A vehicle can have a loan today:** balance, rate and monthly payment, like a mortgage held today, but compounded monthly (`rate ÷ 12`), as car loans are usually quoted; it is paid down on the mortgage's yearly schedule and counts in the estate's debts (never against probate, which covers real property only). Replacements stay cash, spread as a yearly cost (A10). (Superseded on screen by D8–D10: vehicles are no longer offered; the engine keeps this rule for older files and the assets reference plan, BD-1.) | Author, 2026-12-02 |
| A15 | (Markers replaced by UX19) (Changed by EV, Stage EV: sales are not marked by the chart code today; Stage EV marks every event year, sales included, G-EV10.) **Sales are markers on the income chart,** not a stacked band: a sale year's proceeds stretched the axis until the other sources, rent included, were hairlines. Each sale year gets a labelled marker; the year readout and the Withdrawals breakdown still show the amount. | Author, 2026-12-02 |
| A16 | **The chosen year's drawdown, one bar per account type,** under the income chart on Results and Withdrawals (author, 2026-12-02, replacing a single bar of the year's sources the same day): each bar is the balance on January 1 with its top hatched for what was drawn that year, and a line where the balance ended after growth and deposits; one scale for every year. The bars follow the year slider, and Play and Pause step through the years (no Play or animation under the system's reduced-motion setting). CPP, OAS and a DB pension have no balance, so they have no bar. | Author, 2026-12-02 |
| A17 | **An audit workbook on Results:** "Download the audit workbook (.xlsx)" builds a spreadsheet in the browser (nothing is sent): Read me (the results, the sheets, the year's steps), Assumptions, Year by year (future dollars: money in, where it went, not covered, with a check that is 0 every year and the spending need worked out again by formula), Today dollars (the same ÷ the inflation factor: the Income by source chart and its table, line for line), Accounts (each account's roll-forward worked out again), Account bars (`SUMIFS` from Accounts), Tax, Assets (value and mortgage identities), Estate, Inputs and Rules (every rule with its source). Tax, benefits, RRIF and LIF limits and the withdrawal solve are given as the engine's amounts, not formulas. Written by a small in-repo writer (`src/ui/export/xlsx.ts`, a stored zip), so no library is added. Named like the plan file, `retirement-plan-audit-<names>-<date>-<time>.xlsx` (author, 2026-12-04). **Start here** (author, 2026-12-23) is the first sheet, for an advisor or anyone else checking the plan: what was entered in brief, how it came out, up to three years to compare with another tool (everyone retired, first full year of CPP and OAS, first year alone), why another tool may not match (titles and texts from "How this works", HW9) and which sheet answers what. Read me follows as the technical page; its results moved to Start here. **Inputs** (author, 2026-12-23) lists what was entered by tab, under the names the screens use, with units; ids, unused amounts, zero categories and empty accounts are left out, and the last column keeps each row's place in the plan file. | Author, 2026-12-02 |
| A18 | (Changed by Stage EV: event rows and two lines outside the totals; Future plans (EV), Screens.) **Where the money went, on the chart and in the table** (author, 2026-12-02: the green "saved" band was showing asset costs and contributions as money not needed). Over the stacked sources, from $0: the spending need, then asset costs, mortgage payments and purchases, contributions from pay and tax, up to the dashed line, which is everything the year has to pay ("Everything to pay, after tax"), then what was saved above it, each capped at the stack; a red dashed band between the stack and the line is what was not covered, and the first year not covered is marked "short" in red on the x axis, ahead of any marker it would overlap (amended 2026-12-11: the line was the spending need alone, so a year whose income covered spending but not its costs and tax looked covered). The breakdown lists money in, where it went and not covered, with two bars in the chart's colours and the line "in + not covered = out". Results shows the same chart, account bars and breakdown as Withdrawals (one `IncomeView`). The account bars get a y axis with round gridlines. | Author, 2026-12-02 |
| A19 | **A vehicle cannot gain value:** its rate is kept as a negative yearly change (A10), so a positive stored rate (a plan saved before "Loses each year", or a negative number typed there) is refused with "Enter how much it loses each year as a positive percent" instead of compounding upward. (Superseded on screen by D8–D10: vehicles are no longer offered; the engine keeps this rule for older files and the assets reference plan, BD-1.) | Author, 2026-12-02 |
| A20 | **A LIRA or LIF left to the spouse is no longer locked in** (author, 2026-12-02, after the pressure tests found the engine stopped when a LIF passed to a survivor under 41, the LIF table's first age): it passes as an RRSP or RRIF (Reg. 909, Schedule 3 s. 11 and Schedule 1.1 s. 14), so no LIF maximum applies to the survivor at any age. A rule without a number, so no config key. Both reference plans give the same rows. | Author, 2026-12-02 |
| A21 | **A sale for less than its mortgage is not negative sales** (author, 2026-12-02, from the pressure tests): the sale's proceeds after the payoff count in Sales only down to $0; the rest of the payoff counts in "asset costs and mortgage payments", so the chart and the breakdown never show a negative source and the year still balances. Each asset's own proceeds (Assets sheet) keep the true, negative figure. | Author, 2026-12-02 |
| A22 | **Sharing the mix of an account with no mix of its own** (author, 2026-12-02, from the pressure tests): such an account uses the plan's mix, so turning on "Use this mix for every account" on it clears the other accounts' own mixes and every account uses the plan's mix. | Author, 2026-12-02 |
| A23 | **Non-registered dividends and interest show as reinvested** (author, 2026-12-02: a working year showed money "from non-registered" while both spouses worked). The engine still pays the yield out as cash (O30), so balances, tax and every result are unchanged; on the chart, the year breakdown and the audit workbook's Year by year and Today dollars sheets, the part the year puts back into non-registered (up to its deposits) is neither money in nor saved. Only yield spent that year shows as money from non-registered. | Author, 2026-12-02 |
| A24 | **The site names its version** (author, 2026-12-02): `tools/appVersion.ts` reads `git describe` at build time, so the version is the nearest stage tag, the commits since it and the commit, for example "stage-5+22 (4152e85)" ("+ edits" when built with uncommitted changes; package.json's version without git). It is shown in small grey type under the footer's disclaimer and written, as before, into plan exports, the audit workbook and engine error details, so any file or screenshot can be traced to its code. The deploy checks out the full history so the tags are there. | Author, 2026-12-02 |
| A25 | **The latest birth year follows the plan** (author, 2026-12-02, replacing a fixed 2000 with no recorded reason): a spouse can be born up to the plan's start year minus 20 (`MIN_PLAN_AGE`, `latestBirthYear` in `planSchema.ts`), the first age of FP Canada's life-expectancy tables (`planning.life_expectancy.*`) that set the default target; a test keeps the two the same. The earliest stays 1930. | Author, 2026-12-02 |
| A26 | (Changed by EV6, Stage EV: premiums count as a cost of working years.) **The working years stay within their income** (author, 2026-12-03, after a plan saved $20k a year by drawing $18k of it back out): while both spouses work, the plan's first year must not spend and save more than it takes in. Income is both spouses' pay after income tax, CPP and EI, plus rent and any CPP, OAS or workplace pension already paid; out go living costs while working, asset costs (costs, other expenses, mortgage and loan payments, vehicle replacement; purchases are left out, since savings or a new mortgage may pay for them) and every contribution, DC pensions included. `workingBudget` in `src/engine/budget.ts` works it out with the engine's own first-year steps (`firstYearBudget` in the engine's index); readiness refuses the plan, within $1, with one message on "Living costs while working", listed on Results, giving the totals and how much to lower them by. The first year is checked because pay, living costs and contributions are in today's dollars and fixed mortgage payments fall in real terms, so later working years are no tighter unless a cost starts later. Once either spouse retires, savings may fill a gap. | Author, 2026-12-03 |
| A27 | **A DC pension's employer contribution is its own input** (author, 2026-12-03): a DC pension takes the owner's yearly contribution, paid from pay, and the employer's (`employerContributionToday`, empty means none), which goes into the pension but costs the household nothing, so it is outside the working-years budget (A26), the solve's target and "Contributions from pay". Both stop when the owner retires; once the pension is a LIF the employer's stops too (the owner's still goes to non-registered, as before). `accounts[id].contributionsNom` holds both, so the account roll-forward and the reference files are unchanged; the row's `employerContributionsNom` is the employers' part. Employer contributions are not taxable to the employee, so the engine taxes nothing on them; the deduction for the owner's own contribution is not modelled, as for the RRSP. | Author, 2026-12-03 |
| A28 | (Changed by PU, Stage PU.) (Changed by EV6, Stage EV: event costs draw savings and the HELOC in working years too; living costs, premiums and purchases keep this rule.) **No savings for living costs while working** (author, 2026-12-03): while every living spouse still works (the years before the first retirement), the engine draws savings only for a purchase's cash. Living costs, asset costs and contributions come from that year's income; what it can't cover is not covered (`shortfallNom`, in red), and a purchase the draws and HELOC room can't pay is left out (PU1). Required RRIF and LIF minimums are still taken. The first reference plan, whose 2026 drew savings while both worked, was rebuilt from this design with the author's approval, as for A7. | Author, 2026-12-03 |
| A29 | **Every return is growth that stays in the account** (author, 2026-12-03, after a working year showed money "from non-registered": the tax on its dividends was more than pay had left): in every account, registered, TFSA and non-registered, whatever the mix, no class pays dividends or interest. `classReturns` gives yield 0 and price = total, so the whole return after fees is applied as the year's growth (step 7), on what remains after the draws. A non-registered gain is taxed only when it is sold: in a draw, a rebalance or the final return. With no yield there is nothing to withhold, so `market.<class>.yield` and `market.foreign_withholding_rate` stay in the config, unchanged, but no longer affect any result and leave the Settings screen. The yield code (cash yield, sheltered yield, withholding, A23's display and `config:check`'s yield warning) was removed after the `stage-assets` tag; the row fields `cashYieldNom`, `reinvestedYieldNom` and `withholdingNom` stay, always 0, so the reference files keep their columns. This supersedes O30's cash yields, the foreign withholding decision and A23's effect. Placement presets now differ only through when non-registered gains are realized. Both reference plans paid yields and were rebuilt from this design with the author's approval. | Author, 2026-12-03 |
| A30 | **Selling and buying costs on owned assets** (author, 2026-12-03, closing part of BA-4): each asset except a vehicle takes two optional shares of the price the user enters, `sellingCostPct` (real estate commission, legal fees and other selling costs) and `buyingCostPct` (land transfer tax, legal fees and other closing costs), each 0 to `MAX_TRANSACTION_COST` (20%); empty means none. They are the user's own estimates, not rule values, so there is no config key and no land transfer tax table. The selling cost applies to a sale in a year, a sale at the first death and a downsize's sale: it comes off the proceeds (`saleProceedsNom`) and off the proceeds of disposition, so it lowers the capital gain (the home's gain stays 0). The buying cost applies to a later purchase and a downsize's new home: it is paid with the purchase (`purchaseCashNom` = price + buying cost − new mortgage) and added to the asset's original cost; the asset's value and `purchaseNom` stay the price. No row field is added, so the reference files are unchanged; on the Assets sheet the selling cost is the sale less the payoff less the proceeds. The deemed sale at the second death has no selling cost. On the Assets tab, "Buying costs" sits next to a later purchase's price and in the downsize fields, "Selling costs" next to the sale year, under "Sell at the first death" and in the downsize fields. | Author, 2026-12-03 |
| A31 | **Four stages before stage 7** (author, 2026-12-03, from the remaining-work list): S, one-person households (A13); D, borrowing (BA-6); C, long-term care costs; R, random lifespans and returns ([Alternative C](#alternative-c-random-returns-and-stress-paths)), in that order. Each adds plan fields, so all four come before stage 7 freezes the saved-plan fixture (`tests/fixtures/saved-plans/v1.json`). Each starts by amending the brief and this design. | Author, 2026-12-03 |
| A12 | **Probate follows the Act:** the probate base is no longer reduced by the final-return tax, which the Estate Administration Tax Act does not deduct (found while reading the Act for BA-7). This changes the protected reference plan's estate rows, rebuilt in push 2. | Author, 2026-11-30 |

#### Decisions for the one-person stage (S, from 2026-12-03)

Recorded as they are made; the rest of this design and the brief are amended once the list is complete.

| # | Decision | Source |
|---|---|---|
| S1 | **Who a one-person plan is for:** a person who never married, is divorced or is widowed. A widowed person enters any CPP survivor benefit and workplace pension survivor share already being paid as fixed yearly amounts; the plan does not work them out from the late spouse's record. | Author, 2026-12-03 |
| S2 | **Switching between one person and a couple** is a choice on the Household tab. Switching to one person is refused while spouse 2 owns anything (an account, a pension, or a share of an asset); the tab lists each with a link to it, so the user deletes it or changes its owner. Nothing is hidden or moved automatically, so the results always match the screen. | Author, 2026-12-03; the switch's place replaced by UX9, Stage UX |
| S3 | **Survivor pensions already being paid** change over time: the CPP survivor benefit rises with inflation each year, as CPP does; a workplace pension survivor share takes an indexing percent, as a workplace pension does. Once the person's own CPP starts, the two CPP amounts together are capped at `federal.cpp.survivor.max_combined`, the cap applied at a first death today. | Author, 2026-12-03 |
| S4 | **Checking one-person results:** a third protected reference plan, `tests/fixtures/reference-plan-single/`, a made-up widowed person with a survivor pension, a home, a rental and a death age, whose rows the author reviews before the `stage-s` tag; and a property test that a one-person plan gives the same years as the survivor's years of a couple plan whose spouse 2 has died and left everything to them. | Author, 2026-12-03 |

#### Decisions for the borrowing stage (D, from 2026-12-04)

Recorded as they are made; the rest of this design and the brief are amended once the list is complete.

| # | Decision | Source |
|---|---|---|
| D1 | (Changed by EV6, Stage EV: event costs draw HELOC room in every year, even with no living shortfall; the living gap still draws first; no draw is planned and no other loan is created.) **Borrowing against property is an automatic fallback.** The user sets up a HELOC or a reverse mortgage on a property, with its limit and rate; the engine borrows from it only in a year when savings can't cover the spending need, after every account, as it already turns a purchase shortfall into a debt (A9). The user never enters a draw. Mortgage renewals and loans for later vehicles are planned by the user. | Author, 2026-12-04 |
| D2 | **A HELOC's or reverse mortgage's limit is a share of the property's value** that year, entered by the user (lenders set it; no rule value applies). The limit follows the property's growth, never exceeds its value, and is $0 once the property is sold. | Author, 2026-12-04 |
| D3 | (Changed by EV7, Stage EV: a repayment reduces the HELOC's spending and event parts in proportion.) **Interest and repayment follow the lender's terms.** A HELOC's interest is a cost, paid each month (D19) from savings or, with none, borrowed again on the HELOC; money left over pays the HELOC down before anything is saved. A reverse mortgage takes no payments: its interest is added to the balance, repaid only when the property is sold or at the death that ends the plan. | Author, 2026-12-04 |
| D4 | **One loan per property, HELOCs drawn first.** A property carries either a HELOC or a reverse mortgage, not both (a reverse mortgage must be the first charge on the home). When a year needs borrowing, HELOCs are drawn first, since money left over repays them, then reverse mortgages, whose balance only grows; loans of the same kind are drawn in the order they are listed. | Author, 2026-12-04 |
| D5 | **A reverse mortgage is available from an age the user enters** for the youngest owner (lenders set the minimum; no rule value applies). Before that year it can't be drawn, so a year that falls short shows a shortfall. A HELOC is available from the plan start. | Author, 2026-12-04 |
| D6 | **A mortgage renewal is a year and a new rate,** and a mortgage can have several. At each renewal the payment is worked out again so the mortgage ends when it would have: the engine finds the time left from the balance, rate and payment just before the renewal. | Author, 2026-12-04 |
| D7 | **No refinancing.** A HELOC already lends against a property whenever money runs short (D1), and the plan has no one-off expense that planned cash would pay for. A cash-out refinance and a purchase mortgage larger than the price stay out of scope. | Author, 2026-12-04 |
| D8 | (Stage EV, EV3: a repeating extra cost can stand in for replacing a car; vehicles stay out.) **Vehicles are no longer an asset kind.** For retirement planning a vehicle adds work without changing the results much; its costs belong in the Spending categories, as a lease payment in "Auto payment" plus auto gas, which rise with inflation like other spending. This replaces A10 and A14 and drops loans for later vehicles from stage D: the stage deals with real estate. | Author, 2026-12-04 |
| D9 | **Vehicles are hidden, not removed.** The Assets tab no longer offers a vehicle, and the screens, warnings and docs stop mentioning one. The engine keeps its vehicle code untouched, so the protected assets reference plan, which has a vehicle, still runs and passes, and an older plan file with a vehicle still loads and runs. | Author, 2026-12-04 |
| D10 | **"Other asset" is hidden the same way.** The Assets tab offers only real estate: a home, a cottage or second home, and a rental. The engine keeps the "other" kind, so the protected assets reference plan and older plan files still run. | Author, 2026-12-04 |
| D11 | (Changed by Stage EV: it also fires when the HELOC lends for an event cost.) **Spending paid for by borrowing counts as covered, with a warning.** The spending goal is met; a new plan warning says the plan borrows against property, from which year, and what is owed at the end, which the after-tax legacy already takes off. The year breakdown shows the borrowing as money in. | Author, 2026-12-04 |
| D12 | **Checking borrowing results:** a fourth protected reference plan, `tests/fixtures/reference-plan-borrowing/`, a made-up retired couple whose savings run out, with a HELOC on the cottage, a reverse mortgage on the home that opens at an age, and a mortgage renewal. A separate session builds it from the written design without seeing the engine; the author reviews its rows before the `stage-d` tag. Two property tests: in a plan that never falls short, adding a HELOC or reverse mortgage changes nothing; no draw takes what is owed above the limit. | Author, 2026-12-04 |
| D13 | **No tax deduction for the interest** on money borrowed for living costs (a HELOC's spending part and a reverse mortgage); D20 adds a deductible part for money borrowed to invest. This is a rule without a number: stage D's first step reads it from the Income Tax Act's page and cites it in `config/SOURCES.md`, "Rules without numbers" (as BA-7 did). | Author, 2026-12-04 |
| D14 | **A sale or downsize repays the property's loan** from the proceeds, like its mortgage (A21 applies to what the proceeds can't cover). A downsize's new home starts with no loan; the user sets one up again. | Author, 2026-12-04 |
| D15 | **A first death doesn't trigger repayment.** A joint property's loan carries on with the survivor until a sale or the death that ends the plan. | Author, 2026-12-04 |
| D16 | (Changed by EV7, Stage EV: the HELOC's event part is owed like the rest.) **Probate:** these loans are debts on real property, so they come off the probate base like a mortgage. | Author, 2026-12-04 |
| D17 | **Where it is entered:** each property's editor on the Assets tab has "Borrowing against it": none, a HELOC or a reverse mortgage, with its limit as a share of the value, its rate, and, for a reverse mortgage, the age it opens from. The mortgage section lists renewals, each a year and a new rate. | Author, 2026-12-04 |
| D18 | **A loan can already be owing at the plan start:** a HELOC or reverse mortgage takes its balance from the statement, in nominal dollars like a mortgage held today. A balance above the limit is allowed; the loan then lends nothing more until what is owed falls below the limit. | Author, 2026-12-04 |
| D19 | (Changed by EV7 and EV8, Stage EV: the monthly routine also takes the year's event-cost gap and keeps the event part.) **Interest is charged monthly and moves the year's cash.** Within each year, loans are worked out month by month: the year's gap, or the money left over, is spread evenly over its 12 months, and each month's interest is charged on that month's opening balance (a HELOC at `rate ÷ 12`; a reverse mortgage at its rate compounded twice a year, as `monthlyRate`). A HELOC's interest is paid that month; a reverse mortgage's is added to the balance. So a year's interest includes interest on what was borrowed or repaid earlier that year. | Author, 2026-12-04 |
| D20 | **Money borrowed to invest is deducted** (author, 2026-12-04, amending D13): a HELOC can carry a second amount owed at the plan start, borrowed to buy investments that earn income. Its interest is deducted from the income of whoever owns the investments (ITA s. 20(1)(c), the same section D13 cites), like a rental's loss; the HELOC's spending part stays non-deductible. Only a balance already owed: the plan never borrows to invest. | Author, 2026-12-04 |
| D21 | **The investment part is interest only.** Its interest is paid each month with the rest of the HELOC's (D19); what is owed stays the same and money left over never repays it (only the spending part, D3). A sale repays it from the proceeds (D14); otherwise the estate does, as a debt on real property (D16). | Author, 2026-12-04 |
| D22 | **Who deducts:** the loan names who owns the investments: one spouse, the other or joint (half each); the property's owner by default. After a death, the survivor deducts it all. In a one-person plan it is that person. | Author, 2026-12-04 |
| D23 | **One limit:** what is owed for investments counts against the HELOC's limit (as a readvanceable mortgage or a split HELOC does), so it leaves less room to borrow for spending. | Author, 2026-12-04 |
| D24 | **Checked by worked unit tests,** not a fifth reference plan: the deduction is one amount off a spouse's income, and the tax calculation is already checked by the reference plans. The borrowing reference plan stays untouched (it has no investment part). | Author, 2026-12-04 |

#### Decisions for the long-term care stage (C, from 2026-12-04)

Recorded as they are made; the rest of this design and the brief are amended once the list is complete.

| # | Decision | Source |
|---|---|---|
| C1 | **A care period before each death.** Each spouse can have one: a number of years of care ending with their death year, at a monthly cost in today's dollars. It follows the death age, as every other end-of-life rule does. One fixed path, like the rest of the plan; no odds of needing care. | Author, 2026-12-04 |
| C2 | **Usual spending during care drops to the survivor share.** While one spouse is in care and the other lives at home, the usual spending (the stage's living costs) is × `estate.survivorPct`, since the care cost covers the person in care's room and board. When nobody is left living at home (both in care, a survivor in care, or a one-person plan in care), usual spending stops. Asset costs carry on while an asset is held. | Author, 2026-12-04 |
| C3 | **A home can be sold when care starts:** a new sale choice, like "sell at the first death". The property is sold on January 1 of the first year in which nobody is left living at home (every living spouse is in care), if that year is in the plan. Offered on real estate when a care period is planned. | Author, 2026-12-04 |
| C4 | **The medical expense credit, federal and Ontario.** The care cost paid in a year is a medical expense (full-time care in a nursing home: all regular fees). It is claimed above the lesser of `federal.medical.income_rate` × net income and `federal.medical.threshold` (Ontario: its own two keys), at each lowest bracket rate, as a non-refundable credit. Either spouse may claim the couple's expenses; the engine claims them on the living spouse's return that gives the lower household tax. No disability tax credit: it can't be claimed for a person whose full-time nursing-home fees are claimed. | Author, 2026-12-04 |
| C5 | **The care cost starts at Ontario's basic-room co-payment** (`ontario.ltc.basic_copayment`, monthly) when the user turns care on; the user can change it. A note says private rooms, retirement homes and care at home usually cost more. | Author, 2026-12-04 |
| C6 | (Changed by Stage EV: "Sell when care starts" is set on Future plans; EV2.) **Where it is entered:** a "Care at the end of life" section on the Spending tab, a row per spouse (care on or off, years, monthly cost). Total spending gains "Care" columns after "Later", one for each change in who is in care (amended 2026-12-11). "Sell when care starts" is with the other sale choices on the Assets tab. | Author, 2026-12-04 |
| C7 | **Checked by worked unit tests and one new tax-case file,** `tests/fixtures/tax-cases-care.json`: medical expense credit cases checked in a tax calculator, which the author re-checks before the `stage-c` tag. Property tests: a plan with no care gives the same rows as before; the medical expense credit never raises a return's tax. No fifth reference plan. | Author, 2026-12-04 |

#### Decisions for the random-outcomes stage (R, from 2026-12-05)

**Superseded 2026-12-14 by [What if](#what-if-wi) (WI1 to WI6):** the random runs are removed. Kept as the record of Stage R.

Recorded as they are made; the rest of this design and the brief are amended once the list is complete. Stage R reverses [Alternative C](#alternative-c-random-returns-and-stress-paths) in part: the fixed-return plan stays the main result.

| # | Decision | Source |
|---|---|---|
| R1 | **A range of outcomes beside the plan.** The fixed-return plan stays the main result. After it, the plan runs a few hundred times with random yearly returns and random death ages, and a new section shows the chance that spending is covered to the end and the low, middle and high outcomes (10th, 50th and 90th percentiles) of savings and the legacy. No named stress paths. | Author, 2026-12-05 |
| R2 | **Volatility and correlations are author decisions** in `planning.json`, citing their reference, and validated by the author, like the market yields (O30). | Author, 2026-12-05 |
| R3 | **Survival odds: CPM2014 with the CPM Improvement Scale B,** the Canadian Institute of Actuaries' pensioner table, generational: FP Canada's own basis for its probability-of-survival table, which sets the default death ages (confirmed from the 2026 guidelines, which say so). Sourced from the CIA's tables and fetched once and spot-checked like the life-expectancy tables. | Author, 2026-12-05 |
| R4 | **Random runs ignore the entered death ages.** Each run draws each spouse's death age from the table given their age and sex at the plan start; the main plan keeps the entered ages. Everything tied to a death follows the drawn one (the care period, a sale at the first death or when care starts, the final return). | Author, 2026-12-05 |
| R5 | **500 runs with a fixed seed,** after the main results and the tips, as the Worker's third message; any edit cancels them, like the tips. The same inputs always give the same range. The section shows "Working out the range…" until they finish. | Author, 2026-12-05 |
| R6 | **A run succeeds when spending is covered every year to the end:** usual spending, asset costs and care paid every year until the last death; borrowing against property counts as covered (D11). | Author, 2026-12-05 |
| R7 | **Shown on the Results tab,** in a "Range of outcomes" section: the chance of success, a chart of total savings in today's dollars with 10th to 90th and 25th to 75th percentile bands and the median, the legacy at the 10th, 50th and 90th percentiles, the typical year a shortfall starts in the runs that fall short, and a note on what varies. No warning for now. | Author, 2026-12-05 |
| R8 | **Checked by worked unit tests and property tests:** with no volatility and the entered death ages a random run gives the main plan's rows exactly; the same seed gives the same range; over many draws the returns' compound mean and correlations and the drawn death ages match their tables; the success count and percentiles by hand on a few runs. The author validates the new config entries before the `stage-r` tag. | Author, 2026-12-05 |
| R9 | **The 20-year history (2006–2025)** of FP Canada's 2026 Addendum ("Correlation & Standard Dev." tab, annual data) for both the volatilities and the correlations. | Author, 2026-12-05 |
| R10 | **Centred on the plan's own returns.** Each class's draws compound, over many years, to the return the main plan uses (FP Canada's figure or the user's override, less the fee). FP Canada's note to add back 0.5% on equities for Monte Carlo is not followed, so the range and the main plan stay consistent. | Author, 2026-12-05 |

#### Decisions for stage 7 (from 2026-12-08)

| # | Decision | Source |
|---|---|---|
| P1 | **The sample plan** is the couple of file 44 plus a jointly owned home with a mortgage, so the Assets tab, Total spending and the estate aren't empty. | Author, 2026-12-08 |
| P2 | **The frozen plan files** fill in every optional field: a couple file and a one-person file (survivor income can't share a file with a couple). | Author, 2026-12-08 |
| P3 | **Fee levels stay read-only in Settings** (B5-1): the Custom fee covers other fees, and the Config contract's wording is corrected. | Author, 2026-12-08 |
| P4 | **Autosave details** (mechanical defaults): the saved plan uses the export envelope with `savedAt`; a saved plan that no longer loads is skipped and the app starts empty; persistent storage is asked for at start-up, and a refusal (Chrome declines for most sites not bookmarked or installed) shows a quiet line in the footer, not an alert, while a failed save shows an alert; "keep this version" saves this tab's plan again without rerunning it; loading the sample or importing a file replaces the saved copy, which their dialogs say. | Design, 2026-12-08 |

#### Decisions for the phone stage (PH, from 2026-12-08)

The author approved all nine as drawn in the phone mockup [Phone.html](mockups/Phone.html) on 2026-12-08 (BD10). They apply below 760 pixels wide, where the app's phone styles already start; the desktop layout does not change.

| # | Decision | Source |
|---|---|---|
| PH1 | **A one-line header:** the app's name, the plan's name, the open scenario's name as a button (SC11, added 2026-12-15; the household name gives way first) and a ⋯ menu holding Export, Import, Load sample plan, Settings and the tax-year chip. Export's tooltip becomes a line in the menu. Settings has a "‹ Plan" back link in place of the header. | Author, 2026-12-08; the tax-year chip to be removed by UX7, Stage UX; the phone header changed by PH10 |
| PH2 | **The tabs in one row that scrolls sideways** and stays at the top while the page scrolls; the current tab scrolls into view, and a fade on the right shows more tabs. | Author, 2026-12-08 |
| PH3 | (Bar text replaced by UX17) **A results bar at the bottom of every input tab** (not Results; Withdrawals since RA7): whether spending is covered (or the first short year) and the after-tax legacy, from the plan's run; tapping it opens Results. While a run is in progress it greys and shows the last result. The stress tests are not in the bar. Shown on a desktop too since 2026-12-15 (RA6). | Author, 2026-12-08 |
| PH4 | **Tables become lists:** accounts (grouped under each spouse's name; the balance still typed in the row), assets and spending categories show as two-line rows with no sideways scroll; a row's arrow opens its editor. (Changed by UX25: accounts and assets are cards.) | Author, 2026-12-08 |
| PH5 | **Editors open full screen** with "‹ Back" and Done at the top; groups stack, each heading and note above its fields; Remove sits at the bottom. Edits still save as they are made. Choices of more than three options become radio lists. | Author, 2026-12-08 |
| PH6 | **The withdrawal strategies become a stacked choice list:** one per row, with lifetime tax, what's left and the difference from the first; "To TFSA" and clawback years move into each one's "Learn more". | Author, 2026-12-08 |
| PH7 | **Charts fill the width and are taller** (about 220 pixels); the year readout sits below the chart instead of over it; the colour key folds under "Show key"; the chart picker scrolls sideways. Tables ("View as table", Settings) keep their first column fixed while the rest scrolls. Long notes (the CPP estimate paragraph, what happens at the first death) fold away; (Changed by IF5: a switch between the two spouses.) the second spouse's card folds to a summary line while the first is open. | Author, 2026-12-08 |
| PH8 | **Dialogs become bottom sheets** with full-width buttons: the disclaimer, import, replacing with the sample, and the other-tab notice. The failed-save alert gains an Export link. | Author, 2026-12-08; the disclaimer dialog replaced by UX4, Stage UX |
| PH9 | **Touch sizes:** buttons and fields at least 40 pixels tall; inputs use 15-pixel text or larger so the phone does not zoom in; number fields bring up the number keypad. | Author, 2026-12-08 |
| PH10 | **The phone header names the plan and the scenario** (mockup `mockups/ux/phone-header.html`, option 2). The app's logo and the household's names are on the first line with the ⋯ menu; the app's name shows only when no names are entered. Under it a bar labelled "Scenario" shows the open scenario's whole name, wrapping rather than cut off, and opens the scenario list; with no scenario yet it reads "Name this scenario". In the list a tap opens a scenario, each row shows its after-tax legacy when its last run is current, and Rename, Clone and Delete sit behind the row's ⋯. The "Same in every scenario" key moves from the header to the top of a tab that has shared fields, as "Purple boxes are the same in every scenario". The desktop header does not change. | Author, 2026-12-23 |
| PH11 | **Pop-ups stay above the phone's keyboard:** dialogs, bottom sheets and full-screen editors fit in the part of the screen the keyboard leaves visible, and the field being typed in stays in view. | Author, 2026-12-23 |

#### Decisions for the GIS stage (GS, from 2026-12-13)

| # | Decision | Source |
|---|---|---|
| GS1 | **GIS is modelled** for a single person, a spouse whose partner also gets OAS, and a spouse whose partner gets no OAS that year (under 65 or deferring). The Allowance (a spouse aged 60 to 64) and the Allowance for the Survivor stay out. | Author, 2026-12-13, after a Gemini forecast for a low-income single person counted GIS and the planner did not |
| GS2 | **Ontario GAINS is added** on top of GIS, for anyone who gets GIS. | Author, 2026-12-13 |
| GS3 | **Config holds only published values:** each case's GIS maximum and the income at which its top-up runs out, as canada.ca prints them, and the Act's fixed figures (reduction rates and exemptions). The engine works out the top-up from them ([GIS and GAINS](#gis-and-gains-stage-g)). | Author, 2026-12-13 |
| GS4 | **GIS and GAINS use last year's income** (OAS Act s.10, "base calendar year"). The plan's first year has no earlier year, so it uses that year's income other than account withdrawals and realised gains. | Author, 2026-12-13 |
| GS5 | **A warning when deferring OAS gives up GIS** (`gis_lost_to_oas_deferral`, [Warnings](#warnings-o14)). | Author, 2026-12-13 |

#### Decisions for the Results sliders and plain messages (RA, from 2026-12-14)

| # | Decision | Source |
|---|---|---|
| RA1 | **"Try a change" on Results:** a card under the goals with sliders for the retirement age, the spending and the legacy goal, so a plan that falls short, or leaves a large legacy, can be adjusted in one place. **Each slider changes the plan itself,** the same inputs as Household, Spending and Estate, so every tab shows the new values; there is no separate what-if copy. The card stays clear while the plan updates, so a drag never fades. | Author, 2026-12-14 |
| RA2 | (Range and label changed by UX21) **Retire sooner or later: one slider per person who still works** at the plan start, showing the age they retire at and its year. It runs from the age after their age at the start (at least 40) to 80 or one year before their life expectancy target. Someone retired at the start has no slider. | Author, 2026-12-14 |
| RA3 | (Range and label changed by UX21) **Spend more or less: the retirement living costs a month,** in today's dollars (the active years). Moving it multiplies every category, group amount and later-years amount, or the one total, by the same factor, rounded to the dollar, scaling from the amounts as they were when the drag began. The slower and later years keep their percentages. Living costs while working, care and asset costs stay. With no spending entered the slider is off. | Author, 2026-12-14 |
| RA4 | (Range and label changed by UX21) **Increase or shrink the legacy goal:** sets the Legacy goal on Estate, with the plan's projected after-tax legacy beside it. It changes only the goal check and warnings. The spending and legacy sliders reach twice their value when last let go, and the legacy slider also 25% past the projected legacy, so a slider's range never moves during a drag. | Author, 2026-12-14 |
| RA5 | **Plain red messages:** under a field, a problem reads in a few words in the field's own units ("Use an age of 70 or less", "Use 5% or less", "Use 0 or more", "Use a whole number", "Not entered yet"), without the field's name, which the label already shows. The Results list of what is missing keeps "Name: problem". Settings drops the rule's key and gives a rate's range in percent ("Use 0% to 100%"). | Author, 2026-12-14 |
| RA6 | **The results bar on a desktop too.** PH3's bar (whether spending is covered or the first short year, and the after-tax legacy; clicking it opens Results) sits at the bottom of the same input tabs on every screen size, its contents lined up with the page's content column on a wide screen. | Author, 2026-12-15 |
| RA7 | **The results bar on Withdrawals too,** under its chart and breakdown, so every tab but Results has it. **The disclaimer leaves the footer;** it stays in the first-run dialog and every export. | Author, 2026-12-15; the first-run dialog replaced by UX4, Stage UX |
| RA8 | **The summary line under the goals is removed:** lifetime tax, OAS clawback years and what the last change did no longer show on Results. Both lifetime tax and clawback years stay on the Withdrawals strategy cards; the store still works out the change summary. | Author, 2026-12-15 |
| RA9 | (Its place on the page changed by UX21) **The sliders apply on "Update".** Moving a slider changes nothing in the plan and starts no calculation; the slider shows its new value with "was …" beside it. "Update" applies every moved slider at once (one recalculation), and "Cancel" puts them back; both are off while nothing has moved. A slider's range follows the plan's value, so it only moves after an update. Supersedes RA1's "each slider changes the plan" as you drag. | Author, 2026-12-15 |
| RA10 | **The Estate chart can show the estate's own dollars.** A choice above the chart switches between today's dollars (the default) and the dollars of the second death year: each step, the legacy goal line, the note's deemed amounts and the table switch together. The engine gives the factor it used (`estate.toFuture`, the AR2-R1 year-end factor), so the future amounts are exactly the nominal ones. It shows what is really owed then: a debt does not grow with inflation, so a HELOC that is never repaid looks smaller in today's dollars. Considered and rejected: today's dollars only, where a user read the $400,000 investment HELOC, shown as about $164,000, as partly repaid. | Author, 2026-12-14 |
| RA11 | **Goal 2 has the same dollars choice as the Estate chart, and they share it.** Choosing today's dollars or the second death year's on either one switches both, so the legacy on the goal card always matches the Estate chart's last bar. In the future view the goal, the projected legacy and the difference are all in that year's dollars, so met or missed doesn't change. The choice isn't saved with the plan; Results opens in today's dollars. | Author, 2026-12-14 |
| RA12 | **The Estate chart fits a phone.** Amounts of a million or more read "$3.42M" on its bars and axis; a deduction of $0 is left off the chart (its table keeps every step); the goal line is labelled "Goal". On a phone every bar has its own short name under it (Savings, Property, Mortgage, HELOC, Debt, Tax, Probate, Legacy), slanted when there are more than five. | Author, 2026-12-15: on an iPhone the bar labels ran into each other and the goal label was cut off; the names under the chart skipped bars, so they did not line up with them. |
| RA13 | **The dollar sliders in Try a change move in steps of $100,** spending and legacy goal alike (they were $50 and $10,000). When spending is entered by category, the largest amount takes what rounding each one left over, so the plan's total is the one the slider showed. | Author, 2026-12-23 |
| RA14 | **The message above the goals names why the first short year is short** (`src/ui/results/shortYear.ts`): savings run out; the savings that can be used run out while other accounts still hold money; income does not cover living costs while everyone works (A28); a future plan's cost is left out (EV6); or a HELOC lends interest on future plans (EV8). Before this it said "Money runs out" for all of them. | Author, 2026-12-23, after the "How this works" review ([section 3](../reviews/2026-12-23/how_this_works_brainstorm_review.md)) |

#### Decisions for What if (WI, from 2026-12-14)

These replace the random outcomes of Stage R (R1 to R10), which are removed.

| # | Decision | Source |
|---|---|---|
| WI1 | **Five named scenarios replace the 500 random runs.** The random-run code and its tests are removed. The plan runs once as entered and once per scenario, after the main results and the tips, as the Worker's third message; any edit cancels them. The five config entries only the random runs used (`planning.random.volatility`, `planning.random.correlation`, `planning.mortality.cpm2014.male` and `.female`, `planning.mortality.cpm_b`) stay in config, unused, until the author decides to remove them. | Author, 2026-12-14 |
| WI2 | (Changed by EV20, 2026-12-23: the longer life adds the years to the last survivor only; a first death stays as entered.) **The five scenarios,** in this order: returns 1% lower (every asset class, every year); a 20% market fall at retirement; inflation at 3.5%; both people living 5 years longer than their life expectancy targets (the target may go past 105); retirement spending 15% higher (the spending slider's rule, RA3: every retirement amount times 1.15; costs while working, care and asset costs stay). Everything else stays as entered. | Author, 2026-12-14 |
| WI3 | **The 20% fall:** every investment in every account, bonds and cash included, returns −20% (after fees) in the year the first person retires, or in the first year if everyone has retired at the start; every other year earns the usual returns. The home, other property and pensions don't fall. | Author, 2026-12-14 |
| WI4 | **Inflation at 3.5% for the whole plan,** as a `market.inflation` rule override: spending in today's dollars, benefits, tax brackets and indexed pensions rise at 3.5%, and today's dollars for that run are worked out at 3.5%. Returns stay as entered, so they are lower after inflation. | Author, 2026-12-14 |
| WI5 | **Shown as a table and a chart** in a "What if" section on Results, where the range of outcomes was: one row for the plan and one per scenario, with whether spending is covered every year (or the first short year), the total shortfall, the after-tax legacy and its difference from the plan; under it, total savings by year in today's dollars, one line per run, with "View as table". A note says what each scenario changes. | Author, 2026-12-14 |
| WI6 | **Checked by unit tests:** the plan's row matches the main result; the inflation and spending runs match the plan run with that override or those amounts; the longevity run ends 5 years later; the fall lands in the first retirement year. | Author, 2026-12-14 |
| WI7 | **A third goal, "Pass every what-if":** met when all five scenarios pass. A scenario passes when spending is covered every year and its after-tax legacy meets the legacy goal (with no goal set, only spending counts); the legacy slider (RA4) lowers the goal. The card shows "N of 5 pass", a line per scenario with a tick or a cross and why it fails ("short from 2041", "legacy $50k below goal"), and "See the what-ifs". Until the runs arrive it shows "Working out the what-ifs…" with no badge. | Author, 2026-12-15 |
| WI8 | **The detail is the "What if" tab of the Charts card,** after Estate, replacing the separate What if section: the table (with each scenario's tick or cross), total savings by year as a chart or, with "View as table", a table, and what each scenario changes. "See the what-ifs" opens that tab. Supersedes WI5's placement. | Author, 2026-12-15 |
| WI9 | **The stress test's sizes are editable in Settings,** in a "Stress test" section: `planning.stress.lower_return` (0.01), `.market_fall` (0.20), `.inflation` (0.035), `.extra_years` (5) and `.spending_increase` (0.15), author decisions validated like other planning values. A change is a rule override, saved with the plan, and the scenario names and notes follow it ("Returns 2% lower"). | Author, 2026-12-15 |
| WI10 | **Goal 3 reads "Pass the stress test".** Under the title, "N of 5." then "This plan was able to cover your retirement spending and legacy goal under stress." when all pass, or "This plan failed the stress test." when any fails; the per-scenario lines stay; the link reads "Details"; the sentence "Your plan run again with one thing changed at a time." is removed. Changed by the author on 2026-12-15 (Stage 7 review) to conditional wording, kept short, under "N of 3.": "Under these assumptions, spending and the legacy goal hold in every test." when all pass, or "Under these assumptions, N fall short." when any fails (N the number that fail). | Author, 2026-12-15 |
| WI11 | (Changed by EV12, Stage EV: a couple with a single-life policy on either spouse or a joint first-death policy gets a fourth test, Early death; Goal 3 counts the tests run.) **Three combined stress tests replace the five single what-ifs.** The stresses are paired as the author chose, each pair run once: **Stagflation** (returns 1% lower and inflation 3.5%), **Bad timing** (a 20% fall at retirement and 5 years longer) and **Lifestyle creep** (spending 15% higher and 5 years longer). Each test's tab shows a question as screen text (quoted under Results tab, Stress tests). The sizes are still WI9's five Settings values; WI3, WI4 and RA3 still say how each stress works. Goal 3 is met when all three pass (WI7's rule), and reads "N of 3."; each line names the test and what it combines, and "Details" opens the first failing test, else Stagflation. Each test is its own tab of the Charts card after Estate (Stagflation, Bad timing, Lifestyle creep), replacing the What if tab: a line saying what it combines, what it checks and whether it passes; a table with the plan and the test; total savings by year for the two, as a chart or a table; and what the test changes. Supersedes WI2's five runs, WI6's per-scenario checks and WI8's single tab. | Author, 2026-12-15 |

#### Decisions for saved scenarios (SC, from 2026-12-15)

The brainstorm and its review are in the [brief](../../concepts_brief.md) ("Saved scenarios") and [docs/reviews/2026-12-15/](../reviews/2026-12-15/scenarios-brainstorm.md). Built 2026-12-16.

| # | Decision | Source |
|---|---|---|
| SC1 | **A plan holds 1 to 3 named scenarios of one household,** so a user can compare life choices (selling an asset or keeping it, retiring earlier) side by side instead of exporting, importing and writing results on paper. | Author, 2026-12-15 |
| SC2 | **Each scenario is a full copy of the plan's inputs,** apart from the shared fields (SC3). A shared base with per-scenario overrides was rejected: too hard to manage when the base and a scenario disagree. | Author, 2026-12-15 |
| SC3 | **Shared by every scenario.** The rule: facts about the people that no life choice changes, plus the household's size, the start year and Settings. Today that is: each spouse's name, sex at birth, birth year, birth month and years in Canada (`arrivedInCanadaYear`, or `yearsInCanadaAt65` where a plan holds that form instead; added by the author, 2026-12-15, review N11: a fixed fact that drives OAS and GIS); whether the plan is for one person or a couple; `planStartYear`; and `ruleOverrides` (Settings, including the stress-test sizes, so Goal 3 runs the same tests everywhere). An edit to any of them is written to every scenario. With 2 or more scenarios each shared field shows a fixed line, "Same in every scenario", and Settings "Settings apply to every scenario.", so the user knows before editing (author, 2026-12-15; replaces a notice shown after the edit). A birth-year change keeps each scenario's retirement **age** through the AR-H1 rule, applied to every scenario. | Author, 2026-12-15; the visible "Same in every scenario" text replaced by UX8, Stage UX |
| SC4 | **First release: create, open, rename, delete and compare.** There is no "Copy to other scenarios" button: a fact that changes later (a new RRSP balance) is typed into each scenario, at most 3 times. The button (a list of the tab's differences with recent edits ticked) is a [Future Improvement](#future-improvements). | Author, 2026-12-15 |
| SC5 | **The name "scenario" is used on screen and in the code for saved scenarios only.** The stress-test runs are renamed "stress test" instead, by one rule: every `Scenario*` or `scenario*` identifier, file name and message type in the stress-test code becomes `StressTest*` or `stressTest*` (for example `runScenarios` → `runStressTests`, `ScenarioOutcome` → `StressTestOutcome`, `PlanState.scenarios` → `stressTests`, `src/engine/scenarios/` → `src/engine/stressTests/`, the Worker's third message `'stressTests'`). On screen, the stress-test table's "Scenario" column header becomes "Stress test" and its label "What if: each scenario's outcome" becomes "Each stress test's outcome"; a test checks the stress-test components never show the word "scenario". | Author, 2026-12-15 |
| SC6 | **Account, asset and pension ids are never reused while any scenario holds them.** A new account or owned asset takes the number one above the highest of its prefix in **any** scenario of the plan; DB pensions gain an `id` (`db-<owner>-<n>`, numbered the same way), and the store's DB-pension actions address them by id, not position. A new scenario keeps the ids of the one it copies. Items are matched across scenarios by id. | Review, 2026-12-15 (prerequisite); confirmed by the author, 2026-12-15 |
| SC7 | (Changed by EV19, Stage EV: version 3 under `rp.plan.v3`; then by HC8, Stage HC: version 4 under `rp.plan.v4`.) **One file holds every scenario,** in a new format, version 2, saved under a new storage key, `rp.plan.v2`. Export saves the whole plan; Import replaces every scenario after a warning. A version 1 file or save opens as one scenario, "Scenario 1", with identical results; `rp.plan.v1` is read once and never written or removed. An app from before scenarios refuses a version 2 file, so it can never open one scenario and drop the others. | Author, 2026-12-15 |
| SC8 | (Changed by Stage EV: a couple with a single-life policy on either spouse or a joint first-death policy has 4 stress tests; EV12.) **Results compares the open scenario with the others** in a "Compare scenarios" section, shown when there are 2 or more: one column per scenario, the open one first; rows for spending covered (or the first short year), the after-tax legacy against the goal, stress tests passed (x of 3) and lifetime tax, pay included (SC14), in today's dollars (the same for every scenario, because the start year and inflation are shared). Under it, the inputs that differ, grouped by tab and folded on a phone. A scenario still calculating reads "Working out…"; one that isn't ready reads "Incomplete" and names what is missing. | Author, 2026-12-15 |
| SC9 | **The other scenarios run on their own Worker,** one at a time, so typing in the open scenario never cancels them (a plan load, opening or deleting the scenario being run, or a shared edit that makes it stale stops that run; section 4): each runs the same full first message as the open scenario and its stress tests, with no tips, so every scenario has one result shape and switching to it is instant. Results are kept per scenario and rerun only when that scenario's inputs change (a shared field included), never because it stopped being the open one. The columns promise an order, not a time (formerly SC13). | Review, 2026-12-15; confirmed by the author, 2026-12-15 |
| SC10 | **Switching scenarios** saves the open one, opens the other with its own results, and drops any slider moves not yet applied (RA9) and the "what the last change did" summary. The Results sliders always change only the open scenario. | Design, 2026-12-15; confirmed by the author, 2026-12-15 |
| SC11 | **The open scenario's name always shows** in the header, on every tab and on a phone, even when it is the only one ("Alex and Sam · Scenario 1"), and opens Manage scenarios, where any scenario can be renamed. With one scenario, Results has no Compare scenarios section and shared fields show no "Same in every scenario" notice. | Author, 2026-12-15; replaced by SC17; the shared-field text replaced by UX8, Stage UX |
| SC12 | **The comparison has no year-by-year chart,** and the other scenarios get no tips; each scenario's charts and tips are seen by opening it. | Author, 2026-12-15 |
| SC13 | **Folded into SC9 and G-SC5** (2026-12-16, Stage 8 review): the order-not-time promise is stated there. | Author, 2026-12-15 |
| SC14 | **The comparison's tax row includes tax on pay:** "Lifetime tax, pay included", the plan's lifetime tax plus the income tax on each working spouse's pay, so a scenario that retires later doesn't look cheaper on tax because its pay tax is left out. The engine adds `payTaxNom` and `payTaxToday` to the plan summary only, summed the way lifetime tax is; the year's pay tax is passed from the year solver to `runPath` beside the row, not added to `YearRow`, so the reference CSV columns can't change. "Tax on pay" is the federal and Ontario income tax on the pay alone (A8; `workingTax(...).payTax` in `src/engine/tax/payroll.ts` works it out as `incomeTax` on the gross pay), not CPP or EI contributions; lifetime tax itself, and every other screen, are unchanged. | Author, 2026-12-15 (review M7) |
| SC15 | **Safari export reminder** (phones supported, 2026-12-15): on Safari, when the plan has changed since its last export and that export is more than 7 days old (`meta.lastExportedAt` in the saved plan; never exported counts as old), the save notice under the header reads "Safari may delete this plan if the site isn't visited for 7 days. Export a copy." It goes when the user exports. | Author, 2026-12-15 (review design-2-4) |
| SC16 | (Changed by EV12, Stage EV: the stress-test count is 3 or 4.) **The legacy goal stays per scenario** (`estate.legacyGoalToday` is not shared): each scenario can aim for a different legacy. In Compare scenarios each column's legacy row names its own goal ("$2.31M · goal $250k"), and when the goals differ, a note under the table says the legacy rows and the stress-test counts are judged against each scenario's own goal. | Author, 2026-12-15 (review design-3-1) |
| SC17 | (The two desktop buttons are replaced by the scenario bar, UX17) **A plan starts with no scenario.** A new plan, the sample and a file or save without scenarios have one scenario with an empty name, and the header shows a "Create Scenario" button; it only asks for a name, which the plan as it is takes. With a named scenario the header shows its name and a "Manage Scenarios" button, which opens a dialog listing every scenario with Load, Rename, Clone and Delete, and Close. Clone copies that row's scenario as "Scenario <n>", leaves the open one open and starts renaming the copy. Deleting the last scenario keeps its inputs and brings back "Create Scenario". A lone scenario named "Scenario 1" (the old default) is read as no scenario. The landing page shows no scenario control, Settings or Export. On a phone the scenario name and its button sit on a second header line. Compare scenarios' two tables share fixed column widths so each scenario's column lines up. An empty name passes the file check only for a lone scenario. | Author, 2026-12-16; the phone header changed by PH10 |
| SC18 | (Changed by Stage EV: the stress-test row ranks by the share of tests passed, so 3 of 4 is behind 3 of 3 and equal shares tie; EV12.) **Compare scenarios marks the best scenario in each outcome row** with a tinted cell and a "Best" tag: spending covered every year, or else the latest first short year; the largest after-tax legacy; the most stress tests passed; the least lifetime tax, pay included. Ties are all marked. A row marks nothing while any scenario is still working out, incomplete or failed, or when every scenario is equal. The legacy row ranks by the legacy itself, not by each scenario's own goal (SC16). | Author, 2026-12-16 |
| SC19 | (Changed by Stage EV: a home bought later counts from its purchase year like a home owned now, though it is entered on Future plans; EV2.) **Compare scenarios adds a fifth row, "Non-home spending, active years"**: a month in today's dollars, the Spending tab's Active years total less the Home category group (in "By category") and every cost of a home on the Assets tab, its mortgage payment and HELOC interest included. Other assets' costs (a cottage, a vehicle) count as non-home. With one total for living costs, all of it counts as non-home. It is worked out from the inputs, so it shows while a run is going; the highest is marked Best (SC18). | Author, 2026-12-16 |
| SC20 | **A sixth row, "Home costs and rent, average":** a month in today's dollars, averaged from the first retirement to the last death: the Home category group (at the survivor share when one person is at home, none when nobody is), a home's costs until it is sold or rented out, and rent paid (HC5). The lowest is marked Best. Rent collected is income and isn't taken off. A rented-out home's costs no longer count as non-home spending either (corrects HC). | Author, 2026-12-23 |

#### Decisions for the simpler screens (UX, from 2026-12-17)

Built 2026-12-18 to 2026-12-22. Text quoted in these decisions is used word for word. Settled in the brainstorm of 2026-12-17 and in the author's answers to the review in [docs/reviews/2026-12-17/](../reviews/2026-12-17/).

| Id | Decision | Replaces | Source |
|---|---|---|---|
| UX1 | **Presentation only.** Stage UX changes layout, wording, the look, the landing page and notices. It changes no stored input, result, plan file, config value or fixture. The input changes discussed with it move to a later stage that starts after the testers re-test `stage-ux` (G-UX13); the author then decides which go ahead, and each gets its own design. | — | Author, 2026-12-17 (the review moved the model track out) |
| UX2 | **The looks are judged in the real app.** Step UX-1 names every colour and font without changing any. Then three looks are three sets of values the author can switch between in the preview. Screens whose layout changes (landing page, Household, Spending, Assets Home) also get static layout mockups. The author approves one look, possibly combining parts, and each layout. | The 2026-11-19 mockups' look and those screens' layouts, once approved | Author, 2026-12-17 |
| UX3 | **One set of named values.** Every colour on screen (hex, `rgb`, `rgba`, `hsl` or a colour name) and every font family is a CSS custom property in `:root`; charts use those properties too. The Excel export, which needs fixed colour values, is exempt. | — | Author, 2026-12-17 |
| UX4 | (The footer link and its dialog changed by HW1, Stage HW.) **The landing page replaces the welcome card and the first-run dialog.** Starting with Sample, New or Import counts as accepting the line beside the buttons: "By starting, you agree this is a learning tool, not advice." The existing "seen" flag (`rp.disclaimer.seen`) is set by any of the three. An "About this planner" link in the footer opens the page's text again. Exports keep the disclaimer. O20 (the disclaimer and FSRA check) must accept this before the link is shared beyond the testers. | RA7 (dialog part), PH8 (the disclaimer sheet), the `Welcome` card | Author, 2026-12-17 |
| UX5 | **Landing screenshots.** The landing page shows screenshots of the sample plan's most colourful charts (income by source, balances, estate), at desktop and phone widths, taken by a browser-test script and committed. They are retaken when those screens change; nothing tests that they match. | — | Author, 2026-12-17 |
| UX6 | **Sample is a plain load.** Sample loads the made-up couple and opens Household, as today (with today's "replace the open plan?" confirmation when a plan is open). A guided tour is deferred until after the re-test. | — | Author, 2026-12-17 |
| UX7 | **Notices only when they apply.** The tax-year chip is removed. The out-of-date notice keeps today's trigger (the calendar year is later than the bundled rules' tax year), so the yearly rule refresh each January keeps it hidden. "You changed N rule values · Review in Settings" (singular "1 rule value") shows when `configStatus.overriddenKeys` other than `planning.stress.*` is not empty; its link opens Settings filtered to changed values. Notices don't show on the Settings screen, which states the tax year at its top. | G9 (on-screen part), PH1 (the chip) | Author, 2026-12-17 |
| UX8 | **Shared fields: an outline and a link mark.** With two or more scenarios, a shared field has an outline in its own colour, unlike the focus and error outlines (3:1 contrast), and a small link icon (inline SVG in the text colour) after its label. The input's accessible description is "Same in every scenario". A key next to the scenario name reads "[link icon] Same in every scenario". | SC3 and SC11 (the visible text), G-SC8 | Author, 2026-12-17 |
| UX9 | **Household.** New asks whether the plan is for one person or a couple. On Household, an "Add a spouse" or "Remove Spouse 2" link sits at the bottom, with the S2 checks. The age pickers (stored fields and schema unchanged):<ul><li>**Retirement age:** "Already retired" first, then the current age up to the smaller of 80 and the life expectancy minus 1. "Already retired" keeps a stored retirement year at or before the plan start, labelled "Already retired (since 2016)"; it stores the plan start year only when the old value was later.</li><li>**Life expectancy:** the larger of 60 and the current age + 1, up to 105, so a death while working stays possible (A5).</li><li>**Both pickers:** a "Choose" option for an empty value. They are disabled until the birth year is entered.</li></ul>RA2's slider uses the same ranges. | S2 (where the switch sits), RA2 (slider ranges) | Author, 2026-12-17 |
| UX10 | **Keep, move, remove.** A hint that stops a wrong input, or explains a result someone acts on, stays, as short as possible. Text that explains how something works becomes an ⓘ note. The rest goes. Text that applies only sometimes becomes a notice with a stated condition. An ⓘ is a button that opens its note inline under the field or heading, like the app's existing folds. Glossary terms use the same ⓘ, so there is one kind. FP Canada leaves guidance text but stays a source in Settings, the audit workbook and `config/SOURCES.md`. | The hover-only glossary ⓘ; FP Canada named on the input tabs | Author, 2026-12-17 |
| UX11 | **Plainer names.** The Withdrawals tab is "Retirement income", and its "Which accounts pay for your spending" section is "Withdrawal order", with the ⓘ note "Advisors call this a decumulation strategy." The tab's id stays `withdrawals`. | Tab and section names in Screens | Author, 2026-12-17 |
| UX12 | **Entry aids that write today's fields.**<ul><li>**Spending phases:** each phase's start is chosen as an age. The picker shows each spouse's age then ("75 · Sam 70"), counted from the older spouse's age at the first retirement, and stores `fromYear` as today.</li><li>**DC contributions:** stay in dollars, with "≈ 4% of pay" beside each while gross pay is entered.</li><li>**Investments:** the Conservative, Balanced and Growth presets lead, with the six-class detail folded below.</li></ul>No stored field changes. | — | Author, 2026-12-17 |
| UX13 | **shadcn/ui with Tailwind CSS, in the blue look.** The approved look is the "blue option" mockup ([shadcn-d.html](mockups/ux/shadcn-d.html)): shadcn's Modern Minimal theme with primary #2563eb (white text 5.2:1), chart colours from four hue families, and goal tiles with a blue tint, a blue top bar and navy numbers. The app adopts Tailwind CSS 4 and shadcn/ui components, copied into `src/components/ui/` as source and built on Radix UI. The theme is one block of shadcn variables (`--background`, `--primary`, `--chart-1` and so on); the UX3 named values point at them, so screens not yet rebuilt follow the theme. Screens are rebuilt one at a time; the old stylesheet shrinks as they go. The app's own dialogs stay until the CSP question is settled: Radix Dialog adds a `<style>` element at run time, which `style-src 'self'` blocks. | UX3 (named values in `styles.css` alone); UX2 (looks judged in the real app: the look was chosen from mockups) | Author, 2026-12-18 |
| UX14 | **Results and the app shell follow the approved mockup.** On a desktop, the tabs move to a sidebar (Household to Results, then Scenarios and Settings), with the household and scenario under the app name; a slim top bar holds Export and ⋯. On a phone, a slim top bar and a scrolling row of tabs. Results shows a one-line verdict ("Under these assumptions, the plan holds up" or the conditional wording when a goal is missed), three goal tiles, one chart card with tabs, a "Try a change" card, and warnings as alert lines. | PH1 (header), the tab row in Screens, the Results layout | Author, 2026-12-18 |
| UX15 | **The logo: a sun over bars that fill the tile** (mockup `mockups/ux/logo-dark.html`, number 1): savings build up, then get spent. The same blue logo is used everywhere, on light and dark: beside the app's name in the sidebar and header, beside the household's names on a phone, as the browser tab's icon and as a phone's home-screen icon. The files are `public/logo.svg` and `public/apple-touch-icon.png`. | UX14 (the plain "R") | Author, 2026-12-23 |
| UX16 | **Six text sizes, each with one job,** as named values in `styles.css`: small (12, notes, hints and tags), body (14, everything read or typed), title (16, a section's title), heading (20, a card's title), figure (24, a key number or a page's title) and hero (40, 32 on a phone, the landing headline). A phone's fields stay at 16 so it does not zoom in (PH9), and labels drawn inside charts stay at 11. The page also tells the phone not to resize text, which it did when turned sideways. A test refuses any other size. | The mockups' 17 sizes | Author, 2026-12-23 |
| UX17 | **One header on every size, the version in view, and a results bar about all the goals.** A desktop has the phone's header (PH10): the names in bold on the first line, and under it the blue bar with the scenario's name and "Switch", or "Name this scenario". The version is at the bottom of the sidebar, and in the ⋯ menu on a phone. The results bar says how many goals are met and names those missed ("2 of 3 goals met · missed: stress test · legacy $2.43M"); while the stress test runs it says so rather than count it. The verdict on Results and the bar count goals in one place (`src/ui/results/goalStatus.ts`). Supersedes PH3's bar text and SC17's two desktop buttons. | Header, results bar, footer | Author (feedback and mockups), 2026-12-23 |
| UX18 | **Spending: Monthly spending, Total spending, Care, in that order.** Total spending is a card with a heading the size of the others, the four stage tiles, and its table behind "Show the breakdown". The amounts in the four Monthly spending boxes sit on one line, with the controls under them. | Spending tab | Author (feedback and mockups), 2026-12-23 |
| UX19 | **Retirement income: the withdrawal order first, and one-off years named, not drawn to scale.** The strategy cards come first, then the start ages and conversions, then the chart in its own card. The chart's scale fits the usual years: a year with a sale, purchase or future plan doesn't set it when more than a tenth taller than every other year. Such a year is cut at the top with ▲ and named above ("2040: sold $870k, bought $640k"), largest first where names would overlap. The legend is gone; the table has the same colours. Supersedes A15's markers and the chart's legend. | Retirement income tab | Author (feedback and mockups), 2026-12-23 |
| UX20 | **Estate has two inputs, the result and a link.** What happens to accounts, benefits, tax and probate at a death moves to the "How this works" page, in its own part, which the link opens (wording approved by the author, 2026-12-23). "See how it adds up" opens the Estate chart on Results. Home and mortgage figures are on Assets and in that chart. | Estate tab, How this works | Author (feedback and mockups), 2026-12-23 |
| UX21 | **Results: the sliders attached under the goals, warnings folded, links that name their topic.**<ul><li>**Sliders** (mockup `mockups/ux/feedback-resultsa.html`, option A; sliders inside each goal were the option not chosen): one panel under the three cards (each goal's ✓ or ✗ beside its heading was removed on 2026-12-23: it repeated the cards above). Retirement reaches 5 years either side, within the ages allowed; spending 30% either side; the legacy goal from $0 to twice the goal (at least $500,000). Supersedes RA2 to RA4's ranges and RA9's place after Compare scenarios.</li><li>**Warnings** are a folded card under the goals with their count and titles; with none it says "No warnings".</li><li>**Links:** on Goals 1 and 2 and on warnings, the link names its topic ("If savings run out") instead of "Why?". Goal 3, the stress tests and the Estate chart keep "Why?".</li><li>**Goal bars** in Goals 1 and 2 are on one line, with their links at the bottom of the cards.</li><li>**Compare scenarios** starts with each person's retirement age (never marked "Best"), and "What differs" is folded, with its count.</li></ul> | Results tab | Author (feedback and mockups), 2026-12-23 |
| UX22 | **App text sounds like a coworker talking it through:** everyday words, contractions, short, and only the caveat that matters. Results text opens with "On these numbers" in place of "Under these assumptions"; it stays conditional and never says "you should". 57 lines were rewritten, listed old and new in [docs/reviews/2026-12-23/tone_review.md](../reviews/2026-12-23/tone_review.md). Where this design quotes an older wording, the code's wording is current. The disclaimers, field labels, tax terms, rule names and the audit workbook are unchanged. | WI10's lead-in; quoted texts of warnings and notices | Author, 2026-12-23 |
| UX23 | **The amounts in the Monthly spending boxes line up in both directions** (adds to UX18): on one line across boxes that sit side by side, and on one left edge when they stack on a phone. A typed amount has its "$" and "/mo" inside its box and is left-aligned, in "By category" and "One total" alike. | Author, 2026-12-23 |
| UX24 | **An open section's content starts under the first letter of its title**, on Savings and Retirement income (not on screens 360px wide or less, where there is no room). Each workplace pension is a card with an icon, apart from "Add another pension" below it. The ⓘ on "As you get older" is under the three choices, as "About these choices". | Author, 2026-12-24 |
| UX25 | **Every entry in a section is the same card:** an icon (blue on every card), the name, a line of details, its amount, Edit and Remove. Accounts, workplace pensions (replacing UX24's own card) and Assets use it, on a desktop and a phone; it replaces the Accounts and Assets tables and, there, the phone rows of PH4. An account's card also shows its mix and takes its balance directly; each person's accounts are together. Assets is one section like those on Savings, open at the start, with the same indent. | Author, 2026-12-24 |
| UX26 | **Dark mode** (mockup [ux/dark-mode.css](mockups/ux/dark-mode.css); amends UX3 and the "Colour themes" non-goal). A second value for every named colour, in `src/ui/dark.css`; the light look does not change. **Which look:** the device's own setting, unless the person picks Light or Dark under "Colours" in the ⋯ menu; Automatic goes back to the device. The choice is kept in this browser (`rp.theme`), not in the plan or its file. A small script, `public/theme.js`, sets the look before the first draw, so a dark page never flashes white. The landing page has dark copies of its chart pictures. Words keep at least 4.5:1 contrast in both looks. | Author, 2026-12-24 |


#### Decisions for future plans (EV, from 2026-12-22)

Built 2026-12-22 to 2026-12-23 (tag `stage-ev`). Settled in the brainstorm and drafting of 2026-12-22 (see the [brief](../../concepts_brief.md), "Future plans", and [docs/reviews/2026-12-22/](../reviews/2026-12-22/future_plans_brainstorm_review.md)).

**Earlier text this stage changes (2026-12-22),** each marked "changed by" where it stands (built 2026-12-23):

*   the "Other life events" Non-Goal (inheritance, EV3); O16 (EV14);
*   A15 (markers), A18 and the Withdrawals breakdown (event rows), A26 and A28 (premiums and event costs while working, EV6);
*   D1, D3, D8, D11, D16 and D19 (the HELOC's event part and how event costs borrow, EV6 to EV8);
*   WI11, the stress-test runs and outcome, SC8, SC16, SC18, G-SC3 and the Results stress-test text (Early death, EV12);
*   SC7, G-SC7, the plan file format and Persistence (version 3, EV19);
*   C6, CUJ 1, CUJ 7, CUJ 9, G1, SC19, the tab order, the Assets tab, the Goal 1 tile, Income by source and Settings (EV1, EV2, Screens).

| Id | Decision | Source |
| :-- | :-- | :-- |
| EV1 | Future plans is a tab right after Assets, before Spending (tab id `future`). It lists the open scenario's events by the year each happens. | Author, 2026-12-22 |
| EV2 | Sale, downsize and purchase stay stored on each property (`OwnedAssetInput.owned`, `.sale`, `.downsize`). Future plans edits those fields; Assets stops showing them. A property bought or inherited later stays in `ownedAssets`, hidden on Assets. | Author, 2026-12-22, decision framework |
| EV3 | New kinds (renovation, inheritance in cash, life insurance, extra cost, extra money in) live in a new per-scenario list, `futureEvents`. An inherited property is an owned asset with a new `owned` form. | Author, 2026-12-22 |
| EV4 | **Timing.** A renovation can't be timed for a year its property isn't held: the editor offers no such year, and a year that becomes invalid after an edit shows a readiness message. In a downsize year a renovation applies to the new home. **Kinds of timing.** A sale keeps its `When` union (`{ year }`, `{ atFirstDeath }`, `{ whenCareStarts }`), widened with `{ age, spouse }`; "at the first death" is January 1 of the year after it and "when care starts" is the first year nobody lives at home (C3), as today. Purchase, downsize, inherited property, every new event and a repeat's `until` use `EventWhen`: `{ year }` or `{ age, spouse }`. Every existing stored form stays valid. A life insurance payout is not timed by either: it is paid in the year of the insured's death. | Author, 2026-12-22; narrowed after the Stage 6 review |
| EV5 | An event whose spouse has died (by its age, or as recipient or owner) still happens in its calendar year. Money or property for that spouse goes to the survivor, or, after the second death, to the estate (it counts in the after-tax legacy and, for property and cash, in the probate base); taxable money in becomes the survivor's taxable income; in the second-death year it is taxed on the final return before the estate is counted. | Author, 2026-12-22; widened after the Stage 6 review |
| EV6 | (Changed by PU, Stage PU.) **Paying an event cost.** A renovation or extra cost is paid from savings, then unused HELOC room (never the D20 investment part): the HELOC of the property the event is tied to first, then the other HELOCs in list order (D4). A reverse mortgage is never drawn for an event cost. What savings can't pay in a year is assigned, in order, to purchase cash (left out when it can't be paid in full, PU1), event costs, interest on the HELOCs' event parts (EV8) and living costs; the HELOC then lends each month to the living gap first and to event costs with what is left. **All or nothing:** an event cost that savings and HELOC room can't pay in full is left out of the plan. The year is worked out again without it (no cost, no added value, no tax cost), the amount it was short is `row.events.unaffordableNom`, and Goal 1 counts that year as short; the event's row and editor say "Under these assumptions, savings and HELOC room can't pay this: $X short in YEAR, so it is left out of the plan" (for a repeat: "… can't pay this in N years, first YEAR, $X short"). Each HELOC's limit for the year is set before that year's renovations are applied (D2), so a renovation's added value raises the limit from the next year. Event costs, and the interest on the HELOCs' event parts, draw savings and the HELOC in working years too, so in a working year that interest is never part of `shortfallNom`; what the HELOC lends for it is `interestBorrowedNom` (EV8). This is an exception to A28, which keeps its rule for living costs, premiums and purchases. Premiums are living costs for how they are paid (A28 in working years; savings and then the HELOC, D1, in retirement), but they are fixed dollars added after the phase, survivor, care and Lifestyle creep scaling, never scaled themselves, and paid while the policy is in force; A26 counts them as a cost of working years. An unpaid premium doesn't end the policy. **Several costs in one year:** they are judged one at a time in `futureEvents` list order; each that can still be paid in full, given those already kept, is kept, and the rest are left out. Each occurrence of a repeat is judged on its own. Living costs have first claim on HELOC room before reverse-mortgage room is used for them, so an event can be left out even when HELOC and reverse mortgage together could pay both; this is deliberate (EVR-6). | Author, 2026-12-22; all-or-nothing and premiums after the Stage 6 review |
| EV7 | **No new loan.** A HELOC's balance has parts: the spending part (living costs, D1), the event part (`loanEventNom`, event costs) and, within the event part, the deductible parts (`loanEventDeductibleNom`, a map from rental id to the money drawn for that rental's renovation, on whichever HELOC paid; deducted by that rental's owners in their shares); the D20 investment part sits beside them. Interest is charged on the whole balance as today (D19). Money left over repays the spending and event parts in proportion to their balances (the deductible part falls with the event part in proportion); the investment part is repaid only at a sale (D21). A sale repays the whole HELOC (D14). When a rental is sold, its deductible entry on any other HELOC stops being deductible and joins the plain event part, since the money no longer earns rental income. | Author, 2026-12-22, after the Stage 5 re-run (replaces the new loan); parts named after the Stage 6 review |
| EV8 | **Goal 1 and HELOC interest on event costs.** As for the rest of a HELOC (D19), a year's interest on the event part's January 1 balance is a cost in that year's need: `eventInterest = loanEventNom(1 Jan) × 12 × the HELOC's monthly rate`, summed over the HELOCs. Living costs are paid before the event part's interest, so the interest counts as borrowed when the year's cash, after living costs, can't pay it (the author's rule: a household with no room in its cash flow that pays interest from the HELOC is over-extended). If the year's savings can't pay everything, the unpaid amount is assigned in EV6's order, so `interestBorrowedNom = min(eventInterest, max(0, unpaid − purchase cash − event costs))`, the part of that interest the HELOC had to lend. When it is above `COVERED_TOLERANCE` (`src/engine/constants.ts`, the same tolerance Goal 1 uses), Goal 1 counts the year as short. It is not added to `shortfallNom`, which stays the need nobody paid, so the household identity counts the draw once. Interest on draws made during the year is not counted, so the year a cost is first drawn doesn't fail by itself. HELOC money drawn for living costs keeps today's rule (known gap EVR-1); a reverse mortgage never takes payments and is outside this rule. | Author, 2026-12-22, after the Stage 5 re-run; formula after the Stage 6 review |
| EV9 | Life insurance amounts and premiums are fixed dollars. Every other event amount is in today's dollars. | Author, 2026-12-22 |
| EV10 | A life insurance payout is tax-free. It goes to the surviving spouse as cash; with no survivor it goes to a named beneficiary, outside probate, and adds to the after-tax legacy. | Author, 2026-12-22 |
| EV11 | Every event is per scenario; none is in `SHARED_PATHS`. | Author, 2026-12-22 (after the review) |
| EV12 | A fourth stress test, `early_death`, runs only for a couple with a single-life policy on either spouse or a joint first-death policy. The insured dies at `planning.stress.early_death_age` (70, the author's choice, editable in Settings): on a single-life policy that spouse; on a joint first-death policy the older spouse. Among those policies still in force at that age, the one with the largest amount decides who dies; on a tie, the older spouse's, then list order. If none is in force at that age, the test is skipped. It is skipped, with a notice, when that age is at or below the insured's age in the plan's first year, at or after the insured's planned death age. Goal 3 counts the tests run: "x of 4" when it runs, "x of 3" otherwise. Every other plan (no policy, only second-death policies, or one person) keeps three tests and its Goal 3. | Author, 2026-12-22; narrowed after the Stage 5 review, re-run and Stage 6 |
| EV13 | The Spending category `life_insurance` stays stored. Spending hides it while its amount (and any later-phase amount) is $0; otherwise it shows, with a notice pointing to the policy (on Spending since EV21). No amount moves, so no result changes, including for a group that uses its own amount (AR-P1). | Author, 2026-12-22; changed after the Stage 5 review |
| EV14 | Taxable money in is ordinary income of one spouse. Repeating money in can grow with inflation. This reverses O16. | Author, 2026-12-22 |
| EV15 | Event figures go in a new `events` part of each year's row, which the four existing reference plans don't compare; the fifth does (EV17). No field is added to `SpouseYear` or `EstateYear`. | Review, 2026-12-22 |
| EV16 | (Changed by HC, Stage HC.) Each event can be copied to other scenarios from its editor, keeping its id; so can a property bought or inherited later, with its sale, downsize or renting out (`copyProperty`). A sale or downsize of a property owned now is not copied on its own. This is the part of the deferred SC4 button that covers events; SC4 for other inputs stays deferred. | Author, 2026-12-22 (after finding SC4 was never built) |
| EV17 | **Checked by a fifth reference plan, plus unit and property tests and a timing check.** `tests/fixtures/reference-plan-events/` holds a made-up couple with every event kind (renovation on a home and on a rental with a HELOC, cash and property inheritance, a single-life term policy and a joint second-death policy (so Early death runs on the term policy), a repeating taxable money in, an extra cost that savings and HELOC room can't cover, and a year whose HELOC draws pay interest on the event part). Its independent calculator starts from a copy of the borrowing reference plan's calculator and adds the Stage EV rules from this design only, without opening `src/`, `tests/unit/` or `tests/property/`; it writes `expected-rows.csv` including the `events` columns. Until the `stage-ev` tag it may be rebuilt only by a separate session from the design, with the author's approval of each rebuild (an AGENTS.md exception added at EV-2, author, 2026-12-22); after the tag it is protected like the other four. Before the `stage-ev` tag, a plan with events recalculates within the Performance targets on desktop and on a phone. | Author, 2026-12-22 (Stage 5 review) |
| EV18 | **The Future plans tab is built from an approved mockup,** like Assets (OA6), the phone layout and Stage UX (UX2): `docs/designs/mockups/ux/future-plans.html`, in the approved shadcn look, showing the year list, the Add menu and one editor (a renovation), on desktop and on a phone. Commit EV-5 waits for the author's approval. Approved 2026-12-23, as streamlined after the first draft: one timeline grouped by year (icon, title, detail and amount on each card; a red pill for a problem), an "Ongoing" strip for life insurance, the editor as a side sheet (a bottom sheet on a phone) and one grouped Add menu. | Author, 2026-12-22 (Stage 5 re-run) |
| EV19 | (Changed by HC8, Stage HC: version 4 under `rp.plan.v4`.) **Plan file version 3, under a new storage key, `rp.plan.v3`,** as SC7 did for version 2. On startup the app reads `rp.plan.v3`; if there is none, it reads `rp.plan.v2` once (and, if that is absent too, `rp.plan.v1`, converted as today), writes it to `rp.plan.v3` unchanged apart from the version number (every new field is optional), and leaves `rp.plan.v2` in place. An app from before Stage EV never sees the new key: after a rollback it opens the last version 2 save, losing only edits made since the upgrade, and an exported version 3 file gets its "newer version" message. Keeping the old key was rejected: the older app would start a new plan and its first autosave would overwrite the save. Backups use `rp.plan.v3.backup` and `rp.plan.v3.backup.2`, following the version 2 names. The later input-changes stage (UX-ALT-V) then becomes version 4. | Author, 2026-12-22 (Stage 7 review and re-run) |
| EV20 | **The longer-life stress adds its years to the last survivor only** (Bad timing and Lifestyle creep; `longerLife` in `src/engine/stressTests/stressTests.ts`). The first death stays where it was entered, so a policy that pays at it still pays in those tests, and the money must last the extra years for the survivor. On deaths in the same year, the younger spouse lives longer. Before this, both people lived 5 years longer, which moved an early death past a term policy's end, so the survivor lost the payout the policy was bought for. Changes the results of both tests for every couple. | Author, 2026-12-23, after a test plan with a death at 64 and a term policy to 65 failed Bad timing |
| EV21 | **Life insurance is on Spending, not Future plans** (amends EV1 and EV18). A "Life insurance" section after "Care at the end of life" lists each policy with what it costs and its benefit, and says what it does in this plan; the form has the policy, "What you pay" and "What it pays". Premiums are a row in Total spending, as on the policy, at each stage's start. Future plans no longer lists or adds policies. A policy stays a `futureEvents` item and per scenario, so saved plans and results don't change; `tabFor` sends its links to Spending. The engine and the section share one rule for when a policy is paid for and pays (`policyTerm` in `src/engine/units.ts`). Mockup: `docs/designs/mockups/ux/life-insurance.html`. | Author, 2026-12-23, from user feedback: a policy is something you already pay for, and its benefit was hard to find |
| EV22 | **Winters away** is its own choice under Money out in the Add menu. It is an `extra_cost` with `winters: true`, repeated every year from a first to a last winter, so the engine is unchanged: it is paid like any extra cost, and a year that can't pay it leaves it out and counts as short. The form asks for the two winters and the extra cost a year, says to leave out travel already in Spending, and gives the days in Ontario OHIP needs (`ontario.ohip.min_days_present`, shown only). The plan assumes the household stays resident in Ontario; leaving Canada and property abroad are out. A repeating card shows its years and "a year" or "each time". | Author, 2026-12-23 |
| EV23 | **Total spending counts the Future plans costs that come every year**, winters away or any other yearly extra cost: a row each with an "Edit on Future plans" link, a twelfth of the amount a month. A stage splits in the year one starts or ends ("Active years, with winters away"), as it does for rent (HC5). A cost that comes once or every few years stays on Future plans only. Compare scenarios' non-home spending (SC19) leaves them out, since it reads the active years' first year only. | Author (the winters), 2026-12-23 |

#### Decisions for purchases that can't be paid (PU, from 2026-12-23)

Designed 2026-12-23, approved by the author and built the same day. Raised while writing the reasons for the "How this works" page: the author could not defend a purchase that goes ahead on interest-free debt. Behaviour: [Purchases that can't be paid (PU)](#purchases-that-cant-be-paid-pu). Work: [Stage PU files](#stage-pu-purchases-files).

| Id | Decision | Source |
|---|---|---|
| PU1 | **A purchase that can't be paid in full is left out of the plan,** and Goal 1 counts its year as short, as for other future costs (EV6). Replaces A9's interest-free purchase debt and Alternative AJ. It is not tried again in a later year. | Author, 2026-12-23 |
| PU2 | **A purchase is paid from savings, then unused HELOC room,** never the part borrowed to invest (D20) and never a reverse mortgage. What a HELOC lends joins its event part (EV7), so a later year in which the HELOC must lend that part's interest is short (EV8). | Author, 2026-12-23 |
| PU3 | **A downsize is left out whole.** The household stays in its home, with its mortgage, HELOC and costs unchanged. | Author, 2026-12-23 |
| PU4 | **A downsize can't cost more than the current home would be worth in the year of the move.** The price field says the most it can be, in today's dollars, and results wait until it is lowered. | Author, 2026-12-23 |
| PU5 | (Changed by HC, Stage HC.) **Selling the home and buying another are two events, even in the same year:** if the purchase can't be paid, the sale still goes ahead, and a notice says the plan has no home and no rent from that year. | Author, 2026-12-23 (over keeping the current home) |
| PU6 | **Several costs in one year:** purchases are judged first, in the order the properties are listed, then the other future costs in list order. A downsize comes before the other purchases, because its sale may pay for them. | Design, 2026-12-23, from A9 and EV6; the downsize order added while building PU-1 |
| PU7 | **`tests/fixtures/reference-plan-assets/` is rebuilt once,** by a separate session working from this design: its rental's mortgage is raised until savings can pay the rest, and a second rental that can't be paid is added. The exception ends at the `stage-pu` tag. | Author, 2026-12-23 |

#### Decisions for the "How this works" page (HW, from 2026-12-23)

Designed, approved by the author and built 2026-12-23. The author approved every entry's wording and tag, and the rest of the page's text, the same day (HW10). From the brainstorm in [concepts_brief.md](../../concepts_brief.md) and its [review](../reviews/2026-12-23/how_this_works_brainstorm_review.md). Behaviour: [How this works](#how-this-works-hw). Work: [Stage HW files](#stage-hw-how-this-works-files). Layout: `docs/designs/mockups/ux/how-it-works.html`, approved by the author 2026-12-23.

| Id | Decision | Source |
|---|---|---|
| HW1 | (A part on what happens at a death added by UX20) **One page, "How this works", replaces "About this planner".** It says what makes the plan a sketch, how a year is worked out, 14 choices the author made with the reason for each, and what is not in the planner. Amends UX4 (the footer link and its dialog). | Author, 2026-12-23 |
| HW2 | **The author's reasons only.** Every "Why" is the author's own, or a reason already recorded in this document. A missing one is asked for, never invented. | Author, 2026-12-23 |
| HW3 | **"More" and "less" compare the money the reader would have left over** in real life with what the planner shows. A choice about how years are counted is tagged "A scoring rule, not a forecast". An entry tagged "Could go either way" says what would push it each way. | Author, 2026-12-23 |
| HW4 | **Each direction that can be tested is tested with a worked case, then the author approves every tag.** One that can't be backed up becomes "Could go either way". | Author, 2026-12-23 |
| HW5 | **Three ways in:** the footer link, the line under the headline on Results, and the "What it's not" box on the landing page. | Author, 2026-12-23 |
| HW6 | (The words of some links changed by UX21) **Results link to an entry only where one answers the question** (the list is under [Links](#how-this-works-links)). The rest are recorded as needing none. | Author, 2026-12-23 |
| HW7 | **It opens over the current screen,** which stays loaded, so closing it returns to the same place with slider moves and the chosen chart kept. Close, Escape and the browser's or phone's Back all close it. | Design, 2026-12-23, told to the author |
| HW8 | **"In your plan" marks** come from the open scenario's inputs and rule values, never from its results, so they are never out of date. Nothing is hidden when a mark is off. | Author (marks), design (inputs only), 2026-12-23 |
| HW9 | **One content file owns each full explanation,** and each entry names the decisions it describes and a test that proves the behaviour. AGENTS.md gains a rule: changing a named decision updates its entry in the same commit. | Design, 2026-12-23, from review finding B2 |
| HW10 | **Nothing is pushed until the author approves every entry's wording,** because a push to `main` updates the live app. | Author (approval), design (order), 2026-12-23 |
| HW11 | **UX10 is amended:** an ⓘ note says what a field or figure is; the page says why the planner works that way and how far off it could be. | Design, 2026-12-23 |

#### Decisions for input forms (IF, from 2026-12-23)

The author found the screens with many inputs badly organized. All forms on Household, Savings, Assets and Future plans were redrawn in one layout: `docs/designs/mockups/ux/forms.html`, approved by the author on 2026-12-23. The forms not drawn there (cottage, rental, inheritance, renovation, extra cost, savings account) follow the same layout. No stored input, rule or result changes.

| Id | Decision | Source |
|---|---|---|
| IF1 | **One row pattern.** The label (with a short hint under it) is on the left; every control has the same width and lines up on the right. "$", "%", "/ month" and "/ year" sit inside the box. Rows are grouped in titled sections in the order a person thinks of them: what and when, how much, how it is paid, yearly costs, then what is optional. An optional part is one switch or dropdown row that opens its own fields, set in under it. Long notes stay behind an ⓘ (UX10). Spending, Estate and Settings keep their layouts. | Author, 2026-12-23 |
| IF2 | **Forms open in the side panel** (540 pixels wide) on Assets and Savings as on Future plans, instead of unfolding inside the table. Its heading sums up what is entered. On a phone, Future plans keeps its bottom sheet; Assets and Savings keep the full-screen editor (PH5). A link to a field opens the form that holds it. | Author, 2026-12-23 |
| IF3 | (Changed by HC, Stage HC.) **"When" is one row:** "In the year" or "When Alex turns", then the number, with both ages under it. Changing between them keeps the year. A sale's list also offers "At the first death" and "When care starts". Selling and downsizing a home are two cards; "Keep" is gone, because Remove does it. | Author, 2026-12-23 |
| IF4 | **Totals while typing:** "Needed from savings" for a purchase, what a sale or downsize frees up (at today's value, before loans and tax), what is owed, and the yearly costs. They are sums of the entries, not engine results. | Author, 2026-12-23 |
| IF5 | **Household is one set of labels with a column for each person.** A phone shows one person at a time, with a switch at the top (replaces PH7's folded card); so does any window up to 1,020 px wide (2026-12-23), where two columns don't fit beside the menu. "Born in Canada" is Yes or No; No asks for the arrival year, and until one is entered the person counts as born in Canada. | Author, 2026-12-23 |

#### Decisions for changes to the home (HC, from 2026-12-23)

Designed, approved by the author and built 2026-12-23. From user feedback: how to sell the home after downsizing, and how to turn the home into a rental and sell it later. Before this, both needed a sale and a separate purchase in the same year, and nothing warned that a plan with no home counts no rent. Screens: [home-changes.html](mockups/ux/home-changes.html), approved by the author 2026-12-23. Behaviour: [Changes to the home (HC)](#changes-to-the-home-hc). Work: [Stage HC files](#stage-hc-changes-to-the-home-files).

| Id | Decision | Source |
|---|---|---|
| HC1 | **A downsize can be followed by a sale of the new home,** in a later year, with its own selling costs. Amends A2 and IF3. | Author (screens), 2026-12-23 |
| HC2 | **The home can be rented out:** kept, moved out of, and from then on treated as a rental, with an optional later sale. Amends A2, BA-2 and IF3. | Author (screens), 2026-12-23 |
| HC3 | **A home with a reverse mortgage can't be rented out.** The form says the loan has to be repaid on moving out. | Author, 2026-12-23 (over repaying it from savings) |
| HC4 | **If the plan can't pay for the home bought in the year of the move, neither happens:** the household stays, and the home isn't rented out. PU5 still holds for a sale. | Author, 2026-12-23 (over renting it out with a warning) |
| HC5 | **The plan asks where the household lives next** when a step leaves it with no home: paying rent, buying another home, or not paying for housing. With no answer, a notice says no rent is counted. | Author (screens), 2026-12-23 |
| HC6 | **A later sale still happens when the step before it was left out,** and sells the home still owned. Rare after a downsize, because PU4 limits its price; it can happen when the sale must first repay a large mortgage or HELOC, or when HC4 keeps the household at home. | Design, 2026-12-23, told to the author |
| HC7 | **Tax follows the change of use:** the home counts as sold and bought back at its value on January 1 of the move. The gain to that day is tax-free; growth after it is taxed. The election to delay this (ITA s. 45(2)) is not modelled. | Design, 2026-12-23, from the CRA pages below |
| HC8 | **Plan file version 4, under a new storage key, `rp.plan.v4`,** following EV19: the older save stays in place, and every new field is optional. UX-ALT-V then becomes version 5. | Design, 2026-12-23, from EV19 |
| HC9 | **A sixth reference plan,** `tests/fixtures/reference-plan-home/`, is worked out by a separate session from this design alone. The five existing plans don't change. | Author, 2026-12-23 |

### Components and data flow

(Stage EV, built, adds to this flow: see [Future plans (EV)](#future-plans-ev).)

```text
+---------------------------- Browser (app page) ------------------------------+
|                                                                              |
|  React screens                       Plan store (one source of truth)        |
|  +--------------+  edits --------->  +---------------------------------+     |
|  | Household    |                    | inputs + ruleOverrides          |     |
|  | Savings      |  <------ reads --  |   + inputsRevision              |     |
|  | Assets       |                    |                                 |     |
|  | Spending     |                    | result (+ revision it came from)|     |
|  | Withdrawals  |                    | previousResult (for the diff)   |     |
|  | Estate       |                    +-------+-------------------^-----+     |
|  | Results      |                            | autosave          | Result    |
|  | Settings     |                            v                   |           |
|  +------+-------+                   localStorage (inputs only)   |           |
|         | 500 ms after the last edit                             |           |
|         v                                                        |           |
|  +------------------------------ Web Worker ---------------------+-------+   |
|  |  Engine (pure TypeScript, future dollars only)                        |   |
|  |   normalizeInputs --> fixed returns (config or user overrides)        |   |
|  |        |                                   |                          |   |
|  |        v                                   v                          |   |
|  |   jurisdiction (federal + Ontario)   variants: user plan, placement   |   |
|  |   tax, benefits, accounts            baseline, the other strategies   |   |
|  |        |                                   |                          |   |
|  |        +--------> year solver <------------+                          |   |
|  |                       |                                               |   |
|  |                       v                                               |   |
|  |   invariants --> summaries --> warnings --> tips --> Result           |   |
|  +-----------------------------------------------------------------------+   |
|                                                                              |
|  Bundled default config (one tax year) + the plan's ruleOverrides            |
+------------------------------------------------------------------------------+

 Build time only: two AI fetch sessions --> candidate configs --> config:compare
                  --> admin review --> validated config committed to the repo
                  (done for 2026; repeating it in later years is optional)
```

The screens are described in [Screens](#screens).

**One store.** The plan lives in one store (Zustand, mechanical choice). Screens read from it and write inputs straight to it. No component keeps its own copy of a plan value.

**Live recalculation and the change summary.**

*   The store keeps an `inputsRevision` counter, increased by every input edit and plan load.
*   500 ms after the last edit, the store sends the inputs and the revision to the Worker.
*   A Worker can't read a new message in the middle of a run, so when a newer revision is sent while a run is in progress, `client.ts` terminates the Worker and starts a new one.
*   Each result records the revision it was computed from; a result for an older revision is dropped.
*   While a run is in progress, the previous figures stay on screen, faded, with "Updating…", so nothing jumps; the Results tab badge reads "Updating".
*   Before replacing the result, the store keeps the one it replaces. The store still works out what the last change did (the differences in the headline numbers, naming the edit), but since 2026-12-15 no screen shows it (RA8). The previous result is not saved across browser sessions.

**Worker.** All calculation runs in a Web Worker so the screen stays responsive while the user types. The Worker is created from a `blob:` URL of the bundled Worker code, so it runs under the page's security policy. A run happens in three parts: first the user's plan, the placement baseline and the other two withdrawal strategies (what the screens need), then the warning tips in a second message, then the stress tests in a third (WI1). A failure in any of the first part's runs blocks the results and shows the error; a tip rerun that fails is dropped and logged, and the other tips are shown. No shared memory, streamed partial results or cache between runs are used.

#### Saved scenarios (Stage SC)

The diagram above shows one plan, as built before Stage SC. With saved scenarios the store holds every scenario, `inputs` is the open one, a second Worker runs the other scenarios, and the saved plan holds every scenario; see the diagram and parts 1 to 4 of [Saved scenarios](#saved-scenarios-sc).

#### Assets (Stage A)


```text
 Assets tab ──► store (state/) ──► readiness ──► PlanInputs ──► Worker ──► engine
                                                                     │
                                          normalizeInputs: assets to plan-start dollars,
                                          shortcuts → one ordered event list (A2)
                                                                     │
                                          initialState: PlanState.ownedAssets
                                                                     │
          each year (working and retired years alike, through the year solver)
                                                                     ▼
   prepareYear (yearSolve.ts), after the first-death transfers:
     assets.startOfYear(state, inputs, ctx) → handover, events (sales, then
        purchases), this year's mortgage schedule, costs and rent
   step 3: assets.income(...)  → per spouse: rental operating income (may be
        < 0) and realized gains; household cash in and cash out
   after price returns: assets.endOfYear(state, ctx, death?) → growth, mortgage
        balances, and at the second death the deemed gains, property value and
        probate inputs
                                                                     │
                 YearRow.ownedAssets (a record per asset) ──► results/ ──► screens
```

*   **New engine folder `src/engine/assets/`:** `kinds.ts` (the five kinds, their fields and flags: `principalResidence`, `personalUse`, `incomeProducing`), `mortgage.ts` (the monthly rate and one year's schedule), `tax.ts` (gains, losses and the principal residence rule), `step.ts` (the three calls) and `README.md`. No other module changes an asset's state (A1).
*   **Code name `ownedAssets`,** so it doesn't clash with "asset class" (stocks, bonds, cash) or with "real" (inflation-adjusted) dollars. The tab is labelled "Assets".
*   **The account machinery never sees an asset:** placement, rebalancing, the mix tiles, the variants' placement, `available()` and the Balances account bands leave assets out. Every strategy and variant runs with the same assets.
*   **Working years** use the same year solver as retired years (A5); `project/workingYear.ts` is removed.

### Units and conventions

*   **Engine unit: future (nominal) dollars only.** Every money input is entered in today's dollars. `normalizeInputs(inputs, cfg)` converts all of them once, as the engine receives them, using a deflator built from the config's fixed inflation rate. `toDisplay(rows, deflator)` converts results back for the screens: a year's flows with that year's deflator, and its year-end balances with the next year's, since a balance at the end of a year is in the dollars of the next year's start (AR2-R1; the Balances chart does the same). The estate figures stay in the dollars of the second death year, like the tax rules and the home value they use. The today's-dollar type is never imported inside the engine's year-by-year code (`src/engine/solver`, `project` and, from stage 4, `simulate`; enforced by lint). The only today's-dollar values worked out inside it are the lifetime sums in `PlanSummary` (see [Result definitions](#result-definitions)), which `runPath` adds up as plain numbers.
*   **Valuation date:** January 1 of the plan's start year, which is the year the values are entered: `planStartYear` is set to the current year when the plan is made, stored with it, and not rechecked when a saved plan is loaded. Today's dollars are that year's dollars. The inflation factor for year *t* after the start is (1 + inflation)^t, with fixed inflation.
*   **Rows:** one per calendar year, from the start year to the year the second spouse reaches their life expectancy target; the plan ends at the later of the two deaths. Each spouse's age in a row is the age they reach during that year. This matches CRA's end-of-year age rules for the age amount, the pension income credit and pension splitting. The RRIF minimum uses the age at the start of the year (row age − 1).
*   **First year of benefits:** each spouse has a birth month. CPP, OAS and DB payments start the month after the start birthday, so the first year pays only those months. The OAS 75+ increase is pro-rated the same way.
*   **Retirement:** each spouse has a retirement year. Household spending starts in the first spouse's retirement year; before it, the need is the living costs while working (Stage A). A spouse still working enters their gross pay (A8); their pay after income tax and payroll deductions counts as cash until they retire, and their other taxable income is taxed as the difference in tax with and without it (see [the year solver](#the-year-solver)). Spending phases and growth-to-safety shapes are measured in years from the first retirement.
*   **Timing within a year:** on January 1, the first-death transfers, then conversions and the new TFSA room; then the rebalance, fixed income, required withdrawals and the withdrawal solve. After the withdrawals, the sheltered accounts' yields are added, then deposits are made, then the year's price returns apply to everything. Contributions during working years land at the end of the year, after the price returns. Tax is settled in the same year.
*   **Deaths** happen at the end of the year the spouse reaches their target. The first-death transfers apply from the following year; a LIRA or LIF passes as an RRSP or RRIF (A20). If both spouses die in the same year, the first-death rollover is applied and then the survivor's final return is filed, in that year.
*   **Indexing:** each config value says whether it rises with inflation.
    *   Indexed values grow at the fixed rate **counting from the defaults' tax year, not from the plan start**: an indexed value from tax year *Y* is worth value × (1 + inflation)^(year − *Y*) in calendar year *year*. A 2026 threshold used in a plan starting in 2029 has already grown by three years of inflation in its first row.
    *   This is done once per run: `rebaseConfig(cfg, planStartYear)` multiplies by (1 + inflation)^(planStartYear − the entry's `taxYear`), then sets the entry's `taxYear` to `planStartYear`. By value kind: a `number` entry marked `indexed`; each `brackets` row whose own flag (or the entry's) is indexed, on its `from` only; every number in an indexed `list`; the `from` and `cap` of every row of an indexed `phaseIn`. `ageTable` and `object` values are never rebased (they hold rates and structures). After that, every indexed read uses the display deflator, which counts from the plan start.
    *   An override is rebased the same way, from the tax year of the default it replaced.
    *   Non-indexed values (for example Ontario's $150k and $220k bracket thresholds, the $50k probate threshold) stay fixed in future dollars. Benefit amounts (OAS, the CPP maximum and the CPP survivor amounts) are indexed to inflation by law and are marked `indexed: true`.
    *   **Bracket thresholds never fall:** after indexing, each bracket row's `from` is at least the previous row's. Ontario's top two thresholds are not indexed, so in later years (from about 2042 with the 2026 values) the indexed third threshold passes $150,000; that row's band then shrinks to nothing, and rates never step down. This applies to every bracket table (`brackets` in `read.ts`).

#### Assets (Stage A) units

*   **Today's dollars to nominal.** `normalizeInputs` converts each `…Today` asset amount once: plan-start values (an asset's value, a mortgage held at the start, rent and costs) at factor 1, so they are plan-start nominal amounts; a purchase or downsize price, and its new mortgage's balance and monthly payment, at the purchase year's inflation factor. After that, the new mortgage's payment is fixed in nominal dollars. Rent and costs are multiplied by each year's inflation factor in `assets.startOfYear`. An asset's own growth rate applies only while it is held.
*   **Original cost** (`originalCostPaidNom`) is the dollars actually paid, never adjusted for inflation: a nominal amount from before the plan start. A purchase's cost is its nominal price; a downsize's new home starts with its cost equal to its price.
*   **A mortgage held at the plan start** (`balanceNom`, `paymentMonthlyNom`, `rate`) is as on the statement: nominal amounts that are never indexed.
*   **Rates are fractions** (0.046 for 4.6%), as everywhere in the engine; the screens show percentages.
*   **Growth modes** turn into one nominal yearly rate in `normalizeInputs`: "with inflation" = `market.inflation` (including a Settings override); "inflation plus or minus X" = (1 + inflation) × (1 + X) − 1; "fixed X" = X. X may be negative; a value never falls below $0.
*   **Rent and costs** rise with inflation whatever the asset's growth rate; the help text says so (property tax doesn't follow the assessed value). Monthly amounts (rent, living costs while working) count as `MONTHS_PER_YEAR` × the monthly amount.
*   **Year-end amounts** (an asset's end value, a mortgage's end balance) are converted to today's dollars with the next year's deflator, like account balances (AR2-R1). **The estate too** (author, 2026-12-09, after the goldfish review of the audit workbook found the Estate sheet and the Account bars valuing the same December 31 balances with different factors): it is valued on December 31 of the second death year, so every estate figure in today's dollars, the after-tax legacy and the legacy goal check included, uses the next year's deflator (`estateFactor`). So do the stress tests (WI), for each run's legacy and its yearly savings. A home growing with inflation is worth its value today; the legacy is one year's inflation lower than with the death year's deflator. The nominal estate is unchanged, and so are the protected reference fixtures, which hold only nominal values.

### Config contract

(Stage EV added `planning.stress.early_death_age` at commit EV-6, value 70, validated by the author 2026-12-23: see [Future plans (EV)](#future-plans-ev), Config.)

*   **Two kinds of config, one set of files per tax year:**
    *   **Rule values** (`federal.json`, `ontario.json`, `market.json`): sourced from official or published pages and validated by the admin (the author, for now).
    *   **Planning choices** (`planning.json`, `warnings.json`): the author's design values. Their source is recorded as `"author decision, <date>"` and the author validates them. One exception: `planning.life_expectancy.female` and `.male` are sourced from FP Canada's guidelines and fetched like market assumptions.
*   **Entry shape:** `{ value, unit, taxYear, indexed, source: { url, locator }, fetchedOn, validation: { status, by, on } }`.
    *   `value` is one of: a number; a bracket table `[{ from, rate, indexed? }]` (a row's `indexed` overrides the entry flag for that threshold, because Ontario's top two thresholds are not indexed); an age-keyed table `{ "71": 0.0528, … }`; a phase-in schedule `[{ from, rate, cap }]`, where within a band the amount is the previous row's `cap`, or 0 for the first row, plus `rate` × (income − `from`), up to this row's `cap`; a list of numbers `[n, …]` (the Ontario surtax thresholds and rates, in matching order); or, for planning choices only, a structured object (presets, shapes, weights, warning triggers).
    *   `unit` is one of `CAD` (a one-time amount, such as the probate threshold), `CAD_per_year`, `CAD_per_month`, `rate`, `age`, `years`, `count`, `none`.
*   **Keys:** dotted names, grouped by file:
    *   `federal.*`: federal tax brackets and credits (including the medical expense credit, Stage C), dividends and capital gains, OAS, GIS (Stage G), CPP, RRIF, TFSA and pension splitting;
    *   `ontario.*`: Ontario tax brackets and credits (including the medical expense credit), surtax, Health Premium, Tax Reduction, probate, the LIF maximum table and unlock share, the long-term care basic-room co-payment (Stage C, C5), GAINS (Stage G), and the days in Ontario OHIP needs (`ontario.ohip.min_days_present`, EV22);
    *   `market.*`: `market.<class>.geometric_return` and `market.<class>.yield` for each of the six asset-class ids below, `market.inflation` and `market.foreign_withholding_rate`;
    *   `planning.*`: the author's planning choices (`planning.shapes`, `planning.presets`, `planning.mixes`, `planning.fee_levels`, `planning.spending_phases`, `planning.survivor_spending`, `planning.override_margin`, `planning.random.volatility` and `planning.random.correlation` (Stage R; unused since WI1, kept in config), and since 2026-12-15 the stress test's sizes `planning.stress.lower_return`, `.market_fall`, `.inflation`, `.extra_years` and `.spending_increase` (WI9), and `.early_death_age` (EV12, Stage EV)), plus FP Canada's life-expectancy tables, `planning.life_expectancy.female` and `.male`, and the CIA's CPM2014 mortality tables and improvement scale (`planning.mortality.*`, Stage R);
    *   `warnings.*`: `warnings.triggers` and `warnings.nudge_steps`.

    `src/engine/config/keys.ts` is the authoritative list of keys. [config/SOURCES.md](../../config/SOURCES.md) gives each key's unit, source page and where on the page the value appears, and `config:check` fails unless the two list exactly the same keys. A new key is added to both together. This document names a key only where a rule uses it.
*   **Persisted ids** (permanent once version 1 saves plans):
    *   asset classes: `cad_equity`, `us_equity`, `intl_equity`, `em_equity`, `bonds`, `cash`;
    *   starting mixes: `conservative`, `balanced`, `growth`, `custom`;
    *   fee levels: `index_etf`, `robo`, `advisor`, `custom`;
    *   shapes: `steady`, `gradual_shift`, `safety_first_regrow`;
    *   presets: `own_mix` (the default since AR-S3), `bonds_sheltered_first`, `growth_tax_free_first` (the baseline `same_mix` is internal and never saved);
    *   strategies: `registered_last`, `fill_brackets`, `early_rrsp`;
    *   bracket levels: `first_bracket`, `oas_threshold`;
    *   spending categories: the 29 in `src/state/categories.ts`, listed on the [Spending tab](#spending-tab);
    *   account ids: `<type>-<owner>-<n>`, for example `rrsp-0-1`, assigned once when the account is created and never reused.
*   **User changes to rule values:** a plan may hold `ruleOverrides: RuleOverrides`, where `RuleOverrides = Record<string, { value: unknown; defaultTaxYear: number }>`, keyed by a config key. Overrides are never written to the config files.
    *   **Which keys:** only single values (`number` keys) that have a Settings row. Tables (brackets, age tables, phase-in, lists), presets, shapes, mixes, the life-expectancy tables, `warnings.*`, `market.<class>.geometric_return` and the CPP and OAS age-limit keys (`federal.cpp.start.earliest`, `federal.cpp.start.latest`, `federal.oas.deferral.max_months`), whose input ranges are fixed in the Data contracts, are shown read-only. The table-structure checks below stay in `overrides.ts` for a later release that may open tables to overrides; until then only the range and cross-key checks can reject a value. Returns are changed only through `investing.returnOverride` on the Savings tab; the Settings row for returns links there. Fee levels stay one planning choice, `planning.fee_levels`, shown read-only in Settings; the plan's `feeLevel` picks which level applies, and the Custom fee on the Savings tab covers any other fee (B5-1, closed 2026-12-08). Yields were overridable until A29 made every yield 0; Settings no longer shows them.
    *   **Units:** an override is entered in the key's published unit (OAS per month, like the config) and in the defaults' tax-year dollars. It goes through the same loader conversion and the same indexing as the default. Because a loaded `Config` holds yearly amounts, each loaded entry keeps `publishedUnit` (set by `toAnnual` to `CAD_per_month` for the monthly keys); `applyRuleOverrides` multiplies an override by `MONTHS_PER_YEAR` when its key's `publishedUnit` is `CAD_per_month`.
    *   **Validation:** `validateOverride(key, value, overrides, cfg): string[]` in `src/engine/config/overrides.ts` checks, in order:
        *   the value kind's schema (`checkValue(spec: KeySpec, value): string[]`, exported from `schema.ts`; it uses the kind's schema, or the key's `objectSchemas` entry for an `object` key, like `checkEntry`);
        *   a range by unit: `rate` 0 to 1, `age` 40 to 110, `years` and `count` 0 to 100, `CAD_*` 0 or more; the life-expectancy tables 60 to 110;
        *   structure: bracket and phase-in `from` values rise, the first bracket row starts at 0; phase-in caps never fall; `federal.rrif.min_factor` and `ontario.lif.max_factor` have no gaps between their first and last ages (the life-expectancy tables, with a row every 5 years, are exempt); the surtax threshold and rate lists have the same length;
        *   cross-key rules, using the override set as a whole: `federal.cpp.start.earliest` < `federal.cpp.start.latest`; `federal.oas.residence.min_years` ≤ `federal.oas.residence.full_years`; `federal.credits.basic_min` ≤ `federal.credits.basic`.

        A failing override is rejected in Settings with the rule it broke.
    *   **Stale overrides:** each override stores the tax year of the default it replaced. When the bundled tax year differs, Settings marks it "set against <year> defaults" and shows the new default beside it; the header chip counts it as changed. The value is not changed automatically.
    *   **Import:** an override whose key is unknown to this app version, or whose value fails validation, is dropped on import, and a message lists each dropped rule and its value. The store does this for every plan it loads (`withUsableRules` in `store.ts`), so a plan saved in this browser is covered too; the notice stays until it is closed.
    *   `applyRuleOverrides(cfg, overrides)` (same file) returns a new `Config` with the valid overrides applied, each given the `taxYear` of its `defaultTaxYear`; the engine reads only that.
    *   **Order per run:** `applyRuleOverrides`, then `rebaseConfig`, then `normalizeInputs`. An override of `market.inflation` therefore changes both the rebase and the deflator.
*   **Engine settings** (solver tolerance and step cap, split-search step and passes, invariant tolerance) are not config. They live in `src/engine/constants.ts`, along with `MONTHS_PER_YEAR` and `BENEFIT_REFERENCE_AGE` (65, the age the CPP estimate and the OAS base refer to). It is the one engine file exempt from the no-magic-numbers lint rule.
*   **Loading:** config files are JSON, imported directly. `config/CURRENT_YEAR` names the tax year; a generated module, `src/engine/config/bundle.ts`, imports every file for that year. The Worker, the Vitest tests and the `tsx` tools all import that one module. Config is never fetched at run time.
*   **Status:** `configStatus(config, overrides, today)` returns the tax year, the lists of unfetched and unvalidated keys, the lists of overridden keys and of stale overrides (`staleOverrideKeys`, set against an older tax year), and `outOfDate = today's year > taxYear`. The header chip shows the tax year and "default values" or "N values changed". A notice appears when a default is unvalidated; when the defaults are out of date, the notice says which year they come from and points to Settings, rather than asking for an admin update. (The header chip that shows it: replaced by UX7, Stage UX.)
*   **Monthly amounts:** amounts the sources publish monthly (OAS, the GIS maximums, GAINS, the CPP maximum, the CPP survivor flat rate and combined maximum, and the long-term care co-payment) are stored as `CAD_per_month` exactly as published, using the January figure (the co-payment, which Ontario sets each July 1, uses that year's July figure), and updated once a year. The loader converts them to `CAD_per_year` (× 12; an unfetched null stays null). OAS changes each quarter, so January × 12 slightly understates a full year; this is an accepted approximation.
*   **Fetch checks:** tax and benefit rules (`federal.json`, `ontario.json`) are fetched twice, independently, and compared, because an error there gives a wrong tax or benefit amount in every plan. Market assumptions (`market.json`) and the FP Canada life-expectancy tables are estimates, so one fetch and a spot-check by the admin are enough.
*   **Market yields (O30):** No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused, and their sources stay in `config/SOURCES.md`.
*   The engine never contains a rule value as a number in code.

### Jurisdiction

The engine calls a jurisdiction module for provincial tax and credits, the Ontario surtax and Health Premium, the Ontario Tax Reduction, probate, and LIF rules. Ontario is the only implementation. Federal rules are a separate module. No Ontario-specific value or rule appears outside the Ontario module, so another province can be added as a new module. Quebec is not part of this promise.

### Tax scope (O11)

*   **In:**
    *   federal and Ontario brackets;
    *   basic personal amount, including the federal amount's reduction at high income;
    *   age amount and its income-based reduction;
    *   pension income credit;
    *   eligible dividend gross-up and credit;
    *   capital gains at 50% inclusion;
    *   Ontario surtax: the first rate on Ontario basic tax above the first threshold, plus the second rate on Ontario basic tax above the second threshold (additive, and applied to Ontario tax, not to income);
    *   Ontario Health Premium, phased in by income band up to each band's cap (`phaseIn` shape);
    *   Ontario Tax Reduction, basic amount only (no dependants are modelled);
    *   OAS recovery tax (clawback), calculated inside the tax function from actual net income.
*   **Foreign withholding tax:** No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused, and their sources stay in `config/SOURCES.md`.
*   **Out:** non-eligible dividends, alternative minimum tax, the CPP death benefit, other credits. Foreign dividends in non-registered accounts are taxed as ordinary income.
*   **Income, net income and the clawback (follows the T1 return).** Total income is the sum of the `TaxableIncome` fields, with eligible dividends grossed up by `federal.dividend.eligible.gross_up` and capital gains multiplied by `federal.capital_gains.inclusion_rate`. The OAS recovery tax = min(OAS received, `federal.oas.recovery.rate` × max(0, total income − `federal.oas.recovery.threshold`)). It is also a deduction (line 23500): net income and taxable income are total income minus the recovery tax. The age amount's reduction and the Health Premium use that net or taxable income.
*   **Order of the Ontario calculation (follows Form ON428 Part C, checked against the 2025 form).** All amounts are for one person's return, after any pension split.
    1.  **Bracket tax:** `ontario.tax.brackets` applied to taxable income.
    2.  **Non-refundable credits:** the basic, age (after its income-based reduction) and pension amounts, added together and multiplied by the rate of the first row of `ontario.tax.brackets`.
    3.  **Basic Ontario tax** (line 53) = max(0, bracket tax − non-refundable credits).
    4.  **Surtax** (line 68) = the first rate × max(0, basic Ontario tax − the first threshold) + the second rate × max(0, basic Ontario tax − the second threshold), reading `ontario.surtax.rates` and `ontario.surtax.thresholds` in matching order. The surtax is worked out before the dividend tax credit.
    5.  **After the dividend tax credit** (line 71) = max(0, basic Ontario tax + surtax − `ontario.dividend.eligible.credit_rate` × the grossed-up eligible dividends).
    6.  **Tax Reduction** (line 80) = max(0, 2 × `ontario.tax_reduction.basic` − the step 5 amount). The tax after it (line 81) = max(0, step 5 − Tax Reduction).
    7.  **Health Premium** (line 89): `ontario.health_premium.schedule` (`phaseIn` shape) applied to taxable income. It is added last and is never reduced.
    8.  **Ontario tax** (line 90) = step 6 + Health Premium. This is what `provincialTax` returns and what `tax-cases.json` calls `ontarioTax`.

    The Low-income individuals and families tax (LIFT) credit (line 85) falls between steps 6 and 7. It is out of scope; it can be non-zero only in a year with employment income.
*   **The federal calculation.**
    *   **Canada employment amount** (line 31260, federal only; amended 2026-12-11): a credit amount of the lesser of the year's gross employment income (`employmentIncomeNom`, lines 10100 and 10400) and `federal.credits.employment.amount`, with the other credits.
    *   **Basic personal amount:** `federal.credits.basic` up to taxable income equal to the `from` of the fourth row of `federal.tax.brackets`, `federal.credits.basic_min` at or above the fifth row's `from`, and a straight line between them.
    *   **Federal tax** (line 42000) = max(0, federal bracket tax − federal non-refundable credits × the first-row rate of `federal.tax.brackets` − `federal.dividend.eligible.credit_rate` × the grossed-up eligible dividends). The OAS recovery tax is reported separately as `clawback`; it is not part of `federalTax`.
*   **Checked:** with the 2026 config, these rules match all 21 cases in `tests/fixtures/tax-cases.json` (from the [TaxTips.ca](https://www.taxtips.ca/) Ontario calculator) within $1 per return; `personalTax.test.ts` checks this on every build.

### Accounts

Every account has an owner (spouse 1 or spouse 2). Types:

*   **RRSP**, converting to a **RRIF** at an age the user sets (no later than the end of the year the owner turns 71). An RRSP that has not been converted can still be drawn (a lump-sum withdrawal, taxed as `otherOrdinary`). RRIF minimums use the CRA factor for the owner's age at the start of the year. No minimum applies in the year the RRIF opens.
    *   **Minimum factor:** for a start-of-year age in `federal.rrif.min_factor` (71 to 95), the table's factor; above its last age, the last age's factor (the table's 95 means "95 or older"); below its first age, 1 ÷ (`federal.rrif.min_factor_base_age` − age), CRA's rule for ages 70 and under. The minimum is the factor × the balance at the start of the year.
    *   An RRSP or LIRA whose owner is already past its conversion age at the plan start starts converted, as if opened the year before, so its minimum applies from the first year.
*   **LIRA**, converting to a **LIF** at a user-set age, no later than the end of the year the owner turns 71 (a validation rule), with a yearly minimum and maximum. No minimum applies in the year the LIF opens. A LIRA is never drawn before conversion. Money in a former employer's DC pension, including a plan still held by the employer (at its current value), is entered as a LIRA.
    *   **The maximum is Ontario's:** max = the greater of `ontario.lif.max_factor`[start-of-year age] × the start-of-year balance, and the LIF's investment earnings in the previous year (its yield plus price return, after fees). Conversion is modelled at January 1 of the conversion year, so the opening year is a full year and needs no pro-rating; in that year the maximum is the table factor alone, because the LIF has no previous year's earnings. Ages above the table's last age (90) use its last factor (100%). The table applies while the long-term Government of Canada bond rate that sets it (Statistics Canada series V122487, formerly CANSIM) is 6% or less. The engine assumes it is; this was confirmed for 2026 and is not rechecked unless the admin refreshes the defaults.
    *   The minimum is the federal RRIF minimum (`federal.rrif.min_factor`). Ontario sets no table of its own; FSRA policy L200-303 says the LIF minimum is the Income Tax Regulations' RRIF minimum.
    *   **Left to the spouse, no longer locked in (A20):** at the first death a LIRA or LIF passes to the survivor as a benefit the spouse may move to an RRSP or RRIF (Reg. 909 under the Pension Benefits Act, Schedule 3 s. 11 for a LIRA, Schedule 1.1 s. 14 for a LIF). The plan makes that move: a LIRA passes as an RRSP with its conversion age, a LIF as a RRIF that keeps its opening year, so its minimum continues and no LIF maximum applies. The spouse's waiver and a spouse living apart, which the Regulation also covers, are not modelled.
    *   The age-71 deadline is the federal RRSP rule, because a LIRA is an RRSP; it uses `federal.rrif.latest_conversion_age`. The one-time 50% unlock is an optional choice at conversion; if chosen, half moves to the owner's RRSP/RRIF (O9). An owner with no RRSP or RRIF gets a new RRIF that year (id `rrsp-<owner>-<n>`), with no minimum in its first year.
*   **TFSA**, with contribution room per spouse, shared by all their TFSAs. Room starts from the user-entered room, which is today's available room as CRA's My Account shows it, so no yearly limit is added in the plan's first year. From the second year, the yearly limit from the config (`federal.tfsa.annual_limit`, indexed; the rounding of the published limit is not modelled, an accepted approximation) is added each January 1, with the previous year's withdrawals.
*   **Non-registered**, holding pooled positions per asset class with their original cost (adjusted cost base, the amount paid). Each year's interest, dividends and realized gains are taxed by type. Sales are spread across positions in proportion, at average cost. A spouse with no non-registered account gets an empty one at the plan start, so a surplus always has somewhere to go.
*   **DB pension** (income stream, not a balance): lifetime amount and start age, optional bridge amount (a temporary top-up paid until an end age, usually when CPP or OAS starts), indexing (full, fixed percentage or none), survivor percentage.
    *   **Amounts and indexing:** with `full`, the lifetime and bridge amounts are today's dollars and grow with the deflator. With `fixed` or `none`, they are the nominal amounts on the pension statement at the start age; `fixed` then grows by `indexRate` each year after the start, and `none` stays flat. `normalizeInputs` converts only the `full` amounts.
    *   **The bridge's last year** pays up to the birthday month of its end age (birth month ÷ 12 of a year).
    *   **Survivor share:** paid from the year after the member's death, also when the member dies before the pension's start age (then as the survivor percentage of the lifetime amount).

CPP and OAS: the user enters each spouse's CPP estimate at 65 and start age, and years of Canadian residence for OAS. A help note explains that an estimate from My Service Canada assumes contributions continue to 65, and links to Service Canada's explanation of adjusting for years without contributions (O10). All coefficients below come from the config:

*   **CPP:** the estimate at 65, adjusted per month before or after 65 (start between the earliest and latest ages).
*   **OAS:** zero below the minimum residence years; otherwise `min(years, full_years) / full_years` × base × (1 + per-month deferral rate × deferral months, capped at the maximum), plus the 75+ increase.
*   **CPP survivor benefit:** for a survivor 65 or older, a percentage of the deceased's pension; for a survivor under 65, a flat amount plus a percentage. The deceased's pension is their pension at 65, without their early or late start adjustment (CPP s. 58(3) and s. 57(2)(c)). **While the survivor's own CPP is paid,** the percentage part (not the flat amount) is reduced by the lesser of `federal.cpp.survivor.own_pension_offset` (40%) of it and the same share of the survivor's own pension at 65, for the months the own pension is paid (CPP s. 58(2)(a) and (c); author, 2026-12-09, after the second goldfish review of the audit workbook found the survivor's pension $108k too high in a plan where the cap did not bind). The base and enhanced parts of CPP are not split, so the reduction applies to the whole pension. The 65-or-older rate applies to the whole year the survivor turns 65. In both cases the survivor's own pension plus the survivor benefit is capped at `federal.cpp.survivor.max_combined`, the published maximum for a combined survivor's and retirement pension, read from Service Canada's payment-amounts table. (The survivor page's wording, "the maximum retirement pension", would use `federal.cpp.max_at_65` instead; the author chose the published combined maximum.)

### GIS and GAINS (Stage G)

Sources: the Old Age Security Act, ss. 2 (income), 10 to 12.1 (read 2026-12-13 on laws-lois.justice.gc.ca, current to 2026-11-29); canada.ca's GIS, OAS "When to start" and quarterly amounts pages; CRA's line 14600 and 25000 pages; ontario.ca's GAINS page. Decisions GS1 to GS5.

*   **Who gets GIS:** a spouse, for the months their OAS is paid (s. 11(7)(b)). No GIS is paid while OAS is deferred, and deferring OAS doesn't raise GIS later (canada.ca, "When to start"). GIS is worked out as for a full OAS pensioner: s. 12(5)'s guaranteed minimum for partial pensioners is not modelled (Known gaps GS-1).
*   **The case for a year,** for each spouse who gets OAS:
    *   **single:** no living spouse (a one-person plan, or a survivor from the year after the first death);
    *   **both get OAS:** the spouse is alive and their OAS is paid in some month of the year;
    *   **spouse gets no OAS:** the spouse is alive and their OAS is not paid in any month of the year.

    The year of the first death uses the couple case for the whole year.
*   **Income for GIS (s. 2, "income"),** for each spouse, from last year's row (GS4): total income for tax (after the pension split, and after the E12 contribution deductions), less
    *   the OAS received, and any GIS and GAINS (s. 2(c)(i));
    *   the employee CPP and EI contributions on pay not already deducted (s. 2(a)(ii), (iii));
    *   the employment exemption on the pay left after those (s. 2(b.1)): min(pay, `federal.gis.employment_exemption.first`) + min(`federal.gis.employment_exemption.next_cap`, `federal.gis.employment_exemption.next_rate` × max(0, pay − `federal.gis.employment_exemption.first`));

    and never below 0. "Combined income" is the sum over both spouses (only the spouse's own income in the single case).
*   **The amount (monthly, for one spouse).** With M = the case's maximum (`federal.gis.max.single`, `.both_oas` or `.spouse_no_oas`, top-up included), K = the case's top-up cut-off (`federal.gis.topup_cutoff.*`, same cases), X = `federal.gis.topup.exemption.single` in the single case and `.couple` otherwise, r = `federal.gis.reduction_rate`, t = `federal.gis.topup.reduction_rate`, and n = 1 in the single case and 2 otherwise:
    *   **monthly base income D** (s. 12(6)): single: income ÷ 12; both get OAS: combined ÷ 24; spouse gets no OAS: max(0, combined ÷ 24 − `federal.oas.base_at_65` ÷ 2) (s. 12(6)(b): the full pension, without the deferral or age-75 increase);
    *   **the top-up at its highest** (s. 12.1, worked out from the published cut-off, GS3): A = t × (K − X) ÷ (12 n). With the October 2026 figures: single 0.25 × 8,496 ÷ 12 = $177; both get OAS 0.25 × 4,800 ÷ 24 = $50; spouse gets no OAS 0.25 × 16,992 ÷ 24 = $177;
    *   **top-up paid** = max(0, A − t × max(0, combined − X) ÷ (12 n));
    *   **base paid** = max(0, (M − A) − r × D) (s. 12(2): $1 less for each $2 of monthly base income);
    *   **GIS** = base paid + top-up paid, for each month OAS is paid that year.

    The Act rounds D to multiples of $2 and $4; the planner does not. Checked 2026-12-13 against Ontario's official GAINS rate tables for October to December 2026 (data.ontario.ca), which list GIS and GAINS for every $24 to $48 of yearly income in each case and age band: these formulas are within $1.63 a month of every row. A test checks the formula against rows of those tables and that GIS reaches 0 within $100 a year of each published income cut-off ($23,112 single, $30,528 both get OAS, $55,392 spouse gets no OAS).
*   **Indexing:** M and K are `indexed: true` and grow with inflation each year, like OAS. The Act indexes them each quarter and never lowers them; yearly indexing is the same approximation as for OAS. The reduction rates, exemptions and employment exemption are fixed in the Act (`indexed: false`).
*   **GAINS** (Ontario module): paid for the same months to a spouse who gets GIS that year. With G = `ontario.gains.max` (monthly) and L = `ontario.gains.cutoff.single` in the single case, `ontario.gains.cutoff.couple` otherwise: yearly GAINS = max(0, 12 G − 12 G × I ÷ L), where I = 12 D in the single case and 24 D otherwise (D as for GIS). So in the spouse-gets-no-OAS case half a full OAS pension is taken off the combined income first, as Ontario's rate table for that case shows. Each spouse who gets GIS gets this amount. The rate tables give the same GAINS for ages 65 to 74 and 75 and over. ontario.ca states no indexing, so `ontario.gains.*` are `indexed: false` (the author decides at validation). Ontario sets GAINS for a benefit year starting each July; the July 2026 figure is used.
*   **Tax:** GIS is reported on line 14600 and deducted on line 25000 (CRA): it is in total and net income (so the age amount's reduction and the medical expense threshold see it) but not in taxable income. GAINS is "a monthly, non-taxable payment" (ontario.ca) and is left out of income for tax. Neither is taxed.
*   **In the year solver:** GIS and GAINS depend only on last year's row and on who gets OAS this year, so they are fixed before the year is solved, like OAS, and cover spending like any other income. Withdrawals this year change next year's GIS, not this year's.
*   **Year rows and screens:** `gisNom`, `gainsNom` and `gisIncomeNom` (the income for GIS that year's amounts used) sit after `oasNom` for each spouse; the spouse's state carries `gisIncomeNom` to the next year. GIS and GAINS together are one money-in line and income source, "GIS and GAINS", after OAS: in the year breakdown, the income chart and its legend, the Results table and the audit workbook's Year by year and Today dollars sheets. Like the borrowing lines, the line appears only in a plan that pays GIS in some year. The workbook's **GIS** sheet has one row per person per year their OAS is paid: the case, the share of the year OAS is paid, last year's income for GIS (own and both spouses'), the year's maximum, top-up cut-off and half a full OAS, then GIS and GAINS from the engine, each worked out again by formula from those and the Rules sheet, and the difference (0).
*   **Strategies:** unchanged. Their results include GIS, so a strategy that keeps taxable income low shows more of it; none aims at GIS.

### Asset classes and returns (O3)

*   **Six asset classes:** Canadian stocks, U.S. stocks, international developed stocks, emerging-market stocks, bonds, and cash and GICs. These match FP Canada's published classes, so no blend is needed. Each has config entries for:
    *   expected compound (geometric) return, from FP Canada (cash uses FP Canada's short-term rate);
    *   a fixed yearly cash yield (`market.<class>.yield`), an author decision (below), unused since A29.
*   **The user's mix:** the Savings tab sets today's share of each class across all accounts. The user starts from a named mix (Conservative, Balanced, Growth; O24) or enters their own ("Custom"). Each class has a slider and a number box. Moving one class's share moves the others in proportion to their current shares, so the total stays at 100%; a class at 0% stays at 0% until the user sets it. The tab shows the mix as a coloured bar, the stock/bond/cash totals, and the expected return before and after fees.
*   **Fixed returns:** every year, each class earns its fixed compound return (or the user's override), less fees. There are no random markets in the plan itself (the stress tests are separate runs), so results show the plan with the same return every year. They do not show sequence risk, the damage a bad market early in retirement can do, and a safer growth-to-safety shape shows only its lower return ([Alternative C](#alternative-c-random-returns-and-stress-paths)). Since WI11 the [stress tests](#what-if-wi) beside the plan show three fixed bad cases instead (the random runs of Stage R were removed).
*   **Wording:** this document says "fixed compound return". The screens say "the same return every year (FP Canada's long-run estimate)" and never "average", which lay readers take to mean the arithmetic mean. (FP Canada leaves the on-screen wording under UX10, Stage UX.)
*   **Cash yields (O30):** No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused, and their sources stay in `config/SOURCES.md`. Before A29 each class paid one income type, set by the author from fund factsheets.
*   **Fees:** one yearly fee applies to all investments. The user picks a named level, "Index ETFs", "Robo-advisor", "Mutual funds with an advisor", or "Custom" with their own figure. The levels' values are planning choices (`planning.fee_levels`, O25), shown read-only in Settings (P3); the Custom fee on Savings covers any other fee.
*   **Each class's yearly return:** `classReturns(cfg, investing)` in `src/engine/invest/returns.ts` is the only place returns are worked out. For each class it returns `{ total }`:
    *   gross return = `investing.returnOverride[class]` if set, otherwise `market.<class>.geometric_return`; an override is entered before fees, like the FP Canada figure;
    *   total = gross return − the plan's fee (the level's value from `planning.fee_levels`, or `customFee`), a simple subtraction;
    *   the whole return is growth (A29), so there is no yield or income type; before A29 `incomeType` was eligible dividends (Canadian stocks), foreign dividends (U.S., international and emerging-market stocks) or interest (bonds, cash).

    It is computed once per run; returns are the same every year.
*   **Income and price:** the whole return is the price return (A29), and it can be negative.
*   **Yields inside sheltered accounts:** No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused, and their sources stay in `config/SOURCES.md`.
*   **Capital losses:** a sale in a non-registered account can realize a loss. Net realized losses offset taxable gains in the same year; any remainder carries forward, per spouse, against future gains only, never against other income. At the final return, a carried-forward loss offsets the deemed gains. (Tax law also lets net capital losses reduce other income in the year of death; that is not modelled.)
*   **Return overrides:** the user can override the expected return for each asset class, in the mix table on the Savings tab. The config default is shown next to each override, and the override is saved in the plan. Since A29 no yield is paid, so Settings no longer shows yields. An override more than `planning.override_margin` (0.5 percentage point) above FP Canada's figure for that class triggers the "optimistic returns" warning. With six classes, each class has its own FP Canada figure, so the limit always has a base. Inflation is shown on the Savings tab with an Edit link to Settings.

### Placement and the growth-to-safety shift (O4, O5)

*   **Growth-to-safety shape:** one of three named shapes, shown on the Savings tab under "As you get older" with a small line drawing each: "Keep my mix" (`steady`), "Get safer gradually" (`gradual_shift`) and "Safer around retirement" (`safety_first_regrow`). Each changes the user's own stock share by years from the first retirement, by the points in [Design values](#design-values-version-1) (O26). Within stocks, and within bonds and cash, the user's proportions are kept.
    *   **Reference year:** the change in year *t* is shape(*t*) − shape(*t₀*), where *t₀* is the plan start in years from the first retirement. The first year therefore always uses today's mix exactly.
    *   **Clamping:** the stock share stays between 0% and 100%. Points taken from stocks go to bonds and cash in the user's proportions; if the user holds neither, they go to bonds. Points added to stocks come from bonds and cash in the user's proportions; if the user holds no stocks, they go to the stock classes in the proportions of the named starting mix chosen last, or to Canadian stocks for "Custom".
    *   **Fractions:** the engine works with fractional shares. Whole numbers summing to 100 are a screen rule for what the user types.
*   **Each account's own mix (AR-S3, the default from the author's stage 5 review):** with the `own_mix` preset, every account holds its own mix (a starting mix or custom shares), moved along the household's growth-to-safety shape. An account the engine opens itself (a non-registered account for a surplus) holds the household mix; a RRIF opened by the LIRA unlock keeps the LIRA's mix. There is no placement baseline in this mode: the baseline run is the plan itself, so the Result's placement comparison is zero.
*   **Placement preset:** one of two named presets that say, for each asset class, which account types to fill first. "Same mix everywhere" is the baseline only, not a selectable preset; it holds the overall mix in every account. The presets stay in the engine (the reference plan uses one) but are no longer offered on the screens.
*   **Filling accounts:** asset classes are placed in this order: cash, bonds, then emerging-market, international, U.S. and Canadian stocks. Each class fills accounts in its preset order until its target share is reached. Within a group of accounts (for example both spouses' TFSAs), the amount is split in proportion to each account's room not yet assigned to another class. Balances are counted at face value.
*   **Yearly rebalance:** a "Rebalance once a year" choice on the Savings tab, on by default. When on, at the start of each year, after any first-death transfers, the engine rebalances every account to its target holdings. Moves inside registered accounts and the TFSA are tax-free. Sales in non-registered accounts realize gains, which are taxed in the same year inside the withdrawal solve. A full rebalance every year, in both the user's plan and the baseline, is an accepted assumption (see [Risks](#risks--mitigations)).
*   **Rebalancing off (O29):** holdings are placed by the preset at the plan start only, then drift with returns, withdrawals and deposits. The shape is not applied, because nothing moves money between classes, so the Savings tab disables the shape choice and says why. Withdrawals and surplus deposits within an account follow its current holdings in proportion.
*   **Face value and hidden risk:** because the mix is counted at face value, part of a placement's benefit can come from holding more stocks once tax on registered withdrawals is taken into account; the placement text says so in one sentence.

### Withdrawal strategies (O7, O8)

*   **"Registered last":** after required RRIF and LIF minimums, draw from non-registered, then RRSP/RRIF and LIF, then TFSA.
    *   **Registered draws between spouses:** pro rata across both spouses' RRSP, RRIF and LIF balances together. A LIF's share is capped at its remaining room under the LIF maximum; anything over the cap comes from the same owner's RRSP/RRIF, and if that is empty, from the other spouse's registered accounts. A LIRA is never drawn.
*   **"Fill lower brackets first":** a required draw, taken before the withdrawal solve. Each spouse's taxable income (before splitting) is topped up from their RRSP/RRIF, then LIF, to a level, even if spending doesn't need the money. Whatever is still needed then follows the "registered last" order. After a death, the survivor keeps the same level.
    *   **Level:** the user picks one level for both spouses, either "Top of the first bracket" (the top of the lowest federal bracket, from `federal.tax.brackets`) or "Just under the OAS clawback" (`federal.oas.recovery.threshold`). Both are read from the rule values in use, so a change in Settings moves them; an "Edit thresholds" link opens Settings.
    *   **Which income is topped up:** each spouse's net income before pension splitting, as `incomeTotals` defines it (eligible dividends grossed up, gains at the inclusion rate), counting fixed income, minimums, the non-registered cash yield and gains already realized by the rebalance. The top-up stops exactly at the level, with no margin. Splitting and gains realized later in the withdrawal solve can move income above the level; this is accepted, and the split search keeps household tax (which includes any clawback) lowest.
    *   **Indexing:** the level grows with its threshold, counting from the defaults' tax year (see [Units and conventions](#units-and-conventions)).
*   **"Early RRSP drawdown":** in the "draw-down years", the spending need is drawn from RRSP/RRIF and LIF first, before non-registered savings and the TFSA. After the draw-down years, it follows "registered last".
    *   **Draw-down years:** from the first retirement year up to and including the last year in which a living spouse has a CPP or OAS pension that has not yet started. A spouse's unstarted benefits stop counting at their death. With no such years (benefits start at or before retirement), the strategy is the same as "Registered last", and the option row says "No draw-down years with these start ages; same as Registered last".
    *   **Which spouse (a fill-up rule, so the solve stays monotonic):** draw from the spouse whose net income before splitting (after fixed income, minimums and the cash yield) is lower, until the two are equal; then from both equally. If incomes are equal at the start, begin with spouse 1. Within a spouse, RRSP/RRIF and LIF are drawn in proportion to their balances, LIF capped at its maximum. When one spouse's registered money runs out (or is at the LIF cap), the rest comes from the other spouse.
    *   **A spouse still working** in the draw-down years is not drawn from; see [the year solver](#the-year-solver).
    *   The strategy is designed to pair with delaying CPP and OAS; the option row shows the draw-down years and where the ages are set.
*   **All three are always run:** every run computes all three strategies at the same returns, because the Withdrawals tab shows each strategy's lifetime tax, after-tax legacy, amount moved to the TFSA and clawback years on its card, with the difference from "Registered last".
*   **Explanations:** each strategy has a "Learn more" dialog with fixed text: what it does, its effect on income, taxes and savings, pros, cons, when it makes sense, and an "In your plan" line with this plan's figures against "Registered last" (or, for "Registered last", against "Fill lower brackets first"). The dialog has "Use this strategy" and "Close".
*   **Between spouses:** non-registered and TFSA draws come from each spouse in proportion to their balances.
*   **Surplus:** money forced out by minimums or the bracket level beyond what spending needs is split between the spouses in proportion to their share of the forced draws that caused it. With no forced draws, it is split by each living spouse's CPP, OAS, DB and pay, or equally if those are zero. Each share goes into that spouse's TFSA up to available room, then into their non-registered account: the first TFSA and the first non-registered account by id, also for a survivor who has inherited accounts.
*   **Pension income splitting:** eligible pension income is DB payments at any age, and RRIF and LIF payments if the transferring spouse is at least `federal.split.min_age_rrif`.
    *   **The search** tries 0 up to `federal.split.max_share` of the transferring spouse's eligible pension income, in `SPLIT_STEP` steps, **in both directions**: spouse 1 transferring to spouse 2, and spouse 2 to spouse 1. With the 2026 values (50% in 5% steps) that is 21 points (0% counted once). It keeps the split with the lowest household tax.
    *   **Ties:** two splits whose household tax differs by less than `SPLIT_TIE_TOLERANCE` ($0.000001) are a tie, so rounding noise never picks the split. A tie goes to the smaller transfer, then to spouse 1 transferring.
    *   **Passes:** the year is first solved with the previous year's split (no split in the plan's first year), then the search runs at that answer, and the year is solved again while the best split changes, up to `MAX_SPLIT_PASSES` (3) passes. Over 1,054 test plans, 3 passes matched a full search exactly.
    *   This approximates the split tax software finds at filing time; it is not presented as a recommendation.

### The year solver

Each year, for each variant, in this order:

```text
0.  Start of year, on January 1:
      a. If the first death happened last year, apply the first-death
         transfers (project/death.ts, firstDeathTransfer), before anything
         else, so the survivor's age decides when an inherited RRSP or LIRA
         converts:
           - every RRSP/RRIF/LIRA/LIF, TFSA and non-registered account keeps
             its id and changes owner (non-registered at original cost; the
             TFSA as successor holder, without using the survivor's room); a
             LIRA passes as an RRSP and a LIF as a RRIF (A20);
           - from then on the survivor's age drives minimums, maximums and
             conversion; openedYear and lifPrevEarningsNom are kept; the
             deceased's carried-forward loss is dropped (losses on the
             first-death return are not modelled);
           - the deceased's CPP, OAS and DB stop;
           - the CPP survivor benefit (capped) and the DB survivor share start;
           - spending switches to the survivor percentage.
      b. (solver/startOfYear.ts) Convert an RRSP to a RRIF, or a LIRA to a LIF
         (applying the optional 50% unlock), in the year the owner reaches
         their conversion age, and no later than the year they turn
         federal.rrif.latest_conversion_age; set openedYear. Add the yearly
         TFSA limit (not in the plan's first year) and last year's TFSA
         withdrawals to each spouse's room.
1.  Set ages and who is alive.
2.  Rebalance every account to this year's target holdings (at the plan start
    only, when rebalancing is off). Record the gains realized in
    non-registered accounts as this year's taxable income.
3.  Fixed income for each spouse: CPP, OAS (with the 75+ increase), DB lifetime
    and bridge amounts, survivor benefits (first year pro-rated by birth month),
    and after-tax pay for a spouse still working.
4.  Required draws, in this order: RRIF and LIF minimums; the non-registered
    cash yield (none since A29, which makes every yield 0); then the
    "fill lower brackets first" top-up, if that strategy uses it.
5.  Solve for the extra gross withdrawal W >= 0 so that after-tax cash equals
    the spending need (the phase's yearly amount from Spending x inflation
    factor, x survivor percentage after the first death; before the first
    retirement, 12 x living costs while working x inflation factor, Stage A),
    plus the year's asset cash out (see Assets in the year):
      - W follows the "registered last" order, except in "Early RRSP
        drawdown"'s draw-down years, where RRSP/RRIF and LIF come first;
      - tax for each spouse uses the current pension split, re-solved while
        the best split changes (see Pension income splitting);
      - find W by bisection between 0 and everything available; this
        converges because after-tax cash rises when W rises (no one pays more
        than 100% tax on an extra dollar; tests/property/solver.test.ts
        checks this);
      - precision $0.01 on W, at most SOLVER_MAX_STEPS (40) steps;
      - if even everything available is short, record the shortfall;
      - while every living spouse still works (A28), W pays only for a
        purchase: with C0 the after-tax cash at W = 0 and P the year's
        purchase cash, W is solved so that after-tax cash = C0 + max(0,
        P − max(0, C0 − (the target − P))), and W = 0 when that is 0. The
        living gap max(0, (the target − P) − C0) is not covered
        (shortfallNom); only the purchase cash W could not raise is a
        purchase shortfall (changed by PU1: left out instead). Required RRIF and LIF minimums are still taken.
6.  Settle the accounts, in this order: take the draws; add the sheltered
    accounts' yields (none since A29); then deposit any surplus, into the TFSA within room, then
    non-registered. Each deposit is bought at the account's weights at that
    point.
7.  Apply the year's price returns (the total return after fees; A29 makes
    the yield 0) to everything. Update the original cost of non-registered
    positions and each spouse's carried-forward capital loss. Record each
    LIF's investment earnings (lifPrevEarningsNom) and each spouse's TFSA
    withdrawals for next year.
8.  If this is the second death year, file the final return and settle the
    estate (see Death and estate): registered balances, converted or not,
    count as income; non-registered positions are taxed as if sold; TFSA
    balances pass tax-free; Ontario probate applies to estate assets; the
    result is the after-tax legacy.
9.  Run invariant checks (see Verification).
```

**Years before the first retirement** run through the same steps (Stage A, decision A5); see [Assets in the year](#assets-in-the-year-stage-a). Before Stage A they ran in `project/workingYear.ts`, now removed.

**A spouse still working in a retired-household year:** their pay after tax counts as cash. Their other taxable income (CPP, OAS, DB, registered draws, their share of non-registered and asset income) is taxed as `incomeTax(gross pay + that income) − incomeTax(gross pay)` with `tax/payroll.ts`'s `incomeTax` at their real age (decision A8). `incomeTax` deducts the enhanced CPP and CPP2 contributions from net income (line 22215), and gives the base CPP contributions and EI premiums a credit at the lowest federal and the lowest Ontario rate (lines 30800 and 31200, and Ontario's matching credit: CRA T4127, factors K2 and K2P), taken with the other credits before the Ontario surtax; the pay also earns the federal Canada employment amount (line 31260). Their own contributions from pay to an RRSP (line 20800) or a DC pension (line 20700, the owner's part only, A27) are deducted in the year they are paid, in both returns of A8, before net income, unless the account has already become a RRIF or LIF (`payDeductionFor`). The deduction comes off income from every source, not just the pay, but not below 0; what is left unused is not carried forward; TFSA and non-registered contributions are not deducted, and RRSP room is not checked (amended 2026-12-11, goldfish review E12). Until they retire, they are left out of pension splitting, the "fill lower brackets first" top-up and Early RRSP draws.

#### Assets in the year (Stage A)

These additions apply to every year, working or retired (A5):

1.  **Start of year,** in `prepareYear` after the first-death transfers (step 0a): `assets.startOfYear(state, inputs, ctx) → { state, amounts: AssetYearAmounts }`, stored as `PreparedYear.assets`. It hands the deceased's assets to the survivor at their cost (joint assets pass directly; no deemed sale and no probate at the first death), runs "sell at the first death" sales, then this year's events (sales before purchases), and works out this year's mortgage schedule (12 monthly payments at the monthly rate `(1 + rate/2)^(1/6) − 1`, the last capped at the balance), rent, costs, other expenses and the vehicle replacement cost, each × this year's inflation factor. A sale pays off its mortgage. A purchase starts its new mortgage on January 1.
2.  **Step 3, income:** `assembleIncome` gains an `operatingIncome` argument: each owner's share of the rental operating income (rent − costs − other expenses − mortgage interest) becomes `otherOrdinary` and may be negative. Each owner's asset gains are added to `setup.rebalanceGains[owner]` (the `realizedGains` argument), so they are taxed in their own year, and to `gainsBy`, so they net with the carried-forward capital loss. A home's gain is 0; a personal-use gain is floored at 0; a vehicle has none; a rental's or investment "other asset"'s loss is a capital loss. Rent is not pension income: it is never split, but it counts toward the OAS clawback and in "fill lower brackets first" (the top-up reaches the level after it).
3.  **Non-capital loss (A8):** if a spouse's net income (before the carried loss) would fall below 0 because of a rental operating loss, it is set to 0 and the excess is kept in `nonCapitalLosses` as `{ year, amountNom }`. In later years `lossDeductionNom` = min(the total kept, net income) is deducted after net income (line 25200: it lowers taxable income but not the OAS clawback base, which is net income), taken from the oldest losses first; a loss more than 20 years old is dropped (the carry-back of 3 years is not modelled). The list is updated with `carriedLossNom`, dropped at the first death like `carriedLossNom`, and any balance is used on the final return. Sources: `config/SOURCES.md`, "Rules without numbers".
4.  **Step 5, the solve:** the target is the year's need (spending, or `MONTHS_PER_YEAR` × `workingMonthlyNom` × the inflation factor before the first retirement, × the survivor percentage after a death) + `assetCashOutNom` + this year's contributions (paid out of the year's cash). After-tax cash includes after-tax pay and `assetCashInNom`. Sale money therefore pays the sale's tax and the year's needs first. If everything available is short, a purchase that can't be paid is left out and the year is solved again without it (PU1; before Stage PU, its shortfall became `purchaseShortfallNom` and `PlanState.purchaseDebtNom`); what is still short is the need's (`shortfallNom`, which Goal 1 reads). While every living spouse works (A28), savings are drawn only for purchase cash: the year's income pays the need, asset costs and contributions, what it can't cover is `shortfallNom`, and a purchase the draws and HELOC room can't pay is left out (PU1). Asset costs never shrink with the spending phases or the survivor percentage. The dashed spending-need line on the Withdrawals chart stays the need alone.
5.  **Step 6, the surplus:** sale money's part is min(surplus, Σ `saleProceedsByOwner`), split by `saleProceedsByOwner`; the rest is split by the existing blended shares, with each spouse's rent added to their fixed income. `yearSolve.ts` passes the combined shares to the unchanged `placeSurplus(surplus, year, shares)`, so all parts share TFSA room.
6.  **Step 7, end of year,** after price returns: `assets.endOfYear(state, amounts, ctx)` grows each held asset at its rate (never below $0) and sets each mortgage's end balance. Then the contributions of each spouse still working land, as `workingYear.ts:171-201` does today (indexed; TFSA within room, the rest to non-registered; an RRSP or LIRA that has already converted sends its contribution to non-registered); `tfsaIn` counts them. `assets.yearRecord(state, amounts)` builds the row's `OwnedAssetYear` entries.
7.  **Step 8, the second death:** `secondDeath` calls `assets.atSecondDeath(endState.ownedAssets, ctx) → { deemedGainsNom, propertyNom, realPropertyMortgagesNom, mortgagesNom }`: each asset still held is deemed sold at its end-of-year value, with gains under step 2's rules, added to `finalReturn`'s deemed gains. See [Assets at death](#assets-at-death-stage-a).

**Working years** (before the first retirement) run through the same year solver, so `project/workingYear.ts` and its call in `results/compare.ts` (`yearOneSaleTax`) go. Pay after tax counts as cash, and gaps are drawn in the chosen strategy's order. A still-working spouse's other income is taxed under A8. Until they retire, a working spouse stays out of pension splitting, the bracket top-up and Early RRSP draws, as before. If both spouses die in the same year, spouse 1 counts as dying first (as for accounts), so the deemed sale covers every asset.

### Death and estate (O12, O23)

*   **Probate defaults:** RRSP/RRIF/LIF and TFSA accounts are assumed to name a beneficiary (the spouse, then the children), so they skip probate. Non-registered accounts pass through the estate and pay probate.
*   **The home and other property:** owned assets from the Assets tab (Stage A); see [Assets at death](#assets-at-death-stage-a).
*   These defaults were confirmed by the author (O23). Jointly held accounts are not modelled; every account has one owner.
*   **The final return and the estate.** In the second death year, after step 7, so on end-of-year balances. The spouse who dies last is "the deceased"; if both die in the same year, the first-death rollover moves the other spouse's accounts to them first (spouse 1 counts as dying first on a tie), so the final return covers every account.
    1.  **Deemed income:** every RRSP, RRIF, LIRA and LIF balance, converted or not, as `otherOrdinary` (it gets no pension credit); and the deemed sale of every non-registered position: value − original cost, summed over positions. Deemed gains are reduced by the deceased's carried-forward loss (after this year's update); a net deemed loss is not used. TFSA balances and the home are not income.
    2.  **One return:** the deceased's income for the year, after that year's pension split, plus the deemed income, taxed once with `personalTax` (the clawback recomputed on the full return). **Final-return tax** = that tax − the tax the year already settled for the deceased. A deceased spouse who was still working is taxed with `personalTax` on the full return, pay included (Stage A), and the tax already settled then includes their tax on pay (the year solver's `taxed`, other-income tax plus `payTax`), so the final-return tax never contains pay tax and SC14 counts it once.
    3.  **Property:** the gross end-of-year value of each asset still held (Stage A); mortgages and purchase debt (always 0 since PU1) are subtracted in step 5.
    4.  **Probate:** probate base = non-registered balances + property passing through the estate − mortgages on real property, not below 0. The final-return tax is not deducted: the Act deducts only encumbrances on real property (changed 2026-11-30, decision A12). Probate = 0 if the base is at or below `ontario.probate.threshold`, else `ontario.probate.rate` × (base − threshold). The rounding up to each $1,000 in the Act is not modelled. Registered accounts and TFSAs skip probate (beneficiaries named).
    5.  **After-tax legacy** = all account balances + property − all mortgages − purchase debt (always 0 since PU1) − final-return tax − probate.

    Final-return tax and probate are part of lifetime tax. They are paid from the estate, not from the year's cash, so the year's spending, deposits and the household identity are unchanged. The inputs for this section are on the [Estate tab](#estate-tab).

#### Assets at death (Stage A)

*   **The home** is an owned asset of kind `home`: the principal residence, whose gain is never taxed. At most one home is held at any time.
*   **First death:** joint assets pass to the survivor outside the estate; assets owned alone by the deceased roll over to the survivor at cost. Probate at the first death is not modelled (BA-3).
*   **Final return:** `finalReturn` takes the deemed asset gains from `assets.atSecondDeath` and adds them to the deemed gains (step 1 below): every asset except the home and vehicles, each personal-use gain floored at 0, rental and investment losses netting against gains before the carried-forward loss applies. Any `nonCapitalLosses` left are deducted on the final return. The deceased's income is taxed with `personalTax` on the full return, pay included.
*   **Property and legacy:** `propertyNom` is the gross end-of-year value of the assets still held; `mortgagesNom` is every mortgage balance; `purchaseDebtNom` is `PlanState.purchaseDebtNom`, always 0 since PU1. After-tax legacy = account balances + `propertyNom` − `mortgagesNom` − `purchaseDebtNom` − final-return tax − probate.
*   **Probate:** `Jurisdiction.probate({ nonRegisteredNom, propertyNom, realPropertyMortgagesNom })`. Ontario's rule: base = non-registered balances + `propertyNom` − mortgages on real property (every asset except vehicles), not below 0 (the final-return tax is not deducted, A12); probate = 0 at or below `ontario.probate.threshold`, else `ontario.probate.rate` × (base − threshold). Source: the Estate Administration Tax Act, 1998, which deducts only encumbrances on real property (read under BA-7).
*   **Sources for the rules without numbers,** read from their pages in Stage A's first step and cited in `config/SOURCES.md` (BA-7): the principal residence exemption and the denial of losses on personal-use property (Income Tax Act); the deduction of interest on money borrowed to earn rent, rental operating losses against other income, and their carry-forward as non-capital losses deducted from taxable income (CRA's rental income guide and line 25200); and the half-yearly compounding of Canadian fixed-rate mortgages (the usual practice; the Interest Act requires the rate to be stated yearly or half-yearly). No numeric value comes from memory; the inclusion rate stays `federal.capital_gains.inclusion_rate`.

### One-person plans (Stage S)

Decisions [S1 to S4](#decisions-for-the-one-person-stage-s-from-2026-12-03). A one-person plan runs on the same engine as a survivor's years after a first death; nothing new is computed except the survivor income already being paid.

*   **Inputs:** `spouses` has one entry. Accounts, pensions and assets are owned by that person (owner 0); "joint" is not offered. `estate.survivorPct` is kept in the file but not used or shown.
*   **The engine:** the year state starts with one living person and no first death. Tax is `personalTax` for a single filer; the pension split search is skipped (there is no one to split with). Spending is the amount entered, with no survivor percentage.
*   **Survivor income (S3):** the CPP survivor benefit, in today's dollars, rises with inflation from the plan start; once the person's own CPP starts, their own CPP plus the survivor benefit is capped at `federal.cpp.survivor.max_combined` (the cap `survivor.ts` applies at a first death). The workplace pension survivor share follows its indexing like a DB pension, and is eligible pension income for the pension credit. Both stop at the person's death.
*   **Death and estate:** the person's death is "the second death" in every rule: the final return, probate and the after-tax legacy are worked out in that year, as in [Death and estate](#death-and-estate-o12-o23).
*   **Warnings:** `survivor_tax_jump` never fires, as it needs a first death. The others apply as written; "before both spouses' CPP and OAS have started" means the one person's.
*   **Screens:** one column of profile fields on Household, one bar per person on the tax chart, no owner choice on Savings and Assets, no survivor section on Estate, and no pension splitting line on Withdrawals.
*   **Checks (S4):** a third protected reference plan, `tests/fixtures/reference-plan-single/` (a made-up widowed person with a CPP survivor benefit, a DB survivor share, a home, a rental and a death age), whose rows the author reviews before the `stage-s` tag; and a property test that a one-person plan gives the same years as the survivor's years of a couple plan in which spouse 2 owns nothing and dies in the first year, given the survivor benefits that plan computed (SS8).

### Borrowing against property (Stage D)

Decisions [D1 to D17](#decisions-for-the-borrowing-stage-d-from-2026-12-04). Stage D deals with real estate only: the Assets tab offers a home, a cottage or second home, and a rental (D8 to D10).

*   **Inputs (D17):** each real-estate asset can carry one loan (D4): `borrowing: { kind: 'heloc' | 'reverse_mortgage', limitPct, rate, fromAge? }`. `limitPct` is the share of the property's value that can be owed (D2); `fromAge`, for a reverse mortgage only, is the youngest owner's age from which it can be drawn (D5); `balanceNom`, what is owed at the plan start, from the statement (D18; $0 if none). A mortgage held today or taken at a purchase or downsize can list `renewals: { year, rate }[]` (D6).
*   **The limit (D2):** at the start of each year, the most that can be owed is `limitPct` × the property's value that day; $0 once the property is sold, before it is bought, and, for a reverse mortgage, before the youngest living owner reaches `fromAge`.
*   **Drawing (D1, D4):** in a year when not every living spouse works (A28), what the accounts can't cover of the spending need, asset costs and contributions (`shortfallNom` before this stage, after the purchase shortfall of A9, always 0 since PU1) is borrowed: from HELOCs first, then reverse mortgages, each kind in the order the assets are listed, each up to its limit less what it already owes. Borrowed money is not income and is not taxed. What the loans can't cover stays a shortfall. A draw never takes what is owed above the limit; interest alone may. A balance owed at the start above the limit is allowed (D18).
*   **Interest and repayment (D3, D13, D19):** interest is charged monthly; on money borrowed for spending it is never deducted.
    *   **The months of a year:** after the withdrawal solve, the year's gap (what the accounts can't cover) or its money left over is spread evenly over 12 months. Each month, interest is charged on the opening balance; a month short of cash draws its share (HELOCs first, D4), and a month with cash to spare repays HELOCs first, in the order listed. What is left after December is the year's surplus, saved as before (`placeSurplus`), or its shortfall.
    *   **HELOC:** interest at `rate ÷ 12`, paid each month, so it is an asset cost of the year: the withdrawal solve's target includes the interest on the January 1 balance; interest on what is drawn during the year is borrowed with it, and interest saved by repaying during the year adds to the money left over.
    *   **Reverse mortgage:** no payments. Each month's interest, at `monthlyRate(rate)` (compounded twice a year like a mortgage), is added to the balance, as is each month's draw.
*   **Money borrowed to invest (D20 to D23):** a HELOC on a property owned now can carry `investNom`, owed at the start for investments, with `investOwner` (0, 1 or 'joint'; the property's owner if absent). It is interest only: its interest, at `rate ÷ 12` on a balance that never changes, is paid each month with the rest (in `cashOutNom`) and deducted from its owner's income, passed in with a rental's operating income (`bySpouse[o].interestDeductionNom`, D22; the survivor's after a death). It counts against the limit, so a month draws at most `limit − spending part − investment part`. Money left over repays only the spending part. A sale repays both parts; otherwise both come off the estate and the probate base. The loan's yearly fields (start, interest, paid, payoff, end) cover both parts; `loanInvestEndNom` and `loanDeductibleInterestNom` show the investment part.
*   **Renewals (D6):** on January 1 of a renewal year, the time left is worked out from the balance, the old monthly rate and the payment (`n = −ln(1 − i·B/P) / ln(1 + i)`), and the payment is set so the balance is paid off over that time at the new rate. A renewal before the mortgage starts or after it is paid off does nothing.
*   **Sales and deaths (D14, D15):** a sale or downsize repays the loan from the proceeds, after the mortgage; what the proceeds can't cover is a cost of that year (A21). A downsize's new home starts with no loan. A first death changes nothing: the survivor keeps the property and what it owes.
*   **Estate (D16):** what is owed at the death that ends the plan is a debt on real property: it comes off the probate base and the after-tax legacy, like a mortgage.
*   **Results (D11):** a year covered by borrowing counts as covered. The new warning `borrows_against_property` names the years and what is owed at the end. The year breakdown gains "Borrowed against property" as money in; the Estate chart shows what is owed with the mortgages.
*   **Hidden kinds (D9, D10, BD-1):** "Add asset" offers only a home, a cottage and a rental. A vehicle or "other" asset in a plan file still loads, runs and shows on the Assets tab, so the results match the screen; it can't carry a loan.
*   **Checks (D12):** a fourth protected reference plan, `tests/fixtures/reference-plan-borrowing/`, and two property tests: in a plan that never falls short, adding a HELOC or reverse mortgage changes no row; no draw takes what is owed above the limit.

### Long-term care (Stage C)

Decisions [C1 to C7](#decisions-for-the-long-term-care-stage-c-from-2026-12-04).

*   **Inputs (C1, C6):** each spouse can carry `care: { years, monthlyToday }`: whole years from 1 to 15, and a monthly cost in today's dollars. Absent means no care. A real-estate asset's `sale` can be `{ whenCareStarts: true }` (C3).
*   **Care years (C1):** spouse *o* is in care in the years `deathYear(o) − years + 1` to `deathYear(o)`, the years before the plan start left out. The year's care cost is `12 × monthlyToday` at the year's dollars (indexed like spending), for each spouse in care.
*   **Usual spending (C2):** the stage's need (`spendingNeed`) is × `survivorPct / 100` in a year when exactly one spouse lives at home and the other is in care (both alive); it is 0 when no living spouse lives at home. After a first death the survivor's need is already × `survivorPct`; if the survivor is in care it is 0. The year's spending need (`spendNeedNom`) is the usual need plus the care costs (`careNom`), and is covered, borrowed for or short like any need.
*   **Selling the home (C3):** "sell when care starts" is a sale on January 1 of the first plan year in which every living spouse is in care. A plan whose last death comes without care never has that year, so the asset is not sold and the Assets tab says so.
*   **Medical expense credit (C4):** the year's care costs are `medicalExpensesNom` on one return. Each return's credit amount adds `max(0, expenses − min(income_rate × net income, threshold))` (federal and Ontario each with their own keys, net income at line 23600), credited at the lowest bracket rate with the other credits, so it also lowers the Ontario surtax. In a year with care costs and two living spouses the solver works out the household's tax with the claim on each return and keeps the lower; with one living spouse it is on their return. A working spouse's claim goes through `workingTax` like their other income.
*   **Results:** `YearRow.careNom` and `SpouseYear.medicalExpensesNom` (what that return claimed). The year breakdown gains "Long-term care" as money out; the audit workbook a care column and each spouse's medical expenses.
*   **Checks (C7):** worked unit tests (the care years, the survivor share, the sale year, the claimant), `tests/fixtures/tax-cases-care.json` against `personalTax`, and two property tests over `randomPlan`: removing every `care` gives the rows of the plan file before this stage; adding medical expenses to a return never raises its tax.

### What if (WI)

In this section and in decisions WI1 to WI11, "scenario" means a stress-test run, the code's old name; SC5 renames it "stress test", and elsewhere "scenario" means a saved scenario (SC).

Decisions [WI1 to WI11](#decisions-for-what-if-wi-from-2026-12-14). It replaced the range of outcomes (Stage R, removed 2026-12-14). Since WI11 the stress test is three combined tests.

*   **Runs (WI1, WI2):**(Changed by EV12, Stage EV: a fourth run, Early death, for some couples.)  `runStressTests(inputs)` (`src/engine/stressTests/`) runs the user's variant with summary detail four times (WI11): the plan as entered, then `stagflation` (the inflation override and lower returns together), `bad_timing` (the decline with the longer life) and `lifestyle_creep` (higher spending with the longer life). The stresses below are how each part works. The lower return and the fall at retirement pass each year's class returns to the year solver (`runPath`'s `returnsFor`): every class's usual return less 0.01, or −0.20 for every class in the decline year (WI3). High inflation adds the rule override `market.inflation` = 0.035 (WI4). The longer life adds 5 to the last survivor's `lifeExpectancyTarget` only (EV20). Higher spending multiplies every retirement amount by 1.15.
*   **Each run's outcome:**(Changed by EV6 and EV8, Stage EV: `covered` also fails for a left-out event cost or borrowed event interest.)  `StressTestOutcome { id, covered, firstShortfallYear?, totalShortfallToday, legacyToday, savings: { year, savingsToday }[] }`, in that run's today's dollars: total savings at each year's end with the next year's deflator (AR2-R1), the after-tax legacy with the estate factor. `covered` counts a year paid for by borrowing as covered (D11).
*   **Worker (WI1):** a third message, `{ type: 'stressTests', revision, stressTests }`, after the tips; failed stress tests are logged and posted as null, so the results stay on screen.

### Saved scenarios (SC)

Decisions [SC1 to SC20](#decisions-for-saved-scenarios-sc-from-2026-12-15). Built 2026-12-16. The files are in [Stage SC files](#stage-sc-saved-scenarios-files) and the rejected options in [Alternatives Considered](#saved-scenarios-decided-2026-12-15-stage-sc).

Its goals are G-SC1 to G-SC8 in [Goals](#saved-scenario-goals-stage-sc) and its non-goals are in [Non-Goals](#non-goals) under "Added by saved scenarios".

Scenarios live only in the app's state and in the plan file. The engine never sees them: it still runs one `PlanInputs` at a time. The engine gains one summary figure, the lifetime tax on pay (SC14); nothing else in it, its tests or the protected reference fixtures changes (G-SC8). The work is in the eight parts below (the plan file, the shared fields, the store, the second engine client, the ids, the differences, the screens and the SC5 rename), plus that one engine figure, described with SC14 and in Commit 3.

```text
+---------------------------------- Browser ----------------------------------+
|                                                                              |
|  Screens (read/write inputs) Plan store                                      |
|  read state.inputs  ----->  inputs  = the open scenario's draft              |
|  call actions       ----->  scenarios[] = { id, name, inputs } x 1..3        |
|                             openScenarioId                                   |
|  Header: scenario name      others{id: result, stressTests, error, missing}  |
|  Manage scenarios dialog          |                         |                |
|  Results: Compare scenarios       | open scenario           | other scenarios|
|                                   v                         v                |
|                       EngineClient #1 (as built)   EngineClient #2 (new)     |
|                       cancels on each edit         one at a time, no tips,   |
|                       result, tips, stress tests   never cancelled by typing |
|                                   |                         |                |
|                                   +---- engine Worker ------+  (two copies)  |
|                                                                              |
|  Autosave  <---- whole plan ---->  localStorage "rp.plan.v4"                 |
|  Export / Import  <-- whole plan -->  JSON file, schemaVersion 4 (HC8)      |
+------------------------------------------------------------------------------+
```

#### 1. The plan file and the saved plan (SC7, G-SC7)

*   **Format, version 2:** (Changed by EV19: version 3, with `futureEvents` and the new timing forms; then by HC8: version 4. Versions 2 and 3 still open.)  `{ schemaVersion: 2, scenarios: [{ id, name, inputs }] (1 to 3), openScenarioId, meta }`. Each `inputs` is a plan draft (`PlanDraft`) in the version 1 shape, checked by the draft schema: shape only, with no range or readiness rules. There is no top-level `inputs`.
*   **Reading a version 1 file or save:** it becomes `{ scenarios: [{ id: 's1', name: 'Scenario 1', inputs }], openScenarioId: 's1' }`. Results are identical because the inputs are untouched, apart from DB pension ids (section 5), which the engine ignores. (Since SC17 the scenario has an empty name: the plan has no scenario yet.)
*   **Checks on a version 2 file:** 1 to 3 scenarios; unique ids; names non-empty, at most 40 characters and unique ignoring case; `openScenarioId` names one of them; every scenario passes the draft schema (shape only); shared fields equal. Load, import, autosave and Export use this one check, so a file autosave writes always loads again. Range and readiness rules stay in each scenario's readiness check. A file that fails any of these is refused with a message naming what is wrong, as Import does before Stage SC. **Shared fields that differ** between scenarios fail the check too: the message names the fields, and a save that fails it on start-up is copied to `rp.plan.v2.backup` like any other unreadable save (author, 2026-12-16; replaces the repair on load). The app never writes such a file. A later stage that makes another field shared supplies its own migration under a new `schemaVersion`.
*   **Safari reminder (SC15):** the saved plan's `meta` records `lastExportedAt`; on Safari the save notice asks for an export when the plan changed since an export more than 7 days old.
*   **Never save a bad plan, never overwrite an unreadable one:** (Changed by HC8: version 4, with its backups under `rp.plan.v4.backup` and `rp.plan.v4.backup.2`.)  autosave and Export check the plan file first, with the check above, so one scenario pushed out of range (for example by a birth-year edit) never blocks saving. Autosave never writes a file that fails the check; the failure is logged and the app shows its save problem notice. Export is never refused: a plan that fails the check is exported as it is, with a warning naming what is wrong. If `rp.plan.v2` can't be read on start-up, it is copied to `rp.plan.v2.backup` before anything is saved, and the app recovers what it can (author, 2026-12-16): it opens every scenario that passes the shape check and shares the open scenario's shared fields, and names any it left out. If no scenario can be kept, the text doesn't parse, or a newer version wrote it, the app starts with an empty plan and says why. It never opens the older `rp.plan.v1` in its place. In every case it offers to export the backup as it is. This replaces P4's "a saved plan that no longer loads is skipped" for version 2. A file with `schemaVersion` above 2 is refused with the "newer version" message.
*   **Storage key:** (Changed by HC8: the app saves to `rp.plan.v4` and, with none there, reads `rp.plan.v3`, then `v2`, then `v1`, leaving each in place.) the app saves to `rp.plan.v2`. On startup it reads `rp.plan.v2`; if there is none, it reads `rp.plan.v1`, converts it and writes the result to `rp.plan.v2` at once, so `rp.plan.v1` is read only that one time. It never writes or deletes `rp.plan.v1`, so an older app version after a rollback still finds the plan as it was before scenarios.
*   **Export file name:** unchanged (`retirement-plan-<names>-<date>-<time>.json`); the file holds every scenario.
*   **Two tabs:** the `storage` event now watches `rp.plan.v4`, and "Reload it, or keep this version" reloads or keeps the whole plan, every scenario. The notice says so when there is more than one scenario.

#### 2. Shared fields (SC3, G-SC2)

`SHARED_PATHS` in `src/state/scenarios.ts` is the one list of shared fields, used by `syncShared`, the "Same in every scenario" notice and the file check, and a test checks the three agree. A new input field is classed as shared or per scenario when it is added, by the SC3 rule (a rule added to AGENTS.md, Code, in Commit 3). The shared fields are, for each spouse, `name`, `sexAtBirth`, `birthYear`, `birthMonth`, `arrivedInCanadaYear` and `yearsInCanadaAt65`; the number of spouses; `planStartYear`; and `ruleOverrides` (Settings). Every store action that changes the inputs goes through one function, `change()`, as built; Settings changes (`setRule`, `resetRule`, `resetAllRules`) already do too. So the sync is one step inside `change()`: after the open scenario's new inputs are made, `syncShared(before, after, other, cfg)` (`cfg` for the life expectancy default) brings each other scenario into line.

*   **Name, sex, year of arrival, `planStartYear`, Settings:** copied as they are.
*   **Birth year or birth month:** copied. A birth-year change in another scenario goes through the same rule as in the open one (AR-H1, in `setInput` as built): the rule is moved into one function, `keepRetirementAge(inputs, spouse, newBirthYear)`, and applied to every scenario, so all of them keep the retirement **age** exactly as the open one does (SC3). It carries the existing limit: a birth year cleared and then retyped doesn't keep the age, in any scenario. A month change alone moves no retirement year. Where the other scenario's life expectancy target is still empty, it is filled the way the open one is (`fillLifeExpectancy`, the store step that sets an empty target with `defaultLifeExpectancy` once birth year and sex are known; see Design values).
*   **One person or two (`setHousehold`):** to a couple, every scenario drops spouse 1's survivor income (SS7) and gets the same new spouse 2 and the open scenario's new starting accounts with their ids unchanged (the ids come from `nextId`, which counts across every scenario, so they are free everywhere), so the comparison shows no false differences; to one person, the switch is refused while `householdBlocks` (the S2 check: anything spouse 2 owns or owns jointly, or an asset sold at the first death) finds anything in **any** scenario, and it lists those items with the scenario's name ("Sam's RRSP, in Keep the cottage"); otherwise spouse 2 and their empty accounts are removed in every scenario.
*   **The notice (author, 2026-12-15):** (Replaced by UX8: a link mark and outline on each shared field, with one key above them.) with 2 or more scenarios, each shared field shows a fixed line, "Same in every scenario", in its hint slot: Name, Born, Sex at birth, Year you arrived in Canada and the "Just me / The two of us" choice on Household. `Field` knows from its `path` whether the field is shared (`SHARED_PATHS`), so no input needs its own change. Settings shows one line at the top instead: "Settings apply to every scenario." The line is there before the edit, so the user knows in advance; it needs no timer and no record of edits. `planStartYear` has no input (it is set when a plan is created), so it needs no notice; sharing it is a safeguard.
*   A shared edit marks every other scenario for a new run (section 4).

#### 3. The store

The store's state (`PlanState` in `src/state/store.ts`, not the engine's per-year `PlanState` in [Data contracts](#data-contracts)) keeps `inputs` as the open scenario's draft, so every screen and action reads and writes it exactly as before Stage SC. It adds:

*   `scenarios: { id, name, inputs }[]` and `openScenarioId`. `change()` writes the new `inputs` into the open entry and applies `syncShared` to the others.
*   **One plan-wide revision counter** takes over from the `inputsRevision` counter built before Stage SC (`inputsRevision` stays, as the open scenario's `changedAt`, so the screens that read it don't change): every input change takes the next number, and each scenario records `changedAt`, the number of its own last change (a shared edit changes every scenario, so each gets the new number). A result is current when its `revision` equals its scenario's `changedAt`; `newScenario`, `loadPlan` and a shared edit give the scenarios they make or change the next number; both clients use this one rule, so a reply for a deleted scenario, or for an older change, is always dropped (scenario ids `s1` to `s3` can then be reused safely).
*   `others: Record<id, { result?: Result; stressTests?: StressTestOutcome[] | null; error?: EngineError; missing?: Missing[] }>` for the comparison.
*   Actions:
    *   `newScenario(from?, { open? })`: copies the open scenario's inputs, or those of `from`, under a new id (`s1`, `s2`, `s3`, the lowest free), names it "Scenario <n>" (the lowest `n` from 2 not in use) and opens it; the dialog then puts it straight into Rename. Refused at 3. With `open: false` (Clone, SC17) the copy isn't opened.
    *   `openScenario(id)`: stores the open inputs, sets `inputs` to the chosen scenario's, clears `edits`, `summary`, `previousResult` and unapplied slider moves (SC10), and shows that scenario's last result from `others` at once, as up to date when it is current (no "Updating" fade); client #1 then runs it again for its tips, and the result doesn't change. If its result is stale or missing, the screens show "Updating…" as after any edit, and client #1 runs it; if client #2 was running that scenario, opening it stops that run (section 4) (author, 2026-12-16). `summary` is the change summary (`changeSummary`), still worked out but not shown since RA8. Goal 3 shows the scenario's cached stress tests at once while client #1 reruns it.
    *   `renameScenario(id, name)`: names are trimmed, 1 to 40 characters, unique (case ignored).
    *   `deleteScenario(id)`: deleting the last one keeps its inputs as the plan, with no scenario (SC17). Deleting the open one opens the first remaining.
    *   `loadPlan` (sample, Import, Start a new plan) takes a whole plan and replaces every scenario.
*   `others` holds every scenario except the open one. When another is opened, the open scenario's result, tips aside, moves into `others`, so switching back is instant.

#### 4. Running the other scenarios (SC9, G-SC5)

*   **A second engine client.** `StoreOptions.connect` (the function the app passes the store to start an engine client; tests pass a fake) is called twice: one client for the open scenario (as built), one for the others. Each has its own Worker, so a run for the open scenario never ends one for another.
*   **The request** gains `tips: false`, and the Worker then skips `runTips`: it posts the same full result as the open scenario's first message, then the stress tests.
*   **Which reply belongs where:** every request and reply carries `scenarioId`. A reply is kept only if its scenario still exists and its `revision` equals that scenario's `changedAt` (a shared edit gives several scenarios the same number, so the revision alone isn't enough). Each client keeps only its latest request; client #1 already terminates a busy run when a new one is sent.
*   **The queue.** A scenario is stale when it has no result, its result's `revision` is older than its `changedAt`, or its `stressTests` is still `undefined` at its current `changedAt` (for example after the user switched away before its third message arrived; `null`, a failed run, is final). Switching away from a scenario doesn't by itself make it stale. The second client runs one stale scenario at a time and, when that scenario's stress tests (or an error) arrive, the next; its first message doesn't end the run. A reply for an old revision is dropped, as before Stage SC. A scenario that isn't ready to run (`readyToRun` fails) isn't sent; `others` records what is missing.
*   **When client #2 stops:** its run in progress is terminated on a plan load, when the scenario it is running is opened or deleted, and when a shared edit makes that scenario stale; typing in the open scenario never stops it. So no column waits behind a run whose reply would be thrown away (G-SC5).
*   **When it starts (SC9, Performance):** after an edit, the second client sends its next stale scenario only once the open scenario's first message for that edit has arrived, so the two Workers don't compete for that first second. The gate applies once per edit: a scenario already running is never stopped, and while the user keeps typing the queue moves on after each first message. The gate also opens, at once, when no first message will come: the open scenario isn't ready to run (nothing is sent), its run ends in an error, or the change is a plan load or the app starting.
*   **Order:** the scenarios in list order. With 3 scenarios and a Settings change, the comparison fills column by column.

#### 5. Ids that are never reused (SC6)

*   **Accounts and owned assets:** `nextAccountId` and `addOwnedAsset` take the number one above the highest used for that prefix in **any** scenario of the plan, so an id is never reused while any scenario holds it.
*   **DB pensions:** each gets `id` (`db-<owner>-<n>`, numbered the same way). The store's DB pension actions and the input paths use the id (`dbPensions.<id>`) instead of the position, as accounts and owned assets already do. A plan or file without DB pension ids gets them in list order on load. The engine's `PlanInputs` gains an optional `id` it ignores, so the reference fixtures, which have none, still pass.
*   `newScenario` keeps every id, which is what lets the comparison match items.

#### 6. The differences (SC8, G-SC4)

A new function, `scenarioDifferences(scenarios)`, returns a list of `{ tab, label, path, kind, values: Record<scenarioId, unknown> }`, values raw; the screen formats them (`kind` says how):

*   It walks each scenario's draft, skipping the shared fields. Accounts, DB pensions and owned assets are matched by id; spending categories by key. Stored fields with no label on screen or no effect on results are skipped: `NOT_COMPARED`, beside `SHARED_PATHS`, lists them (exactly `investing.presetId`, `investing.mixFromAccount`, whose effect on each account's mix is compared, and `spending.assetCostsExcluded`, which is display only), and a test walks every path the plan schema allows (not one plan) and checks each is labelled by `fieldLabel`, shared, or in `NOT_COMPARED`. A list without ids (mortgage renewals, the spending phases, an account's mix) is compared as one value: if any element differs, the list is one difference, shown as the input shows it.
*   A matched item contributes one entry per field whose value differs. An item in some scenarios only contributes one entry, "only in <names>".
*   In "one total" spending mode the category amounts aren't compared; in "by category" mode the one total isn't. Each account's stored mix is always compared, including an account whose mix follows another; `mixFromAccount` itself is in `NOT_COMPARED`, since its effect shows in the mixes.
*   Each entry is labelled with `fieldLabel` and placed with `tabFor`, the functions the Results "missing" list and links already use, and the screen formats its values the way the input shows them (money, percent, year, age, choice name and so on, by `kind`).
*   Empty when there is one scenario.

#### 7. Screens

*   **Header:** after the household's name, the open scenario's name as a button ("Alex and Sam · Scenario 1"), always shown (G-SC6), on a phone too, where the household name gives way first if space runs out. It opens Manage scenarios. (Replaced by SC17: a plan with no scenario yet shows "Create Scenario"; once named, the name and a "Manage Scenarios" button.)
*   **Manage scenarios (a dialog):** one row per scenario with its name, "Open" (not on the open one), "Rename" and "Delete" (not on the last one; asks first, naming the scenario, and says it can't be undone), and "New scenario (a copy of <open one>)" while there are fewer than 3, which opens the copy as "Scenario <n>" and starts renaming it. Keyboard and screen reader use as the app's other dialogs. (Replaced by SC17: rows have Load, Rename, Clone and Delete, and a Close button.)
*   **Results, Compare scenarios (2 or more scenarios),**(Changed by EV12, Stage EV: "x of 3" or "x of 4", ranked by share.)  after the goals and before Try a change: a table with a column per scenario, the open one first and marked "open". Rows: Spending covered ("Every year" or "Short from <year>"), After-tax legacy (with that scenario's own goal and "meets goal" or "$x below goal"; a note under the table when the goals differ, SC16), Stress tests ("x of 3"), Lifetime tax, pay included, all in today's dollars (the same for every scenario, because the start year and inflation are shared). Column states: "Working out…" while its run (or, for the open scenario, its stress tests) is still to come; "Incomplete" with a link to open it when inputs are missing; "Couldn't work this out" with a link to open it when its run ended in an error; and, when only its stress tests failed, "—" in the Stress tests row. Under the table, "What differs" lists the differences grouped by tab, with a column per scenario; on a phone each tab's group is folded and the table becomes one card per scenario.
*   **Start a new plan, sample plan, Import:** when the plan has more than one scenario, the confirmation says every scenario will be replaced.

#### 8. The SC5 rename

The stress-test runs are renamed by the SC5 rule: every `Scenario*` or `scenario*` identifier, file name and message type in the stress-test code becomes `StressTest*` or `stressTest*`. On screen only the stress-test table's "Scenario" header and its label change (to "Stress test" and "Each stress test's outcome"). This is done first, in its own commit, so the word "scenario" is free before the new code uses it.

### Simpler screens (UX)

The decisions are [UX1 to UX22](#decisions-for-the-simpler-screens-ux-from-2026-12-17); the goals are [G-UX1 to G-UX13](#simpler-screens-goals-stage-ux); the alternatives are [UX-ALT-A to UX-ALT-W](#simpler-screens-decided-2026-12-17-stage-ux); the files are in [Stage UX files](#stage-ux-simpler-screens-files). Stage UX is built. It changes no stored input, so it adds nothing to [Data contracts](#data-contracts) or [Persistence](#persistence).

#### UX components and data flow

```text
  styles.css :root  (every colour and font, UX3; three looks in the preview, UX2)
        |
        v
  Landing page (text + screenshots, UX4, UX5)
     Sample | New (one person or two, names) | Import        footer: How this works (HW1)
        |
        v
  Tabs, header and Settings
     Field: hint | (i) note (inline fold) | shared outline + link icon     (UX8, UX10)
     Notices: out of date | rules changed                                  (UX7)
     Entry aids: phase ages, "~ % of pay", portfolio presets               (UX12)
        |
        |  unchanged store actions and fields
        v
  store --> readyToRun --> engine (Worker)    -- all unchanged by Stage UX
```

#### What each part does

*   **Named values (UX3).** Step UX-1 moves every colour value outside `:root` into a named custom property, and the two font families into `--font-body` and `--font-display`, without changing any value. Today the colours sit in `styles.css` rules and in the chart and component files. Charts pass `var(--chart-…)` strings to recharts as fills and strokes; step UX-1's check confirms recharts draws them. A unit test keeps colours in `:root`. Fonts stay the locally bundled `@fontsource` families unless the chosen look names another, which is then added as a package with its licence.
*   **Looks in the preview (UX2).**
    *   Step UX-2 adds three blocks of values (looks A, B and C) and a switch that applies one. The switch only exists in the dev server and preview builds (`?look=a`), never in the deployed app.
    *   The author compares the looks on the real screens with real numbers, then approves one, possibly combining parts.
    *   Step UX-2 ends with the approved values in `:root` and the switch and other looks removed.
*   **Layout mockups (UX2).** Static pages for the landing page, Household, Spending and the Assets Home form, at 1280 px and 393 px, in the approved look. They show the empty, stale, error and two-scenario states. Each page, and a text-only page for every other screen (Savings, Retirement income, Estate, Results, Settings), lists the screen's hints, ⓘ notes and notices with keep, move or remove and the condition each shows under.
*   **Landing page (UX4, UX5, UX6).**
    *   It replaces the `Welcome` card and the `FirstRunDialog`, and shows while the plan is empty and no plan was started in this browser session. "Empty" is today's rule (no balances, no birth years) plus no names entered, so a plan started with New and given names no longer counts as empty.
    *   Its sections, in order: a one-line greeting; what the app is; the screenshots (labelled "Sample plan", each with alt text); the areas covered; what it is not; the three buttons, each with one line under it; and the acceptance line.
    *   **Sample** loads the sample as today.
    *   **New** shows two short steps on the page: "Just me" or "The two of us", then the names. Start creates the plan and opens Household.
    *   **Import** works as today, with the line "Back again? Open a plan file you exported earlier."
    *   The header's "Start a new plan" keeps its confirmation, then shows the landing page's New steps.
    *   The plan buttons move out of `App.tsx` into their own module, so the landing page and the header share them.
*   **About (UX4).** A footer link, next to the version number, opens the landing page's what-it-is and what-it-is-not text in the existing dialog style.
*   **Notices (UX7).** `ConfigNotice` keeps its out-of-date and unvalidated messages and adds "You changed N rule values · Review in Settings". When several apply, they show as one notice with one line each. A changed value the app dropped is not counted (Config contract, Import). `TaxYearChip` is removed from the header. Settings shows "Tax year <year> rules" at its top.
*   **ⓘ notes (UX10).** `Field` gets an `info` text. An ⓘ button after the label (`aria-expanded`) opens the note in a line under the field; pressing it again closes it. Glossary `term` text uses the same button. The input wrappers (`CurrencyInput`, `PercentInput`, `AgeInput`, `TextInput`) pass `info` through. Section notes use the same button after the heading.
*   **Shared mark (UX8).** `Field` already knows when a field is shared (`isSharedPath`). It drops the text, adds a `shared` class (the outline) and the link icon, and passes a description id to its input through the render callback (`children(id, describedBy)`). Every caller wires it to `aria-describedby`.
*   **Household (UX9).** The household switch moves to a link at the bottom, with the S2 checks and confirmation. Retirement age (`RetirementAgePicker`) and life expectancy (`LifeExpectancyPicker`, both in `inputs/AgePicker.tsx`) become selects with the ranges in UX9. `AgeInput`, which also serves year and other fields, doesn't change.
*   **Entry aids (UX12).**
    *   The spending phase cards' "From year" boxes become age pickers. Each option shows the matching ages, and choosing one stores `fromYear` = the chosen age − the older spouse's age at the first retirement. Until birth and retirement years are entered, the picker is disabled with "Enter birth and retirement years first."
    *   DC rows show "≈ N% of pay" (the contribution ÷ gross pay, rounded to a whole percent) beside the dollars, while pay is above 0.
    *   On Savings, the investment presets come first, and the six-class mix sits in a fold that opens when the preset is "custom".
*   **Layouts (Spending, Savings, Assets).** From the approved mockups:
    *   the Total spending summary line and column headers simplified;
    *   the one-total box inside the Active tile, which loses its outline;
    *   the Before-retirement box in the tiles' number font;
    *   the asset-costs section as a line under the Total spending table, keeping its "costs are not included" switch while asset costs exist;
    *   the collapsed workplace-pension row showing "You $A · Employer $B a year";
    *   the Home form regrouped, with borrowing, renewals and sale-when-care-starts in folds that open when a link points inside them or when they hold a value.

#### UX steps

| Step | Contents | Exit |
|---|---|---|
| UX-1 | Named colours and fonts, same values (UX3) | Every check green; the author compares before and after screenshots of each tab |
| UX-2 | Done 2026-12-18. Looks compared (in mockups); Tailwind, shadcn/ui and the blue theme added; the app shell and Results rebuilt (UX13, UX14); layout mockups and text lists for the other screens | The author's dated approval of the look and each mockup page |
| UX-3 | Done 2026-12-18. Text: keep / move / remove, ⓘ notes, FP Canada wording, names, notices (UX7, UX10, UX11) | Screens match the approved text lists |
| UX-4 | Done 2026-12-19. Landing page, New steps, screenshots, About link (UX4 to UX6) | Landing e2e passes with no network request |
| UX-5 | Done 2026-12-22. Shared mark; Household switch and age pickers (UX8, UX9) | Accessible-description and picker tests pass |
| UX-6 | Done 2026-12-22. Spending, Savings and Assets layouts; entry aids (UX12); tag `stage-ux` | The by-hand checks in [Stage UX files](#stage-ux-simpler-screens-files) |

Each step deploys when it lands, so each one leaves the app usable. No step removes a way to do something before its replacement is in.


### Future plans (EV)

Decisions EV1 to EV21 (above). The "Future plans" amendment of 2026-12-22 in [concepts_brief.md](../../concepts_brief.md), reviewed in [docs/reviews/2026-12-22/](../reviews/2026-12-22/future_plans_brainstorm_review.md).

#### Data flow

```
PlanInputs (per scenario)
  ownedAssets[]  ── owned: now | {purchaseYear | purchaseWhen: EventWhen} | {inherited: EventWhen, valueToday}
  │                 sale: When  (the existing union, widened with {age, spouse})
  │                 downsize: {year | when, toPriceToday, mortgage?}
  futureEvents[] ── renovation | inheritance_cash | life_insurance | extra_cost | extra_money_in
                    (timed by EventWhen: {year} | {age, spouse})
        │
        ▼  normalizeInputs (units.ts)
  resolveWhen(): When or EventWhen → calendar year, using birth years and death and care years
  assetEvents[]   purchase, sale, downsize, inherit, renovation   (sorted)
  cashEvents[]    inheritance cash, extra cost, extra money in, insurance payouts and premiums
        │
        ▼  solveYear (yearSolve.ts), each year
  1. assets.startOfYear: sales, then inherits and purchases, then renovations
  2. cash events of the year: money in (cash, or taxable by spouse), premiums, costs
  3. need = living (premiums included, EV6) + asset costs (HELOC interest on January 1,
     event part included, EV8) + event costs
  4. withdrawal solve
  5. what savings can't pay is assigned to purchase cash (A9), event costs, event-part
     interest, then living (EV6)
       each month a living gap draws HELOC room first; event costs then draw the tied
       HELOC, then other HELOCs (not the investment part, never a reverse mortgage;
       working years too, EV6); an event cost not fully paid → the year is worked out
       again without it, unaffordableNom, a short year for Goal 1 (EV6)
       a draw that pays January 1 interest on a HELOC's event part → interestBorrowedNom,
       which Goal 1 counts as a short year (EV8)
  6. money left over repays HELOCs (D3), event part in proportion (EV7), then is saved
        ▼  YearRow.events (new; compared only by the fifth reference plan, EV17)  ─→ Results notices, chart markers
```

#### Plan inputs

* **`When` and `EventWhen`:** a sale's `When` is `{ year }`, `{ age, spouse }`, `{ atFirstDeath: true }` or `{ whenCareStarts: true }`: today's `sale` union plus the age form (EV4); `{ atFirstDeath }` resolves to the year after the first death, and is not offered for one person. Everything else uses `EventWhen`: `{ year }` or `{ age, spouse }`. `resolveWhen` lives in `src/engine/units.ts` and is used by the engine and by the Future plans list, so the screen and the run always agree on a year. An age resolves to `birthYear + age` whether or not that spouse is still alive (EV5). A timing that resolves to no year (care never starts) or to a year after the plan ends leaves the event out of the plan, and a notice names it. In any run, stress tests included, a renovation or a cost tied by `assetId` whose property isn't held in its year (a sale moved by the run's deaths or care) is left out of that run with no Goal 1 effect; the notice shows for the plan run only. A repeat's `until` is inclusive: the last occurrence is in that year if the repeat lands on it, and an event whose first year is after `until` happens once.
* **Owned assets:** `owned` gains `{ purchaseWhen: EventWhen, priceToday, mortgage? }` beside the existing `{ purchaseYear, … }` (EV4), and `{ inherited: EventWhen, valueToday }`, with the property's existing `owner` (a spouse or joint) as who inherits it. `downsize` gains `when` beside `year`, and `sale` becomes `When`, gaining the age form. Nothing existing is renamed. The schema refuses a record that sets both `purchaseYear` and `purchaseWhen`, or both `downsize.year` and `downsize.when`; the Future plans editor writes only the `When` form and clears the old field; `resolveWhen` reads either form through one adapter.
* **`futureEvents`:** a list, at most 20 items, each with an id `ev-<n>` from `nextId` in `store.ts`, which is extended to scan `futureEvents` in every scenario (SC6), a `kind`, and that kind's fields:
  * `renovation`: `assetId`, `when`, `costToday`, `addsToValueToday` (required).
  * `inheritance_cash`: `when`, `amountToday`, `recipient` (a spouse).
  * `life_insurance`: `insured` (`0`, `1`, or `joint_first` / `joint_second`), `amount` and `premiumYear` (fixed dollars), optional `endAge` (of the insured; of the older spouse on a joint policy).
  * `extra_cost`: `name`, `when`, `amountToday`, optional `repeat: { everyYears, until: EventWhen }`, optional `assetId` (ties it to a property's HELOC).
  * `extra_money_in`: `name`, `when`, `amountToday`, `recipient`, `taxable`, optional `repeat`, and `growsWithInflation` (repeat only; default on).
* **Saved files.** (Changed by HC8, Stage HC: version 4 under `rp.plan.v4`.) The plan file and the saved plan become version 3 under the new key `rp.plan.v3` (EV19). The first start after the upgrade reads `rp.plan.v2` once and writes it to `rp.plan.v3`, leaving `rp.plan.v2` as it was; nothing else is converted (EV2, EV13). After a rollback the older app reads `rp.plan.v2` and opens the plan as it was before the upgrade.

#### Engine

* **Normalizing.** `normalizeAssets` resolves every `When` and builds `assetEvents` with two new kinds: `inherit` (like a purchase with no cash out; the value is also the tax cost) and `renovation` (adds `addsToValue` to the value; on a cottage or rental also adds the cost to the tax cost). A new `normalizeEvents` builds `cashEvents` in nominal dollars: today's dollars × inflation to that year, except life insurance (fixed) and repeats with `growsWithInflation` off (fixed from their first year).
* **The year.**
  * **Money in:** tax-free amounts join the cash the year starts with, like sale proceeds, and are placed by recipient: `saleProceedsByOwner` is widened into cash in by owner, which `combinedShares` already uses to steer deposits, so an inheritance for one spouse is saved in that spouse's accounts by the step 6 surplus rule (see [The year solver](#the-year-solver)). A taxable amount is added to that spouse's taxable income, so it is taxed with everything else.
  * **Premiums** are living costs (EV6), paid every year the policy is in force: while the insured is alive and in the years before the one in which the insured reaches the end age (on a joint policy, the older spouse); on a joint first-death policy, while both are alive; on a second-death policy, while either is.
  * **The payout** is in the insured's death year (first death for a joint first-death policy, second for a second-death policy), only if the policy is still in force then: a death in the year the insured reaches the end age doesn't pay. With a survivor it is that spouse's cash; otherwise it goes to a named beneficiary outside probate and adds to the after-tax legacy (EV10). No beneficiary's name is stored: "named" means paid outside the will.
  * **Paying event costs** follows EV6 in every year. In a working year, savings are drawn for event costs as they are for purchase cash, and the HELOC lends for the part of event costs savings can't cover; living costs and premiums in that year still follow A28. A cost that can't be paid in full is left out and the year worked out again without it, once per such event (EV6).
  * **The HELOC's event part.** `OwnedAssetState` gains `loanEventNom` and `loanEventDeductibleNom` beside `loanInvestNom` (EV7); only the asset code changes it. `assets.loanMonths` takes the year's event-cost gap beside the living gap. Each month the living gap draws first; the event-cost gap draws the tied HELOC, then the others, and every event-cost draw adds to that HELOC's event part. Borrowed interest is worked out for the year by EV8's formula, not month by month. A repayment reduces the event part in proportion (EV7); a sale repays all of it (D14).
  * **Rental renovations:** interest on a HELOC's deductible part (EV7: money drawn for a rental's renovation, on whichever HELOC paid) is deductible by the rental's owners in their ownership shares (ITA s. 20(1)(c)), as D20 does for money borrowed to invest. The rule is cited in `config/SOURCES.md`; it has no value of its own.
* **Second death.** A HELOC's event part is owed like the rest of the HELOC (D16). A payout with no survivor adds to the after-tax legacy and is not in the probate base.
* **The row.** `YearRow.events` holds the year's money in, taxable money in by spouse, premiums, payouts, event costs, event-cost HELOC draws, the event parts' balances and interest, borrowed interest, the event-cost shortfall, and the ids of events that happened. Estate figures from events are folded into existing estate totals, which are 0 when a plan has no events, so the protected reference tables don't change (EV15).
* **Stress tests.** `runStressTests` adds `early_death` after the existing three, only for a couple with a single-life policy on either spouse or a joint first-death policy (EV12). The test sets that spouse's life expectancy target to `planning.stress.early_death_age` when that is lower. The test passes when Goal 1 holds and the legacy goal is met, like the others. The insured is chosen by EV12's full rule (qualifying policies in force at the age, largest amount, then the older spouse, then list order). On Results it is a fourth line under Goal 3 ("Early death: Charlie dies at 70") and a fourth tab in the Charts card, like the WI11 tests, whose question reads "What if Charlie dies at 70?".

#### Screens

* **Future plans tab (new).**
  * A list in year order. Each row shows the year (and the age, when timed by age), the kind, a short description and the amount, and opens the event's editor.
  * An **Add** menu groups the kinds as Property, Money in and Money out (life insurance is added on Spending, EV21).
  * A bought or inherited property's editor has every property field (value, growth, costs, rent, mortgage, HELOC); its sale or downsize is a further row.
  * Once a run finishes, a row whose event was left out reads "Under these assumptions, savings and HELOC room can't pay this: $X short in YEAR, so it is left out of the plan" (for a repeat: "… can't pay this in N years, first YEAR, $X short"), and its editor shows the same line (EV6).
  * A sale of a property owned now is added from here and names that property. A downsize is a row here with its new price and mortgage; the home's card on Assets stays (it is owned now) and shows one line, "Downsized in 2034, see Future plans". Every property owned now that has a sale shows "Sold in 2034, see Future plans" (or "Sold at the first death" / "Sold when care starts") on its card, home, cottage or rental alike.
  * A vehicle or "other" asset from an older file (D9, D10) shows its sale here like any other, and the sale can be edited or removed; the Add menu still offers real estate only.
* **Assets tab.** It shows only `owned: 'now'` properties and drops the purchase, sale and downsize fields from their cards. A line under the list reads "Sales, downsizes and future purchases are on Future plans", with a link.
* **Spending tab.** "Life insurance" under Insurance and banking is hidden while it is $0 (and any later-phase amount is $0); with an amount, it shows with the notice "Premiums now go on the policy in Future plans" (EV13).
* **Results.**
  * The income chart already accepts markers, but Results and Withdrawals pass it only the survivor marker (`ResultsTab.tsx`, `WithdrawalsTab.tsx`); sales are not marked, though A15 describes sale markers. Stage EV passes a marker for every event that happened, sales included. Premiums never get a marker; a policy's payout does. At most one marker is drawn per year: with several events it reads "3 events", and choosing it shows the year's first future plan, in its year on Future plans (a policy's payout: its row on Spending). Text in a chart can't be reached by keyboard, so the year's breakdown has a link, "What's planned", that does the same.
  * The existing borrowing warning (D11) also fires when the HELOC lends for an event cost.
  * **Retirement income breakdown (A18):** money-in rows "Future plans: money in" and "Life insurance payout", with "Borrowed for future plans" beside "Borrowed against property", each shown only in a plan that has it ("Borrowed for a purchase" is gone, since PU1 leaves it always 0); money-out row "Future plans: costs" (paid costs only; a cost left out is not in it), with premiums as a line under the spending need. In + not covered = out still holds, because two figures stay outside the totals, as labelled lines below the identity in the D19 "of which" style: "Not in the totals: left out, can't be paid $X; interest the HELOC lent on future-plans borrowing $Y". The audit workbook's Year by year sheet shows them the same way. `tests/e2e/cross-tab.spec.ts`'s row count changes with the new rows.
  * **Estate chart:** a bar "Life insurance to beneficiary (outside probate)" before the after-tax legacy, so the waterfall still reaches it.
  * **Goal 1:** a short year caused only by an event names it under the strip ("2031: renovation left out, can't be paid").
  * Every new notice follows the house style for results, "On these numbers, …" (WI10, changed by UX22).
  * New notices: an event cost left out because savings and HELOC room couldn't pay it (event, year and amount), a HELOC drawing to pay interest on its event part (year), a term policy that ends before the insured's planned death, Early death skipped, and an event that can't happen.
  * Goal 3 counts the tests run: "x of 4" when Early death runs, "x of 3" otherwise (EV12).
* **Settings.** It gains "Early death: age" beside the other stress test sizes.
* **Saved scenarios.**
  * Compare scenarios lists events that differ, matched by id. Its stress-test row shows "x of y" and ranks by the share passed (SC18 as amended by EV12): 3 of 4 is behind 3 of 3, and equal shares tie.
  * The sale, downsize and purchase fields are grouped under Future plans instead of Assets.
  * Each event's editor has **Copy to other scenarios** (EV16): a list of the other scenarios to tick, each marked "has it", "has a different version" or "doesn't have it". Copying replaces that event in a ticked scenario, or adds it. A renovation or tied cost whose property the target lacks is not copied there, and the list says why. A shared edit in another scenario (a birth year, SC3) that moves an age-timed event past a rule (one home, 6 properties) shows a readiness message in that scenario, and Compare marks it Incomplete. In the copy list, a scenario already at 6 properties or 20 events is marked "No room". Copy is offered for every `futureEvents` item and for a property bought or inherited later (with its sale or downsize, through `copyProperty(assetId, scenarioIds)`). A sale or downsize of a property owned now is a field of that property and is not copied on its own; Stage SC's deferred SC4 covers it.

#### Config

`planning.stress.early_death_age`: a new key, value **70** (an age, `unit: 'age'`, not indexed), source "author decision (EV12, 2026-12-22)" like the other stress test sizes, validated by the author before commit EV-6. It is added to the design's Config contract, `src/engine/config/keys.ts` and `config/SOURCES.md` together.

### Purchases that can't be paid (PU)

Designed and built 2026-12-23 (PU1 to PU7). It replaces the parts of A9 and of older passages that describe a purchase shortfall or purchase debt.

*   **Which purchases:** a property bought later, and the new home of a downsize. An inherited property costs nothing and is not affected.
*   **Paying (PU2):** the cash needed (price and closing costs less any new mortgage) comes from the year's cash and savings, in working years too (A28). What they can't pay draws HELOCs in list order (D4), month by month like an event cost, up to each limit. The property being bought can't lend for its own purchase, and in a downsize neither can the home being sold, whose HELOC the sale repays (D14). What a HELOC lends for a rental is recorded under that rental, so its interest is deductible while the rental is held (EV7).
*   **Judging (PU1, PU6):** `solveYear` first works out the year with every purchase and event cost. If all are paid in full, that is the year. If not, it judges them one at a time in PU6's order: each is kept if it can still be paid in full together with those already kept. The year is then worked out again without the rest.
*   **Left out:** no price, closing cost, new mortgage, rent or costs. The property is never held, so its later sale, renovation and HELOC have no effect. The amount it was short, from the first working-out, joins `events.unaffordableNom`, and the year is short. If the gap fell on other costs in that first working-out, the amount is what was missing when it was judged. `events.leftOutNom` holds each one's amount, by id.
*   **A downsize left out (PU3):** neither its sale nor its purchase happens. The sale's gain, selling costs and loan repayments don't happen either.
*   **A separate sale and purchase (PU5):** the sale stands. The notice `no_home_after_sale` fires when the home has been sold, the purchase of another home is left out, and no home is held afterwards: "Under these assumptions, the plan has no home from 2034: the current one is sold and the new one can't be paid in full. It counts no rent; rent can be entered as a living cost on Spending."
*   **The downsize limit (PU4):** `downsizeLimits(inputs, cfg)` gives, by property id, the home's value on January 1 of the move, as the engine grows it, with the value earlier renovations add, in today's dollars. A price above it, by more than $1, is refused by readiness with "Use $720,000 or less: what the home would be worth in 2034, in today's dollars" (rounded down to the nearest $1,000, so the amount named is always accepted). The check is in readiness, **not** in the plan schema: a schema rule would make a saved plan with a higher price unreadable. It uses the plan as entered; a stress test with other inflation doesn't repeat it.
*   **Stress tests:** each run judges its own purchases, so a purchase the plan can just pay can be left out in a test and fail it.
*   **On screen:** the property's row and editor on Future plans say "Can't be paid · left out" and the amount, as an event's do. Goal 1's note names the property. The message above the goals uses RA14's "a future plan can't be paid" cause. "Purchases short by" under the goals, and purchase debt on Estate and its chart, go away.
*   **Unchanged:** the inputs, the plan file version (3) and `config/`. `purchaseShortfallNom` and `purchaseDebtNom` stay in the rows, always 0, so the other reference files keep their columns (as A29 did for yields).

**Alternatives turned down by the author (2026-12-23):**

*   **Savings only, no HELOC:** simpler, but leaves out purchases people could make, and treats a cottage differently from a renovation.
*   **A warning instead of a limit on a downsize's price:** the author asked to prevent it.
*   **Treating a same-year sale and purchase of a home as one move:** it would keep the household housed; the author chose to sell and warn.
*   **Rebuilding the reference plan with its inputs unchanged:** the rental would drop out, and no reference plan would test a property bought later.

**Risks:**

*   Plans with a purchase savings can't fully pay start failing Goal 1, and their legacy changes: up without the debt, down or up without the property. This is the purpose; the notice says why.
*   After PU5's sale with no purchase, later years look better than they should, because no rent is counted. The notice is the only guard.
*   A year with several costs is worked out once more per cost. The limits (6 properties, 20 events) bound it; the timing check covers a plan at both limits.

### Changes to the home (HC)

Built 2026-12-23 (HC1 to HC9). All inputs here are per scenario (SC3), not shared.

**Inputs,** all optional, on the home (`OwnedAssetInput`):

| Field | Meaning | Rules |
|---|---|---|
| `rentOut: { when, rentMonthlyToday, otherExpensesYearToday? }` | Rented out from January 1 of `when` (HC2) | Home only; after its purchase and within the plan's years; not with `downsize`; not with a reverse mortgage (HC3) |
| `sale`, as today | With a `downsize` or `rentOut`, the later sale (HC1, HC2) | A year or an age must be after that step. "At the first death" and "when care starts" are allowed: if that comes first, or in the same year, the sale wins and the other step never happens |
| `laterSellingCostPct` | Selling costs of the sale after a downsize, as a share of the price | Only with a `downsize` and a `sale`; the limits of A30 |
| `housingAfter: { rentMonthlyToday } \| { none: true }` | Where the household lives once this home is left for good (HC5) | Home only; needs a `sale` or `rentOut`. "We'll buy another home" is not stored: it adds a home bought in the same year |

The rule that at most one home is held in a year counts a rented-out home as a home only until its move.

**In the engine:**

*   **The move (HC2, HC7):** `normalizeInputs` adds a `rent_out` event, judged after the year's sales and before its purchases. The asset keeps its id, value, growth, owners, mortgage and HELOC. Its state's kind becomes `rental` and its tax cost becomes its value that day. No money moves and no gain is recorded.
*   **From that year:** it follows a rental's rules through its state's kind: rent, yearly costs, other expenses and mortgage interest make its operating income; a renovation raises its tax cost; a sale or the last death taxes its gain. Before the move, its rent is 0. Its mortgage interest is deducted from the move on (HCR-1).
*   **Its HELOC** stays, at the same limit. Interest on money borrowed for living costs stays non-deductible (D13).
*   **Kept at home (HC4):** when a home bought in the same year is left out (PU1), the `rent_out` event is skipped too. It is not tried again. The year is short, as PU1 says.
*   **A sale after a downsize (HC1):** a plain sale of the same asset in its later year, with `laterSellingCostPct`. If the downsize was left out (PU3), it sells the home still owned (HC6), with the same later selling costs.
*   **Housing rent (HC5):** `housingAfter.rentMonthlyToday` × 12, growing with inflation, from the year the home is left. It is counted in each year in which no home is held and a living spouse is not in care, and stops once another home is bought. It is paid the way a home's yearly costs are, in full after a death, and is never scaled by the spending steps. The row gains `housingRentNom`.

**On screen,** as in the approved mockups, with these additions:

*   "Sell it" asks where the household lives next, too. The mockups say so only for the other two choices.
*   "We won't pay for housing" also covers people who already entered rent: "For example, living with family, or rent already in your spending". Without this, those plans would count rent twice.
*   Future plans shows one row for each step, and "Sell or downsize" in the Add menu becomes "Sell, downsize or rent out". Other property still offers only a sale.
*   Assets shows a rented-out home under its own name, with "Rented out in 2036, see Future plans".
*   Spending's totals and "Non-home spending" in Compare scenarios count housing rent as a home cost. A stage on Spending splits in the year that rent starts, changes or stops ("Later years, paying rent"), so a move part way through it shows. A rented-out home's costs count in neither row of Compare scenarios (SC20).
*   EV16's copy to another scenario takes the new fields with the property.

**The notice:** a second code, `no_home`, covers every other case, so PU5's `no_home_after_sale` keeps its own wording and link. It fires when the plan starts with or buys a home, a later year has no home and someone living at home, and `housingAfter` is missing. Its wording: "Under these assumptions, the plan has no home from 2036 and counts no rent, so results look better than they would with housing costs." Future plans shows it from the inputs alone, with a button for each answer. It has no link to "How this works" (HW6).

**Saved plans:** results don't change until a new field is used. A plan that already sells its home without another gets the new notice.

**"How this works" (HW9):** entry 12, `property_tax`, said the home is always tax-free, so its text changes; entries 6 and 11 change by a phrase each (the home you live in; HC4). "Not in the planner" gains the 45(2) election. The author approves both wordings before anything is pushed.

**Sources,** read 2026-12-23, to be cited in `config/SOURCES.md`, "Rules without numbers":

*   Change of use: the CRA's [rental income guide, T4036](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), and [folio S1-F3-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html). HC-1 reads both in full and records the paragraph.
*   Interest: [folio S3-F6-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plan-folio-6-interest/income-tax-folio-s3-f6-c1-interest-deductibility.html), paragraph 1.35: the current use of borrowed money counts, not its original use.
*   Reverse mortgage: a lender's page, [CHIP](https://www.chip.ca/reverse-mortgage-resources/reverse-mortgage/pay-back-reverse-mortgage/). No government page was found.

**Alternatives turned down:**

*   **Keep the workaround and only explain it:** a sale and a purchase in one year give the same tax, but repay the mortgage and HELOC, and are hard to find. The author asked for built-in choices.
*   **Repay a reverse mortgage from savings on moving out:** turned down by the author (HC3); it can be added later.
*   **Rent the home out even if the next one can't be paid for:** turned down by the author (HC4).
*   **Checking with worked examples only:** turned down by the author (HC9).
*   **Turning a rental or cottage into the home:** not asked for, and its tax is split by years (BA-2). Out of scope.

**Risks:**

| Id | Risk | What is done |
|---|---|---|
| HCR-1 | No CRA page found says outright that the interest on an existing home mortgage is deductible once the home is rented. The folio's "current use" rule points that way. If it isn't, the plan shows too little tax while the mortgage lasts. | Recorded as an assumption in `config/SOURCES.md`, and said in entry 12's new wording |
| HCR-2 | The form is nearly two phone screens long with everything on. | The later sale stays hidden until switched on |
| HCR-3 | More plans get a notice they didn't have. | It is accurate, and one tap answers it |
| HCR-4 | An asset's kind can now change during the plan, and code that reads it from the inputs would treat a rental as a home. | HC-1 checks every use of `kind`; an invariant holds that a rented-out home never has a tax-free gain |

### How this works (HW)

Designed and built 2026-12-23 (HW1 to HW11). No engine result, input, saved plan or `config/` value changes.

**The page,** top to bottom, as in the approved mockup:

1.  **"This is a sketch, not a full plan":** what it works out closely, and what makes it a sketch. The second list keeps About's limits: not financial, tax or legal advice; not precise enough for urgent or critical decisions; one view among several; Ontario only; what is entered stays in the browser. About's "with more detail than most free tools" goes: nothing backs it up.
2.  **"In your plan":** links to the entries whose mark is on and that don't apply to every plan. With no plan, the box is left out. With 2 or more scenarios, it names the open one.
3.  **"How a year is worked out":** six steps.
4.  **"Choices that affect every plan"** (entries 1 to 6), then **"Choices that depend on your plan"** (7 to 14).
5.  **"Not in the planner":** the larger things left out, said not to be a complete list.

**An entry** (`src/ui/content/howItWorks.ts`) has a stable id, a title, a direction (`more`, `less`, `either` or `rule`), "What the tool does", "Why", "In real life", the decision ids it describes, and the test that proves it. The ids and the test are not shown. A text that differs for one person has a second version: a one-person plan has no first death and no "you both work" (Stage S). Figures that come from the plan or from Settings are read with the plan's own changes, never typed.

| # | Entry id | Decisions | Direction | "In your plan" is on when |
|---|---|---|---|---|
| 1 | `steady_returns` | O3, O1 | either | Always: the mix's return before fees, and inflation |
| 2 | `set_deaths` | O2, EV20 | either | No mark |
| 3 | `spending_steps` | O27, C1, C2 | less | Always: whether care costs are entered |
| 4 | `cpp_entered` | O10 | less | Someone's retirement age is under 65, or their CPP is blank |
| 5 | `one_order` | O7 | more | Always: the chosen order's name |
| 6 | `tax_at_death` | O23, A12, BA-3 | less | No mark |
| 7 | `taxed_when_sold` | A29 | less | A non-registered balance is above 0: the total |
| 8 | `working_years` | A26, A28 | rule | Everyone in the plan still works in its first year: until when |
| 9 | `borrowing_covers` | D1, D3, D4, D11 | rule | A property has a HELOC or reverse mortgage |
| 10 | `invest_loan_kept` | D20 to D23 | either | A HELOC has an amount owed for investments: the amount |
| 11 | `all_or_nothing` | EV6, EV8, PU1 to PU5 | either | A later purchase, a downsize, a renovation or an extra cost is entered: the first one |
| 12 | `property_tax` | A11, A30, BA-1, BA-2 | either | A home, cottage or rental is entered |
| 13 | `harsh_tests` | WI3, WI11, EV12, EV20 | rule | Always: how many tests run |
| 14 | `insurance_pays` | EV9, EV10, EV20 | either | A policy is entered: when it ends, if before the planned death |

The directions were checked in HW-4 (result below). A mark says what is in the plan, never whether the result is good.

<a id="how-this-works-links"></a>**Links.** Each reads "Why?" with a full name for screen readers ("Why? Money borrowed to invest is never paid down"), and opens the page at that entry with its heading focused. A typed map in the content file gives every goal, stress test and warning code an entry or `none`, so a new code doesn't compile until someone chooses.

| From | To |
|---|---|
| Goal 1 | `borrowing_covers` |
| Goal 2 | `tax_at_death` |
| Goal 3 and each stress test's chart | `harsh_tests` |
| Estate chart, while money borrowed to invest is owed at the end | `invest_loan_kept` |
| `borrows_against_property` | `borrowing_covers` |
| `event_left_out`, `event_interest_borrowed`, `no_home_after_sale` | `all_or_nothing` |
| `large_registered_at_second_death` | `tax_at_death` |
| `rrif_forced_income`, `money_locked_in_lira` | `one_order` |
| `term_ends_before_death`, `early_death_skipped` | `insurance_pays` |
| `money_runs_out`, `oas_clawback`, `legacy_missed`, `bridge_years`, `survivor_tax_jump`, `optimistic_returns`, `gis_lost_to_oas_deferral`, `event_no_year`, `no_home` | none: their own text is enough |

`no_home_after_sale` was added after the author chose HW6; it follows the other purchase notices.

**Opening it (HW7).** The page is drawn over the app in a layer that fills the screen, with Close always in view. The app under it is inert and doesn't scroll. The phone editor's handling of Back (`FullScreenEditor` in `phone.tsx`) becomes a shared hook that both use. Focus goes to the page's heading, or to the entry's; closing returns it to the link that was used.

**Checking the directions (HW4),** before release. The figures are worked out in scratch files and recorded in `docs/reviews/`, not shown on the page:

*   **Entry 3:** run the sample plan with spending that never slows, and with a care period. Both should leave less.
*   **Entry 4:** find what Service Canada's estimate assumes, from its own page, then run a plan with a CPP lowered for years without pay.
*   **Entry 5:** compare each fixed order with one switch between orders at the best year. If no switch beats the best order by more than $1,000, the tag becomes "Could go either way".
*   **Entry 6:** work out probate at the first death on assets owned by one person, with the rate in `config/`.
*   **Entry 7:** work out by hand a non-registered account whose interest and dividends are taxed each year, for a bond-heavy and a stock-heavy mix, and compare with the planner's.

**Result (2026-12-23):** entries 5, 6 and 7 keep their tags; entries 3 and 4 became "Could go either way". The figures are in [how_this_works_directions.md](../reviews/2026-12-23/how_this_works_directions.md).

**Alternatives turned down by the author (2026-12-23):** fewer entries (nine); tags about goals overall, which mix three measures; a menu item or a tab of its own; links from the goals only.

**Risks:**

*   **An entry goes out of date when the engine changes.** The named test and the AGENTS.md rule catch most of it; wording can still drift.
*   **The page reads as full disclosure.** It says twice that it isn't a complete list.
*   **It is long:** about 1,780 words, or 10 phone screens. Most readers should arrive at one entry through a link.
*   **O20 is still open:** the disclaimer and FSRA check now covers this page too, before the link is shared beyond testers.

### Results and comparisons (O13)

#### Result definitions

*   **Spending covered:** whether after-tax cash meets the spending need in every year of the plan. If not, the result shows the first shortfall year and the total shortfall. It is labelled "assuming deaths at the target ages and the same return every year", followed by one sentence: "Real markets go up and down, and many sequences of returns would leave you with less than this." Whether the legacy goal is met is reported separately. A plan whose spending is covered only narrowly is flagged by the "Money runs out" near-miss warning ([Design values](#design-values-version-1)).
*   **Lifetime tax, pay included (SC14, the Compare scenarios table only):** lifetime tax plus `payTaxToday`, the income tax on pay in each working year, summed the same way. **Lifetime tax:** federal and Ontario income tax, the OAS clawback, final-return tax and probate, summed in today's dollars: each year's amount is divided by that year's display deflator before it is added. `runPath` adds up both sums, `lifetimeTaxNom` and `lifetimeTaxToday`, as plain numbers; this is the one place inside `project/` that uses the deflator, and it does not import the `TodayDollars` type. `totalShortfall` follows the same rule. Tax on pay is not part of it: pay is counted after its income tax and payroll deductions (A8). While anyone in the plan is paid, the screens say so (author, 2026-12-04): the Withdrawals cards have a note, the breakdown names the tax line "Tax on other income" in a year with pay, the income chart's legend and table read "Tax, not counting tax on pay", and the Tax chart's note and table caption say tax on pay is not included; the glossary entry says the same.
*   **After-tax legacy:** what the estate passes on after the second death, after final-return tax and probate (see [Death and estate](#death-and-estate-o12-o23)), in today's dollars: valued on December 31 of the second death year, so with the next year's deflator (AR2-R1). The strategy cards label it "Money left"; this document always calls it the after-tax legacy.
*   **Clawback years:** household years in which either spouse pays any clawback.

#### Comparisons

*   **Variants:** each run also computes, at the same returns:
    *   the placement baseline (with each account's own mix, AR-S3, the default and only mode on the screens, it is the plan itself, so it shows nothing; it stays for the engine's presets);
    *   the withdrawal strategies the user did not choose (see [Withdrawal strategies](#withdrawal-strategies-o7-o8)).

    A variant identical to the user's choice reuses the user's result. Each comparison reports lifetime tax paired with the after-tax legacy. When the two move in opposite directions, the app says so and explains why. Explanations are fixed templates, not generated text. The strategy comparison is shown on the strategy cards, against "Registered last"; there is no separate comparison box.
*   **The first year's sale** (with each account's own mix, AR-S3, the plan starts from the entered holdings, so this only applies to the engine's presets): the first rebalance sells some of the user's own non-registered positions to reach the preset's holdings. The tax on that year-one sale is shown as a separate line, and the placement comparison leaves it out, so the comparison shows only what the placement is worth from then on.
*   **No shape comparison:** with steady returns a safer growth-to-safety shape only lowers returns, so a comparison would always favour more stocks. The Savings tab says so instead of showing one.
*   **Detail:** the user's plan returns every row and every account, for the charts and their table views. The other strategies return summary numbers plus, per year, income by source, tax, amount moved to the TFSA and the spending need, so the Withdrawals chart can switch strategy without a rerun. The placement baseline returns summary numbers only.

#### Advice wording

All result text is conditional and comparative. Strategy, shape and preset names are descriptive, not "best" or "optimal". The disclaimer appears on first run and in every export (no longer in the footer: author, 2026-12-15); placeholder text is in `src/ui/content/disclaimer.ts` until O20 sets the final wording.

### Warnings (O14)

*   **Definitions:** each warning is one code object in `src/engine/warnings/definitions.ts`, holding its explanation (its check is in `evaluate.ts`), basis (the plan's results, or inputs), years covered, scope (per spouse or household), unit and related inputs. `warnings.json` holds only the numeric triggers and nudge steps. Repeated years collapse into one line ("first at 72, for 6 years").
*   **Starting set (8, now 18):** listed with their triggers in [Design values](#design-values-version-1). Not in version 1: "low chance of success" (it needs variable returns), "next tax bracket", "unbalanced incomes" and "contribution room exceeded" (covered by the bracket-filling strategy and the comparisons), and "high early withdrawal rate" (it would fire for intentional bridge-year draw-downs).
*   **Computed tips:** for a warning measured on the plan's results, the engine reruns the plan once with each related input nudged up and once nudged down by its configured step. It ranks the inputs by how much they move the warning and shows the top three with the size of the effect. Wording is always conditional: "Under these assumptions, delaying OAS by 2 years removes 4 of 6 clawback years."

#### Warning contract (M1, approved by the author 2026-12-03)

This closes Known gap M1: the `Warning` type, `warningFacts` and, for each warning, what it checks, whom it is about, which years it counts, the number its tips move and the inputs it links to. Text is built by the engine from each definition, so the screens only lay it out.

```text
WarningCode = 'money_runs_out' | 'oas_clawback' | 'rrif_forced_income'
  | 'large_registered_at_second_death' | 'legacy_missed' | 'bridge_years'
  | 'survivor_tax_jump' | 'money_locked_in_lira' | 'borrows_against_property'
  | 'optimistic_returns' | 'gis_lost_to_oas_deferral'
  | 'event_left_out' | 'no_home_after_sale' | 'no_home' | 'event_interest_borrowed'  // Stages EV, PU, HC
  | 'event_no_year' | 'term_ends_before_death' | 'early_death_skipped'

Warning {
  code: WarningCode,
  basis: 'plan' | 'inputs',                  // plan: from the user's plan's rows; inputs: from the inputs alone
  scope: 'household' | 0 | 1,                // a spouse index when it is about one spouse
  years: number[],                           // calendar years it fires in, ascending; [] for an inputs warning
  when: string,                              // the collapsed years: "in 2041", "first in 2041 (age 64), for 6 years"
  measure: number,                           // what tips move, in `unit`; larger is worse
  unit: 'years' | 'dollars_today' | 'points',
  title: string, text: string,               // from the definition, conditional wording
  inputPaths: string[]                       // the related inputs (none of a one-person plan's empty second slot); the screen links to the first
}
PlanSummary.warningFacts: { [code in WarningCode]?: number }   // each plan warning that fires: its measure
```

*   **Where they are worked out:** `WarningScan` in `src/engine/warnings/evaluate.ts` checks each year of a run as it is made; `evaluate` writes the user's plan's findings as `Result.warnings`, in `ORDER` (`definitions.ts`). `factsOf(findings)` fills each `PlanSummary.warningFacts` (the plan, every strategy and the placement baseline) with the measure of each plan warning that fires, so the change summary and the tips compare warnings without re-reading rows. Dollar amounts are compared in today's dollars (÷ the year's deflator); thresholds that are rule values (the OAS recovery threshold) are read for each year from the config, never typed in.
*   **Collapsed years (`when`):** one year: "in 2041"; several: "first in 2041, for 6 years" (years counted, not a span). A spouse warning adds that spouse's age in the first year: "first in 2041 (age 72), for 6 years".
*   **The first eleven warnings** (triggers from `warnings.triggers`, in today's dollars; the seven notices added since are in [Future plans contracts](#future-plans-stage-ev-data-contracts), PU3 and HC):

| Code | Fires when | Scope | Years | Measure (unit) | Related inputs |
|---|---|---|---|---|---|
| `money_runs_out` | Every year is covered (`goals.spending.met`), and at the end of some year before the second death year, and not while every living spouse still works (author, 2026-12-04), the accounts' total balance (not property) is less than `years_of_spending` × that year's spending need | Household | Each such year | Years (years) | Active-years spending, retirement years, CPP and OAS start ages, survivor percentage; returns (see Tips) |
| `oas_clawback` | In a year the spouse receives OAS, their taxable income is within `near_today` of the OAS recovery threshold, or above it | Per spouse (one warning per spouse that fires) | Each such year | Years (years) | That spouse's OAS and CPP start ages, retirement year, the bracket level (when "Fill lower brackets first" is chosen), active-years spending |
| `rrif_forced_income` | In a year no one works, the year's forced draws (RRIF and LIF minimums, and the bracket top-up) are above 0 and the surplus is more than `above_need_today` | Household | Each such year | Years (years) | The bracket level, CPP and OAS start ages, active-years spending, survivor percentage |
| `large_registered_at_second_death` | The registered balances taxed on the final return (`estate.deemedRegisteredNom`) are more than `above_today` | Household | The second death year | That balance (dollars_today) | The bracket level, CPP and OAS start ages, active-years spending, retirement years |
| `legacy_missed` | `goals.legacy.status` is `missed` | Household | The second death year | The amount below the goal (dollars_today) | Active-years spending, survivor percentage, retirement years, CPP and OAS start ages |
| `bridge_years` | A shortfall in a year after the first retirement (while every living spouse works, savings are not drawn for living costs, A28) and before both spouses' CPP and OAS have started | Household | Each such year | Years (years) | Retirement years, CPP and OAS start ages, active-years spending |
| `survivor_tax_jump` | The survivor's average tax rate (tax ÷ taxable income) in the first full year alone is more than `rate_points` above their rate in the last year as a couple | The survivor | That first year alone | The rise (points) | Survivor percentage, the bracket level, CPP and OAS start ages |
| `money_locked_in_lira` | A shortfall in a year after the first retirement while a LIRA (or a DC pension held as one) still holds money because its owner is below its conversion age; one warning per such account | That account's owner | Each such year | Years (years) | That account's conversion age |
| `borrows_against_property` | Some year draws on a HELOC or reverse mortgage (`goals.spending.met` still holds, D11); no trigger value, so `warnings.triggers` is unchanged | Household | Each year with a draw | What is owed on property loans at the end of the plan (dollars_today) | Active-years spending, retirement years, CPP and OAS start ages, each borrowing asset's `borrowing` |
| `optimistic_returns` | Any return override is above its limit (FP Canada + `planning.override_margin`); one warning lists every such class | Household | — (inputs) | — | `investing.returnOverride` |
| `gis_lost_to_oas_deferral` | The spouse's OAS starts after 65 and the plan pays them GIS in the first year their OAS is paid; the engine reruns the plan once with that spouse's OAS at 65, and the warning fires when their OAS + GIS + GAINS over the plan, in today's dollars, is higher in that run (GS5; no trigger value) | That spouse | From the year they turn 65 to the year before their OAS starts | The difference (dollars_today) | That spouse's OAS start age |

*   **Texts** (examples, in the wording before UX22; every text is conditional): "Under these assumptions, savings fall below 3 years of spending, first in 2058, for 4 years." "Alex's income is within $5,000 of the OAS clawback threshold or above it, first in 2042 (age 70), for 6 years." "The LIRA lira-0-1 holds $210,000 until Alex turns 71 while spending is short, first in 2033 (age 60), for 3 years."
*   **GIS and OAS deferral text:** "Sam would get GIS once OAS starts. GIS isn't paid while OAS is deferred, and deferring doesn't raise it. Under these assumptions, starting OAS at 65 pays about $41,000 more in OAS, GIS and GAINS over the plan." Its measure already comes from a rerun, so it gets no tips.
*   **Tips (`runTips`):** only plan warnings get tips; `optimistic_returns` and `gis_lost_to_oas_deferral` have none (it links to the returns on the Savings tab).
    *   **Nudges:** each related input is moved once up and once down by its step in `warnings.nudge_steps`: active-years spending × (1 ± `spending_active_pct`), every category or the one total; each spouse's CPP start age, OAS start age and retirement year ± 1 year (`cpp_oas_start_years`, `retirement_year`); the survivor percentage ± `survivor_pct_points`; the bracket level to the other level. A nudge outside the input's range in the plan schema (CPP 60–70, OAS 65–70, a retirement year in the plan's years, survivor 0–100%) is skipped.
    *   **One run per nudge:** every distinct nudge is run once (the user's strategy and preset, summary detail), and every warning is read from that run's `warningFacts`; about 20 runs for a couple.
    *   **Effect and ranking:** effect = the warning's measure in the plan − its measure in the nudged run (0 if it no longer fires). A nudge that makes spending not covered when it was covered is dropped. Each warning shows at most three tips, the largest effects first, effects above 0 only; ties keep the order of the nudge list. Text: "Under these assumptions, delaying Alex's OAS by 1 year removes 4 of 6 clawback years."
    *   **Returns (money runs out only):** one more run with every class's return lowered by `planning.override_margin`. It is not a fix, so it is never ranked; it is shown under the tips as a sensitivity line: "With returns 0.5 point lower, savings fall below 3 years of spending in 9 years."
    *   **The LIRA's conversion age:** for `money_locked_in_lira`, the engine reruns the plan with that account's conversion age set to each age from its current value down to 55, and gives the latest age at which none of the warning's years are short: "Converting it to a LIF at 63 covers these years." If no age covers them, it says so.
    *   A rerun that fails is dropped and logged; the other tips are still returned.

### Design values (version 1)

The author's planning choices, stored in `planning.json` and `warnings.json`, each sourced as "author decision" with the date it was made.

**Growth-to-safety shapes (O26).** Change to the user's stock share, in percentage points, by years from the first retirement, joined by straight lines and held flat beyond the end points. The change is measured from the plan start, and clamping follows [Placement and the growth-to-safety shift](#placement-and-the-growth-to-safety-shift-o4-o5). Values:

| Shape (screen name) | Points |
|---|---|
| Keep my mix (`steady`) | 0 throughout |
| Get safer gradually (`gradual_shift`) | +10 at −10 years, −10 at retirement, −20 at +15 years |
| Safer around retirement (`safety_first_regrow`) | 0 at −5 years, −20 at retirement, 0 at +15 years |

**Starting mixes (O24).** Whole-percent share of each class, in the order Canadian, U.S., international, emerging, bonds, cash; the split within stocks is the same in all three:

| Mix | Shares | Stocks |
|---|---|---|
| Conservative (`conservative`) | 13/17/7/3/50/10 | 40% |
| Balanced (`balanced`) | 20/25/10/5/35/5 | 60% |
| Growth (`growth`) | 27/33/13/7/17/3 | 80% |

**Fee levels (O25).** Yearly fee, as a rate subtracted from each class's gross return: "Index ETFs" 0.20%, "Robo-advisor" 0.60%, "Mutual funds with an advisor" 2.00%. These are rough starting points the author accepted, not sourced figures; the user can pick "Custom"; Settings shows the levels read-only (P3).

**Spending phases (O27).** Slower years from year 15 after the first retirement at 70% of active spending; later years from year 25 at 60%.

**Placement presets.** Fill order for each asset class (registered means RRSP/RRIF/LIRA/LIF). Cash follows the bonds column; U.S., international and emerging-market stocks follow the global stocks column:

| Preset | Bonds (and cash) | Global stocks (U.S., international, emerging) | Canadian stocks |
|---|---|---|---|
| Bonds sheltered first | Registered, TFSA, non-registered | TFSA, registered, non-registered | Non-registered, TFSA, registered |
| Growth tax-free first | Registered, non-registered, TFSA | TFSA, non-registered, registered | Non-registered, registered, TFSA |

**Optimistic-return limit:** FP Canada's guideline for the class + 0.5 percentage point (compound return, before fees), matching the deviation margin FP Canada allows planners (FP Canada Projection Assumption Guidelines 2026, section 3 d, as cited in the `planning.override_margin` entry). The engine calculates the limit from `planning.override_margin`; it is not a config value of its own.

**Warning triggers** (dollar amounts in today's dollars):

| Warning | Fires when | Measured on |
|---|---|---|
| Money runs out (near miss) | Spending is covered every year, but at the end of some year before the second death year the household's account balances (not the home or other property) are less than 3 years of that year's spending need. It does not fire when spending is short, because Goal 1 already shows that | Plan |
| OAS clawback | A spouse's net income within $5,000 of the threshold, or above it | Plan |
| RRIF minimum forces extra income | Forced income more than $5,000 above need | Plan |
| Large registered balance at second death | More than $250,000 | Plan |
| Legacy goal missed | Below goal | Plan |
| Bridge years | Shortfall before both spouses' CPP and OAS have started | Plan |
| Survivor tax jump | Survivor's average tax rate up more than 5 points vs the last year as a couple | Plan |
| Money locked in a LIRA (AR2-L1) | Spending is short in a year while a LIRA (or a DC pension held as one) has not yet become a LIF. The warning names the account, the locked balance and the latest conversion age that would cover the shortfall. The 71 default stays (AR-S4) | Plan |
| Optimistic returns | Any override above its limit | Inputs |

**Nudge steps:**

| Input | Step |
|---|---|
| Active-years spending (every category's monthly amount, or the one total; input path `spending.active`) | ±5% (the `spending_active_pct` nudge step; renamed from `spending_phase_pct` by the author, 2026-12-03) |
| Expected returns (for "Money runs out" only) | every class's return lowered by `planning.override_margin` (0.5 point); down only, since a higher return would be the optimistic case |
| CPP/OAS start age | ±1 year |
| Bracket level (when "Fill lower brackets first" is chosen) | the other level |
| Retirement year | ±1 |
| Survivor percentage | ±5 points |

**Other defaults:**

*   **Life expectancy target:** the age a person of that sex has a 25% chance of reaching, from FP Canada's Projection Assumption Guidelines. The guidelines give this by current age (rows every 5 years from 20 to 100), so `planning.life_expectancy.female` and `.male` are age tables. The default for each spouse uses the row at or below their current age (for example, age 63 uses the 60 row). A note next to the input says a lower target raises the risk of outliving the plan.
    *   **Filling the default:** `defaultLifeExpectancy(sex, age, cfg)` in `src/state/defaults.ts`, with age = `planStartYear` − birth year. The store fills a spouse's target once, when both birth year and sex are set and the target is still empty; it never replaces a value the user typed, and a later change of birth year or sex does not change it. Above the table's last row (100) the last row applies; the default is never below the current age + 1.
*   **Survivor spending:** 70%. A single person needs about 1/√2 ≈ 71% of a couple's spending to keep the same standard of living, according to the square-root household equivalence scale. The Estate tab gives this reason in one line.

### Data contracts

(Stage EV, built, adds `futureEvents`, `When` and `EventWhen`, the HELOC's event parts and `YearRow.events`: see [Future plans (EV)](#future-plans-ev); the contracts are in [Future plans (Stage EV) data contracts](#future-plans-stage-ev-data-contracts).)

**Where each stage's additions are:** Stage A in [Assets (Stage A) data contracts](#assets-stage-a-data-contracts); Stage D in [Stage D (borrowing) data contracts](#stage-d-borrowing-data-contracts); Stage C, GIS and What if in their own sections ([Long-term care](#long-term-care-stage-c), [GIS and GAINS](#gis-and-gains-stage-g), [What if](#what-if-wi)); Stage SC in [Saved scenarios (Stage SC) data contracts](#saved-scenarios-stage-sc-data-contracts).

Definitions in a TypeScript-like notation; `src/engine/types.ts` is the code form. Money fields ending in `Today` are in today's dollars and fields ending in `Nom` are in future dollars. The fields are plain numbers named by that suffix; the branded types `TodayDollars` and `FutureDollars` in `src/engine/units.ts` mark the two sides of the conversions, and the lint rule in [Units and conventions](#units-and-conventions) keeps `TodayDollars` out of the year-by-year code. Validation ranges are in brackets.

```text
PlanInputs {
  schemaVersion: 1
  planStartYear: number [current year]                 // the year the values are entered; stored, not rechecked on load
  spouses: [SpouseInput] | [SpouseInput, SpouseInput]   // one person or a couple (Stage S, S2)
  accounts: AccountInput[]                  // at most 8 per spouse
  dbPensions: DbPensionInput[]              // at most 2 per spouse
  spending: {
    mode: 'by_category' | 'one_total',
    monthlyTotalToday,                       // used when mode = 'one_total'
    categories: { [categoryId]: {
      monthlyToday,                          // active years
      laterOverrideToday?: [slower: number | null, later: number | null] } },
    phases: [{ fromYear: number, keepPct: [0..100] }] x2   // slower, later;
                                             // fromYear counts from the first
                                             // retirement year (year 0);
                                             // 0 < slower.fromYear < later.fromYear;
                                             // keepPct of active
  }
  estate: { survivorPct [40..100], legacyGoalToday }   // the home is an owned asset (Stage A)
  investing: { mixId: 'conservative' | 'balanced' | 'growth' | 'custom',
               mix: { [assetClass]: pct },   // whole numbers summing to 100
               shapeId: 'steady' | 'gradual_shift' | 'safety_first_regrow',
               presetId: 'own_mix' | 'bonds_sheltered_first' | 'growth_tax_free_first',
               rebalance: boolean,
               returnOverride?: { [assetClass]: rate },
               feeLevel: 'index_etf' | 'robo' | 'advisor' | 'custom',
               customFee?: rate,
               mixFromAccount?: string }  // the account every mix follows (AR2-S1); screens only:
                                          // the store copies its mix into each account
  withdrawal: { strategyId: 'registered_last' | 'fill_brackets' | 'early_rrsp',
                bracketLevel: 'first_bracket' | 'oas_threshold' }
  ruleOverrides?: RuleOverrides             // from Settings: { [ruleKey]: { value, defaultTaxYear } }
}
SpouseInput {
  name: string,               // shown on the Household tab
  birthYear [1930..planStartYear − 20] (A25), birthMonth [1..12], sexAtBirth: 'F' | 'M',
  retirementYear, lifeExpectancyTarget [60..105],
  cppAt65Today?,             // monthly estimate at 65, as My Service Canada shows it
  cppAtStartToday?,          // or the estimate at cppStartAge (AR-H2); one of the two is required;
                             // an empty screen field uses federal.cpp.average_at_65
  cppStartAge [60..70], oasStartAge [65..70],     // both 70 in a new plan (AR-W2)
  yearsInCanadaAt65? [0..47],
  arrivedInCanadaYear?,      // or the year of arrival (AR-H4): years after
                             // federal.oas.residence.from_age by 65; neither means born in Canada
  workingMarginalRate? [0..0.6], afterTaxPayToday?,   // both removed in Stage A (A8)
  grossPayToday?             // or gross pay (AR-H5), which replaces both: the marginal rate on the
                             // next dollar and pay after income tax, CPP, CPP2 and EI
                             // (tax/payroll.ts); required while still working
  survivorIncome?: {         // one-person plans only: paid now after a spouse's death (S1, S3)
    cppMonthlyToday?,        // the CPP survivor benefit; rises with inflation; with the
                             // person's own CPP, capped at federal.cpp.survivor.max_combined
    dbAnnualToday?, dbIndexing?: 'full' | 'fixed' | 'none', dbIndexRate?
  }
}
assetClass = 'cad_equity' | 'us_equity' | 'intl_equity' | 'em_equity' | 'bonds' | 'cash'
AccountInput {
  id: string,                // '<type>-<owner>-<n>', e.g. 'rrsp-0-1'
  owner: 0 | 1, type: 'rrsp' | 'lira' | 'tfsa' | 'nonreg',   // DC pension money is a 'lira'
  balanceToday,              // rrsp, lira, tfsa; holdings are set by the preset
  annualContributionToday,
  positions?: { [assetClass]: { valueToday, originalCostToday } },
                             // nonreg only: needed because the first rebalance
                             // sells positions and realizes gains
  originalCostToday?,        // nonreg without positions: the cost of the whole balance (AR-S2)
  tfsaRoomToday?,            // TFSA only
  conversionAge?,            // RRSP->RRIF, LIRA->LIF [55..71]; 71 in a new account (AR-S4)
  lifUnlock50?: boolean,     // LIRA only
  mixId?, mix?,              // the account's own mix, with the own_mix preset (AR-S3)
  dcPension?: boolean        // a LIRA holding a defined contribution pension (AR-S6)
  employerContributionToday? // DC pension only: the employer's yearly contribution, not from pay (A27)
}
DbPensionInput {
  id?,                       // 'db-<owner>-<n>', never reused while any scenario holds it (SC6)
  owner, lifetimeAnnualToday, startAge, bridgeAnnualToday?, bridgeEndAge?,
  indexing: 'full' | 'fixed' | 'none', indexRate?, survivorPct [0..100]
}
YearRow {
  year, spouse[0..1]: { age, alive, cppNom, oasNom,
    gisNom, gainsNom, gisIncomeNom,          // Stage G: GIS, GAINS and the income for GIS they used
    dbNom, payNom,
    withdrawals: { [accountId]: Nom }, forcedDrawsNom, realizedGainsNom,
    taxableIncomeNom, taxNom, clawbackNom, splitShare },
  accounts: { [accountId]: { startNom, contributionsNom, depositsNom,
    reinvestedYieldNom, withholdingNom, priceReturnNom, drawsNom, endNom,
    type, owner, movedInNom } },             // E13: the year's type and owner; money moved on January 1, inside startNom
  balancesEndNom: { [accountId]: Nom },      // equals accounts[id].endNom
  cashYieldNom,                              // non-registered yield paid out as cash
  employerContributionsNom,                  // employers' DC contributions, inside accounts[id].contributionsNom, not from pay (A27)
  spendNeedNom, afterTaxCashNom, surplusNom, shortfallNom,
  estate: { deemedRegisteredNom, deemedGainsNom, finalReturnTaxNom, propertyNom,
    mortgagesNom, purchaseDebtNom, probateNom, afterTaxLegacyNom }          // all 0 except in the second death year
}
// taxableIncomeNom is always the return's taxable income (line 26000), also for
// a spouse taxed at the working rate. In a working year, afterTaxCashNom and
// surplusNom are 0: what is saved appears as deposits.
// Spouses: "spouse 1" on screen is index 0 (`owner: 0`), "spouse 2" is index 1 (`owner: 1`, "slot 1");
// a one-person plan has only index 0.
PlanSummary { spendingCovered, firstShortfallYear?, totalShortfallNom, totalShortfallToday,
  lifetimeTaxNom, lifetimeTaxToday, payTaxNom, payTaxToday, afterTaxLegacyNom, legacyIsPreTax,
  clawbackYears, savedToTfsaNom, warningFacts }  // payTax*: income tax on pay alone, summed like lifetime tax (SC14)
                                             // warningFacts: each plan warning that fires, its measure (M1);
                                             // legacyIsPreTax is false from stage 3;
                                             // lifetime tax includes final-return tax and probate
StrategyResult {                             // one per strategy, every run
  strategyId, summary: PlanSummary,
  rows: [{ year, incomeBySourceNom: { work, db, cpp, oas, registered,
           nonreg, tfsa }, taxNom, clawbackNom, savedToTfsaNom,
           spendNeedNom }]                   // for the Withdrawals chart
}
```

**Results for the screens.** `runPlan` returns a `Result`, the Worker's first message; `runTips` returns `Tips`, its second. Fields ending in `Today` are already divided by each year's deflator (`src/engine/results/`, outside the year-by-year code).

```text
Result {
  revision, appVersion,
  configStatus: ConfigStatus,                // as returned by configStatus(...)
  plan: { variantId, summary: PlanSummary, rows: YearRow[] },   // the user's plan, full detail
  goals: {
    spending: { met: boolean,
      yearsCovered, yearsTotal,              // counted from the plan start (Stage A, A6)
                                             // to the second death year, both included
      shortYears: number[],                  // calendar years with a shortfall
      firstShortfallYear?, totalShortfallToday },
    legacy: { status: 'met' | 'missed' | 'no_goal',   // 'no_goal' when legacyGoalToday is 0
      afterTaxLegacyToday, goalToday,
      differenceToday }                      // legacy − goal; 0 with no goal
  },
  strategies: [StrategyResult & { vsRegisteredLast: Comparison }] x3,
                                             // in the order registered_last, fill_brackets,
                                             // early_rrsp; the chosen one reuses `plan`
  placement: { baseline: PlanSummary,
    vsBaseline: Comparison },                // each side's lifetime tax leaves out its own
                                             // year-one sale tax
  yearOneSale: { gainsNom, taxNom, taxToday },   // the user's plan; its own line on Savings
  estate: { year,                            // the second death year
    balancesToday, propertyToday, mortgagesToday, purchaseDebtToday,   // at the end of that year
    deemedRegisteredToday, deemedGainsToday, // notes on the tax bar
    toFuture,                                // today's to the estate's own dollars (RA10)
    lifeInsuranceToday,                      // paid to a beneficiary, outside probate (EV10)
    finalReturnTaxToday, probateToday, afterTaxLegacyToday },
  warnings: Warning[]                        // the user's plan ([Warning contract](#warning-contract-m1-approved-by-the-author-2026-12-03))
}
Comparison {                                 // this variant − the other
  lifetimeTaxDiffToday, legacyDiffToday,
  oppositeDirections: boolean }              // one better, the other worse: lower tax but a
                                             // smaller legacy, or the reverse (under $1 ignored)
Tips { revision,
  byWarning: { [warningId]: Tip[] },         // at most 3 per warning, the largest effects first
  notes: { [warningId]: string[] } }         // lines under the tips that are not fixes
Tip { inputPath, change: string,             // for example "+2 years"
  effect: number, text: string }             // conditional wording ([Advice wording](#advice-wording))
EngineError { revision, appVersion,
  kind: 'integrity' | 'unexpected',
  year?, variantId?, check?,                 // from EngineIntegrityError
  message }                                  // shown with "Copy details"
```

*   **The year-one sale tax:** the first year of the plan is solved a second time with the gains realized by its rebalance set to zero; `taxNom` is the difference in household tax (income tax and clawback) between the two solves. This is done for the user's plan and for the placement baseline. The placement comparison subtracts each one's sale tax from its lifetime tax; the after-tax legacy is left as computed.
*   **Goal 1** counts every year from the plan start to the second death: working years with their living costs, and retirement years (Stage A, A6).

**Engine state.** The year solver reads and returns one `PlanState` per year:

```text
PositionState { valueNom, costNom }            // costNom used for non-registered only
AccountState {
  id, owner: 0 | 1, type: 'rrsp' | 'rrif' | 'lira' | 'lif' | 'tfsa' | 'nonreg',
  holdings: { [assetClass]: PositionState },
  openedYear?,                                 // RRIF/LIF: the year it opened (no minimum)
  lifPrevEarningsNom?                          // LIF: last year's investment earnings
}
SpouseYearState { alive, age, working, carriedLossNom,
  tfsaRoomNom,                                 // room belongs to the person, shared by
                                               // all their TFSAs
  tfsaWithdrawnThisYearNom }                   // added back to room next January 1
PlanState { year, yearIndex, spouses: [SpouseYearState, SpouseYearState],
  accounts: AccountState[], splitShare: { from: 0 | 1, share }, firstDeathYear? }
Draw { accountId, amountNom, incomeType: 'pensionEligible' | 'otherOrdinary' | 'tfsa'
  | 'nonregPrincipal', realizedGainNom }
Variant { id, strategyId, presetId: PresetId | 'same_mix' }
NormalizedInputs                               // PlanInputs with every …Today field
                                               // replaced by …Nom at the plan start
EngineIntegrityError { year, variantId, check, before: PlanState, after: PlanState }
RuleOverrides = { [ruleKey]: { value, defaultTaxYear } }
YearInProgress { state: PlanState, inputs: NormalizedInputs,
  incomeSoFar: [TaxableIncome, TaxableIncome],   // each spouse's income so far this year
  drawsSoFar: Draw[] }                           // draws already taken this year
Death { spouse: 0 | 1, year }
```

*   **Input paths:** dotted text such as `spouses.0.cppStartAge` or `accounts.<id>.balanceToday`, used by `setInput` and by warning definitions.
*   **Spending need:** the active-years yearly need is 12 × the monthly total (the sum of categories, or the one total). For the slower and later phases, each category's amount is its override if set, otherwise its active amount × `keepPct`; in "one total" mode, the total × `keepPct`.
*   **Empty plan:** the defaults in `src/state/defaults.ts`, with life expectancy and survivor percentage from the config.
*   **Reference file:** `expected-rows.csv` has one row per `YearRow`, and its header is the `YearRow` fields flattened in the order above, with dotted names:
    *   `year`; then `spouse.0.<field>` for every `SpouseYear` field, then `spouse.1.<field>`;
    *   a record keyed by account id becomes one column per account id, sorted by id: `spouse.0.withdrawals.<id>`, `accounts.<id>.<field>` (each `AccountYear` field in order up to `endNom`, all fields of one account before the next account; E13's `type`, `owner` and `movedInNom` are in no reference file) and `balancesEndNom.<id>`;
    *   Stage G's `gisNom`, `gainsNom` and `gisIncomeNom` are only in the reference files of plans that get GIS (the couple and borrowing plans); the shared check leaves them out of the others' columns and checks that GIS and GAINS are 0 there;
    *   the account ids are every id that appears in any row; a cell for an account with no entry that year is 0;
    *   then `cashYieldNom`, `spendNeedNom`, `afterTaxCashNom`, `surplusNom`, `shortfallNom` and `estate.<field>`;
    *   booleans are `true` or `false`; numbers are plain decimals with at least 2 places, no thousands separators. A test matches each money cell within $1, and every other cell exactly.

#### Saved scenarios (Stage SC) data contracts

Described in parts 1 and 3 of [Saved scenarios](#saved-scenarios-sc).

```text
PlanFile {                   // the saved plan and the export file, version 2 (SC7); version 3 since Stage EV (EV19), 4 since Stage HC (HC8)
  schemaVersion: 2,
  scenarios: ScenarioEntry[1..3],
  openScenarioId,
  meta: { savedAt, appVersion, disclaimer, lastExportedAt? }
}
ScenarioEntry { id: 's1' | 's2' | 's3', name [1..40 characters, unique ignoring case], inputs: PlanDraft (schemaVersion 1; draft schema, shape only) }
Store additions (src/state/store.ts, not the engine's PlanState):
  scenarios: ScenarioEntry[], openScenarioId,
  revision counter for the whole plan; each scenario's changedAt,
  others: Record<id, { result?, stressTests?: StressTestOutcome[] | null, error?, missing? }>
```

#### Assets (Stage A) data contracts

```text
PlanInputs {                                    // schemaVersion stays 1, changed in place (A7)
  ...every field above, except estate.homeValueToday (removed) and, in SpouseInput,
  workingMarginalRate and afterTaxPayToday (removed: grossPayToday is the pay input, A8)
  ownedAssets: OwnedAssetInput[]                // at most 6 (A3); required in a saved plan
  spending: { ...fields above,
    workingMonthlyToday?,                       // living costs while working (A5); required
                                                // while anyone works before the first retirement
    assetCostsExcluded?: boolean }              // the A4 tick
}
OwnedAssetInput {
  id: string,                                   // '<kind>-<n>', e.g. 'cottage-1'
  kind: 'home' | 'cottage' | 'rental' | 'vehicle' | 'other',
  name: string,
  owner: 0 | 1 | 'joint',                       // joint = 50/50
  owned: 'now' | { purchaseYear, priceToday, mortgage?: NewMortgage },
  valueToday?, originalCostPaidNom?,
  growth: { mode: 'inflation' | 'inflation_plus' | 'fixed', rate? },
  costs?: { propertyTaxYearToday?, insuranceYearToday?, maintenanceYearToday?, utilitiesYearToday? },
  mortgage?: { balanceNom, rate, paymentMonthlyNom },     // held at the plan start
  rent?: { monthlyToday, otherExpensesYearToday? },
  sale?: { year } | { atFirstDeath: true },
  downsize?: { year, toPriceToday, mortgage?: NewMortgage },
  replacement?: { priceToday, everyYears },     // vehicle only (A10)
  otherUse?: 'personal' | 'investment',
  sellingCostPct?, buyingCostPct?               // shares of the price, 0 to 0.2 (A30)
}
NewMortgage { balanceToday, rate, paymentMonthlyToday }   // at most the price
NormalizedOwnedAsset { id, kind, ownerShares: [number, number], growthRate,
  valueNom?, costNom?, mortgage?: { balanceNom, rateMonthly, paymentMonthlyNom },
  rentYearNom, otherExpensesYearNom, costsYearNom, replacementYearNom, otherUse? }
AssetEvent { year, assetId, kind: 'sale' | 'purchase',  // sorted by year, then sales before purchases
  priceNom?, newMortgage?: { balanceNom, rateMonthly, paymentMonthlyNom } }
NormalizedInputs { ...fields above,
  ownedAssets: NormalizedOwnedAsset[], assetEvents: AssetEvent[],
  spending: { ...fields above, workingMonthlyNom },        // plan-start nominal; 0 when unused
  spouses[i]: { ...fields above, grossPayNom } }
OwnedAssetState { id, kind, ownerShares, held: boolean, valueNom, costNom,
  mortgageBalanceNom, rateMonthly, paymentMonthlyNom }
PlanState { ...fields above, ownedAssets: OwnedAssetState[],
  purchaseDebtNom }                             // running nominal sum of purchase shortfalls;
                                                // always 0 since Stage PU
SpouseYearState { ...fields above,
  nonCapitalLosses: { year, amountNom }[] }     // carried rental operating losses (A8); 20 years
TaxableIncome { ...fields above, lossDeductionNom }        // non-capital loss used this year,
                                                // deducted after net income (line 25200)
AssetYearAmounts {                              // returned by assets.startOfYear, kept in
  events: AssetEvent[],                         // PreparedYear.assets
  perAsset: { [assetId]: { rentNom, costsNom, otherExpensesNom, replacementNom,
    mortgageStartNom, mortgageNewNom, mortgagePaymentsNom, mortgageInterestNom,
    mortgagePayoffNom, mortgageEndNom, purchaseNom, purchaseCashNom,
    saleProceedsNom, gainNom } },
  bySpouse: [{ operatingIncomeNom, gainsNom }, { operatingIncomeNom, gainsNom }],
  cashInNom, cashOutNom,
  saleProceedsByOwner: [number, number] }       // sale proceeds after payoff, by owner share
OwnedAssetYear { startNom, purchaseNom, growthNom, saleNom, endNom,
  rentNom, costsNom, otherExpensesNom, replacementNom,
  mortgageStartNom, mortgageNewNom, mortgagePaymentsNom, mortgageInterestNom,
  mortgagePayoffNom, mortgageEndNom, purchaseCashNom, saleProceedsNom,
  operatingIncomeNom, gainNom, ownerShare0, ownerShare1 }
YearRow { ...fields above,
  ownedAssets: { [assetId]: OwnedAssetYear },   // built by assets.yearRecord
  assetCashInNom,                               // gross rent + sale proceeds after mortgage payoff
  assetCashOutNom,                              // costs + other expenses + mortgage payments
                                                // + purchase cash out + vehicle replacement
  purchaseShortfallNom }
EstateYear { deemedRegisteredNom, deemedGainsNom, finalReturnTaxNom,
  propertyNom,                                  // gross end-of-year value of assets still held
  mortgagesNom, purchaseDebtNom,                // replace homeNom (A7)
  probateNom, afterTaxLegacyNom }
IncomeBySourceNom { ...fields above, rent, sales }   // rent = gross rent; sales = proceeds after payoff, not below 0 (A21)
StrategyResult.rows[] { ...fields above,
  assetCostsNom,                                // costs + other expenses + mortgage payments + any payoff beyond a sale's price (A21)
                                                // + vehicle replacement
  purchasesNom }                                // purchase cash out
Result.estate { ...fields above, propertyToday, mortgagesToday, purchaseDebtToday }   // replace homeToday
```

**Fields by kind** (✓ required, ○ optional, — not shown). The Vehicle and Other columns describe the engine only: since D9 and D10 the Assets tab doesn't offer them (BD-1).

| Field | Home | Cottage | Rental | Vehicle | Other | Range |
|---|---|---|---|---|---|---|
| name, owner | ✓ | ✓ | ✓ | ✓ | ✓ | owner default: joint for the home, else spouse 1 |
| owned now, or purchase year and price | ✓ | ✓ | ✓ | now only | ✓ | purchase year in the plan's years |
| valueToday (if owned now) | ✓ | ✓ | ✓ | ✓ | ✓ | ≥ 0 |
| originalCostPaidNom (if owned now) | — | ✓ | ✓ | — | ✓ | ≥ 0 |
| growth mode and rate | ✓ | ✓ | ✓ | ✓ (fixed, entered as depreciation: "Loses each year") | ✓ | rate −0.5 to 0.5; default "with inflation", except vehicles |
| costs | ○ | ○ | ○ | — | ○ | each ≥ 0 |
| mortgage (a loan, for a vehicle) | ○ | ○ | ○ | ○ (loan, A14) | — | rate 0 to 0.25; payment above the first month's interest; a vehicle loan compounds monthly |
| rent, other expenses | — | — | ✓, ○ | — | — | ≥ 0 |
| sale (year or at the first death) | ○ | ○ | ○ | — | ○ | after the purchase year; no later than the plan's last year |
| downsize | ○ | — | — | — | — | one of sale or downsize |
| replacement price and years | — | — | — | ✓ | — | years 1 to 30 |
| personal-use or investment | — | — | — | — | ✓ | |
| selling costs, buying costs (A30) | ○ | ○ | ○ | — | ○ | each 0 to 20% of the price; selling with a sale or downsize, buying with a later purchase or downsize |

**Flags** (`assets/kinds.ts`): home: principal residence; cottage: personal use; rental: income producing; vehicle: personal use, no tax; other: personal use or investment, from `otherUse`.

Further rules, checked by the plan schema: at most one home held in any year (a downsize's sale and purchase share the year); a new mortgage at most its price; at most 6 assets.

*   **A downsize** keeps the home's id: one `OwnedAssetYear` shows the sale and the purchase. The new home's cost is its price; its owner, growth and costs carry over from the old home.
*   **Empty means "not used"** (readiness removes these when empty, like `fillUnused` today): every cost line, `rent.otherExpensesYearToday`, a blank mortgage, sale, downsize or replacement, `growth.rate` in "with inflation" mode, `valueToday` and `originalCostPaidNom` for a future purchase, and `workingMonthlyToday` when no spouse works after the plan start year.
*   **Readiness** reports each missing or out-of-range field by asset id (`ownedAssets.<id>.<field>`), linked to the Assets tab; `draft.ts` addresses assets by id, as it does accounts.
*   **Input paths:** `ownedAssets.<id>.<field>`, for example `ownedAssets.cottage-1.sale.year`.
*   **Reference file:** after `estate.<field>`, one column per asset field, `ownedAssets.<id>.<field>` (ids sorted, fields in the order of `OwnedAssetYear`), then `assetCashInNom`, `assetCashOutNom`, `purchaseShortfallNom`.

#### Stage D (borrowing) data contracts

From [Borrowing against property](#borrowing-against-property-stage-d):

```text
OwnedAssetInput { ...fields above,
  borrowing?: { kind: 'heloc' | 'reverse_mortgage',          // home, cottage or rental only (D4, D17)
    limitPct,                                                 // share of the value, 0 to 1 (D2)
    rate,                                                     // yearly, as the lender quotes it
    fromAge?,                                                 // reverse mortgage only: youngest owner (D5)
    balanceNom?,                                              // owed at the plan start, from the statement (D18)
    investNom?, investOwner? } }                              // HELOC only: owed for investments, and who owns them (D20, D22)
mortgage?: { ...fields above, renewals?: { year, rate }[] }    // held at the plan start (D6)
NewMortgage { ...fields above, renewals?: { year, rate }[] }   // at a purchase or downsize (D6)
NormalizedOwnedAsset { ...fields above,
  borrowing?: { kind, limitPct, rateMonthly, fromAge,         // fromAge: 0 for a HELOC; startOfYear checks
    balanceNom, investNom, investShares } }                   // the youngest living owner's age each year
NormalizedMortgage { ...fields above, renewals?: { year, rateMonthly }[] }   // ascending
OwnedAssetState { ...fields above,
  renewals: { year, rateMonthly }[],                          // the current mortgage's renewals to come
  loanBalanceNom,                                             // borrowing.balanceNom at the start: the spending part
  loanInvestNom }                                             // borrowing.investNom: fixed until a sale (D21)
AssetYearAmounts.perAsset[id] { ...fields above,
  loanStartNom, loanBaseInterestNom,                          // HELOC interest on the January 1 balance, in cashOutNom
  loanLimitNom, loanPayoffNom,                                // the most that can be owed this year; repaid at a sale
  loanDrawnNom, loanRepaidNom, loanInterestNom,               // filled by loanMonths (D19)
  loanInterestPaidNom,                                        // all of a HELOC's interest, none of a reverse mortgage's
  loanDeductibleInterestNom }                                 // the investment part's interest (D20)
AssetYearAmounts.bySpouse[o] { ...fields above, interestDeductionNom }   // taken off operating income in the solve
OwnedAssetYear { ...fields above,
  loanStartNom, loanLimitNom, loanInterestNom, loanInterestPaidNom,
  loanDrawnNom, loanRepaidNom, loanPayoffNom, loanEndNom,     // start + interest − paid + drawn − repaid − payoff = end
  loanInvestEndNom, loanDeductibleInterestNom }               // the investment part (D20)
YearRow { ...fields above,
  borrowedNom,                                                // drawn on property loans this year (money in)
  loanRepaidNom,                                              // HELOCs repaid from money left over
  loanExtraInterestNom }                                      // HELOC interest beyond the January 1 balance's
EstateYear { ...fields above, propertyLoansNom }              // owed at the death that ends the plan
StrategyResult.rows[] { ...fields above, propertyLoanNom }    // drawn this year (money in)
Result.estate { ...fields above, propertyLoansToday }
```

#### Future plans (Stage EV) data contracts

Designed 2026-12-22; built with Stage EV. Written before commit EV-2 so the fifth reference plan has fixed names (EV17). Terms used below: an **event** is any `futureEvents` entry or a property bought or inherited later; an event cost is **left out** when savings and HELOC room can't pay it in full (EV6, `events.unaffordableNom`); **event-part interest borrowed** is the part of a year's interest on the HELOCs' event parts that the HELOC had to lend (EV8, `events.interestBorrowedNom`).

```ts
// Inputs (src/engine/types.ts). All new fields are optional; `schemaVersion` of PlanInputs stays 1.
type EventWhen = { year: number } | { age: number; spouse: Owner };
type When = EventWhen | { atFirstDeath: true } | { whenCareStarts: true }; // a sale only

OwnedAssetInput.owned:
  | 'now'
  | { purchaseYear: number; priceToday: number; mortgage?: NewMortgage }     // unchanged
  | { purchaseWhen: EventWhen; priceToday: number; mortgage?: NewMortgage }  // EV4
  | { inherited: EventWhen; valueToday: number }                             // EV3; `owner` inherits
OwnedAssetInput.sale?: When                                                  // widened with the age form
OwnedAssetInput.downsize?: { year?: number; when?: EventWhen; toPriceToday: number; mortgage?: NewMortgage }
                                                                             // exactly one of year / when

PlanInputs.futureEvents?: FutureEventInput[]   // at most MAX_FUTURE_EVENTS = 20 (constants.ts)
type FutureEventInput = { id: string } & (     // id 'ev-<n>' from nextId (SC6)
  | { kind: 'renovation'; assetId: string; when: EventWhen; costToday: number; addsToValueToday: number }
  | { kind: 'inheritance_cash'; when: EventWhen; amountToday: number; recipient: Owner }
  | { kind: 'life_insurance'; insured: Owner | 'joint_first' | 'joint_second';
      amount: number; premiumYear: number; endAge?: number }                 // fixed dollars (EV9)
  | { kind: 'extra_cost'; name: string; when: EventWhen; amountToday: number;
      repeat?: { everyYears: number; until: EventWhen }; assetId?: string }
  | { kind: 'extra_money_in'; name: string; when: EventWhen; amountToday: number; recipient: Owner;
      taxable: boolean; repeat?: { everyYears: number; until: EventWhen }; growsWithInflation?: boolean });

// Normalized (src/engine/types.ts)
AssetEvent.kind: 'purchase' | 'sale' | 'rent_out' | 'inherit' | 'renovation'   // rent_out: HC
  // inherit: { year, assetId, valueNom }; renovation: { year, assetId, eventId, costNom, addsToValueNom }
NormalizedInputs.cashEvents: CashEvent[]       // sorted by year, then futureEvents list order
type CashEvent = { year: number; eventId: string } & (
  | { kind: 'money_in'; amountNom: number; recipient: Owner; taxable: boolean }
  | { kind: 'cost'; amountNom: number; assetId?: string; rentalId?: string }   // rentalId: a rental's renovation
  | { kind: 'premium'; amountNom: number; policyId: string }
  | { kind: 'payout'; amountNom: number; recipient: Owner | 'beneficiary' });  // built from death years

// State and amounts
OwnedAssetState.loanEventNom: number                  // kept apart from loanBalanceNom (spending part)
OwnedAssetState.loanEventDeductibleNom: Record<string, number>  // rental id → balance (EV7)
AssetAmounts.eventCostNom: number                     // event costs paid this year on this property
AssetAmounts.eventInterestNom: number                 // interest on the January 1 event part (EV8)
AssetAmounts.eventDrawnNom: number                    // drawn this year for event costs
AssetAmounts.eventRepaidNom: number
AssetAmounts.improvementNom: number                   // value added by renovations
AssetAmounts.inheritedNom: number                     // value of a property inherited this year
// OwnedAssetYear gains the same six fields; growthNom excludes improvementNom and inheritedNom.

// The row (src/engine/types.ts); every figure 0 in a plan without events
YearRow.events: {
  moneyInNom: number;               // tax-free and taxable money in, both spouses
  taxableBySpouseNom: [number, number];
  premiumsNom: number;
  payoutToSpouseNom: number;
  payoutToBeneficiaryNom: number;   // adds to the after-tax legacy, outside probate
  costsPaidNom: number;             // event costs paid (left-out costs not included)
  helocDrawnNom: number;            // HELOC lent for event costs
  helocEventEndNom: number;         // sum of the event parts at year end
  eventInterestNom: number;         // interest on the January 1 event parts
  interestBorrowedNom: number;      // EV8
  unaffordableNom: number;          // EV6
  happenedIds: string[];            // events applied this year
  leftOutIds: string[];             // left out: can't be paid (EV6)
  leftOutAssetIds: string[];        // a purchase or downsize left out (PU1)
  leftOutNom: Record<string, number>;  // what was missing for each, by id
  noYearIds: string[];              // timing resolves to no year in the plan, or property not held
}
StrategyResult.rows[] gains: eventMoneyInNom, insurancePayoutNom, eventHelocNom,
  eventCostsNom, premiumsNom, leftOutNom, eventInterestBorrowedNom   // A18 rows; the last two are outside the totals
```

**The fifth reference file's columns** (`ReferenceOptions.events: true`): the borrowing file's columns (`loans: true`, `gis: true`), then for each owned asset `improvementNom, inheritedNom, eventCostNom, eventInterestNom, eventDrawnNom, eventRepaidNom` after its loan columns, then after `loanExtraInterestNom`: `events.moneyInNom, events.taxableBySpouseNom.0, events.taxableBySpouseNom.1, events.premiumsNom, events.payoutToSpouseNom, events.payoutToBeneficiaryNom, events.costsPaidNom, events.helocDrawnNom, events.helocEventEndNom, events.eventInterestNom, events.interestBorrowedNom, events.unaffordableNom`. The id lists and the deductible map are not in the CSV; their effects are. Without `events: true` the four existing headers are byte-identical, and `differences` checks every new figure is 0.

**Short year (Goal 1).** `isShortYear(row)` in `src/engine/constants.ts`, beside `COVERED_TOLERANCE`: true when `shortfallNom`, `events.interestBorrowedNom` or `events.unaffordableNom` is above `COVERED_TOLERANCE`. `runPath`, `results/compare.ts` (`goals()`), `warnings/evaluate.ts` and `warnings/tips.ts` all use it.

**The five notices** (Warning contract, M1), after `optimistic_returns` in `ORDER` (the two home notices of PU3 and HC sit after `event_left_out`):

| Code | Fires when | Scope | Years | Measure (unit) | Related inputs | Title and body |
|---|---|---|---|---|---|---|
| `event_left_out` | Some year has `events.leftOutIds` or `events.leftOutAssetIds` | Event or property | Each such year | `unaffordableNom` (dollars_today) | `futureEvents.<id>` or `ownedAssets.<id>` | "A future plan can't be paid" / "Under these assumptions, savings and HELOC room can't pay {event}: {amount} short in {year}, so it is left out of the plan." |
| `event_interest_borrowed` | `events.interestBorrowedNom` above the tolerance | Household | Each such year | `interestBorrowedNom` (dollars_today) | the HELOC's `ownedAssets.<id>.borrowing` | "Borrowing to pay interest" / "Under these assumptions, in {year} the HELOC lends {amount} to pay interest on money borrowed for future plans." |
| `term_ends_before_death` | A term policy's end age falls before its insured's planned death | Policy | — | years (years) | `futureEvents.<id>.endAge` | "This policy ends before the planned death" / "Under these assumptions, this policy ends before {name}'s planned death, so in this plan it costs premiums and pays nothing." |
| `early_death_skipped` | EV12's test applies to the plan's policies but is skipped | Plan | — | — | `planning.stress.early_death_age` | "Early death not run" / "The Early death stress test is skipped because {reason}." |
| `event_no_year` | Some event in `events.noYearIds` of the plan run | Event | — | — | the event's timing path | "A future plan doesn't happen" / "Under these assumptions, {event} doesn't happen in the plan ({reason})." |

None has a computed tip. `warningFacts` stays numbers only; the ids come from `YearRow.events`.

### Persistence

*   **Saved scenarios (SC7):** (Changed by HC8: file version 4, under `rp.plan.v4`; with none there, the app reads `v3`, `v2`, then `v1`.)  the saved plan and the export file hold every scenario, in the envelope and with the check described in [Saved scenarios](#saved-scenarios-sc) (section 1). The plan (every scenario's inputs, never results) autosaves to localStorage under the key `rp.plan.v2`, one second after the last edit. Each save holds the file format version (2), the scenarios, the open scenario's id and metadata (saved time, app version). On startup the app loads `rp.plan.v2`; if there is none, it reads `rp.plan.v1` once as a fallback and converts it (SC7). Only the envelope's version decides the format; each scenario's inputs keep their own `schemaVersion: 1`, checked by the draft schema (shape only), the same check on load as on save.
*   **Two open tabs:** when another tab saves the plan (the browser's `storage` event), the app offers "Reload it, or keep this version". Otherwise the last save wins (see [Risks](#risks--mitigations)). Apart from up to two copies of an unreadable save (`rp.plan.v4.backup` and `.backup.2`), there are no backups: the export file is the lasting copy.
*   The app asks the browser to keep the data (persistent storage). If the browser refuses, or saving fails (storage full, private window), the app says so and prompts an export.
*   Export and import use the same JSON format as the save, holding every scenario, saved as `retirement-plan-<names>-<date>-<time>.json` (for example `retirement-plan-Alex-and-Sam-2026-12-04-143005.json`: the names in the plan, joined by "and", left out while empty or still "Spouse 1", and the local date and time to the second, so exports never overwrite one another; the audit workbook is named the same way; author, 2026-12-04), with the disclaimer in its metadata. On import, the file is checked against the schema. A file with a newer schema version is refused with a message naming the file's version and the app's version.
*   **Stage A changes the plan file in place (A7).** The schema stays version 1: `estate.homeValueToday` is removed and `ownedAssets` and the new spending fields are added. There is no migration: a plan exported before Stage A fails the shape check, and Import says it was saved by an earlier pre-release version and can't be loaded. Compatibility between released versions is handled after the production release (BA-8).
*   Export and Import exist since 2026-11-26 (built ahead of stage 7 at the author's request, AR2-X1, AR2-X2); stage 7 adds autosave and the sample plan.

*   A "Load sample plan" button fills a made-up couple's data; the app otherwise starts empty (O15). "Start a new plan" empties the plan and returns to the welcome screen; over a plan already open it asks first, as the sample and Import do, and the empty plan drops any changes in Settings too (2026-12-08). All test fixtures use made-up households. The author's real numbers never enter the repository (see [Hosting](#hosting-and-repository-author)). (The welcome screen and dialog: replaced by UX4, Stage UX.)

### Hosting and repository (author)

*   **Public GitHub repository `retirement-planner`, served by GitHub Pages.** GitHub Actions runs lint, type checks and all tests on every push and pull request. Only a green build of the `main` branch is deployed.
*   **The unlisted URL is the family release.** The page carries a `noindex` tag, and the URL is shared only with testers. Before it is shared any wider, O20 (disclaimer and FSRA check) must be resolved, `npm run config:check -- --strict` must pass (no unfetched or unvalidated default), and the app must move to its own origin (see [Risks](#risks--mitigations)). The strict check is a release gate, not a CI step; the engine already refuses to run with a missing rule value.
*   **No personal data in the repository.** Fixtures and the sample plan use made-up couples. The original prototype context document contains the author's real household figures, so it lives in `private/`, which git ignores. Copies with personal figures removed become the history documents in `docs/history/` (file 18). The author tests with real numbers by importing their own exported plan file locally; that file also lives in `private/`.
*   **Security policy by meta tag, in the built app only.** GitHub Pages can't set response headers, so the content security policy is added as a `<meta>` tag at build time by a small Vite plugin; local development runs without it. The app's page then cannot make network requests (fetch, XHR, WebSocket, form submissions). The Worker is created from a `blob:` URL, so it inherits the page's policy (`worker-src` allows `blob:`). What the policy does not cover:
    *   **navigation:** the policy cannot stop the page from navigating to another site; only the app's own bundled code runs, and it never does;
    *   **the shared origin:** other GitHub Pages sites under the same account share the `github.io` origin and can read the saved plan.

    Both are recorded in [Risks](#risks--mitigations).
*   **Supply chain:** `package-lock.json` is committed and CI installs with `npm ci`, so every build uses the reviewed dependency versions. `npm audit` runs in CI as a report-only step.
*   **No service worker, no analytics, no CDN.** All dependencies are bundled at build time. Built files carry content hashes, so a rollback is a revert commit followed by a redeploy.

### Performance

(Changed by Stage EV: Early death adds a fifth run for some couples, and each left-out event occurrence adds one solve of its year in every run; both are timed before the `stage-ev` tag, EV17.)

*   **Targets:** on the reference machine (the author's desktop with current Chrome; its CPU, cores and RAM are recorded in `README.md`), measured from the end of the 500 ms pause after the last edit:
    *   **under 1 second** for the first message: the user's plan, the placement baseline, and the two other strategies (4 runs of 30–45 years);
    *   **under 2 seconds** for the second message: the warning tips (about 100 more runs);
    *   **under 3 seconds** for the third message: the stress tests behind Goal 3 (WI7, WI11; added 2026-12-15).
    *   **With saved scenarios (SC9), design intent, checked by timing before the `stage-sc` tag:** the second Worker starts the other scenarios only after the open scenario's first message has arrived, so the targets above are meant to hold for the open scenario; the other columns fill after it. The gate keeps client #2 off the CPU during the open scenario's first message after an edit; a run already in progress can still compete, so the timing check matters most on few cores. The timing table for the tag covers 3 scenarios, a Settings edit and an edit made while the second Worker is mid-run, with Stages G, WI and SC in place (the last timings are from Stage D).
*   **Typing stays smooth:** a new edit cancels the open scenario's run still in progress (client #1 terminates its Worker and starts a new one; the other scenarios' runs on client #2 are not stopped, SC9), so results never lag behind a burst of edits. Measured as: no main-thread task over 50 ms while a run is in progress, checked in the Chrome DevTools Performance panel.
*   **Early warning:** `runPath.test.ts` logs the time of one 40-year couple run in CI. Above 45 ms (the budget per run for about 22 runs in 1 second), the log says so; it does not fail the build.
*   **How it's checked:** timed by hand on the reference machine at the start of stage 4 and again before stage 8. If a target is missed, reduce work inside the year solver first, then run the other strategies with summary detail only. No streamed partial results or per-variant cache are built unless the speed check fails.
*   **Stage 4 check (2026-11-24),** the stage 3 engine timed in Node on the reference machine, middle value of repeated runs:

    | Plan | One run | First message (4 runs) | 100 tip runs |
    |---|---|---|---|
    | Reference plan, 34 years | 22 ms | 110 ms | 1.86 s |
    | Same plan, 45 years | 26 ms | 133 ms | 2.55 s |

    The first message meets its target easily. The tips miss theirs on the longest plans if there are 100 reruns; the author accepted this for now, because the real number of reruns depends on the warnings built in stage 6. The check is repeated before stage 8 with the real count, and the year solver is made faster then if the target is still missed.
*   **Stage A check (2026-12-01, SA27),** timed the same way on the same machine. One run is the user's path with full detail; the 100 tip runs are 100 such runs; the figures are middle values:

    | Plan | One run | First message (4 runs) | 100 tip runs |
    |---|---|---|---|
    | Reference plan, 34 years (rebuilt) | 21 ms | 84 ms | 1.69 s |
    | Assets reference plan, 26 years | 14 ms | 51 ms | 1.17 s |

    The Stage A engine first took 2.40 s on the 34-year plan, where the engine before Stage A took 1.79 s with the same method. Most of the time went to reading the RRIF and LIF age tables on every bisection step, so `ageTable` (`src/engine/config/read.ts`) now sorts each table's rows once and reuses them, with the same results. Both plans pass: the first message is well under 1 second, and the tip runs are faster than the stage 4 figures.

*   **After `stage-assets` (2026-12-03),** with A27 to A30 and the A29 yield code removed, timed the same way on the same machine; the figures are middle values, and repeated runs of the same build vary by about 15%:

    | Plan | One run | First message (4 runs) | 100 tip runs |
    |---|---|---|---|
    | Reference plan, 34 years | 19 ms | 81–91 ms | 1.41–1.55 s |
    | Assets reference plan, 26 years | 18–20 ms | 66–70 ms | 1.50–1.56 s |

    Both targets are met. The assets plan is slower than at SA27 (14 ms a run, 1.17 s); timing the builds before A27, at A27/A28 and at A29 gave 1.27 s, 1.34 s and 1.52 s for its tips, within the run-to-run spread of one another, so no single change is the cause. The check is repeated before stage 8.

*   **Stage 6, with the real warnings (2026-12-03):** `runPlan` now also evaluates the warnings, and `runTips` makes one summary run per distinct nudge on a related input (13 to 16 for these plans), plus the LIRA search and the returns line when those warnings fire. In Node, on the same machine, middle of three runs after a warm-up:

    | Plan | Warnings | First message | Tips |
    |---|---|---|---|
    | Reference plan, 34 years | 1 (`rrif_forced_income`) | 79–97 ms | 146–158 ms |
    | Assets reference plan, 26 years | 4 | 61–72 ms | 192–204 ms |

    Both targets are met with a wide margin: the real number of reruns is far below the 100 the earlier checks timed. The check is still repeated in the browser before stage 8.

*   **Stage S (2026-12-04, SS15),** timed the same way: middle of five runs after a warm-up, in Node on the same machine:

    | Plan | Warnings | First message | Tips |
    |---|---|---|---|
    | Reference plan, 34 years | 1 | 76–103 ms | 143–166 ms |
    | Assets reference plan, 26 years | 4 | 60–86 ms | 194–259 ms |
    | One-person reference plan, 28 years | 1 | 24–37 ms | 19–22 ms |

    The one-person plan is about three times faster than a couple's, as the split search is skipped. The couple plans are as at stage 6.

*   **Stage D (2026-12-04, DD17),** timed the same way: middle values after a warm-up, in Node on the same machine; one run is the user's path with full detail:

    | Plan | Warnings | One run | First message | Tips | 100 runs |
    |---|---|---|---|---|---|
    | Reference plan, 34 years | 1 | 17 ms | 85 ms | 162 ms | 1.69 s |
    | Assets reference plan, 26 years | 4 | 20 ms | 75 ms | 230 ms | 1.58 s |
    | Borrowing reference plan, 27 years | 2 | 10 ms | 41 ms | 80 ms | 0.74 s |

    The monthly loan step runs once a year, outside the withdrawal solve, so it costs little: the borrowing plan is the fastest couple plan, as its savings run out early and leave less to solve. The other two plans are as at Stage S.

### Verification (G10)

*   **Stage EV check (2026-12-23, EV17),** timed the same way: middle of five runs after a warm-up, in Node on the reference desktop. The first message is `runPlan`, then the tips, then the stress tests (four runs here, as the sample has a policy):

    | Plan | First message | Tips | Stress tests |
    |---|---|---|---|
    | Sample plan (renovation, inheritance, term policy), 39 years | 95 ms | 234 ms | 135 ms |
    | Same, plus a never-affordable yearly cost (left out and re-solved every year), one scenario of three | 171 ms | 1.48 s | 246 ms |

    Every target is met for the open scenario; with three such scenarios the other two follow it (SC9). The reference phone was not timed.
*   **Stage PU check (2026-12-23),** timed the same way, with the sample plan filled to the limits (6 properties, 20 future plans, 39 years; the last two rows are the middle of three runs):

    | Plan | First message | Tips | Stress tests |
    |---|---|---|---|
    | Sample plan | 101 ms | 253 ms | 157 ms |
    | At the limits, everything paid | 68 ms | 246 ms | 103 ms |
    | At the limits, 5 purchases never affordable | 129 ms | 1.10 s | 170 ms |
    | Same, and 17 small costs every year | 245 ms | 2.29 s | 321 ms |
    | Same, and those 17 costs never affordable (507 left out) | 1.02 s | 8.70 s | 1.42 s |

    Purchases that can't be paid stay within every target. The last two rows miss the tips target, and the last one just misses the first; both need 17 costs that repeat every year. Accepted as extreme: nothing is wrong in the results, and an edit still cancels a run in progress. The reference phone was not timed.
*   **Stage HC check (2026-12-23),** timed the same way, on the sample plan with its home rented out in the year another is bought, both sold later, then rent paid:

    | Plan | First message | Tips | Stress tests |
    |---|---|---|---|
    | Sample plan | 109 ms | 260 ms | 157 ms |
    | Home rented out, next one bought, both sold later | 110 ms | 333 ms | 172 ms |
    | Same, next home never affordable (the household stays) | 86 ms | 721 ms | 136 ms |
    | At the limits (6 properties, 20 future plans), 5 purchases never affordable | 116 ms | 1.12 s | 179 ms |

    Every target is met. The reference phone was not timed.
*   **Runtime invariants, checked every year of every run:**
    *   after-tax cash equals the spending need, or a shortfall is recorded;
    *   money is conserved, using the `YearRow` fields:
        *   for each account: start + contributions + deposits + reinvested yield − withholding + price return − draws = end;
        *   for the household, every year (Stage A): draws + fixed income + pay after tax + non-registered cash yield + asset cash in − tax − deposits − (asset cash out − purchase shortfall) = need − shortfall;
    *   no balance or original cost is negative;
    *   RRIF and LIF draws respect their minimums and maximums;
    *   TFSA contributions stay within room.

    Checks compare within $0.05 (`INVARIANT_TOLERANCE` in `constants.ts`). If any check fails, the app shows an "engine integrity" error and no results. The error screen shows the app version, year, variant and failed check, with a "Copy details" button; with the user's exported plan, that is enough to reproduce the failure.
*   **Tests** (detailed in the implementation plan):
    *   tax fixtures from an outside calculator, matched within $1 per return;
    *   rule-value tests against the config;
    *   a full reference plan built by a separate AI session from the written design without seeing the engine code, matched within $1 per cell;
    *   property tests:
        *   the same inputs give the same result;
        *   higher spending never raises the after-tax legacy;
        *   swapping the spouses gives the same household totals, within 0.1% because surplus deposits after a death go to the survivor's first account by id (plans where the two spouses' inputs are identical are skipped, because the tie rules favour spouse 1);
        *   with zero tax the loop matches the closed-form annuity;
        *   moving money between two accounts of the same type and owner changes nothing;
        *   the chosen split never gives more tax than a 0% split;
        *   after-tax cash rises when the withdrawal rises;
        *   the split passes' household tax is never below the full nested search's, and stays within 1% of it (a test setting, not a rule value);
    *   the manual paid-tool comparison before stage 8;
    *   the manual speed check.

#### Assets (Stage A) verification

*   **Invariant checks, every year,** from the row:
    *   for each asset: `startNom` + `purchaseNom` + `growthNom` − `saleNom` = `endNom`;
    *   for each mortgage: `mortgageStartNom` + `mortgageNewNom` + `mortgageInterestNom` − `mortgagePaymentsNom` − `mortgagePayoffNom` = `mortgageEndNom`, never below 0;
    *   a sold asset, or one not yet bought, holds $0;
    *   for the household: draws + fixed income + pay after tax + non-registered cash yield + `assetCashInNom` − tax − deposits − contributions − (`assetCashOutNom` − `purchaseShortfallNom`) = need − `shortfallNom`.
*   **Property tests:** an asset that is only held (no costs, rent, mortgage or events) changes only the estate; swapping the spouses with their sole-owned assets leaves the totals unchanged; the home never adds a taxable gain; after-tax cash still rises with W in a sale year (the bisection stays valid).
*   **Reference plans** (G10), each built by a separate session that the author starts, with no access to the engine code, reading only this design, `docs/units-and-conventions.md`, `config/2026/*.json`, `config/SOURCES.md` and `tests/fixtures/tax-cases*.json`:
    *   the existing reference plan, rebuilt with its home as an asset, gross pay for its working spouse, living costs while working for its two working years, and the current config (OAS $762.50, so the `AS_BUILT` pin is removed) (A7);
    *   a second one, `tests/fixtures/reference-plan-assets/`, a made-up couple (OA1) covering: a rental with a mortgage and two operating-loss years; a cottage sold mid-plan; a joint home downsized with a new mortgage; a vehicle with a replacement cost; an investment "other asset" sold at the first death; a purchase that can't be paid in full and is left out (PU1); living costs while working; and both deaths.
*   **Tax cases** in a new fixture, `tests/fixtures/tax-cases-assets.json`, read by its own test: a rental operating loss against pension income; a loss larger than net income, carried forward and deducted the next year; a sale-year gain that triggers the OAS clawback.
*   **Timing:** see [Stage A verification](#stage-a-verification).

### Screens

Eight tabs, in this order, plus Settings: Household, Savings, Assets (Stage A), Future plans (EV1), Spending, Retirement income (once "Withdrawals", UX11), Estate and Results. The brief named three planning areas. Household is added because ages feed all three; accounts and pensions are on Savings, and death and legacy inputs on Estate, because the author expects users to look for them there. There is no results panel on the input tabs, apart from the results bar at the bottom (RA6, RA7): each input tab shows the results that belong to it (the strategy cards and income chart on Withdrawals), and the full results are one tab away. The layouts were settled with the author from clickable mockups on 2026-11-19.

**The mockups are part of this design.** The author's canvas "Retirement planner screens" (claude.ai artifact `TFyh6PGvTggAELyaKXqF88`) is copied into [docs/designs/mockups/](mockups/): one `.dc.html` file per screen (Household `Main`, Savings `Investing`, `Spending`, `Withdrawals`, `Estate`, `Results`, `Settings`, `FirstRun`, `States`) and `canvas.json`; the Assets tab is drawn in a plain HTML page, `Assets.html` (Stage A). They are normative for the look (colours, type, spacing, controls) and for each screen's content and wording, except where a later decision in this document overrides them (see [Where the mockups are overridden](#where-the-mockups-are-overridden)). Their numbers are illustrative, not engine output. (The look and the layouts of the landing page, Household, Spending and the Assets Home form: replaced by the mockups approved in step UX-2, Stage UX.)

#### Look and feel

From the mockups, for every screen:

*   **Type:** Inter for text (14 px body, 12 px labels and notes), Space Grotesk 600 for the app name and page titles. The fonts are bundled with the app (the security policy blocks font services).
*   **Colours:** page `#F6F5F2`; cards and bars white with `#E3E1DC` borders; text `#1C1C1A`, labels `#5C5A55`, notes `#6B6964`; input borders `#CFCCC5`; links `#1D4ED8`; rule strips and quiet panels `#F3F2EE`; the tax-year chip `#EAF0FB` on `#1E3A8A`; the Results badge `#FDF3E1` on `#7A4100`; primary buttons `#1C1C1A` with white text. (To be replaced by the look approved under UX2, Stage UX.)
*   **Shapes:** cards with 12 px corners and 20–24 px padding; inputs and buttons 8 px corners and at least 40 px tall; pill-shaped segmented choices on `#F3F2EE` with the chosen one white and bold; the chosen strategy card has a 2 px near-black border.
*   **Layout:** a white header (app name, the household's names, the open scenario's name as a button that opens Manage scenarios (SC11), the tax-year chip, then Start a new plan, Load sample plan, Import, Export and Settings as bordered buttons) and a white tab bar whose current tab is underlined in near-black and bold; content in a centred column up to 1280 px; fields in pairs on a two-column grid; a white footer with the app version in small grey type (A24; the disclaimer left the footer on 2026-12-15). (The tax-year chip: replaced by UX7, Stage UX.)
*   **Asset-class colours:** Canadian `#1E40AF`, U.S. `#3B6FD8`, international `#7FA3EA`, emerging `#B9CDF4`, bonds `#0F766E`, cash `#A8A59C`. **Income sources:** work `#C9C6BE`, workplace pension `#7C3AED`, CPP `#0F766E`, OAS `#5EBFB3`, RRSP/RRIF/LIF `#1E40AF`, non-registered `#D97706`, TFSA `#16A34A`, rent `#CA8A04`, sales `#A16207` (Stage A).

#### Where the mockups are overridden

**Stage UX approvals (author, 2026-12-18):** the blue look ([shadcn-d.html](mockups/ux/shadcn-d.html), UX13) and the layouts of Results ([shadcn-d.html](mockups/ux/shadcn-d.html), UX14), Spending ([spending.html](mockups/ux/spending.html)), the Assets Home form ([assets-home.html](mockups/ux/assets-home.html)), Household ([household.html](mockups/ux/household.html)) and the landing page ([landing.html](mockups/ux/landing.html)), and the text lists for every screen ([text-lists.md](mockups/ux/text-lists.md)). They override the 2026-11-19 mockups for these screens' look, layout and wording; text quoted in a UX decision still wins. Step UX-2 is complete.

Later decisions win over the mockups (`Assets.html` was updated for A4 and A10 on 2026-11-26): "Let the planner pick" (its card and its options row) is cut; the after-tax stock-share figure in the placement comparison is cut; the spouse's death age is labelled "Life expectancy target", not "Plan to age"; the screens say "the same return every year", not "steady average returns"; the fee levels show their values (0.20%, 0.60%, 2.00%), not "[fee]"; the LIF maximum table is the FSRA table now in the config; the warnings on Results arrive in stage 6, and Load sample plan, Import, Export and the saving and import messages in stage 7. The strategy cards colour only the after-tax legacy difference, and not when tax and legacy move in opposite directions (SR1-M12); the mockup coloured both. The Assets tab is one open card with an editor in labelled groups and a button per kind, not `Assets.html`'s closed section, packed editor and kind menu (author, 2026-12-01; see [Assets tab and the changes to other tabs](#assets-tab-and-the-changes-to-other-tabs-stage-a)). The mockups' "[Mockup: …]" notes are not part of the app.

**Defaults shown where they apply.** A rule value that matters to a screen is shown on that screen as a grey strip with the value and an "Edit" link to Settings (for example the CPP and OAS adjustment rates under the start ages, the TFSA yearly limit under Accounts, the bracket and clawback thresholds beside the Fill lower brackets levels, the probate rate on Estate).

#### Household tab

**One person or a couple (Stage S, S2):** a choice at the top, "Just me" or "The two of us"; a new plan starts as a couple. Choosing "Just me" is refused while spouse 2 owns an account, a pension or a share of an asset, or an asset is sold at the first death: the tab lists each one with a link to it, so the user deletes it or changes it. Spouse 2's starting accounts with nothing entered ($0, no contribution) own nothing; they are removed with spouse 2. The new-plan name "Spouse 1" becomes empty, and a person with no name is shown as "You" ("Your RRSP"). Going back to "The two of us" adds a new spouse 2 with its starting accounts and drops the survivor income. For one person, a "Paid to you as a survivor" section holds the CPP survivor benefit (monthly) and a workplace pension survivor share (yearly, with its indexing).

The profile of each spouse only: name, birth year and month, sex at birth, the age they retire at (AR-H1: the user enters an age, the plan stores the year, and a birth-year change moves the year so the age stays), life expectancy target (with the note that a lower target raises the risk of outliving the plan), the CPP estimate at the start age set on Withdrawals (AR-H2; it starts at Service Canada's average CPP at 65 moved to that age, and the user replaces it with their own), the year they arrived in Canada (AR-H4; empty for someone born here), and gross yearly pay while working (AR-H5), with the marginal rate and take-home pay worked out from it.

#### Savings tab

*   Four sections that open and close, each with a one-line summary beside its title when closed; all of them start closed, Accounts included (AR2-S6, which replaces AR-S1):
    *   **Accounts:** a new plan has an RRSP, TFSA, LIRA and non-registered account for each spouse at $0 (AR-S2). Each account's card (UX25) takes its balance directly and shows its mix; Edit opens its yearly saving, conversion age (71 by default), unlock, TFSA room, original cost for a non-registered account, and its mix. While a still-working person's TFSA saving is more than their unused room today (all their TFSAs together), the TFSA's editor shows an alert: the difference goes to non-registered savings in the first year, and from the next year each year's new room is added (author, 2026-12-04). The mix is one of Conservative, Balanced (default), Growth or Custom shares (AR-S3). "Add account", below the cards (AR2-S2), adds another; each card has Edit and Remove, so an account can be removed without opening it (AR2-S3). Each account's mix has a toggle, "Use this mix for every account, workplace DC pensions included" (AR2-S1): turned on, every account (and any added later) takes that mix and follows it (an account with no mix of its own, from a hand-written or older plan file, uses the plan's mix, so the others drop theirs and use it too: A22); changing another account's mix turns it off; turned off, each account keeps the mix it has. No TFSA-limit strip (AR-S5). Summary: total, by type, yearly saving.
    *   **Workplace pensions:** "Add pension" with a type, defined benefit or defined contribution (AR-S6), and an owner. A DC pension is a value, the owner's yearly contribution from pay and the employer's (A27), both until retiring, a LIF conversion age, the unlock and a mix; it is held as a LIRA. Summary: who, how much, from what age, bridge, survivor share.
    *   **Returns and fees:** each class's expected return (editable; a changed one shows its default with a "Reset" link, and "Reset all returns to defaults" puts every class back, leaving the fees as they are, 2026-12-24), tiles for the expected return of the whole portfolio before and after fees (each account's balance and mix with each class's return, AR2-S4; while every balance is $0 the tiles and the summary say a balance is needed) and for inflation, the fee level with the custom fee box on the same row as the choices (AR2-S5), and "Rebalance once a year". Summary: expected return, fee, rebalancing.
    *   **As you get older:** the three shapes, each with a small line drawing; the shape moves every account's mix. With rebalancing off, the choice is disabled with the reason beside it. Summary: the chosen shape.
*   "Which account holds what" and its comparison are removed (AR-S3). A screen that waits for a complete plan names the sections still to fill in, never only "when the plan is complete" (AR-S7, AR-W4).
*   A note says each class earns the same return every year (FP Canada's long-run estimate), so a shape shows only its effect on returns, not on protection from a bad market; there is no shape comparison. (FP Canada leaves this note under UX10, Stage UX.)

#### Future plans tab

(Stage EV, built 2026-12-23.) Right after Assets: one timeline of the open scenario's events by year, with both ages (life insurance is on Spending, EV21); each event opens in a side sheet (a bottom sheet on a phone) with Year or Age timing, Remove and "Also in"; one grouped Add menu. A cost the plan can't pay shows "Can't be paid · left out". The full entry is [Future plans (EV), Screens](#screens); the layout is the approved mockup [future-plans.html](mockups/ux/future-plans.html) (EV18).

#### Spending tab

(Changed by UX18: the order is Monthly spending, Total spending, Care; Total spending shows its tiles, with the table behind "Show the breakdown".)

(Changed by EV13, Stage EV: the "Life insurance" line is hidden at $0; with an amount it shows with a note pointing to Future plans.)

*   **Monthly and after tax:** the user enters what they would spend in a typical month early in retirement, after tax, in today's dollars, because that is how the author expects people to think about spending. Yearly totals are shown beside each phase.
*   **A group's own amount (AR-P1):** each group takes one monthly amount for the whole group. Entering it clears the group's categories; entering a category clears it, so the group's total is then the sum of its categories. A group amount follows the phases' usual change.
*   **Two ways to enter it:** "By category" (default) or "One total" (a single monthly amount). Switching keeps both sets of values, so switching back restores them. The first time the user switches to "One total", it starts from the sum of the categories.
*   **Categories (O17), in six groups that open and close, all closed at first (AR2-S6).** The ids are persisted and must not change once plans are saved:

    | Group | Categories (id) |
    |---|---|
    | Home and utilities | Mortgage and rent (`mortgage_rent`), Property tax (`property_tax`), Hydro (`hydro`), Gas and fuel (`gas_fuel`), Internet (`internet`), Mobile phone (`mobile_phone`) |
    | Getting around | Auto payment (`auto_payment`), Auto gas (`auto_gas`), Public transportation (`public_transit`) |
    | Insurance and banking | Home and auto insurance (`home_auto_insurance`), Life insurance (`life_insurance`), Disability insurance (`disability_insurance`), Bank fees (`bank_fees`) |
    | Food and drink | Groceries (`groceries`), Restaurants (`restaurants`), Fast food (`fast_food`), Alcohol and bars (`alcohol_bars`) |
    | Travel | Transportation (`travel_transport`), Accommodations (`travel_accommodation`), Food and drink (`travel_food_drink`), Activities (`travel_activities`), Travel insurance (`travel_insurance`), Gear (`travel_gear`), Shopping (`travel_shopping`) |
    | Everyday and other | Shopping (`shopping`), Pharmacy (`pharmacy`), Gifts and donations (`gifts_donations`), Cash (`cash`), Other (`other`) |

    Travel ids carry a `travel_` prefix, so travel shopping and everyday shopping stay separate. Every category is indexed to inflation, including fixed payments such as a mortgage; that is an accepted simplification, and "Different later?" covers a payment that ends.
*   **Three phases:** active years from the first retirement, which is year 0; slower years and later years each start at a year the user sets (counted from the first retirement, so "from year 15" means the first retirement year + 15; 0 < slower start < later start) and keep a share of active-years spending set by a slider from 0% to 100% in 5% steps. The slider is full at 100% ("Same as active years") and the user slides left to spend less; the label shows one number, for example "90% of active years". Defaults: O27.
*   **A different amount later for one category:** each category shows what it becomes in the slower and later years. "Different later?" opens two fields to enter those amounts instead (for example, an auto payment that ends, or pharmacy costs that rise); "Use the usual change" removes them. A group's header notes when any category in it has a different later amount ("Auto payment differs later", or "2 differ later").
*   **Later spending above slower spending (O28):** allowed (for example, for care costs). When the later share, or a category's later amount, is above the slower one, the Spending tab shows a one-line note saying so, so it is not mistaken for a typo.
*   **Total spending (author, 2026-12-04):** the whole monthly spend in one place, so asset costs are not hidden on the Assets tab.
    *   A section at the top of the tab, closed at first; its header line gives each stage's monthly total and, for the active years, living costs + asset costs.
    *   Open, a read-only table with a column for each stage: before retirement (while everyone still works after the start year), active, slower and later years, each with its start year. Rows: living costs (by group in "By category"), each asset with its cost lines and an "Edit on Assets" link, then the total a month and a year. The stage start years and shares stay in the stage boxes below; nothing is edited here.
    *   Asset costs are as entered on the Assets tab, in today's dollars, for each asset held on January 1 of the stage's first year (bought by then, not yet sold): property tax, insurance, upkeep, utilities, other rental expenses, the mortgage or loan payment while it is still running (worked out from its balance, rate and payment with `monthsLeft`; after a downsize, the new home's mortgage), HELOC interest on what is owed today (the first stage only), and a vehicle's replacement price ÷ its years. Living costs follow each stage's share; asset costs don't. Each year's exact amounts stay in the Withdrawals breakdown.
    *   The stages read as one continuum: "Living costs while working" moved from its own card into a first stage box, "Before retirement", before the active years.
    *   The overlap notice (A4) is unchanged.
    *   **Care (C6):** after "Later", a column for each change in who is in care, from the first care year to the last death; years with nobody in care get none. For a couple each is named for who is in care ("Care, Alex", "Care, Alex and Sam", "Care, Sam") with who is at home under its year ("Sam at home", "nobody at home"); one person's is "Care". Each has living costs at that stage's share × the survivor share while one spouse is at home (none when nobody is), the asset costs of what is held on January 1 of its first year, and a "Long-term care" row with the care cost of everyone in care, which adds up while both are (amended 2026-12-11: it showed the first care period only, so a second spouse's care was missing).
*   **Care at the end of life (C1, C5, C6):** a section after the stage boxes with a row per spouse: "Plan for care" (off at first), years of care before the death age, and the monthly cost, which starts at `ontario.ltc.basic_copayment`. A line under each row gives the years ("Care from 2064 to 2066"); a note says the cost starts at Ontario's long-term care co-payment for a basic room, and that private rooms, retirement homes and care at home usually cost more.
*   Survivor spending and the legacy goal are on the Estate tab.

#### Withdrawals tab

(Changed by UX19: the strategy cards come first, the chart has its own card and no legend, and one-off years are named above it and cut at the top.)

Its name and the "Which accounts pay for your spending" heading are replaced by UX11, Stage UX ("Retirement income", "Withdrawal order").

*   **Setup sections, closed by default (AR-W1), with summaries; CPP and OAS start at 70 and conversions at 71 by default (AR-W2, AR-W3):** "When to start CPP and OAS" (each spouse's ages, with the adjustment rates as strips), "Converting RRSP and LIRA" (conversion ages and the 50% unlock). Pension income splitting is automatic and has no section here; its values are in Settings (AR2-W1). They come first because they are set once.
*   **"Which accounts pay for your spending"**, laid out to fit one laptop screen:
    *   three strategy cards in one row; the selected card has a dark border (no radio mark). Each card has the title and a "Learn more" button on its first line, a short description, and at the bottom, in bold, lifetime tax and the after-tax legacy (labelled "Money left"), then the difference from "Registered last" and the amount moved to the TFSA and clawback years. Only the after-tax legacy difference is coloured (green for more, red for less); the tax difference is neutral text. When the two move in opposite directions (lower tax but a smaller legacy, or the reverse), both are neutral text with a short note saying so;
    *   one options row of fixed height under the cards: the bracket level for "Fill lower brackets first", the draw-down years for "Early RRSP drawdown", or "No settings" for "Registered last";
    *   below, two columns: on the left, a stacked area chart of each year's money by source (before tax, today's dollars), with everything the year has to pay as a dashed line (A18; the band above it is money not needed, saved to the TFSA or non-registered savings, and a red band below it is what was not covered), and, in a legend below, the names of the sources with money in some year ("Workplace pension (DB)" for a defined-benefit pension; a DC pension pays out as a LIF, under "RRSP / RRIF / LIF"); a line of text under the chart explains how to read it. A year slider under the chart spans exactly the chart's x axis, from its first year to its last, so its handle's centre sits on the chart's year line (AR-W5). Until the plan is complete, the chart area lists the missing details by tab, each a link (AR-W4). On the right, that year's breakdown: always the same rows in the same order (listed in [Assets tab and the changes to other tabs](#assets-tab-and-the-changes-to-other-tabs-stage-a)), with a dash for zero, so nothing moves when the strategy or year changes.
*   **Fixed layout:** switching strategy changes only numbers and chart shapes; nothing below the cards moves, so the user can click between strategies and compare.

#### Estate tab

(Changed by UX20: two inputs, the plan's result and a link; the lists of what changes at a death are on the "How this works" page.)

For one person (Stage S), "When one of you dies" is not shown and "What you leave behind" is at that person's death.

*   "When one of you dies": the survivor spending percentage (default 70%, with the reason in one line), the first death assumed at the earlier life expectancy target, and a list of what changes at the first death (accounts roll over, OAS stops, CPP survivor benefit and DB survivor share start, single-person tax).
*   "What you leave behind": the after-tax legacy goal, a pointer to the home on the Assets tab, property and mortgages (Stage A), the probate rate as a strip with an Edit link to Settings, the beneficiary assumption from [Death and estate](#death-and-estate-o12-o23), and a note on the final return.

#### Results tab

(Changed by UX21: the order is goals with the sliders attached, warnings, Compare scenarios, charts, audit workbook; warnings and "What differs" are folded.)

The sections, in this order; there is no year-by-year table.

*   **Your goals.** Three cards side by side (two before WI7), each with a "Met" or "Missed" badge:
    *   **Goal 1, spending covered every year:**(Changed by Stage EV: a short year caused only by an event names it.)  the number of years covered out of the plan's years, a strip with one block per year (red for a short year), the first shortfall year and total shortfall if any, the "assuming deaths at the target ages and the same return every year" label with its sentence on real markets, and a link to Spending.
    *   **Goal 2, the legacy goal:** the projected after-tax legacy (including property less mortgages, after final-return tax and probate) against the goal set on Estate, the amount above or below it, a bar with the goal marked, a choice of today's dollars or the second death year's (RA11), and a link to Estate.
    *   **Goal 3, pass the stress test (WI7, WI10, WI11):** (Stage EV: "N of 4" when Early death runs, EV12.) "N of 3." with the met or failed sentence, a line per test (Stagflation, Bad timing, Lifestyle creep) with a tick or a cross, what it combines and why it fails, and "Details", which opens the Charts card's tab for the first failing test (or Stagflation). The stress sizes come from Settings (WI9).

    (Until 2026-12-15 one line under the cards gave lifetime tax, OAS clawback years and what the last change did; RA8 removed it.)
*   **Compare scenarios (SC8),** with 2 or more scenarios: a column per scenario with the three goals and lifetime tax, pay included (SC14), and the inputs that differ, grouped by tab.
*   **Try a change (RA1–RA4),** after Compare scenarios (or under the goals with one scenario): "Retire sooner or later" for each person still working, "Spend more or less" (retirement living costs a month) and "Increase or shrink the legacy goal" (with the projected after-tax legacy). "Update" applies the moved sliders to the plan at once (RA9), so the other tabs show the same values; "Cancel" puts them back.
*   **Warnings,** each with its computed tips and links to the related input.
*   **Charts,** one at a time, chosen with buttons (and, since WI11, one tab per stress test, below):
    *   **Balances** (stacked areas by account type: RRSP/RRIF, LIRA/LIF, workplace DC pension, non-registered, and TFSA (no property: author, 2026-12-02); LIRA and LIF have their own band so money locked until a LIRA becomes a LIF shows apart, AR2-R3; a DC pension, held as a LIRA, has its own band, and a band with no money in any year is left out, AR2-R4; an account's band is its type in that year, not the id it was made with, so a LIRA, LIF or DC pension that passed to the survivor as an RRSP or RRIF moves to the RRSP/RRIF band (finding E13 of the 2026-12-09 audit review); a DB pension has no balance and shows only as income).
    *   **Income by source**(Changed by G-EV10, Stage EV: one marker per event year.)  (the Withdrawals chart, account bars and breakdown for the chosen strategy, one shared view (A18): the spending need, where the rest went and any shortfall, sale markers (A15), and under it the chosen year's account bars with Play and Pause (A16)).
    *   **Tax by spouse** (a stacked bar per year for each spouse, income tax including any clawback, after splitting).
    *   **Estate** (a waterfall(Changed by Stage EV: a life insurance bar.)  from balances and the home at the second death, less final-return tax as one bar, with the deemed registered income and deemed gains as notes on it, less probate, to the after-tax legacy, with the legacy goal marked).
    *   The yearly charts mark the first death. Balances and Income by source have a year slider under the x axis and a line with that year's values (AR-R1; Income by source shows the year's breakdown instead, A18); the Estate chart shows each bar's value on the bar (AR-R2), has no tooltip (AR2-R2), and switches between today's dollars and the second death year's (RA10). Each chart has a "View as table" option with the same data, for screen readers.

*   **Stress tests (WI5, WI8, WI11;(Changed by EV12, Stage EV: an Early death tab when that test runs.)  a goal and three chart tabs, not a section):** the Charts card has a tab per test, after Estate: Stagflation, Bad timing and Lifestyle creep. Each shows what it combines, its question (screen text: Stagflation, "Does your buying power survive a sluggish, expensive economy?"; Bad timing, "Can your savings recover from a crash just as you retire and still last a longer life?"; Lifestyle creep, "Is your budget too tight for a long, active retirement?") and whether it passes; a table comparing "Your plan" with the test (whether spending is covered every year or "Short from YYYY", the after-tax legacy and the difference from the plan, with the total shortfall on desktop); "Total savings, today's dollars" for the two runs, as a chart or with "View as table"; and "What this test changes", folded on a phone. Until the runs finish it shows "Working out the stress tests…". (The range of outcomes of Stage R, R7, was here until 2026-12-14.)

A status line reads "Up to date · updates as you edit", "Updating…", or, for a plan that is not ready to run, "Enter the missing details to see results" above the list of what is missing. The badge on the tab label shows the warning count, "Incomplete", "Updating", "Short from <year>" or "Error".

#### Manage scenarios (Stage SC)

A dialog opened from "Manage Scenarios" in the header: one row per scenario with Load (not on the open one), Rename, Clone (while there are fewer than 3) and Delete, and a Close button (SC17). With no scenario yet the header shows "Create Scenario" instead, which only asks for a name. The full description is in part 7 of [Saved scenarios](#saved-scenarios-sc).

#### Assets tab and the changes to other tabs (Stage A)

*   **Assets tab** (between Savings and Spending) (Changed by UX25: one section with a card per asset, in place of the table.) (Changed by IF1 to IF4: each asset's form opens in the side panel, in the one form layout.)(Changed by EV2, Stage EV: properties owned now only; purchase, sale and downsize move to Future plans.) , from the approved mockup [Assets.html](mockups/Assets.html) (OA6, 2026-11-26; updated for A4 and A10) with the author's layout changes of 2026-12-01: one open card, not a section that opens and closes, titled "Assets" with the summary line under the title (total value, mortgages, rent a month); a table of assets laid out like Savings' Accounts (name with its kind under it, owner, value today, mortgage, and what happens: "Sold 2041", "Downsize in 2041 to $600,000", "Replacement $45,000 every 10 years"); Edit and Remove on each row; under the table, one button per kind to add an asset; at most 6 assets (A3). The editor opens in the row below, like an account's, and shows only its kind's fields ([Fields by kind](#assets-stage-a-data-contracts)) in labelled groups, each with its heading and note on the left and its fields on a fixed grid on the right: the asset (name, value, what was paid, owner, owned now or bought later), value over time (growth's three modes, with the plan's inflation rate in the note), rent, yearly costs, mortgage, replacement (vehicles) and selling (with "Sold only in the year you set, never to cover a shortfall"), with buying and selling costs as shares of the price (A30). On a phone the groups stack, and the table drops its owner and mortgage columns, which the editor shows.
*   **Household:** gross pay is the only pay field (A8).
*   **Spending:** "Living costs while working (monthly)", required while anyone works. When assets carry costs, a notice in every mode names them, so the user can take them out of Spending; "My amounts above already leave these out. Hide this." hides it, and "Show which categories" brings it back (A4; the wording replaced a tick box on 2026-12-02, which users read as changing the figures). The notice maps property tax to "Property tax", insurance to "Home and auto insurance", a mortgage to "Mortgage and rent", a vehicle loan to "Auto payment" and utilities to "Hydro" and "Gas and fuel".
*   **Estate:** a line pointing to the home on Assets; "What you leave behind" shows property and mortgages (purchase debt until Stage PU).
*   **Withdrawals breakdown,** (Changed by Stage EV: event rows, Future plans (EV), Screens.) always the same rows in this order (A18; this list is the one place the rows are set; the stage entries below that give a count describe the table at the time, and the current count is the one `tests/e2e/cross-tab.spec.ts` checks).
    *   **Rows, money in:** pay after the tax on it (`work`), workplace pension (`db`), CPP, OAS, RRSP/RRIF/LIF (`registered`), non-registered (`nonreg`: draws, and dividends and interest only where spent, A23), TFSA, rent (`rent`, gross), sales (`sales`), borrowed for a purchase (`borrowedNom`), and the total.
    *   **Rows, where it went:** spending need, asset costs and mortgage payments (`assetCostsNom`), with two sub-lines in a plan that borrows against property in some year (author, 2026-12-10, so HELOC interest is visible): "of which interest on borrowing" (`propertyLoanInterestNom`, a HELOC's interest paid, D19) and "of which paying borrowing down" (`propertyLoanRepaidNom`, money left over that repaid a HELOC, D3); a plan without borrowing has neither row, so the rows stay fixed across years either way, purchases (`purchasesNom`), contributions from pay (`contributionsNom`), tax with the OAS clawback under it, saved to the TFSA, saved to non-registered (`savedToNonregNom`, less the yield counted as reinvested, A23), and the total.
    *   **Rows, last:** Then not covered (`shortfallNom`), in red when above $0, and the line "in + not covered = out".
    *   **Bars:** Above the table, the year's money in and out as two bars on one scale in the chart's colours.
    *   **Chart:** The chart draws the same uses over the stack (A18). The chart gains Rent as a stacked source; a sale is a labelled marker at its year ("Sale $600k"), not a band, so the axis fits the yearly money (A15). The need line is not capped at the stack: in a sale year the gap under it is what the sale paid.
    *   **Drawdown bars:** Under the chart and its slider, the chosen year's drawdown: one bar per account type with money in some year (RRSP/RRIF, LIRA/LIF, DC pension, non-registered, TFSA), the balance on January 1 (`accounts[id].startNom`) with the year's draws (`drawsNom`) hatched red at its top and labelled, and a line at the end balance (`endNom`, in the next year's dollars as on Balances); one scale for every year, with a y axis of round amounts and gridlines across the bars, so the accounts shrink as Play steps one year every 500 ms to the last year (Play on the last year starts again from the first). The bars use the plan's rows, which follow the chosen strategy. Under the reduced-motion setting there is no Play and the bars do not animate (A16).
    *   **Held scales (author, 2026-12-09):** the income chart and the account bars keep their scale for the visit: a scale rises when the money outgrows it but never falls, so lowering an amount shows as shorter bars rather than the chart refitting to full height. The income chart's scale covers all three strategies and is the same on Withdrawals and Results, rounded up to a top whose thirds are round amounts ($150k: lines at $50k and $100k). Loading a plan (the sample, an import, Start a new plan) and reloading the page start the scales again.
*   **Results:** Goal 1 counts working and retirement years (A6); a purchase shortfall showed as its own line under the goals until Stage PU, and a left-out purchase is now named in Goal 1; Balances shows savings accounts only, not property (author, 2026-12-02: the property band dwarfed the savings bands; property shows in the Estate chart); the Estate waterfall gains property and mortgages bars (and purchase debt until Stage PU).
*   **Colours:** rent `#CA8A04`, sales `#A16207` (`IncomeChart.tsx`).

#### Settings

*   Opened from the header, not a tab. Laid out by the author's review (AR2-T1, 2026-11-26):
    *   **A section list** on the left(Changed by EV12, Stage EV: the Stress test section gains "Early death: age".)  shows one section at a time; on a phone it becomes a menu above the section. Each entry has badges counting its changed values and its values not yet checked against the source. The screen is titled "Rules and assumptions" (2026-12-15), with an intro naming its sources: the tax and benefit rules (CRA, Service Canada, Ontario), FP Canada's returns, inflation and life expectancy, and the planner's own choices. Sections, grouped by what they affect: Income tax (brackets, credits, dividend and capital gains rules, surtax, tax reduction, Health Premium), Payroll deductions (CPP, CPP2 and EI while working), Canada Pension Plan (amounts, start age, survivor), Old Age Security (amount, years in Canada, clawback), GIS and GAINS (Stage G), RRSP, RRIF, LIRA and LIF (conversion, the RRIF minimum and LIF maximum tables, pension splitting, the TFSA limit), Investments (returns, inflation, the optimistic-return margin, fee levels; A29 removed yields and withholding), Estate (probate, the long-term care room), Stress test (the what-if sizes, WI9), and Planner defaults (survivor spending can be changed; the tables are shown for reference; the placement presets and, since WI1, the random runs' tables are not shown). Each section shows only its own values.
    *   **Filters and search** across all sections: "All", "Changed" and "Not checked yet", with counts, and a search by name. A filter or a search lists the matching values grouped by section. The config notice's "See Settings" opens the "Not checked yet" list; an Edit link on another tab opens the section holding its value.
    *   **One row per value:** its plain name (never a config key), the value, then the default if changed, "Grows with inflation", the source and a "Not checked yet" badge, and Reset when changed. Single values can be changed; tables and the other keys listed in the [Config contract](#config-contract) are shown read-only. Wide tables scroll inside their section.


## Alternatives Considered

Each entry is an option that was rejected. "By author" means the document's author decided; where each decision is recorded is listed under [Decisions made for this plan](#decisions-made-for-this-plan). "In design" means the design chose without asking the author.

### Product scope (decided during the brainstorm)

#### Alternative A: Phases that feed one into the next in one direction only

*   **Pros**: Simpler mental model (fill in Spending, then Investing, then Withdrawals); fewer stale-result states.
*   **Cons**: A warning in Withdrawals sends the user back two steps to guess at a fix; the effect of one area on another is hidden.
*   **Decision**: Rejected by author: the point of the product is to change any area and see the effect on the others.

#### Alternative B: A Recalculate button

*   **Pros**: No runs while the user is still typing; results change only when the user asks, so they are easy to follow.
*   **Cons**: The main use of the Withdrawals tab is clicking between strategies and comparing, which a button press after each click would interrupt; results can be out of date without the user noticing.
*   **Decision**: Rejected by author in favour of live recalculation. With fixed returns a run is fast enough. The risks of live results are handled by a 500 ms pause after the last edit, cancelling runs that a newer edit makes stale, keeping the old figures on screen (faded) while a run is in progress, and sending the warning tips in a second message.

#### Alternative C: Random returns and stress paths

*   **Pros**: Shows sequence risk, a chance of success, and what the growth-to-safety shift protects against, which steady returns can't.
*   **Cons**: Needs volatility and correlation figures to source and validate, generated paths, named stress paths and percentiles; results are harder to trace, test and explain.
*   **Decision**: Rejected by author for version 1 in favour of one fixed return per class; partly reversed in Stage R (R1): random returns and lifespans give a range beside the fixed plan, with no named stress paths. The cost is stated on screen: results use the same return every year, and a safer shape shows only its lower return (see [Risks](#risks--mitigations)). Variable returns are a [future improvement](#future-improvements). Stage R's random runs were later removed by WI1 (2026-12-14) in favour of named stress tests (WI11).

#### Alternative D: Explain tax-efficient investing in text only

*   **Pros**: No tax-by-income-type engine needed; far less to build and test.
*   **Cons**: Generic advice the user can read anywhere; doesn't show what it's worth for their plan.
*   **Decision**: Rejected by author: the app must calculate the dollar effect on the user's own plan.

#### Alternative E: Server storage, user accounts, multi-user plans

*   **Pros**: Both spouses can open the same plan on different devices; no data lost to browser cleanup.
*   **Cons**: Holding other people's financial data brings security, privacy and legal obligations, and a server to run and pay for.
*   **Decision**: Deferred by author: nothing leaves the browser in version 1. Export and import cover moving a plan.

#### Alternative F: Export file as the only way to resume

*   **Pros**: Simplest storage; one format.
*   **Cons**: Closing the tab without exporting loses the work.
*   **Decision**: Rejected by author in favour of autosave in the browser, with export as backup.

#### Alternative G: RESP and Canada Child Benefit planning

*   **Pros**: Covers families with young children.
*   **Cons**: Pre-retirement family finance, not retirement planning; widens scope.
*   **Decision**: Rejected by author: children matter only for legacy planning.

#### Alternative H: All provinces (and Quebec) in version 1

*   **Pros**: Usable by all Canadians from the start.
*   **Cons**: 13 tax systems, plus Quebec's separate pension and tax rules, to source, validate and test every year before the engine is proven.
*   **Decision**: Rejected by author: start with an Ontario couple. The jurisdiction module leaves room for other provinces.

#### Alternative I: Reuse the prototype code

*   **Pros**: Existing screens, charts and input handling.
*   **Cons**: Mixed units, tax dropped from withdrawals, wrong constants; never executed or tested.
*   **Decision**: Rejected by author: clean rewrite; only the context document carries over.

#### Alternative J: Hand-built reference spreadsheet for verifying the yearly loop

*   **Pros**: The most independent check of the whole calculation.
*   **Cons**: Requires the author to build and understand every rule by hand, which the author judged likely to stall the project.
*   **Decision**: Rejected by author. Rule values come from published sources in a config the admin validates. The loop is checked by runtime invariants, a reference plan built by a separate AI session, and a rough comparison with a paid tool. A rule both AI sessions misunderstand can slip through.
*   **External comparison, 2026-12-04: partial success (author).** A one-person plan was compared with the Government of Canada's Canadian Retirement Income Calculator, a free tool. CPP and OAS matched: OAS to the dollar at 70–74 and 75 and up, CPP within 1.2%. The rest could not be matched, because the two tools model it differently. That calculator pays out all savings whether or not they are needed, turns a DC pension into an indexed pension for life, and leaves out tax. Our DC pension paid about 14% less over 71–95; the calculator does not show how it handles inflation, so the gap is not explained. Tax was not checked by this comparison. Still open: one year's tax against a published tax calculator, and the DC pension with both tools on the same returns and inflation.

#### Alternative K: DB pension commuted value (lump sum instead of pension)

*   **Pros**: Covers a real decision some members face.
*   **Cons**: Depends on plan funding, indexing and health; a comparison reads as advice; adds a new comparison type.
*   **Decision**: Rejected by author for version 1: too little teaching value for the risk of reading as advice. Listed under [Future Improvements](#future-improvements).

### Architecture (decided during drafting)


#### Alternative L: Random inflation on each path, or fixed inflation plus a high-inflation stress test

*   **Pros**: Shows inflation risk to unindexed income, such as some DB pensions, and to non-indexed thresholds.
*   **Cons**: More figures to source and test; per-path conversion to today's dollars; harder to explain.
*   **Decision**: Rejected by author in favour of one fixed rate, which is simpler to test and explain; the cost is that results do not reflect inflation risk (see [Risks](#risks--mitigations)). Later partly reversed: a high-inflation stress run was adopted by WI4 and is part of the Stagflation test (WI11).

#### Alternative M: Placement by an editable priority list, or by a mix entered for each account

*   **Pros**: Lets users describe their real holdings or test their own ideas.
*   **Cons**: Harder screens and testing; drifts toward hand-optimizing. A per-account mix also lets the overall mix drift against the growth-to-safety shift.
*   **Decision**: First rejected by author in favour of two named presets compared with a baseline. Reversed by the author's stage 5 review (AR-S3, 2026-11-25): each account has its own mix, so the plan describes real holdings; the presets and the placement comparison leave the screens. The growth-to-safety shape moves each account's mix.

#### Alternative N: Count the overall mix after tax

*   **Pros**: A fair placement comparison: the difference reflects tax only, not hidden extra risk.
*   **Cons**: The mix won't match statements; needs an expected tax rate assumption and an explanation.
*   **Decision**: Rejected by author in favour of face value. The placement text explains in one sentence that part of a benefit can come from holding more stocks after tax.

#### Alternative O: One fixed withdrawal order, or a user-defined order

*   **Pros**: Fixed: simplest. User-defined: most flexible.
*   **Cons**: Fixed: nothing to compare, and it handles early retirement with deferred CPP/OAS badly. User-defined: many combinations to test, and odd orders silently cost tax.
*   **Decision**: Rejected by author in favour of three named strategies compared at the same returns, including "Early RRSP drawdown" to show the early-retirement lesson directly.

#### Alternative P: User-set points for the growth-to-safety shift

*   **Pros**: Can match the user's real mix.
*   **Cons**: More to explain and test; extreme shapes allowed.
*   **Decision**: Rejected by author in favour of three named shapes, consistent with the placement presets and simpler to test. The user sets today's mix, so results start from their actual portfolio, and the shapes change that mix over time. The placement presets it mentions were removed from the screens by AR-S3.

#### Alternative Q: Hand-written warning tips

*   **Pros**: No extra runs; predictable, reviewable wording.
*   **Cons**: Same tips for every plan; a tip can point at an input that does little in this plan.
*   **Decision**: Rejected by author in favour of computed nudges, which fit each plan. Each nudge reruns the plan once.

#### Alternative R: Svelte, or no framework

*   **Pros**: Svelte: less code, simple stores. No framework: no dependency churn.
*   **Cons**: Svelte: in the author's experience AI agents know it less well and mix Svelte 4 and Svelte 5 syntax. No framework: much more hand-written screen code to keep consistent as the screens grow.
*   **Decision**: Rejected by author in favour of React, where the author expects AI agents to write the most conventional, fixable code; that matters more here than bundle size.

#### Alternative S: Fixed-point iteration for the yearly tax solve

*   **Pros**: Simple to write; the prototype used it.
*   **Cons**: Not guaranteed to converge near the clawback and credit phase-out cliffs. The prototype used a damped version with 15 iterations and no defined failure behaviour.
*   **Decision**: Rejected in design. Bisection converges here as long as after-tax cash rises with the gross withdrawal, which a property test checks.

#### Alternative T: Equalize-incomes rule for pension splitting

*   **Pros**: One calculation, no search.
*   **Cons**: Ignores the clawback, age-amount reduction and Health Premium steps, so it can pick a split that costs more tax.
*   **Decision**: Rejected in design in favour of trying 0–50% in 5% steps in both directions, re-solving the year while the best split changes (see [Withdrawal strategies](#withdrawal-strategies-o7-o8)).

#### Alternative U: Cloudflare Pages / Netlify, or a downloadable file

*   **Pros**: Cloudflare/Netlify: free with a private repository, real security headers, preview builds. Downloadable file: no server at all.
*   **Cons**: Cloudflare/Netlify: a second service account. Downloadable file: no automatic updates, and browsers restrict Web Workers and storage for pages opened from a local file.
*   **Decision**: Rejected by author in favour of GitHub Pages with a public repository: one free service for code, tests and hosting. Personal data is kept out of the repository, and the header and origin gaps are recorded in Risks.

#### Alternative V: IndexedDB instead of localStorage

*   **Pros**: Larger storage limits; asynchronous access doesn't block the page.
*   **Cons**: More code and an extra library or wrapper for a plan under 100 KB.
*   **Decision**: Rejected in design: localStorage's synchronous access is simpler and the plan is small. Both are cleared by the same browser rules, so neither is more durable.

### Screens and settings (decided from the mockups)

#### Alternative W: Results panel beside every tab

*   **Pros**: Headline numbers always in view while editing.
*   **Cons**: Takes a quarter of the width on every tab; repeats numbers each tab already shows where they matter (strategy cards; the placement comparison was later removed by AR-S3).
*   **Decision**: Rejected by author in favour of a Results tab, last in the row, with a badge for warnings and status.

#### Alternative X: Yearly admin refresh of every rule value as the only way values change

*   **Pros**: Every value in use is sourced and validated.
*   **Cons**: A recurring task for the admin; users can't test "what if" values or correct a value themselves.
*   **Decision**: Rejected by author: defaults ship with the app, and the user can change any rule value in Settings. Changed values are marked and saved with the plan; a refresh of the defaults is optional.

#### Alternative Y: A fee for each asset class

*   **Pros**: Matches fund-by-fund portfolios.
*   **Cons**: Users rarely know a fee per class; the total fee level matters far more than how it splits.
*   **Decision**: Rejected by author in favour of one fee from named levels (shown read-only in Settings, P3) or a Custom fee.

### Assets (decided 2026-11-26, Stage A)

#### Alternative Z: Build Assets in three slices

*   **Pros**: Slice 1 (properties counted only at the second death, with value, original cost and growth) needs no change to the withdrawal solve, Spending or the strategies, and only an additive schema change. Slice 2 adds sales and downsizing; slice 3 adds rent, mortgages, purchases, joint ownership and vehicles. Each slice is small enough to test fully before the next.
*   **Cons**: The schema, the reference plan and the screens change three times, and the plan stays partly wrong (no rent, no mortgage) until the last slice.
*   **Decision**: Rejected by author: everything is built in one stage (BD8), so the plan file, the second reference plan and the tab are designed once.

#### Alternative AA: Compile assets into yearly amounts before the run

*   **Pros**: One pure function turns every asset into per-year need, money in, taxable income and estate amounts, and the solver reads only those. It is the simplest to test, and asset kinds become presets over a few flags.
*   **Cons**: It fails as soon as a rule must react to the plan's state, for example a later rule to sell an asset when money runs out. It also works out deaths and their handovers a second time outside the solver; deaths are at fixed ages today, so the two would agree, but only while that stays true.
*   **Decision**: Rejected by author in favour of a stepped module (A1): asset state lives in the yearly state, and only `src/engine/assets/` changes it.

#### Alternative AB: Assets stepped by the year solver itself

*   **Pros**: Any rule can react to the plan's state; no separate module boundary.
*   **Cons**: Every solver step learns asset rules, both the working-year and retired-year paths need the same code, and tests have to go through the whole solver.
*   **Decision**: Rejected by author in favour of a stepped module (A1), which keeps asset rules in one folder that both paths call.

#### Alternative AC: A full tax treatment for every asset kind

*   **Pros**: Businesses (selling shares and the lifetime capital gains exemption), collectibles (the listed personal property rules) and prescribed annuities would each be taxed correctly.
*   **Cons**: Each kind needs its own rules, its own sourced config values and its own tests, for kinds no test household has named.
*   **Decision**: Rejected by author in favour of one generic "other asset" with ordinary income and capital gains rules only, and a switch for personal-use or investment (BD19).

#### Alternative AD: Capital cost allowance on rentals

*   **Pros**: It matches what landlords claim on their T776: lower tax each year, with the claimed amount taxed back on a sale or at death.
*   **Cons**: It needs the building's cost apart from the land, a class rate and a recapture rule, and it moves tax between years rather than changing totals much.
*   **Decision**: Rejected by author: net rent is taxed without it, and Known gaps says so.

#### Alternative AE: Default growth rates from the config

*   **Pros**: A sensible run with fewer numbers to enter.
*   **Cons**: Every default must come from a published source (AGENTS.md), and no single source covers homes, cottages, rentals and vehicles in Ontario.
*   **Decision**: Rejected by author: the user enters each asset's growth, choosing "with inflation", "inflation plus or minus X%" or "fixed X% a year" (BD13).

#### Alternative AF: Pay covers asset costs while working

*   **Pros**: No change to the working-year path; asset costs and mortgage payments before retirement are assumed paid from pay, as living costs are today.
*   **Cons**: The plan can't show a couple who can't afford a purchase or a mortgage while working, and leftover pay is never saved.
*   **Decision**: Rejected by author: working years get a full cash flow (BD15), run through the year solver with one required amount for living costs (A5).

#### Alternative AG: Living costs while working by category, or as a percentage of retirement spending

*   **Pros**: By category matches how retirement spending is entered; a percentage needs no new amount.
*   **Cons**: By category doubles the Spending screen; a percentage ties working-year costs to a guess about retirement.
*   **Decision**: Rejected by author in favour of one monthly amount that switches to the retirement amounts at the first retirement (A5).

#### Alternative AH: Leave Spending as it is, or move amounts on migration

*   **Pros**: Leaving it needs no code; moving amounts would clear double counting without the user doing anything.
*   **Cons**: Leaving it double-counts every asset cost already in Spending. Moving amounts guesses wrongly when a category mixes asset and living costs ("Mortgage and rent", "Home and auto insurance") and can't split a group amount or a one-total plan.
*   **Decision**: Rejected by author. The category holds chosen first (BD14) were reversed at review in favour of one notice (A4; Alternative AS).

#### Alternative AI: Sale money saved in full, or used only for the sale's tax

*   **Pros**: Simpler cash flow in the sale year.
*   **Cons**: The plan would draw taxable RRIF money for the year's spending while depositing the sale money to the TFSA, raising lifetime tax for no reason.
*   **Decision**: Rejected by author: sale money pays the sale's tax and the year's needs first, and the rest is saved (BD16).

#### Alternative AJ: Skip or refuse a purchase that savings can't cover

(Changed by PU, Stage PU.)

*   **Pros**: No shortfall line for purchases.
*   **Cons**: Skipping hides the problem; refusing blocks the whole plan over one year.
*   **Decision**: Rejected by author: the purchase always happens, funded through the withdrawal strategy, and any money missing shows as a labelled purchase shortfall (BD17). Reversed by the author 2026-12-23 (PU1): the purchase is left out, and Goal 1, a notice and Future plans all say so, so skipping no longer hides the problem.

#### Alternative AK: Simpler mortgages

*   **Pros**: Monthly compounding, or only a payment and an end year, needs fewer inputs.
*   **Cons**: Monthly compounding overstates interest on a Canadian mortgage, and a payment-only mortgage gives no balance to pay off on a sale or at death.
*   **Decision**: Rejected by author in favour of the statement's balance, rate and fixed payment, with interest compounded twice a year (BD18).

#### Alternative AL: Rental losses floored at zero

*   **Pros**: Net rent is never negative, so the tax code never sees negative income.
*   **Cons**: It overstates tax for a rental with a large mortgage, which is the usual case in its first years.
*   **Decision**: Rejected by author: a rental loss reduces the owner's other income (BD19).

#### Alternative AM: The user picks the principal residence

*   **Pros**: A couple with a cottage that gained more than the home could designate it.
*   **Cons**: The real choice is made year by year with a formula. A plain switch would let a user mark a property that doesn't qualify.
*   **Decision**: Rejected by author: the home is always the principal residence (BD20). The comparison first planned on the Estate tab was cut at review (A11; Alternative AT).

#### Alternative AN: Vehicles as falling value only, or no vehicles

*   **Pros**: Far less code: a vehicle almost never has a taxable gain.
*   **Cons**: Its real cost, replacing it every few years, would stay invisible.
*   **Decision**: Rejected by author: vehicles stay, with a falling value and a yearly replacement cost (A10; Alternative AU). Later reversed by D8–D10: vehicles are hidden from the screens.

#### Alternative AO: Probate on gross values, or with every loan deducted

*   **Pros**: One rule for every asset kind.
*   **Cons**: Gross values overstate probate when there's a mortgage; deducting every loan understates it, because Ontario deducts only debts secured on real property.
*   **Decision**: Rejected by author in favour of Ontario's rule (BD22).

#### Alternative AP: A larger cap, or a cap per kind

*   **Pros**: Room for more property and vehicles.
*   **Cons**: Each asset adds work every year of every run, and the 100 tip runs were then thought near the 2-second target (later measured at 80-259 ms, see Performance).
*   **Decision**: Rejected by author in favour of 6 assets in all (A3).

#### Alternative AQ: Additive version 1 schema, or changing version 1 before release

*   **Pros**: No migration code.
*   **Cons**: An additive change leaves two places for the home; changing version 1 strands exports already made.
*   **Decision**: Changing version 1 in place was chosen (A7); an additive version 1 schema was rejected. Version 2 with a migration was chosen first (BD11), then dropped at review in favour of A7 (Alternative BF). (Stage SC later moves the saved plan to a version 2 envelope around the unchanged version 1 inputs, SC7.)

#### Alternative BF: Schema version 2 with a migration that gives identical results

*   **Pros**: Plans exported before Stage A keep loading with the same results.
*   **Cons**: It needs two home models in the engine (the old home is valued with one year less of inflation), a migration and its tests, for plans that exist only in testing.
*   **Decision**: First chosen by author (BD11); reversed at the review of 2026-11-26 (A7): no compatibility before the production release.

#### Alternative AS: Hold Spending categories at $0 when an asset carries the cost

*   **Pros**: Double counting is removed without the user doing anything.
*   **Cons**: Several categories mix asset and living costs, so the holds needed a special rule for insurance, a stored copy of each held amount, and a second mechanism for group amounts and one-total mode.
*   **Decision**: First chosen by author (BD14, with the insurance rule); reversed at review (A4) in favour of one notice in every mode.

#### Alternative AT: A cottage-designation comparison on the Estate tab

*   **Pros**: Shows what designating the cottage instead of the home would save at death.
*   **Cons**: It needs the home's original cost, a rule for two cottages, and it ignores the year-by-year designation formula, so it overstates the difference.
*   **Decision**: First chosen by author (BD20); cut at review (A11, BA-2).

#### Alternative AU: Vehicles replaced by purchases every N years, with loans

*   **Pros**: Each replacement appears as a purchase in its year.
*   **Cons**: It needs a replacement price that grows, a loan with its own rules, and purchase funding every few years, for an asset that is almost never taxed.
*   **Decision**: First chosen by author (BD21); simplified at review (A10) to a yearly replacement cost, with no loans.

#### Alternative AV: An optional "living costs while working", with the old rule when empty

*   **Pros**: Old plans and the protected reference plan keep their results.
*   **Cons**: A new plan could leave it empty and silently get a year with no cash flow, and the design needs two working-year paths.
*   **Decision**: Rejected by author at review (A5): the field is required while anyone works, since plan file compatibility no longer matters before release (A7).

#### Alternative AW: A separate hand-built cash flow for working years

*   **Pros**: Leaves the year solver unchanged.
*   **Cons**: Repeats what the solver already does for a still-working spouse, and the review found it missing RRSP draws, asset growth and a ×12.
*   **Decision**: Rejected by author at review (A5) in favour of running working years through the year solver.

#### Alternative AX: Value a deemed sale at the start-of-year value

*   **Pros**: Matches how the old home field was valued.
*   **Cons**: An asset bought or grown in the death year would be valued a year early, unlike every account balance.
*   **Decision**: Rejected by author at review (A7): every asset is valued at its end-of-year value.

#### Alternative AY: Goal 1 for retirement years only

*   **Pros**: Keeps Goal 1 about retirement spending.
*   **Cons**: A couple who can't cover living costs while working would see "Met".
*   **Decision**: Rejected by author while drafting (A6).

#### Alternative AZ: The flat working marginal rate for asset income while working

*   **Pros**: No change to how a working spouse is taxed.
*   **Cons**: A large sale gain is taxed at the wrong rate, and a rental operating loss gives no relief.
*   **Decision**: Rejected by author at review (A8).

#### Alternative BE: Rent and costs that follow the asset's growth rate

*   **Pros**: One rate per asset.
*   **Cons**: A vehicle's falling value would shrink its costs, and property tax would follow guessed market prices.
*   **Decision**: Rejected while drafting: rent and costs rise with inflation (Units).

#### Alternative BB: Rental operating losses beyond other income are lost

*   **Pros**: No carry-forward state.
*   **Cons**: Overstates tax for a rental whose first years run at a loss, against Canadian rules.
*   **Decision**: Rejected by author at review (A8).

#### Alternative BC: Shares other than 50/50 for joint assets

*   **Pros**: Matches couples who own in other proportions.
*   **Cons**: A share field for every asset, for a case no test household named.
*   **Decision**: Rejected while drafting (BA-5).

### Saved scenarios (decided 2026-12-15, Stage SC)

#### Alternative SC-A: A shared base plan with per-scenario overrides

*   **Pros:** a changed fact (a new RRSP balance) is entered once and every scenario uses it.
*   **Cons:** when the base changes a field a scenario overrides, or deletes an item a scenario changes, the app needs conflict rules, and the user has to understand them.
*   **Decision:** Rejected by author: too complicated to manage when the base and a scenario disagree. Full copies have nothing to conflict.

#### Alternative SC-B: A switch that sends every edit to all scenarios

*   **Pros:** facts stay in sync with no extra step.
*   **Cons:** a mode the user forgets about sends a choice meant for one scenario to all of them.
*   **Decision:** Rejected by author in favour of an explicit action, then deferred with the copy button (SC4).

#### Alternative SC-C: A "Copy to other scenarios" button on each tab

*   **Pros:** a changed fact is copied in one step; the list of the tab's differences, with recent edits ticked, shows what will change.
*   **Cons:** needs a record of edit times, rules for items that exist in only one scenario, and protection against copying the very difference a scenario tests. Most of the open questions in the review came from it.
*   **Decision:** Rejected by author for the first release (SC4): with at most 3 scenarios, typing a fact into each is cheap. Listed in Future Improvements. Copying a whole tab was rejected outright: it would overwrite the choice a scenario tests.

#### Alternative SC-D: Edits go to every scenario by default, with "keep different here"

*   **Pros:** fewest inputs (suggested in the brainstorm review).
*   **Cons:** an edit can change scenarios the user isn't looking at, which surprises them unless every edit shows a notice and can be undone.
*   **Decision:** Rejected by author: the user must always know what changes where; the first release changes other scenarios only through the shared fields.

#### Alternative SC-E: Extend What if or the Results sliders

*   **Pros:** no new state.
*   **Cons:** they can't express "sell the cottage in 2032" or any change beyond retirement age, spending and the legacy goal.
*   **Decision:** Rejected in the review: too narrow for life choices.

#### Alternative SC-F: A frozen snapshot compared with the live plan

*   **Pros:** looks smaller: one saved copy, read-only.
*   **Cons:** the frozen side can't be refined, and it still needs the file format, the comparison and the differences.
*   **Decision:** Rejected in the review: not smaller, and less useful.

#### Alternative SC-G: Several plans under separate storage keys

*   **Pros:** each plan saves as today.
*   **Cons:** nothing ties them to one household, so names, birth dates and Settings drift apart, and the comparison can't trust them.
*   **Decision:** Rejected in the review: SC3 needs the household shared.

#### Alternative SC-H: A file format older app versions can still open

*   **Pros:** after a rollback, a saved plan still opens, showing the open scenario.
*   **Cons:** the older app saves only that scenario and drops the others without a word; the open scenario is also stored twice.
*   **Decision:** Rejected by author (G-SC7): a version 2 format under a new key, which older versions refuse, so nothing is lost silently.

#### Alternative SC-I: Hide the scenario name while there is only one

*   **Pros:** a plan that never uses scenarios looks exactly as today.
*   **Cons:** the user can't see they're in a scenario, and the feature is harder to find.
*   **Decision:** Rejected by author (G-SC6, G-SC8): the name always shows and can be renamed; one scenario differs only by having no comparison.

#### Alternative SC-J: Run the other scenarios on the same Worker, after the open one

*   **Pros:** one copy of the engine in memory.
*   **Cons:** every edit cancels or delays the other scenarios, so the comparison sits on "Working out…" while the user types.
*   **Decision:** Rejected by author (SC9): a second Worker; its memory is measured on a phone with the `stage-sc` timing.

#### Alternative SC-K: A time limit for the other scenarios' results

*   **Pros:** a clear target.
*   **Cons:** meeting it on a slow phone could mean dropping the stress tests from those runs.
*   **Decision:** Rejected by author (G-SC5): the promise is the order of the work, not a time.

#### Alternative SC-L: Random ids for new accounts, assets and pensions

*   **Pros:** unique without looking at other scenarios.
*   **Cons:** unreadable in the audit workbook and the file; existing tests expect ids like `rrsp-0-1`.
*   **Decision:** Rejected by author (SC6): the highest number used in any scenario, plus one.

#### Alternative SC-M: A year-by-year chart in the comparison

*   **Pros:** shows when each scenario's savings run low, which the goals don't.
*   **Cons:** another chart to build and fit on a phone; each scenario's charts are one click away.
*   **Decision:** Rejected by author for the first release (Non-Goals).

#### Alternative SC-N: Store the shared fields once, at the top of the file

*   **Pros:** no equality check on load, and most of `syncShared` goes away.
*   **Cons:** a scenario's inputs are no longer a complete plan: every reader (the engine call, the audit workbook, export of the inputs) would have to merge the shared part back in first.
*   **Decision:** Rejected in review (2026-12-15): keeping every scenario a complete version 1 plan leaves the engine and its tests untouched (G-SC8).

### Simpler screens (decided 2026-12-17, Stage UX)

These were weighed in the brainstorm and the drafting of 2026-12-17 (the "Simpler screens" amendment in [concepts_brief.md](../../concepts_brief.md)) and in the review in [docs/reviews/2026-12-17/](../reviews/2026-12-17/). "Author" means the author's answer, recorded there. Alternatives marked **(later stage)** concern input changes that UX1 moved out of Stage UX; they are kept as the starting record for that stage.

#### Alternative UX-ALT-A: Ask for the province on New

*   **Pros:** it would prepare the app for other provinces.
*   **Cons:** the rules exist only for Ontario, so the question has one answer. Supporting another province means a validated config for each one.
*   **Decision:** rejected by the author.

#### Alternative UX-ALT-B: Reshape the withdrawal strategies now

*   **Idea:** rename and re-describe the strategies, add pension splitting with RRIF layering, and tie CPP and OAS deferral to some strategies.
*   **Cons:** a new strategy is engine work, and tying start ages to a strategy would change inputs the user set separately.
*   **Decision:** deferred by the author; listed in [Future Improvements](#future-improvements). Only the names change (UX11).

#### Alternative UX-ALT-C: Remove almost every explanation

*   **Idea:** labels only, with ⓘ for anything longer.
*   **Pros:** the least text.
*   **Cons:** some text prevents wrong input: spending entered as a before-tax amount, asset costs counted twice, the CPP start misread.
*   **Decision:** rejected by the author in favour of keep, move, remove (UX10).

#### Alternative UX-ALT-D: One national-average CPP for everyone (later stage)

*   **Idea:** drop the CPP input and use the average at 65.
*   **Cons:** someone who earned at or above the earnings ceiling for most of a career gets close to the maximum, which is well above the average; the average would understate their CPP.
*   **Decision:** rejected by the author. Today's optional field with the average as its default stays.

#### Alternative UX-ALT-E: A CPP estimate from pay (later stage)

*   **Idea:** estimate CPP from gross pay, with the user's figure as an override.
*   **Cons:** a new benefit model with new config values; no rule for people with no pay.
*   **Decision:** chosen by the author in the brainstorm, then moved to the later stage (UX1). Stage UX only rewords the existing field.

#### Alternative UX-ALT-F: DC contributions stored as % of pay with an employer match (later stage)

*   **Ideas weighed:**
    *   a full match formula (a base % plus a match ratio up to a cap);
    *   a one-for-one match up to a cap;
    *   two plain percentages.
*   **Cons:** each changes the stored fields. The one-for-one match can't express an employer that pays more than the employee.
*   **Decision:** the author chose the one-for-one match, then moved it to the later stage. Stage UX shows "≈ % of pay" beside the dollars (UX12).

#### Alternative UX-ALT-G: Re-enter DC contributions instead of converting them (later stage)

*   **Decision:** rejected by the author; saved plans convert.

#### Alternative UX-ALT-H: One simple return (later stage)

*   **Ideas weighed:**
    *   one return that overwrites the mix;
    *   a layer that leaves the mix untouched.
*   **Cons:** one return can't reproduce per-account mixes or the growth-to-safety shift, so turning it on changes results. Shared rule overrides can't carry a per-scenario setting.
*   **Decision:** the layer was chosen, then moved to the later stage. Stage UX leads with the portfolio presets (UX12).

#### Alternative UX-ALT-I: A single return entered after inflation (later stage)

*   **Cons:** statements and advisors quote returns before inflation.
*   **Decision:** rejected by the author: before inflation, with inflation shown beside it.

#### Alternative UX-ALT-J: Spending phases stored as ages (later stage)

*   **Ideas weighed:**
    *   switch when the first living spouse reaches the age;
    *   count spouses who have died;
    *   blend the two phases.
*   **Cons:** the living-spouse rule moves the switch after a death and can step spending back up. Converting saved plans then breaks a protected reference plan.
*   **Decision:** moved to the later stage. Stage UX chooses ages in the picker but stores `fromYear` as today (UX12), which matches today's engine exactly.

#### Alternative UX-ALT-K: Landing page with live charts

*   **Ideas weighed:**
    *   a live engine run in the browser;
    *   a committed snapshot of the results, checked by a test;
    *   drawings.
*   **Cons:** a live run needs a separate engine client that never saves the sample. The checked snapshot fails its test on every engine or config change. Drawings don't look like the app.
*   **Decision:** the author chose screenshots (UX5).

#### Alternative UX-ALT-L: The snapshot generated during the build

*   **Cons:** the build would run the engine and fail on an engine error in an intermediate commit.
*   **Decision:** rejected by the author, then replaced by screenshots.

#### Alternative UX-ALT-M: Keep the first-run dialog beside the landing page

*   **Cons:** the same message twice.
*   **Decision:** rejected by the author (UX4).

#### Alternative UX-ALT-N: No acceptance at all

*   **Cons:** nothing at the moment of starting says the app is a learning tool.
*   **Decision:** rejected by the author.

#### Alternative UX-ALT-O: Sample starts a guided tour

*   **Pros:** it shows a first-time user where things are.
*   **Cons:**
    *   It needs an overlay, positioning, a wait for charts, phone placement, focus handling, a saved flag and a menu item.
    *   It would point at screens later steps rearrange.
    *   The brief's Sample ("a way to look around without entering anything") is met by a plain load.
*   **Decision:** chosen in the brainstorm, then deferred by the author after the review (UX6).

#### Alternative UX-ALT-P: A tour library

*   **Cons:** a new runtime dependency whose look and accessibility would need overriding.
*   **Decision:** rejected by the author; moot while the tour is deferred.

#### Alternative UX-ALT-Q: Shared fields with a one-time tooltip

*   **Cons:**
    *   An outline alone shows the information by colour only.
    *   A phone has no hover.
    *   A dismissed tooltip can't be brought back.
*   **Decision:** rejected at the review of the brief; the author chose the outline, link icon and key (UX8).

#### Alternative UX-ALT-R: No way to see which fields are shared

*   **Decision:** rejected by the author; SC3 promises the user knows before editing.

#### Alternative UX-ALT-S: The household switch in the ⋯ menu

*   **Cons:** it sits away from the spouses it changes.
*   **Decision:** rejected by the author; a link at the bottom of Household (UX9).

#### Alternative UX-ALT-T: Keep "Income" and "Decumulation strategy"

*   **Idea:** the names first proposed.
*   **Cons:** "Income" clashes with the "Income by source" chart and with pay. "Decumulation" is advisor jargon.
*   **Decision:** rejected by the author (UX11). The ⓘ note keeps the advisors' term.

#### Alternative UX-ALT-U: The engine takes new input fields directly (later stage)

*   **Decision:** rejected by the author in drafting, in favour of the app converting. Moot in Stage UX, which stores nothing new.

#### Alternative UX-ALT-V: Plan file version 3 with a conversion step (later stage)

(Changed by EV19, Stage EV: version 3 is taken by Stage EV, so this later stage's format becomes version 4. Changed again by HC8, Stage HC: version 5.)

*   **Cons:** it reverses A7, needs a new storage key, backup slots and a version for each slice.
*   **Decision:** moved to the later stage with the input changes. Stage UX keeps version 2 (G-UX11).

#### Alternative UX-ALT-W: Look options as static mockups

*   **Idea:** three hand-built static pages per look.
*   **Cons:** they show made-up screens rather than the app.
*   **Decision:** rejected by the author after the review; the looks are judged in the real app (UX2).

#### Alternative UX-ALT-X: The ⓘ note as a popover

*   **Cons:** positioning, outside-tap closing and focus handling, while the app already has inline folds that work by keyboard, touch and screen reader.
*   **Decision:** an inline fold (UX10), from the review.


### Future plans (decided 2026-12-22, Stage EV)

#### Where future events live

* **A section at the bottom of the Assets tab.** No new tab, and events stay near the properties they change. Rejected by author: events would still be mixed with what is owned now, which is the problem this stage solves.
* **A tab right after Household,** so life events come before money details. Rejected by author: most events change a property or savings, so they read best after Assets.
* **The tab just before Estate,** after every regular input. Rejected by author in the design review: what is owned now and what will happen to it read best side by side.
* **Showing sale, downsize and purchase in both places:** editable on Future plans and read-only on Assets. Rejected by author: two views of one field invite edits in the wrong place and double the screen tests; Assets shows only what is owned now.

#### How the data is stored

* **Move sale, downsize and purchase into one event list, with a converter for older files.** The stored data would match the screen and every kind would be stored the same way. Rejected by author after weighing it with a decision framework (user-visible difference, risk to existing results, whether the choice can be undone, cost of later kinds, cost now):
  * the user sees no difference;
  * it rewrites the most-tested engine code (sales, downsizes, purchases, the sale at first death or when care starts, HELOC draw order and the reference column names);
  * the converter must stay exact for good, for every old file and protected test plan;
  * it is hard to undo once files are saved in the new shape, while keeping storage leaves the move possible later.
* **Future and inherited properties kept inside their events,** with only plan-start properties in `ownedAssets`. Rejected: the engine needs one property list in a fixed order (HELOC draws, reference column names), and deleting a purchase would orphan its sale.
* **Future properties edited on Assets** with a "From 2031" label. Rejected by author: a property that doesn't exist yet would sit among the ones owned now, which is the clutter this stage removes.
* **Age timing for purchase and downsize converted to a year when entered,** with no change to stored fields. Rejected by author: a corrected birth year would leave the event at its old year. Purchase and downsize gain an age form instead (EV4).
* **No age timing for purchase and downsize.** Rejected by author: a corrected birth year would leave the event at its old year.

#### Which events

* **Only named kinds** (purchase, sale, downsize, renovation, inheritance, life insurance). Rejected by author: users need a way to enter what has no kind of its own.
* **Only a generic cost and money in,** with renovations and inheritances entered as those. Rejected by author: a renovation's added value and tax cost, and an inheritance's property form, need their own fields.
* **Inherited property, life insurance and chart markers deferred** to a later slice, as the brainstorm review suggested. Rejected by author: the household events users asked about go in together, so one tab and one timing rule are built once; the cost is a larger stage, checked by a fifth reference plan (EV17).

#### How a renovation works

* **Money spent only, with no change in value or tax cost.** Rejected by author: a large addition or new kitchen wouldn't show in the estate or the sale price.
* **The full cost always added to value.** Rejected by author: it assumes every dollar spent comes back on sale.
* **"Adds to value" blank meaning $0.** Rejected by author: it quietly assumes the renovation adds nothing, which lowers a cottage's or rental's taxable gain on paper. The field is required.

#### How costs are paid

* **The purchase rule (A9) for every new cost:** savings, then interest-free purchase debt settled from the estate. Rejected by author: a cost the household can't afford would never show as missed spending, only as a smaller estate.
* **A choice of rule on each event.** Rejected by author: a rule per event doubles the readiness and reference-plan cases and lets two similar events behave differently.
* **A "borrow on the HELOC" amount, or a loan with a repayment schedule.** Rejected by author: borrowing happens only when savings and HELOC room run out (D1 stands).
* **A new loan when savings and HELOC room run out,** interest-only at the HELOC's rate, failing Goal 1 only when its interest had to be borrowed. Chosen in the brainstorm, then rejected by author after the Stage 5 re-run: a retired household with no savings and no HELOC room would rarely qualify for a loan, so the loan hid the point where the plan can't pay; it also made the draw year fail Goal 1 by itself.
* **Goal 1 failing whenever the HELOC lends for an event cost, or never.** Rejected by author: borrowing on the HELOC is fine while cash flow pays its interest; borrowing to pay that interest is not (EV8).
* **The same interest rule for every HELOC draw, living costs included.** Rejected by author: it would change results for plans that borrow today and the protected borrowing reference plan (EVR-1).
* **Event costs following A28 in working years** (from that year's income only, or savings but never the HELOC). Rejected by author: savings, then HELOC room, in every year (EV6).

#### Inheritance and life insurance

* **Cash only, or cash with a choice of account.** Rejected by author: an inheritance can be a property, and cash is saved the way a surplus is.
* **Inheritance and life insurance shared by every scenario.** Rejected by author after the review: shared items inside a list are a new mechanism, and sharing blocks "what if the inheritance never comes?" and "buy the policy or not?". Every event is per scenario (EV11).
* **An inflation switch on every amount, or on inheritance only.** Rejected by author: life insurance is fixed dollars; every other event amount is in today's dollars.
* **Premiums left under Spending, or the Spending category kept and renamed.** Rejected by author: premiums kept in two places are counted twice, and a policy without its premium can't lapse with its term (EV13).
* **Removing the category and moving its amount into "Other", or moving it only when it is counted.** Rejected by author after the Stage 5 review: moving can change results when the group uses its own amount (AR-P1), and keeping the stored line changes nothing.
* **A choice of named beneficiary or the estate, or always the estate.** Rejected by author: most policies name a beneficiary, and one more field changes only the probate fee; always a named beneficiary, outside probate.
* **Only a notice for a term policy that ends before the planned death, or only an Early death stress test.** Rejected by author: both.
* **Early death for every couple, inside Goal 3 or shown on its own line, or with the spouse named in Settings.** Rejected by author after the Stage 5 review: it would change Goal 3 for couples with no insurance, and the test exists to show what a policy is worth.

#### Generic events and deaths

* **One-time only, tax-free money in.** Rejected by author: amounts can repeat, money in can be taxable, and every event can be timed by age.
* **Taxable money in limited to one-off amounts, so O16 stands.** Rejected by author: O16 is closed, with a "grows with inflation" option for repeating money in (EV14).
* **Events timed by a dead spouse's age not happening, or a choice per event.** Rejected by author: they still happen (EV5).
* **Results showing nothing new, or adding an "Events" line to the year-by-year table.** Rejected by author: without a marker a jump in the chart has no visible cause, and the breakdown already gains event rows (Screens); one marker per event year is enough.

#### Decided in the Stage 6 review (2026-12-22)

* **Premiums paid as event costs, or an unpaid premium ending the policy.** Rejected by author: premiums are a regular bill, paid as living costs, and the policy stays in force (EV6).
* **Leaving the rental renovation deduction out, or deducting only on the rental's own HELOC.** Rejected by author: a deductible part is tracked on whichever HELOC paid (EV7).
* **A renovation that can't be fully paid happening in full, in part, or being left out without a Goal 1 effect.** Rejected by author: it is left out and Goal 1 counts the year as short (EV6). In full would show a better home on money that wasn't there; in part would tie the home's value to the year's cash result; left out without Goal 1 would hide an unaffordable cost.
* **All four timing choices for every event,** with care and the first death defined for each kind. Rejected by author: those two choices only make sense for selling a property (EV4).

#### How events reach other scenarios

* **Clone a scenario or enter the event again.** Nothing new to build. Rejected by author: an expected inheritance would be entered up to three times.
* **The full SC4 "Copy to other scenarios" button on every tab, in this stage.** Rejected by author: larger than this stage needs; events get their own copy button (EV16), and SC4 for other inputs stays deferred.

## Non-Functional Requirements

*   **Privacy and security:**
    *   The app's page cannot make network requests (see [Hosting](#hosting-and-repository-author) for what this covers and doesn't).
    *   There is no analytics, no third-party script, and no CDN.
    *   Imported files are validated against the schema before use, and invalid files are rejected with a message.
    *   The public repository never contains real household data.
*   **Correctness:**
    *   Runtime invariants are checked on every run, and a failure blocks results.
    *   Rule values come from the config, whose validation status is shown, or from the user's own changes in Settings, which are marked as changed wherever they appear. Before the URL is shared beyond testers, every default must be validated (the strict config check in [Hosting](#hosting-and-repository-author)).
    *   The tax year of the defaults, the validation status and the number of changed values are visible on screen. (To be replaced by UX7, Stage UX: the tax year on Settings and in exports, the other two as notices when they apply.)
*   **Performance:** results within 1 second and tips within 2 seconds of the end of the 500 ms pause after the last edit, on the reference machine (see [Performance](#performance)). Typing stays smooth while runs are in progress.
*   **Durability:** see [Persistence](#persistence). The export file is the durable copy; browser storage can be cleared.
*   **Supported browsers:** current desktop Chrome and Edge, and current mobile Safari (iPhone) and mobile Chrome (Android) (author, 2026-12-15). Each release is checked on a desktop width and an iPhone 14 Pro width; other browsers may work but are not tested.
*   **Rollout and rollback:**
    *   Only green builds of `main` deploy.
    *   Rollback is a revert and redeploy.
    *   Because there is no service worker, users get the new version on their next page load after the browser cache expires (about 10 minutes on GitHub Pages).
*   **Accessibility:**
    *   All inputs, including segmented choices, work by keyboard and have visible labels.
    *   Every chart has a table view with the same data.
*   **Legal posture:** see [Advice wording](#advice-wording) and O20.

## Risks & Mitigations

| Risk | Impact | Mitigation or acceptance |
|---|---|---|
| Security policy set by meta tag only | Doesn't cover navigation | Accepted. The Worker inherits the policy through its `blob:` URL; only bundled code runs, and the page can't make requests ([Hosting](#hosting-and-repository-author)) |
| Compromised npm dependency | Could send data out from bundled code | Lockfile, `npm ci`, `npm audit` report; few runtime dependencies |
| Shared github.io origin | Other Pages sites under the same account can read saved plans | Accepted for the family release. Before public release: dedicated GitHub account or organization, or a custom domain |
| Browser storage cleared | Lost plan | Export is the durable copy; app prompts export when persistence is refused |
| Safari deletes unused site data | On an iPhone, Safari can delete a site's saved data after about 7 days without a visit, losing every scenario | Ask for persistent storage; the SC15 export reminder; export stays the lasting copy |
| Export files unencrypted | Financial data readable by anyone with the file | Accepted; stated in G7 and next to the export button |
| Two tabs open on the same plan | The last save wins, and one tab's edits can be lost; since SC7 "keep this version" overwrites every scenario | When another tab saves, the app offers to reload that version or keep its own; otherwise accepted ([Persistence](#persistence)) |
| AI reference plan shares the engine's misreading of a rule | Wrong numbers pass tests | Outside tax fixtures, property tests, paid-tool comparison; admin-validated config |
| Fixed inflation | The main plan ignores inflation risk, notably for unindexed DB pensions | Accepted ([Alternative L](#alternative-l-random-inflation-on-each-path-or-fixed-inflation-plus-a-high-inflation-stress-test)); the Stagflation stress test (WI11) shows one high-inflation case |
| Fixed death ages | The main plan ignores longevity risk | Accepted; 25%-survival default and "assuming deaths at the target ages" label; two stress tests add 5 years of life (WI11) |
| Fixed returns | Sequence risk is shown only through the stress tests: Bad timing (WI11) puts a 20% fall in the first retirement year; the main plan still has no bad years, and a safer shape shows only its lower return | Accepted for version 1 ([Alternative C](#alternative-c-random-returns-and-stress-paths)); screens say each class earns the same return every year; variable returns are a future improvement |
| Full rebalance every year | Realizes gains real investors might avoid | Accepted; applied equally to the user's plan and baselines |
| Foreign withholding simplified | Single rate assumes Canadian-listed funds | Unused since A29 (no dividends); the placement explanation that stated it was removed by AR-S3 |
| Face-value mix counting | Placement benefit may include hidden extra risk | No longer shown: AR-S3 removed the placement comparison and its text |
| Public URL reachable before O20 | Release beyond family before the FSRA check | `noindex`, URL shared only with testers; O20 before wider sharing |
| 1-second target missed | Live results lag behind edits | Cancel stale runs; at most 3 split passes; reduce work in the year solver; summary-only rows for the other strategies |
| Two Workers on few cores (SC9) | On a machine or phone with one free core, the other scenarios' runs slow the open one | The second Worker waits for the open scenario's first message after each edit; if the `stage-sc` timing misses the targets, the design returns to the author before the tag |
| User-changed rule values | A mistyped value in Settings gives wrong results that look official | Range checks on each override; "changed" marks, the default beside each change, and the "You changed N rule values" notice (replaced by UX7, Stage UX: today the "N values changed" header chip); Reset per value |
| Defaults not refreshed each year | Values in use drift from current rules, and can be several years old; users are in effect asked to source changed values themselves | The out-of-date notice names the defaults' tax year (today the header chip shows it too; replaced by UX7, Stage UX); indexed values grow from that year, not the plan start; changed values say which year's default they replaced; Settings shows each value's source as a link; refreshing stays possible with the admin procedure |
| Schema change after a rollback | Saved plans unreadable | New schema saves under a new key; old save kept. Stage UX changes no schema (G-UX11) |
| (Stage UX) A tester skips the landing page's "not advice" text | The tool is used as advice | The acceptance line beside the buttons (UX4), the About link in the footer, the disclaimer in every export; O20 before wider sharing |
| (Stage UX) Screenshots on the landing page go stale | The page shows an older look | Retaken with `npm run landing:shots` whenever one of the three charts changes; labelled "Sample plan" |
| (Stage UX) Less text leads to wrong input | Spending entered before tax, asset costs counted twice | Keep, move, remove (UX10) keeps every hint that stops a wrong input; notices with conditions |
| (Stage UX) A new look fails contrast | Hard to read for some users | Contrast checked by hand in the chosen look before `stage-ux` (G-UX12) |
| (Stage UX) Rule changes no longer visible on every tab | A user forgets a changed value | The "You changed N rule values" notice on every tab until the values are reset (UX7) |
| Edits after a rollback past Stage SC | After a rollback the older app edits `rp.plan.v1`; after the next upgrade the app reads `rp.plan.v2` first, so those edits are not seen and nothing says so | Accepted by the author (2026-12-15, review N3): rollbacks are rare, and the export file is the lasting copy |
| Assets amendment (Stage A) | A rule simplified for assets (no capital cost allowance, one principal residence, 50/50 joint shares, and, until A30 and D6 added them, no transaction costs or renewals) differs from a user's real situation | Each is a Non-Goal and a Known gap (BA-1 to BA-6), stated on the Assets tab where it applies; rule sources read before the tax code is built (BA-7) |
| Future plans (Stage EV): the fifth reference plan | It is written from the same design, so it shares the design's misreadings | A separate session writes it with the engine closed (EV17); the author re-approves it if the design changes |
| Future plans (Stage EV): all or nothing | A small edit, slider move or tip can flip an event in or out, so results jump and a tip can overstate an effect | The event's row says why it was left out (EV6) |
| Future plans (Stage EV): speed | A year with event costs that can't all be paid is solved again for each cost judged in it (list order, EV6), in every run; a yearly repeat that can never be paid adds one solve per year | At most one extra solve per event cost in the year (at most 20 events, Plan inputs); a case with 3 scenarios, each with a never-affordable yearly repeat, is timed before the tag (EV17) |
| Future plans (Stage EV): different test counts | Scenarios with and without a policy run 4 and 3 stress tests | Compare ranks by share passed (SC18, EV12) |
| Future plans (Stage EV): two rules | HELOC interest for living costs and for events is judged differently (EVR-1); a renovation inside a purchase is paid differently from one entered alone (EVR-5) | Accepted and recorded as known gaps |
| Future plans (Stage EV): Early death read as a forecast | One fixed age could be taken as a prediction | It is labelled a stress test and set in Settings (EV12); random lifespans stay a Non-Goal |
| Future plans (Stage EV): a premium in two places | A plan that keeps the Spending "Life insurance" line and adds a policy counts the premium twice | The line shows a notice pointing to the Life insurance section (EV13, EV21) |
| Future plans (Stage EV): rollback | After a rollback past Stage EV, edits made since the upgrade are not in the older app, which reads `rp.plan.v2` | Accepted, as for Stage SC: the version 3 save stays under `rp.plan.v3` and is read again after the next upgrade; an exported version 3 file gets the older app's "newer version" message (EV19) |
| Plan files changed before release | A plan exported before Stage A can't be loaded | Accepted before the production release (A7, BA-8); Import says why |
| Open question O20 | The disclaimer and the FSRA check may change wording or scope | Closed before the URL is shared beyond testers ([Open Questions](#open-questions)) |

## Glossary

The terms users see in the app; `src/ui/content/glossary.ts` uses them for tooltips. Terms used only in this document are defined where they first appear.

| Term | Meaning |
|---|---|
| Scenario | A saved version of the plan for the same household: up to 3, each a full copy of the inputs apart from the fields marked "Same in every scenario" (names, sex, birth dates, years in Canada, one person or two), the start year and Settings, which every scenario shares (SC1–SC3) (The visible text is replaced by UX8, Stage UX.) |
| Stress test | One of the combined runs of the plan under bad conditions (Stagflation, Bad timing, Lifestyle creep); Goal 3 passes when every test run passes (WI11). Stage EV added a fourth, Early death, for a couple with a single-life policy on either spouse or a joint first-death policy (EV12) |
| Future plans | The tab (Stage EV) listing what the plan expects to happen later: purchases, sales, downsizes, renovations, inheritances, extra costs and money in. Life insurance is on Spending (EV21) |
| Event part (of a HELOC) | The money a HELOC lent for future-plans costs, tracked apart from what it lent for living costs and from the borrowed-to-invest part (EV7) |
| Early death | The fourth stress test (EV12): the insured spouse dies at a set age |
| Adds to value | The amount a renovation raises the property's value by, entered by the user (EV3) |
| Can't be paid | An event cost that savings and HELOC room can't pay in full; it is left out and its year is short for Goal 1 (EV6) |
| Life insurance payout | The policy amount, tax-free, paid to the survivor or to a named beneficiary outside probate (EV10) |
| After-tax legacy ("money left") | What the estate passes on after the second death, after the final return's tax and probate, in today's dollars |
| Bridge (DB pension) | A temporary top-up some DB pensions pay until an end age, usually when CPP or OAS starts |
| Capital loss on selling a rental | A sale of a rental property, or an investment "other asset", for less than its original cost; it reduces capital gains, and the rest carries forward |
| Clawback (OAS recovery tax) | OAS repaid at the recovery rate (15% in 2026) on income above a yearly threshold, measured before the clawback itself is deducted |
| Compound return | The yearly return that, earned every year, gives the same growth as the long-run estimate; the app uses the same return every year |
| CPP / OAS | Canada Pension Plan / Old Age Security, the two federal retirement benefits |
| DB pension | Defined-benefit workplace pension, paying a set amount for life |
| DC pension | Defined-contribution workplace pension; its money is entered as a LIRA |
| Deemed sale | At the second death, every asset except the home (and a vehicle, in older files) is taxed as if sold at its value |
| Downsize | Selling the home and buying a cheaper one in the same year; only the difference moves into or out of savings |
| Draw-down years | Under "Early RRSP drawdown", the years from the first retirement until both spouses' CPP and OAS have started |
| Final return | The tax return filed for the year of the second death, which taxes registered accounts in full and investments as if sold |
| Health Premium | Ontario's health charge, collected with income tax |
| Life expectancy target | The age the plan assumes a spouse lives to; by default, the age a person of that sex has a 25% chance of reaching |
| Lifetime tax, pay included | Lifetime tax plus the income tax on pay in each working year; shown only in Compare scenarios (SC14) |
| Lifetime tax | Income tax, the OAS clawback, the final return's tax and probate over the whole plan, in today's dollars, not counting tax on pay (see Lifetime tax, pay included) |
| LIRA / LIF | Locked-in retirement account / life income fund: locked-in pension money, with yearly minimum and maximum withdrawals once it's a LIF |
| Living costs while working | What the couple spends each month before the first retirement, after tax; required while anyone works |
| Mix | The share of the household's investments in each asset class, across all accounts |
| Original cost (adjusted cost base) | What was paid for investments in a non-registered account, or for an asset (plus major improvements); gains are measured from it. The home needs none |
| Pension income splitting | Moving up to half of eligible pension income to the other spouse's tax return |
| Personal-use property | A cottage (or, in older files, a vehicle or a personal-use "other asset"): a gain is taxed, a loss counts as zero |
| Placement | Which account holds each kind of investment |
| Principal residence | The couple's home, whose gain is not taxed |
| Probate (Estate Administration Tax) | Ontario's tax on what passes through a will, less mortgages on real property |
| Purchase shortfall | Until Stage PU, the part of a purchase's price that savings couldn't cover, carried as a debt in the estate. Now such a purchase is left out (PU1), and the field stays 0 |
| Rental operating loss | A year in which a rental's costs and mortgage interest are more than its rent; it reduces the owner's other income, and the rest carries forward |
| RRSP / RRIF | Registered retirement savings plan / registered retirement income fund (an RRSP after conversion, with yearly minimum withdrawals) |
| Sequence risk | The risk that bad returns early in retirement do lasting damage; the Bad timing stress test shows one such case (WI11) |
| TFSA | Tax-free savings account |
| Today's dollars | Amounts in the money of the year the plan is made, with inflation taken out |

## Additional Resources

*   [concepts_brief.md](../../concepts_brief.md): the brainstorm brief this design implements.
*   `private/retirement-planner-context.md` (not committed): the prototype's decision log and defect list, history only; summarized without personal figures in [docs/history/](../history/).
*   [Canadian Retirement Income Calculator](https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html) (Government of Canada): the reference for input vocabulary.
*   [FP Canada Projection Assumption Guidelines](https://www.fpcanada.ca/planners/projection-assumption-guidelines): the return, inflation and life expectancy assumptions planners in Canada use.
*   [config/SOURCES.md](../../config/SOURCES.md): the source page for every rule value (CRA, Service Canada, Ontario, FSRA), and [docs/admin-config-guide.md](../admin-config-guide.md): how the defaults are fetched and validated.

## Future Improvements

*   **Inputs in the units people use, stored that way (after the Stage UX re-test):** spending phases stored as ages, DC contributions stored as % of pay with an employer match, a single expected return, and CPP estimated from pay. The author's choices of 2026-12-17 in [concepts_brief.md](../../concepts_brief.md) and the review findings in [docs/reviews/2026-12-17/](../reviews/2026-12-17/) are the starting scope. The re-test (G-UX13) decides which go ahead, and each gets its own design.
*   **A guided tour from Sample** (deferred by UX6).
*   **More withdrawal strategies** (deferred by UX-ALT-B): pension splitting with RRIF layering, and strategies that set CPP and OAS ages.
*   **Other stress paths:** a lost decade, random returns or lifespans. The stress test (since WI11 three combined tests) is in scope since 2026-12-14; the random runs of Stage R were removed then.
*   **Other provinces:** new jurisdiction modules and config files; Quebec needs separate pension and tax handling.
*   **Future plans (deferred by Stage EV):** moving sale, downsize and purchase into one event list; one interest rule for every HELOC draw (EVR-1); repairs on a rental, policy cash value and loans, inherited registered plans (EVR-2 to EVR-4).
*   **A general "other income" stream:** not needed by the test group (O16); for a public release. (Closed 2026-12-22 by EV14 for ordinary income: taxable extra money in can repeat and grow with inflation. Income with its own rules, such as an annuity, stays here.) (One-person plans were added in Stage S.)
*   **Per-category survivor percentages:** survivor spending by category instead of one percentage.
*   **Random inflation:** inflation that varies by year, linked to returns, to show inflation risk to unindexed income.
*   **Editable growth-to-safety settings:** user-set points for the shift (placement priority lists no longer apply since AR-S3 gave each account its own mix).
*   **"Let the planner pick":** a search across strategies and bracket levels that picks the one best meeting a goal.
*   **"Bad start" variant:** one extra run with low returns in the years after retirement and high returns later, same compound return, to show sequence risk (the Bad timing stress test, WI11, covers a crash at retirement but not a recovery to the same compound return).
*   **Copy to other scenarios (deferred by SC4; events since EV16):** a button on each input tab listing that tab's differences from the other scenarios, with recent edits ticked, to copy a changed fact to them in one step. Needs a record of edit times and rules for items that exist in only one scenario.
*   **DB commuted value comparison, sync between devices, PDF export.**
*   **Assets (deferred from Stage A):** capital cost allowance on rentals, designating the cottage as the principal residence (and its comparison), probate at the first death, other joint shares and borrowing beyond stage D (BA-1 to BA-3, BA-5, BA-9; A30 added transaction costs and D6 renewals), and plan file compatibility after release (BA-8).

## Detailed Implementation Plan

### Known gaps from review

Findings from the design reviews that are still open. Each id's prefix names its review, all under [docs/reviews/](../reviews/):

*   no prefix: the implementation-readiness re-run of the first full review ([2026-11-17/implementation_readiness_report_r2.md](../reviews/2026-11-17/implementation_readiness_report_r2.md));
*   `FR-`: the focused review of the fixed-returns revision ([2026-11-18/](../reviews/2026-11-18/focused_review_report.md));
*   `SR1-`: the focused review of the screen revision ([2026-11-19/focused_review_report.md](../reviews/2026-11-19/focused_review_report.md));
*   `SR-`: items raised by the screen revision itself (2026-11-19);
*   `B5-`: found while building stage 5 (2026-11-24);
*   `BA-`: the Assets amendment (2026-11-26) and its review ([2026-11-26/](../reviews/2026-11-26/));
*   `GS-`: the GIS amendment (2026-12-13);
*   `SC-`: saved scenarios (2026-12-15) and its review ([2026-12-15/](../reviews/2026-12-15/));
*   `EVR-`: future plans (2026-12-22) and its review ([2026-12-22/](../reviews/2026-12-22/)).

The second full review (2026-11-19) was triaged with the author on 2026-11-24; its decisions are in [build-decisions.md](../history/build-decisions.md). Closed and withdrawn rows are in [closed-known-gaps.md](../reviews/2026-11-24/closed-known-gaps.md).

**Rule:** each open Major is closed in this document before the stage in its "Close before" cell starts. Nits are fixed when their file is built.

| Finding | Gap | Close before |
|---|---|---|
| M1 | `NormalizedInputs`, the engine state, the `YearRow` fields, the reference CSV columns and the `Result` contract are defined in [Data contracts](#data-contracts). The `Warning` type and `warningFacts` are drafted in [Warning contract](#warning-contract-m1-approved-by-the-author-2026-12-03), approved by the author on 2026-12-03 | Closed 2026-12-03 |
| B5-3 | Closed 2026-11-26. The author's stage 5 review is built, and the ten config keys it added are validated with the other twelve unvalidated entries (all 86 are now validated). The tax treatment of payroll contributions is sourced: CRA's list of deductions and credits puts lines 30800 (base CPP) and 31200 (EI premiums) under federal non-refundable tax credits and line 22215 (enhanced CPP, CPP2) under net income as a deduction. The author then moved `federal.oas.base_at_65` to the October–December 2026 amount ($762.50, was $742.31 for January–March); the reference test holds the fixture's build-time value (`AS_BUILT` in `referencePlan.test.ts`), since fixture files are not rebuilt without the author | Done |
| B5-4 | The author's second stage 5 review (2026-11-25) is built (every item in [stage5-review-2.md](../reviews/2026-11-25/stage5-review-2.md)). The hand check behind AR2-R1 found two engine conventions the author may want to look at: foreign dividends in sheltered accounts lose withholding tax (about 0.2% a year with an equity-heavy mix), and each year's yield is credited before the price return, so it compounds within the year (about +0.04% a year) | Author review, before `stage-5` |
| B5-5 | Closed 2026-12-03: the "Money locked in a LIRA" warning (`money_locked_in_lira`) is built in stage 6. Decided by the author (2026-11-26, AR2-L1): a LIRA set to become a LIF at 71 cannot pay for spending until then; the 71 default stays, and stage 6 adds the "Money locked in a LIRA" warning (Warning triggers) | Stage 6 |
| BA-1 | No capital cost allowance or recapture on rentals; tax on a rental differs from a T776 that claims it | Future improvement |
| BA-2 | (Changed by HC, Stage HC.) The home is always the principal residence and a cottage always taxable; the "plus one" year formula, designating by year, and a comparison of the two are not modelled | Future improvement |
| BA-3 | No probate at the first death; no property outside Ontario | Future improvement |
| BA-4 | No land transfer tax or HST worked out from the rules; since A30 the user enters selling and buying costs as a share of the price | Future improvement |
| BA-5 | Joint ownership is 50/50 only; no owners outside the couple | Future improvement |
| BA-6 | Mortgages keep their payment to the end: no renewals, HELOCs, reverse mortgages or refinancing; a vehicle loan only if held today (A14) | Stage D (during; D1 to D17) |
| BA-7 | Closed 2026-11-30: the rules without numbers were read from their source pages and recorded in `config/SOURCES.md`, "Rules without numbers". The design was corrected where they differ: non-capital losses expire after 20 years | Done |
| GS-1 | GIS is worked out as for a full OAS pensioner: the guaranteed minimum of OAS Act s. 12(5), which raises GIS for someone with a partial OAS pension, is not modelled, so GIS is understated for a spouse with fewer than 40 years of residence | Future improvement |
| SC-1 | With every scenario under one storage key, two open tabs still overwrite each other: "Keep this version" in one tab replaces every scenario in the other | Future improvement |
| EVR-1 | Borrowing to pay interest fails Goal 1 only for the HELOC's event part (EV8). When a HELOC draws to pay interest on money borrowed for living costs, the plan still passes Goal 1, as before Stage EV. Applying one rule to every draw would change results for plans that borrow today and the protected borrowing reference plan | Future improvement |
| EVR-2 | Every renovation cost is treated as an improvement (capital); a repair on a rental, which is deductible in the year, is not modelled | Future improvement |
| EVR-3 | Life insurance has no cash surrender value and no policy loans | Future improvement |
| EVR-4 | An inherited registered plan (RRSP, RRIF, TFSA) arrives as plain cash, not as a registered account | Future improvement |
| EVR-5 | (Changed by PU, Stage PU.) A renovation folded into a purchase price was paid by the purchase rule (A9), while the same renovation entered as its own event drew the HELOC and could fail Goal 1 (EV6). Both now follow one rule (PU1, PU2) | Closed by Stage PU |
| EVR-6 | Each month the living gap uses HELOC room first, then reverse-mortgage room; event costs use only HELOC room, never a reverse mortgage. So an event can be left out when HELOC and reverse mortgage together could pay both (EV6) | Accepted |
| EVR-7 | While a HELOC's event part is owed, any year whose cash, after living costs, can't pay that part's January 1 interest is a short year for Goal 1; `interestBorrowedNom` records the interest the HELOC lent, even when most of the year's borrowing was for living costs. The same borrowing with no event part passes (EVR-1, EV8) | Accepted (author's rule) |
| BA-8 | A plan exported before Stage A can't be loaded after it (A7) | After the production release |
| BA-9 | A vehicle's gain is taken as 0 (personal-use property almost always sells for less than its cost) | Future improvement |
| BD-1 | Vehicles and "other" assets are hidden, not removed (D9, D10): the engine, plan schema, audit workbook and the protected assets reference plan still carry the `vehicle` and `other` kinds (A10, A14, BA-9, `otherUse`). A later clean-up may remove them fully; it needs a new assets reference plan without them, built by a separate session and reviewed by the author, who alone retires the old fixture folder | Later clean-up (author, 2026-12-04) |
| SR-4 | Open question O20 (O24, O27 and O28 resolved 2026-11-24; O31 withdrawn) | Before the URL is shared beyond testers |

The work is built in stages. Each stage ends with its tests passing in CI and a git tag (`stage-0` … `stage-8`, and `stage-assets` for Stage A); stages 0 to 7, A, S, D, C, PH, G, WI and RA are done; Stage R was built and later removed (WI1); SC is built. The working rules for agents (whole-function rewrites, protected files, units) are in [file 13](#13-agentsmd-and-claudemd-exists-stage-0), `AGENTS.md`.

**Stage order:**

| Stage | Content | Gate before starting |
|---|---|---|
| 0 | Repository setup, conventions documents, config contract and 2026 values, tax fixtures, placeholder app | O16 checked with the test friends (done 2026-11-19) |
| 1 | Tax for one person (`jurisdiction/*`, `tax/personalTax.ts`) | `federal.json` and `ontario.json` validated |
| 2 | Couple engine with fixed returns: `units`, `accounts/*`, `benefits/*`, `withdraw/*` (the three strategies), `tax/split.ts`, `solver/*`, `project/workingYear.ts`, `project/runPath.ts`, the first-death transfer in `project/death.ts`, `invest/*`, rule overrides, invariants. See the [stage 2 file boundary](#stage-2-file-boundary) | O25, O26, O29 (all resolved); the author enters and validates `market.us_equity.yield`, `market.intl_equity.yield`, `market.em_equity.yield`, `market.cash.yield` (author decisions, O30) and `market.cash.geometric_return` (FP Canada) |
| 3 | Deaths and estate (`project/death.ts`); reference plan test | — |
| 4 | Variants, the strategy runs, comparisons, results, Worker | Speed check of the stage 3 engine on the reference machine (done 2026-11-24; [Performance](#performance)) |
| 5 | Store, screens (six tabs and Settings; Assets added in Stage A), live recalculation, change summary; the plan schema from file 43, which the readiness check uses | O24, O27, O28 (resolved 2026-11-24) |
| A | Assets ([Stage A files](#stage-a-assets-files)) | `stage-5` tagged (done 2026-11-26); the Assets mockup approved (OA6, done 2026-11-26); the review of 2026-11-26 resolved in this design ([goldfish_review_report.md](../reviews/2026-11-26/goldfish_review_report.md)) |
| 6 | Warnings and computed tips | `stage-assets` tagged (done 2026-12-03); the Warning contract approved (M1, done 2026-12-03) |
| S | One-person households (A13, A31) | `stage-6` tagged (done 2026-12-03); the brief and this design amended for a one-person plan |
| D | Borrowing against property: HELOCs, reverse mortgages and mortgage renewals; real estate only on the Assets tab ([Stage D files](#stage-d-borrowing-files); D1 to D19, A31). Tagged `stage-d` 2026-12-04 | `stage-s` tagged (done 2026-12-04); the brief and this design amended (done 2026-12-04) |
| C | Long-term care costs: a care period before each death, usual spending at the survivor share during care, selling a home when care starts, and the medical expense credit ([Stage C files](#stage-c-long-term-care-files); C1 to C7, A31) | `stage-d` tagged (done 2026-12-04); the brief and this design amended (done 2026-12-04) |
| R | Random lifespans and returns: a range of outcomes from 500 random runs beside the fixed-return plan ([Stage R files](#stage-r-random-outcomes-files); R1 to R10, A31) | `stage-c` tagged (done 2026-12-05); the brief and this design amended (done 2026-12-05) |
| 7 | Saving, export/import, sample plan ([decisions P1 to P4](#decisions-for-stage-7-from-2026-12-08)). Autosave, the sample plan, the frozen plan files and CUJ 1 and 5 built 2026-12-08 | `stage-r` tagged (done 2026-12-08) |
| PH | Phone layout for every tab ([decisions PH1 to PH11](#decisions-for-the-phone-stage-ph-from-2026-12-08), [Phone.html](mockups/Phone.html)). Built 2026-12-08: `src/ui/phone.tsx`, `results/ResultsBar.tsx`, the phone blocks of `styles.css`; checked by `tests/unit/phone.test.tsx` and `tests/e2e/phone.spec.ts` | `stage-7` tagged (done 2026-12-08); the phone mockup approved (done 2026-12-08) |
| G | GIS and Ontario GAINS ([decisions GS1 to GS5](#decisions-for-the-gis-stage-gs-from-2026-12-13), [GIS and GAINS](#gis-and-gains-stage-g)) | The GIS and GAINS config values fetched twice and validated by the author; the reference fixtures rebuilt independently |
| WI | What if: named stress scenarios replace the range of outcomes; since WI11 three combined stress tests, scored "N of 3" ([decisions WI1 to WI11](#decisions-for-what-if-wi-from-2026-12-14), [What if](#what-if-wi)). Built 2026-12-14 | The author's go-ahead |
| RA | Results sliders and plain messages ([decisions RA1 to RA12](#decisions-for-the-results-sliders-and-plain-messages-ra-from-2026-12-14)). Built 2026-12-14 to 2026-12-15, alongside WI | The author's go-ahead |
| SC | Saved scenarios ([decisions SC1 to SC16](#decisions-for-saved-scenarios-sc-from-2026-12-15), [Saved scenarios](#saved-scenarios-sc), [Stage SC files](#stage-sc-saved-scenarios-files)), in four commits, the SC5 rename first; tagged `stage-sc` | The author's go-ahead after this design's review (2026-12-15) |
| UX | Simpler screens, designed 2026-12-17, built 2026-12-22 ([decisions UX1 to UX12](#decisions-for-the-simpler-screens-ux-from-2026-12-17), [Stage UX files](#stage-ux-simpler-screens-files)): steps UX-1 to UX-6, tagged `stage-ux`; then a re-test with the testers | Step UX-1: this design's review (2026-12-17); steps UX-3 to UX-6: the author's approval of the look and the mockups in step UX-2 |
| EV | Future plans, designed 2026-12-22 ([decisions EV1 to EV21](#decisions-for-future-plans-ev-from-2026-12-22), [Future plans (EV)](#future-plans-ev), [Stage EV files](#stage-ev-future-plans-files)): commits EV-1 to EV-7, tagged `stage-ev` | The author's go-ahead after this design's review (2026-12-22); before EV-3, the author's approval of the fifth reference plan; before EV-5, the author's approval of the Future plans mockup; before EV-6, the author's validation of `planning.stress.early_death_age` (value 70, decided 2026-12-22). Not gated on the G-UX13 re-test: the author chose to build Stage EV first, so the re-test covers Future plans too (2026-12-22) |
| PU | Purchases that can't be paid, designed 2026-12-23 ([decisions PU1 to PU7](#decisions-for-purchases-that-cant-be-paid-pu-from-2026-12-23), [Stage PU files](#stage-pu-purchases-files)): commits PU-1 to PU-3, tagged `stage-pu` | The author's approval of this design; the author's approval of the rebuilt assets reference plan before PU-1 is committed. Built before the "How this works" page |
| HW | The "How this works" page, designed 2026-12-23 ([decisions HW1 to HW11](#decisions-for-the-how-this-works-page-hw-from-2026-12-23), [Stage HW files](#stage-hw-how-this-works-files)): commits HW-1 to HW-4, tagged `stage-hw` | The author's approval of this design; the author's approval of every entry before anything is pushed |
| HC | Changes to the home: selling after a downsize, and renting out the home, built 2026-12-23 ([decisions HC1 to HC9](#decisions-for-changes-to-the-home-hc-from-2026-12-23), [Stage HC files](#stage-hc-changes-to-the-home-files)): commits HC-1 to HC-3, tagged `stage-hc` | The author's approval of this design; the author's approval of the sixth reference plan before HC-1 is committed; the author's approval of the changed wording before anything is pushed |
| 8 | Testing with the author and two friends | Paid-tool comparison done; speed check passed |

Every gate also includes the [Known gaps](#known-gaps-from-review) rows whose "Close before" cell names that stage. A row marked "(during)" is closed by code, tests or config built within that stage, and closes by the stage's tag.

### Target Files to Create/Modify

#### Stage 2 file boundary

The files stage 2 may create or change. Anything not listed here is out of bounds for stage 2.

*   **Create:**
    *   `src/engine/units.ts`;
    *   `src/engine/accounts/rrspRrif.ts`, `liraLif.ts`, `tfsa.ts`, `nonRegistered.ts`;
    *   `src/engine/benefits/cpp.ts`, `oas.ts`, `db.ts`, `survivor.ts`;
    *   `src/engine/withdraw/registeredLast.ts`, `fillBrackets.ts`, `earlyRrsp.ts`, `surplus.ts`;
    *   `src/engine/tax/split.ts`;
    *   `src/engine/solver/bisect.ts`, `yearSolve.ts`, `startOfYear.ts`, `incomeAssembly.ts`;
    *   `src/engine/project/initialState.ts`, `spendingNeed.ts`, `workingYear.ts`, `runPath.ts`, and `death.ts` with `firstDeathTransfer` only;
    *   `src/engine/invest/returns.ts`, `glide.ts`, `placement.ts`, `rebalance.ts`;
    *   `src/engine/config/overrides.ts`;
    *   `src/engine/invariants.ts`;
    *   a `README.md` in each new folder (`accounts`, `benefits`, `withdraw`, `solver`, `project`, `invest`);
    *   `tests/unit/helpers/couplePlan.ts`, the unit test files whose Stage column says 2, `tests/property/helpers/zeroTax.ts` and the stage 2 property test files (file 57).
*   **Modify:**
    *   `src/engine/constants.ts` (`SOLVER_MAX_STEPS`), `types.ts` (engine state, `YearContext.jurisdiction`, `PlanSummary` totals, `RuleOverrides`);
    *   `src/engine/config/read.ts` (`ageTable`, `planValue`), `load.ts` (`rebaseConfig`, `configStatus` with overrides), `schema.ts` (`checkValue` export, `planning.fee_levels` schema), `keys.ts` (comments only);
    *   `src/engine/jurisdiction/types.ts` (`lifMaxFactor`, `unlockShare`; its comment about `lifLimits` is replaced) and `ontario.ts`;
    *   `tools/configCheck.ts` (passes `{}` for overrides; prints `yieldWarnings`) and `tools/lib.ts` (adds `yieldWarnings(bundle): string[]`, so the warning can be tested without running the script);
    *   `tests/unit/taxContext.ts` (adds `jurisdiction`), `tests/unit/config.test.ts` (the three-argument `configStatus`, passing `{}`);
    *   `.github/workflows/ci.yml` (`ENFORCE_COVERAGE`) and `vitest.config.ts` (the non-engine glob);
    *   `config/2026/planning.json` (`planning.fee_levels` values from O25, recorded as "author decision, 2026-11-19", validated by the author) and `config/2026/market.json` (only the values the author enters for the stage 2 gate);
    *   `docs/units-and-conventions.md` (a worked `rebaseConfig` example);
    *   `src/engine/README.md`, `src/engine/config/README.md`, `src/engine/jurisdiction/README.md` (LIF values only; rules in `accounts/liraLif.ts`), `src/engine/tax/README.md` (`split.ts`) and `tools/README.md` (`configStatus` with overrides; `yieldWarnings`).

#### Repository and build (stage 0)

##### 1. `./.gitignore` (Exists, stage 0)

*   **Type / Scope**: Git configuration.
*   **Proposed Changes**: None. It ignores `private/`, `node_modules/`, `dist/`, `coverage/`, `playwright-report/` and `test-results/`.

##### 2. `./.gitattributes`, `./LICENSE`, `./private/retirement-planner-context.md` (Exists, stage 0)

*   **Type / Scope**: Line endings (LF), MIT licence, private history (not committed).
*   **Proposed Changes**: None. The licence stays MIT unless the author chooses another before the repository is made public.

##### 3. `./package.json` and `./package-lock.json` (Exists, stage 0)

*   **Type / Scope**: Build configuration and lockfile.
*   **Proposed Changes**: Majors are pinned as below; exact versions are resolved at stage 0 and frozen by the committed lockfile.

    | Package | Major | Kind |
    |---|---|---|
    | react, react-dom | 18 | runtime |
    | zustand | 5 | runtime |
    | zod | 3 | runtime |
    | recharts | 2 | runtime |
    | typescript | 5 | dev |
    | vite, @vitejs/plugin-react, vite-tsconfig-paths | 6, 4, 5 | dev |
    | vitest, @vitest/coverage-v8 | 3 | dev |
    | happy-dom, @testing-library/react, @testing-library/user-event | current majors at stage 5 | dev (added at stage 5) |
    | fast-check | 3 | dev |
    | @playwright/test | 1 | dev |
    | eslint, typescript-eslint, eslint-plugin-react-hooks | 9, 8, 5 | dev |
    | prettier | 3 | dev |
    | tsx | 4 | dev |
    | @types/react, @types/react-dom, @types/node | matching | dev |

    `"type": "module"` and `"engines": { "node": ">=22" }`. Scripts:

    | Script | Command |
    |---|---|
    | `dev` / `build` / `preview` | `vite` / `tsc -b && vite build` / `vite preview` |
    | `typecheck` | `tsc -b --noEmit` |
    | `lint` | `eslint .` |
    | `format:check` | `prettier --check .` |
    | `test` | `vitest run --passWithNoTests` |
    | `test:e2e` | `playwright test --pass-with-no-tests` |
    | `config:bundle` | `tsx tools/configBundle.ts` (generates `src/engine/config/bundle.ts`) |
    | `config:check` | `tsx tools/configCheck.ts` |
    | `config:compare` | `tsx tools/configCompare.ts <a.json> <b.json>` |

##### 4. `./.nvmrc` (Exists, stage 0)

*   **Proposed Changes**: `22`.

##### 5. `./tsconfig.json`, `./tsconfig.base.json`, `./tsconfig.app.json`, `./tsconfig.worker.json`, `./tsconfig.node.json` (Exists, stage 0)

*   **Type / Scope**: TypeScript configuration as project references.
*   **Proposed Changes**: `tsconfig.base.json` holds the shared options: all strict, with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, and the path alias `@engine/*` → `src/engine/*`. The others extend it.
    *   `app`: `lib: ["ES2022", "DOM"]`, includes `src` except `src/worker`.
    *   `worker`: `lib: ["ES2022", "WebWorker"]`, includes `src/worker` and `src/engine`.
    *   `node`: includes `tools`, `tests`, `src/engine`, `src/worker/protocol.ts` and `src/worker/client.ts` (so the tests can import them), and the config files. `worker` also loads the `vite/client` types, for the inline Worker import.
    *   Add `src/vite-env.d.ts`.

##### 6. `./vite.config.ts` (Exists, stage 0)

*   **Type / Scope**: Build configuration.
*   **Proposed Changes**:
    *   Plugins: React, `vite-tsconfig-paths`, and a small CSP plugin (`transformIndexHtml`, `apply: 'build'`) that inserts the CSP and `noindex` meta tags into the built `index.html`.
    *   `base: '/retirement-planner/'`.
    *   Worker format `es`; output files named with content hashes.

    CSP content:

    ```text
    default-src 'none'; script-src 'self'; style-src 'self'; worker-src 'self' blob:;
    img-src 'self' data:; font-src 'self'; connect-src 'none'; form-action 'none';
    base-uri 'none'; object-src 'none'
    ```

##### 7. `./vitest.config.ts` (Exists, stage 0; changed at stage 2)

*   **Type / Scope**: Test configuration.
*   **Proposed Changes**:
    *   Include `tests/{unit,property,reference}/**/*.test.ts`; exclude `tests/e2e/**`.
    *   Coverage with v8, enforced when `ENFORCE_COVERAGE=true` (set in `ci.yml` by the last commit of stage 2): 90% branches for `src/engine/**`; 70% for `src/{state,ui,worker}/**` From the stage 5 preparation (2026-11-24): 90% for `src/engine/**`, 80% for `src/{state,worker}/**` and 70% for `src/ui/**`; the globs do not overlap. Tests include `*.test.tsx`, for the screen tests.

##### 8. `./playwright.config.ts` (Exists, stage 0)

*   **Type / Scope**: End-to-end test configuration.
*   **Proposed Changes**:
    *   Chromium only; `testDir: 'tests/e2e'`.
    *   `webServer`: `npm run build && npm run preview -- --port 4173`.
    *   `baseURL: 'http://localhost:4173/retirement-planner/'`.

##### 9. `./eslint.config.js`, `./.prettierrc`, `./.prettierignore` (Exists, stage 0)

*   **Type / Scope**: Lint and formatting.
*   **Proposed Changes**:
    *   `.prettierignore` lists `docs/`, `*.md`, `package-lock.json`, `config/**/*.json`, `src/engine/config/bundle.ts`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`. Markdown and config JSON keep their hand-written layout; Prettier formats code only.
    *   `@typescript-eslint/no-magic-numbers` in `src/engine/**`, ignoring `[0, 1, -1, 2, 100]`, with `ignoreNumericLiteralTypes: true` (so types such as `schemaVersion: 1` pass), `ignoreEnums: true`, `ignoreReadonlyClassProperties: true` and `ignoreArrayIndexes: true` (which `federalBasicAmount` relies on). The only exempt file is `src/engine/constants.ts`, which also holds `MONTHS_PER_YEAR = 12`.
    *   `ignores`: `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `private/`, `src/engine/config/bundle.ts`.
    *   `no-restricted-imports`:
        *   `src/engine/**` may not import `src/ui/**` or `src/state/**`;
        *   `src/engine/{solver,project,simulate}/**` may not import the `TodayDollars` type.
    *   `react-hooks` rules for `src/ui/**`.

##### 10. `./index.html` and `./src/main.tsx` (Exists, stage 0; replaced at stage 5)

*   **Type / Scope**: App entry.
*   **Proposed Changes**:
    *   `index.html`: a root element, a `<noscript>` message, and a module script pointing to `src/main.tsx`. It contains no CSP; the build plugin adds it.
    *   `src/main.tsx` at stage 0 renders "Under construction"; stage 5 replaces it.

##### 11. `./.github/workflows/ci.yml` (Exists, stage 0; changed at stage 2)

*   **Type / Scope**: CI pipeline.
*   **Proposed Changes**: Runs on every push and pull request, on `ubuntu-latest`, in this order:
    1.  `actions/checkout`;
    2.  `actions/setup-node` with `node-version-file: .nvmrc` and npm cache;
    3.  `npm ci`;
    4.  `npx playwright install --with-deps chromium`;
    5.  `npm run config:check`, `typecheck`, `lint`, `format:check`;
    6.  `npm test -- --coverage`. The last commit of stage 2 (the one tagged `stage-2`) adds `env: { ENFORCE_COVERAGE: 'true' }` to this step, so coverage is enforced from that commit on and never while stage 2 is half built;
    7.  `npm run build`;
    8.  `npm run test:e2e`;
    9.  `npm audit --omit=dev`, with `continue-on-error: true` (report only).

##### 12. `./.github/workflows/deploy.yml` (Exists, stage 0)

*   **Type / Scope**: Deployment.
*   **Proposed Changes**:
    *   **Trigger:** `workflow_run` on CI, `types: [completed]`, `branches: [main]`. The job runs only when all three hold, so a fork's branch named `main` can never deploy:
        *   `github.event.workflow_run.conclusion == 'success'`;
        *   `github.event.workflow_run.event == 'push'`;
        *   `github.event.workflow_run.head_repository.full_name == github.repository`.
    *   **Action versions:** pinned by major version: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`.
    *   **Steps:** checkout the triggering commit, setup-node, `npm ci`, `npm run build`, then `actions/configure-pages`, `actions/upload-pages-artifact` (path `dist`) and `actions/deploy-pages`.
    *   **Permissions:** `pages: write`, `id-token: write`, `contents: read`; environment `github-pages`.
    *   **Repository setting:** Pages source is "GitHub Actions".

##### 13. `./AGENTS.md` and `./CLAUDE.md` (Exists, stage 0)

*   **Type / Scope**: Instructions for AI coding agents. `CLAUDE.md` contains one line pointing to `AGENTS.md`.
*   **Proposed Changes**: None. The rules are as committed in `AGENTS.md`, in these sections: Values, Protected files, Code, Personal data, Before finishing, Stages. Change that file, not this entry.

##### 14. `./README.md` (Exists, stage 0)

*   **Type / Scope**: Project documentation.
*   **Proposed Changes**:
    *   what the app is, and the disclaimer;
    *   how to run it locally;
    *   how tests work;
    *   the reference machine's CPU, cores and RAM;
    *   how the config is updated each year (link to the admin guide);
    *   the rule that no personal data is committed.

#### Documentation (stage 0)

##### 15. `./docs/designs/retirement-planner.md` (Exists, stage 0)

*   **Proposed Changes**: This document. Updated when a decision changes.

##### 16. `./docs/reviews/` (Exists, stage 0)

*   **Type / Scope**: Review history.
*   **Proposed Changes**: None. One folder per review date:
    *   `2026-11-17/`: the first full review (zoom-out, comprehension, critic, intermediate zoom-out and implementation-readiness reports, the readiness re-run `implementation_readiness_report_r2.md`, and `goldfish_review_report.md` with the author's resolutions);
    *   `2026-11-18/`: the focused review of the fixed-returns revision;
    *   `2026-11-19/`: the focused review of the screen revision, the drift report, and the second full review (the same report set as 2026-11-17);
    *   `2026-11-24/`: the stage 2 decisions with their options, and the Known gaps rows closed that day.

    `concepts_brief.md` stays at the root.

##### 17. `./docs/units-and-conventions.md` (Exists, stage 0; changed at stage 2)

*   **Type / Scope**: Normative reference for engine authors.
*   **Proposed Changes**: The rules from [Units and conventions](#units-and-conventions) with worked examples:
    *   converting a today's-dollar input with `normalizeInputs`;
    *   first-year pro-rating by birth month;
    *   the RRIF start-of-year age;
    *   mixed working/retired years;
    *   same-year deaths.

##### 18. `./docs/history/decision-log.md` and `./docs/history/prototype-postmortem.md` (Exists, stage 0)

*   **Type / Scope**: Project history, written from `private/retirement-planner-context.md` with personal figures removed.
*   **Proposed Changes**:
    *   The decision log covers the prototype's product summary, reference material, feature set, architecture choices and UX rules.
    *   The post-mortem covers what went wrong (the patch cycles, mixed units, missing tax, untested code) and the defect list.

    Both carry a note that the prototype's calculation model is superseded by this design. `docs/history/build-decisions.md` (added 2026-11-24) records the decisions made while stages 2 and 3 were built.

##### 19. `./docs/admin-config-guide.md` (Exists, stage 0)

*   **Type / Scope**: Admin procedure for fetching or refreshing the default values. Done for 2026; repeating it in later years is optional, since users can change rule values in Settings.
*   **Proposed Changes**:
    1.  Two separate AI sessions each fetch every tax and benefit rule (`federal.json`, `ontario.json`) listed in `config/SOURCES.md` into a candidate file. One of them also fetches the market assumptions (`market.json`) and the life-expectancy tables (`planning.life_expectancy.*`). fsrao.ca pages are fetched with curl. The admin reads Ontario probate from the Estate Administration Tax Act.
    2.  Run `npm run config:compare` on the two tax and benefit candidates (`federal.json`, `ontario.json`).
    3.  The admin resolves each disagreement against the source page, and spot-checks the values fetched once against the source pages.
    4.  The admin sets each entry's validation status, name and date, and updates `config/CURRENT_YEAR`.
    5.  Run `npm run config:bundle` and `npm run config:check -- --strict`.
    6.  Commit.

    Planning choices other than life expectancy are reviewed in the same pass but not fetched.

##### 20. `./config/SOURCES.md` (Exists, stage 0)

*   **Type / Scope**: Key list and sources.
*   **Proposed Changes**: Exactly the keys in `src/engine/config/keys.ts` (see the [Config contract](#config-contract)), each with its unit, its official page URL and where on the page the value appears. Planning-choice keys are marked "author decision". `config:check` fails if this file and `keys.ts` disagree.

#### Config (stage 0)

##### 21. `./config/CURRENT_YEAR` and `./config/2026/{federal,ontario,market}.json` (Exists, stage 0; `market.json` changed at stage 2)

*   **Type / Scope**: Rule values, following the [Config contract](#config-contract).
*   **Proposed Changes**: Every key in `SOURCES.md`, fetched and validated per the admin guide. `market.json` holds:
    *   FP Canada returns for the six classes and inflation;
    *   one cash yield per class (author decisions, O30);
    *   the foreign withholding rate.

##### 22. `./config/2026/planning.json` and `./config/2026/warnings.json` (Exists, stage 0; `planning.json` changed at stage 2)

*   **Type / Scope**: The author's planning choices, plus FP Canada's life-expectancy tables.
*   **Proposed Changes**: The values in [Design values](#design-values-version-1):
    *   `planning.shapes` and `planning.presets`;
    *   `planning.mixes` (O24), `planning.fee_levels` (O25, values set at stage 2), `planning.spending_phases` (O27);
    *   `planning.override_margin`;
    *   `planning.survivor_spending`;
    *   `warnings.triggers` and `warnings.nudge_steps`;
    *   `warnings.triggers` and `warnings.nudge_steps`. At stage 6, `warnings.triggers.money_runs_out` changes from `final_years: 5` to `years_of_spending: 3`, `warnings.triggers` gains `money_locked_in_lira: {}`, and `warnings.nudge_steps.spending_phase_pct` is renamed `spending_active_pct`. The returns nudge reads `planning.override_margin` itself, so it needs no key of its own. Both entries are validated, so the author made these changes (2026-12-03);

    Each author value is sourced as "author decision" with the date of the decision.

#### Engine (stages noted per file)

##### 23. `./src/engine/constants.ts` (Exists, stage 0; changed at stage 2)

*   **Proposed Changes**:
    *   `MONTHS_PER_YEAR = 12`
    *   `SOLVER_PRECISION = 0.01`
    *   `SOLVER_MAX_STEPS = 40` (enough to narrow $10 billion to $0.01)
    *   `SPLIT_STEP = 0.05`
    *   `MAX_SPLIT_PASSES = 3`
    *   `SPLIT_TIE_TOLERANCE = 1e-6`
    *   `BENEFIT_REFERENCE_AGE = 65`
    *   `INVARIANT_TOLERANCE = 0.05`
    *   `WEIGHT_SUM_TOLERANCE = 1e-9` (planning weights must sum to 1)
    *   `CONFIG_YEAR_MIN = 2000`, `CONFIG_YEAR_MAX = 2100` (sanity range for a config entry's tax year)
    *   `MAX_FEE = 0.05` (the highest fee level the `planning.fee_levels` schema accepts)
    *   `OVERRIDE_RANGES` (the override ranges by unit, from the [Config contract](#config-contract))

##### 24. `./src/engine/config/keys.ts`, `./schema.ts`, `./load.ts`, `./bundle.ts`, `./read.ts`, `./overrides.ts` (Exists, stages 0–2)

*   **Proposed Changes**:
    *   `keys.ts`: the code copy of the [Config contract](#config-contract)'s key list. Each key has its file, value kind and whether it is an author decision.
    *   `schema.ts`: Zod schemas for the entry shape, each value kind and each structured planning value. Stage 2 exports `checkValue(spec: KeySpec, value): string[]` for reuse by `overrides.ts`, and adds the `planning.fee_levels` schema, `Record<'index_etf' | 'robo' | 'advisor', rate 0..0.05>`.
    *   `bundle.ts`: generated by `tools/configBundle.ts`. It imports the JSON files for `CURRENT_YEAR`.
    *   `load.ts`:
        *   `checkBundle(bundle)`, which lists missing, unknown and malformed keys;
        *   `loadConfig(): Config`, which validates the bundle and returns the entries, converting `CAD_per_month` amounts to `CAD_per_year` (× 12; a null value stays null);
        *   `rebaseConfig(cfg, planStartYear): Config`, rebasing by value kind as in [Units and conventions](#units-and-conventions);
        *   `toAnnual` also records `publishedUnit` on each loaded entry, so overrides of monthly keys can be converted;
        *   `configStatus(config, overrides: RuleOverrides, today): { taxYear, unfetchedKeys: string[], unvalidatedKeys: string[], overriddenKeys: string[], staleOverrideKeys: string[], outOfDate: boolean }` (`tools/configCheck.ts` passes `{}`);
        *   `configDefaults()`, which returns the values shown next to user overrides (stage 4).
    *   `overrides.ts`: `validateOverride(key, value, overrides, cfg): string[]` (kind via `checkValue`, unit range, structure and cross-key checks, per the [Config contract](#config-contract)), `applyRuleOverrides(cfg, overrides): Config` (reuses `toAnnual`), and `dropInvalidOverrides(overrides, cfg): { kept: RuleOverrides, dropped: { key, value, reasons: string[] }[] }` for import.
    *   `read.ts`: the typed reads (`plain`, `amount`, `list`, `brackets` with the never-falling thresholds, `phaseIn`), `ageTable(ctx, key, age): number | undefined` for age tables (rates, never indexed; an age between two rows uses the row at or below it; an age above the last row uses the last row; an age below the first row returns `undefined` so the caller applies its own rule); and `planValue(cfg, key): number` for unindexed values read once per plan (`market.inflation`, yields, returns), used by `makeDeflator` and `classReturns`. Indexed reads keep using `ctx.deflator`, because `rebaseConfig` has already moved every indexed value to the plan start.

##### 25. `./src/engine/units.ts` (Exists, stage 2)

*   **Proposed Changes**:
    *   Branded types `TodayDollars` and `FutureDollars`.
    *   `makeDeflator(cfg)` returns `factor(yearIndex)`, counting from the plan start (display).
    *   `normalizeInputs(inputs, cfg): NormalizedInputs` converts every `…Today` field once, except DB amounts with `fixed` or `none` indexing, which are nominal. It runs after `applyRuleOverrides` and `rebaseConfig`.
    *   `toDisplay(rows, deflator)` converts results back.

##### 26. `./src/engine/types.ts` (Exists, stage 1; changed at stage 2)

*   **Proposed Changes**: The definitions in [Data contracts](#data-contracts), plus:
    *   `YearContext { yearIndex, deflator, cfg, jurisdiction }`, passed to every engine function that needs indexing (`jurisdiction` added at stage 2; `runPath` builds one per year);
    *   the engine state types in [Data contracts](#data-contracts) (`PlanState`, `AccountState`, `SpouseYearState`, `Draw`, `Variant`, `NormalizedInputs`, `EngineIntegrityError`, `RuleOverrides`, `YearInProgress`, `Death`), the new `YearRow` fields and `PlanSummary` totals, added at stage 2; `PlanInputs.ruleOverrides` changes from `Record<string, unknown>` to `RuleOverrides`;
    *   `TaxableIncome { pensionEligible, oas, cpp, otherOrdinary, eligibleDividends, foreignDividends, capitalGains }`. `eligibleDividends` is the cash amount received (the tax code grosses it up) and `capitalGains` is the full realized gain (the tax code applies the inclusion rate), matching what the TaxTips.ca calculator asks for.

    Filling rule for `pensionEligible`: DB payments at any age, and RRIF/LIF payments when the owner is at least `federal.credits.pension.min_age_rrif`. RRSP and LIRA withdrawals, RRIF/LIF below that age, and interest go to `otherOrdinary`. Splitting eligibility reads `federal.split.min_age_rrif` separately. `solver/incomeAssembly.ts` (stage 2) builds each spouse's `TaxableIncome` with this rule: `assembleIncome(spouse, fixedIncome, draws, cashYield, realizedGains, ctx): TaxableIncome`.

##### 27. `./src/engine/jurisdiction/types.ts`, `./federal.ts`, `./ontario.ts` (Exists, stage 1; changed at stages 2 and 3)

*   **Proposed Changes**:
    *   `federalTax(income: TaxableIncome, age, ctx): { tax, clawback }`, covering brackets, credits, dividend credit and OAS recovery tax.
    *   The `Jurisdiction` interface:
        *   `provincialTax(income, age, ctx): number`, covering brackets, credits, surtax, Health Premium and Tax Reduction;
        *   `id: string` (exists);
        *   `lifMaxFactor(ageAtStartOfYear, ctx): number` (stage 2): the `ontario.lif.max_factor` row, the last row above 90;
        *   `unlockShare(ctx): number` (stage 2);
        *   `probate(estateAssets: number, ctx): number` (stage 3).
    *   `ontario.ts` implements `Jurisdiction`. The LIF rules themselves (minimum, the earnings floor, the opening year) live in `accounts/liraLif.ts`; the jurisdiction supplies only Ontario's values.

##### 28. `./src/engine/tax/personalTax.ts`, `./tables.ts`, `./split.ts` (Exists, stages 1–2)

*   **Proposed Changes**:
    *   `personalTax(income, age, jurisdiction, ctx): { federal, provincial, clawback, total }`.
    *   `bestSplit(a: { income: TaxableIncome; age: number }, b: same, ctx): { from, share, householdTax }` calls `personalTax` with `ctx.jurisdiction`. It tries 0 to `federal.split.max_share` in `SPLIT_STEP` steps in both directions, 2 × (max_share ÷ `SPLIT_STEP`) + 1 points, respecting eligibility (`federal.split.min_age_rrif`); a spouse who is working or not alive is left out; ties go to the smaller transfer, then spouse 1 transferring.

##### 29. `./src/engine/benefits/cpp.ts`, `./oas.ts`, `./db.ts`, `./survivor.ts` (Exists, stage 2)

*   **Proposed Changes**: Each uses the formulas in [Accounts](#accounts), with coefficients from config. The first year is pro-rated by birth month (months after the start birthday ÷ 12), and the OAS 75+ increase is pro-rated the same way.
    *   `cppAt(estimateAt65, startAge, age, birthMonth, ctx)`
    *   `oasAt(residenceYears, startAge, age, birthMonth, ctx)`
    *   `dbPayment(db, age, birthMonth, ctx, alive)`, covering the lifetime amount, the bridge until its end age, and indexing per [Accounts](#accounts): `full` grows with the deflator; `fixed` is nominal at the start age and grows by `indexRate` from then; `none` is nominal and flat
    *   `survivorBenefits(deceased, survivor, ctx)`

##### 30. `./src/engine/accounts/rrspRrif.ts`, `./liraLif.ts`, `./tfsa.ts`, `./nonRegistered.ts` (Exists, stage 2)

*   **Proposed Changes**: Pure functions on account state:
    *   **RRSP/RRIF:** conversion; the minimum uses the start-of-year age and is zero in the opening year; `minFactor(age, ctx)` uses the table, the last row above 95, and 1 ÷ (`federal.rrif.min_factor_base_age` − age) below the table's first age (when `ageTable` returns `undefined`).
    *   **LIRA/LIF:** conversion (validated by 71) and the optional unlock (`ctx.jurisdiction.unlockShare`) to the owner's RRSP/RRIF. `lifLimits(account, ageAtStartOfYear, isOpeningYear, ctx): { min, max }`: min = 0 in the opening year, else `minFactor(age, ctx)` × balance; max = the greater of `ctx.jurisdiction.lifMaxFactor(age, ctx)` × balance and `lifPrevEarningsNom` (the factor alone in the opening year). A LIRA is never drawn.
    *   **TFSA:** room is per spouse (`SpouseYearState.tfsaRoomNom`), shared by all their TFSAs: the indexed yearly limit, unrounded, plus last year's withdrawals, added on January 1. Contributions and deposits within room go to the spouse's first TFSA by id. Successor transfer uses no room.
    *   **Non-registered:** pooled positions with original cost; `sellProRata(account, amount)` returns cash and realized gain or loss; `netGains(realized, carriedLoss)` returns the taxable gain and the new carried-forward loss.
    *   **Sheltered yield:** removed after A29; no account pays a yield.

##### 31. `./src/engine/invest/returns.ts`, `./glide.ts`, `./placement.ts`, `./rebalance.ts` (Exists, stage 2)

*   **Proposed Changes**:
    *   `returns.ts`: `classReturns(cfg, investing): Record<AssetClass, { total, yield, price, incomeType }>`, per [Asset classes and returns](#asset-classes-and-returns-o3).
    *   `glide.ts`: `mixForYear(userMix, startingMixId, shapeId, yearsFromFirstRetirement, planStartYearsFromRetirement, cfg)` applies shape(*t*) − shape(*t₀*) to the user's stock share, keeping proportions within stocks and within bonds and cash, with the clamping fallbacks. It returns fractions. `startingMixId` is `investing.mixId`; until `planning.mixes` has values (O24), the 0%-stock fallback puts the points in Canadian stocks.
    *   `placement.ts`: `targetHoldings(accounts, overallMix, presetId, cfg)` works at face value. For each class in the fill order (cash, bonds, then emerging-market, international, U.S. and Canadian stocks), the target is its share × the household total. It fills the account groups in the preset's order; within a group, the amount is split across the group's accounts (both spouses) in proportion to each account's room not yet assigned; whatever doesn't fit continues into the next group. Cash follows the preset's `bonds` column; U.S., international and emerging-market stocks follow its `global_equity` column. The baseline puts the same mix in every account.
    *   `rebalance.ts`: `rebalance(accounts, targets)` returns new holdings and the realized gains for the year by owner (`YearRow.spouse[i].realizedGainsNom`). With rebalancing off (O29), `rebalance` and the shape are skipped after the plan start; draws and deposits follow current holdings.

##### 32. `./src/engine/withdraw/registeredLast.ts`, `./fillBrackets.ts`, `./earlyRrsp.ts`, `./surplus.ts` (Exists, stage 2)

*   **Proposed Changes**:
    *   All four take `year: YearInProgress` (state, inputs, each spouse's income so far, draws already taken) and return `Draw[]`. Income is measured with `incomeTotals` from `jurisdiction/federal.ts`.
    *   `registeredLast(W, year, ctx)` draws non-registered first (pro rata across spouses), then RRSP/RRIF and LIF pro rata across both spouses (each LIF capped at its `lifLimits` maximum less the draws already taken from it; overflow to the owner's RRSP/RRIF, then the other spouse; never a LIRA), then TFSA (pro rata).
    *   `bracketTopUp(year, level: BracketLevel, ctx)` returns the required draws. `level` resolves to a dollar amount from the rule values in use: `first_bracket` is the second row's `from` of `brackets(ctx, 'federal.tax.brackets')`; `oas_threshold` is `amount(ctx, 'federal.oas.recovery.threshold')`. It tops up net income before splitting, counting fixed income, minimums, the non-registered cash yield and gains already realized by the rebalance. A spouse still working is skipped.
    *   `drawDownYears(inputs: NormalizedInputs, deaths: Death[]): number[]` returns the draw-down years from each spouse's CPP and OAS start ages and birth months. `earlyRrsp(W, year, drawDown: number[], ctx)` uses the fill-up rule in those years (a spouse still working is skipped) and calls `registeredLast` otherwise.
    *   `placeSurplus(surplus, year): { accountId, amountNom }[]` splits the surplus by each spouse's share of the forced draws (`YearRow.spouse[i].forcedDrawsNom`), then puts each share in that spouse's TFSA within room, then their non-registered account.

##### 33. `./src/engine/solver/bisect.ts`, `./yearSolve.ts`, `./startOfYear.ts`, `./incomeAssembly.ts` (Exists, stage 2)

*   **Proposed Changes**:
    *   `bisect(f, lo, hi): { x, converged }` uses `SOLVER_PRECISION` (on *x*, the withdrawal) and `SOLVER_MAX_STEPS`.
    *   `startOfYear(state, inputs, ctx): PlanState` does step 0 of the year solver (conversions, the unlock, TFSA room).
    *   `assembleIncome(...)` builds each spouse's `TaxableIncome` (file 26's filling rule).
    *   `solveYear(state: PlanState, inputs: NormalizedInputs, ctx: YearContext, variant: Variant, options?: { fixedSplit }): SolvedYear` (`{ nextState, row, endState, taxed }`; `endState` and `taxed` feed the final return) implements the [year solver](#the-year-solver) steps in order, with the split passes (up to `MAX_SPLIT_PASSES`). Non-convergence or an invariant failure throws `EngineIntegrityError { year, variantId, check, before, after }` (types in [Data contracts](#data-contracts)).

##### 34. `./src/engine/project/initialState.ts`, `./spendingNeed.ts`, `./workingYear.ts`, `./runPath.ts`, `./death.ts` (Exists, stages 2–3; `workingYear.ts` removed in Stage A, SA11)

*   **Proposed Changes**:
    *   `initialState(inputs: NormalizedInputs, ctx, variant): PlanState` builds the first year's state: RRSP, LIRA and TFSA balances placed by `targetHoldings` (non-registered from its entered positions and costs); each spouse's TFSA room from the sum of their `tfsaRoomToday`; an account whose owner is already past its conversion age starts converted, with `openedYear` = plan start − 1, so its minimum applies from the first year.
    *   `spendingNeed(inputs, state, ctx): number` returns the year's need from the phases, category overrides and `keepPct` ([Data contracts](#data-contracts), Spending need), × the survivor percentage after the first death, zero before the first retirement.
    *   `workingYear(state, inputs, ctx, variant): SolvedYear` runs years before the first retirement, following the numbered working-year steps in [The year solver](#the-year-solver); `variant` gives the preset for the rebalance.
    *   `runPath(inputs: NormalizedInputs, cfg, jurisdiction, variant, detail: 'full' | 'summary')` builds one `YearContext` per year, runs the plan at fixed returns and returns rows and a `PlanSummary`. It adds up `lifetimeTaxNom`, `lifetimeTaxToday` (both including final-return tax and probate), `totalShortfallNom` and `totalShortfallToday`. In the second death year it fills the row's `estate` fields with `secondDeath`, and `afterTaxLegacyNom` comes from them (`legacyIsPreTax` is `false`).
    *   `death.ts` holds:
        *   `deaths(inputs): [Death, Death]`, the two deaths in year order (spouse 1 first on the same year);
        *   `transferAccounts(state, from, to)` and `firstDeathTransfer(state): PlanState`, used by solver step 0a, following its rules: accounts keep id and type and change owner, the survivor's age drives minimums and conversion, the deceased's carried loss is dropped;
        *   `finalReturn(deceased, endState, yearIncome, yearTax, ctx)`: the deemed income (registered balances converted or not, the deemed sale) and the final-return tax over what the year already paid;
        *   `estate(endState, finalReturnTaxNom, inputs, ctx)`: the home, probate per O23, and the after-tax legacy;
        *   `secondDeath(endState, taxed, inputs, ctx): EstateYear`, which handles same-year deaths and returns the row's `estate` fields, following [Death and estate](#death-and-estate-o12-o23).

##### 35. (Removed: no market generator or stress paths with fixed returns)

##### 36. `./src/engine/simulate/variants.ts` and `./simulate.ts` (Exists, stage 4)

*   **Proposed Changes**:
    *   `variants(inputs)` returns the user's plan, the placement baseline, and one variant per withdrawal strategy, reusing the user's run for the chosen one.
    *   `simulate(inputs, cfg, jurisdiction)` runs the user's plan in full detail, the strategies with chart rows (`StrategyResult`, from `chartRows`), and the placement baseline as a summary.

##### 37. `./src/engine/results/compare.ts` (Exists, stage 4)

*   **Proposed Changes**: Implement the [Result definitions](#result-definitions) and build the `Result` fields in [Data contracts](#data-contracts):
    *   `goals(rows, summary, inputs, deflator)`: whether spending is covered over every year from the plan start to the second death (A6; first written as "from the first retirement"), and the legacy status, including `no_goal`;
    *   `compare(a, b): Comparison`: the differences in lifetime tax and the after-tax legacy, with the opposite-direction flag;
    *   `yearOneSaleTax(inputs, cfg, jurisdiction, deflator, variant)`: the second solve of year one with the rebalance gains set to zero (`solveYear` and `workingYear` take `ignoreRebalanceGains`);
    *   `estateSummary(rows, inputs, deflator)`: the Estate chart's figures from the second death year's row.

##### 38. `./src/engine/invariants.ts` (Exists, stage 2)

*   **Proposed Changes**: `checkYear(prev: PlanState, next: PlanState, row: YearRow, ctx)` applies the [Verification](#verification-g10) checks within `INVARIANT_TOLERANCE`, including the account and household conservation identities stated there.

##### 39. `./src/engine/warnings/definitions.ts`, `./evaluate.ts`, `./tips.ts` (Exists, stage 6)

*   **Proposed Changes**:
    *   **`definitions.ts`:** one object per warning, holding its check, explanation, basis, years, scope, unit and related input paths.
    *   **`evaluate.ts`:** evaluates the warnings and collapses repeated years.
    *   **`tips.ts`:**
        *   reruns the plan with each related input nudged up and down by its configured step, and returns the top three inputs by effect with conditional wording;
        *   a rerun that fails is dropped and logged, and the other tips are still returned.

##### 40. `./src/engine/index.ts` (Exists, stage 4)

*   **Proposed Changes**: Exports:
    *   `runPlan(inputs, { revision, appVersion, today }): Result` (main results and strategies), `runTips(inputs, result): Tips` and `engineError(error, revision, appVersion): EngineError`
    *   `loadConfig`, `applyRuleOverrides`, `configStatus`, `configDefaults`
    *   `normalizeInputs`, `toDisplay`
    *   the types `PlanInputs`, `Result`, `Tips`, `EngineError`, `YearRow`, `PlanSummary`

#### Worker (stage 4)

##### 41. `./src/worker/engine.worker.ts`, `./protocol.ts`, `./createWorker.ts`, `./client.ts` (Exists, stage 4)

*   **Proposed Changes**:
    *   `createWorker.ts` imports the Worker with Vite's `?worker&inline`, so its bundle is inlined and started from a `blob:` URL and runs under the page's security policy.
    *   `protocol.ts`: the Worker receives `{ type: 'run', inputs, revision, appVersion }` and `handleRun` posts `result` (with `revision`), then `tips` (with `revision`), or `error` (an `EngineError`, with `EngineIntegrityError` details). `engine.worker.ts` only passes messages to it.
    *   `client.ts`: `createEngineClient(makeWorker, appVersion, callbacks)` exposes `run(inputs, revision)` and `dispose()`, with callbacks for the result, the tips and errors. It runs one revision at a time; when a newer revision is sent during a run, it terminates the Worker and starts a new one, and it drops replies for older revisions.

#### State and persistence (stages 5, 7)

##### 42. `./src/state/store.ts`, `./src/state/defaults.ts`, `./src/state/changeSummary.ts` (Exists, stage 5)

*   Built with them in `src/state`: `draft.ts` (the editable plan, `PlanDraft`, and input paths), `readiness.ts` (`readyToRun`), `labels.ts` (plain names for input paths), `categories.ts` (the category ids), `mix.ts` (the mix sliders), `format.ts` and `react.ts` (the store context and `usePlan`).

*   **Proposed Changes**:
    *   **Store (Zustand):** holds `inputs` (including `ruleOverrides`), `inputsRevision` (replaced by Stage SC's plan-wide counter and per-scenario `changedAt`; see Saved scenarios), `result`, `tips`, `previousResult`, `edits` (the input paths edited since the last result, with the time of the last) and `status` (incomplete / up to date / updating / error).
        *   Actions: `setInput(path, value)`, `setRule(key, value)`, `resetRule(key)`, `loadPlan(inputs)`. Every one of them raises `inputsRevision`.
        *   **Readiness:** `readyToRun(inputs): { ready: true } | { ready: false, missing: { path, message }[] }` checks the inputs against the plan schema (file 43) and that the mix sums to 100. While it fails, the store sends nothing to the Worker, `status` is `incomplete`, the Results tab's badge reads "Incomplete", and the Results tab lists what is missing, each with a link that focuses the input.
        *   Every edit of a ready plan schedules a run 500 ms later; a result or tips whose revision is not the latest is dropped. `isUpdating = result?.revision !== inputsRevision`. Between a new result and its tips, each warning shows "Finding tips…".
        *   **Life expectancy:** after `setInput` on a spouse's birth year or sex, the store fills that spouse's empty target with `defaultLifeExpectancy` ([Design values](#design-values-version-1)); a typed target is never replaced.
    *   **`defaults.ts`:** the empty-plan values: the Balanced mix, the Index ETFs fee level, the spending phases from `planning.spending_phases`, the category list, the strategy "Registered last" and the bracket level "Top of the first bracket"; and `defaultLifeExpectancy(sex, age, cfg)`.
    *   **`changeSummary(previous, current, edits)`:** lists changes in whether spending is covered, after-tax legacy, lifetime tax, clawback years and first shortfall year, plus warnings added or cleared. It names the edit when there is one ("Retirement year, Alex"), or counts them ("3 changes: …"). A plan load or import shows no change summary.

##### 43. `./src/state/persistence/planSchema.ts`, `./storage.ts`, `./exportImport.ts` (`planSchema.ts` exists, stage 5; `exportImport.ts` exists since 2026-11-26; `storage.ts` exists, stage 7)

*   `planSchema.ts` was built in stage 5, for the readiness check; `exportImport.ts` was built ahead of stage 7 at the author's request (AR2-X1, AR2-X2); `storage.ts` (autosave) comes in stage 7.

*   **Proposed Changes**: Implement [Persistence](#persistence):
    *   the Zod envelope `{ schemaVersion: 1, inputs, meta }` (version 2 since Stage SC, Commit 3);
    *   the `rp.plan.v1` key and the debounced autosave (`rp.plan.v2` since Stage SC, Commit 3);
    *   `navigator.storage.persist()`, with the export prompt on refusal or save failure;
    *   export file naming and the newer-version refusal message;
    *   the `storage` event: when another tab saves the plan, offer "Reload it, or keep this version".

##### 44. `./src/state/samplePlan.ts` (Exists, stage 7)

*   **Proposed Changes**: A fictional Ontario couple (the mockups used "Alex and Sam"), with ages and years counted from the plan's start year, and (P1) a jointly owned home with a mortgage, its costs on the Assets tab and left out of the categories (A4):
    *   spouses born in different years, one retiring two years before the other;
    *   an RRSP, a TFSA and a non-registered account;
    *   spending by category, with one category that differs later;
    *   one DB pension with a bridge;
    *   one LIRA.

    Used by "Load sample plan" and the end-to-end tests.

#### Screens (stage 5; warnings in stage 6)

##### 45. `./src/ui/App.tsx` and `./src/ui/styles.css` (Exists, stage 5)

*   Export and Import were built ahead of stage 7 at the author's request (AR2-X1, AR2-X2, `exportImport.ts`). Export downloads the plan in the envelope `{ schemaVersion: 1, inputs, meta }` (version 2 since Stage SC, Commit 3) as `retirement-plan-<names>-<date>-<time>.json` (see Persistence). Import (in the header and on the welcome screen) reads such a file: a file that is not JSON, not a plan, or from a newer plan version is refused with a message naming the file (and both versions); a plan may be unfinished, so the check is of its shape, and the readiness check lists what is missing. A plan already open is replaced only after "Replace the plan" in a dialog, which says the open plan is not saved anywhere else. Stage 7 adds autosave in the browser and the sample plan.

*   **Proposed Changes**:
    *   Tab bar for Household, Savings, Spending, Withdrawals, Estate and Results (with its badge); no results panel on the input tabs.
    *   Header shows the tax-year chip ("default values" or "N values changed"), the config notice, Import, Export and a link to Settings. (The chip: replaced by UX7, Stage UX.)
    *   Footer shows the app version (A24); the disclaimer left the footer with RA7 and stays in the first-run dialog and every export.
    *   First-run disclaimer dialog.

##### 46. `./src/ui/tabs/HouseholdTab.tsx`, `./SavingsTab.tsx`, `./SpendingTab.tsx`, `./WithdrawalsTab.tsx`, `./EstateTab.tsx`, `./ResultsTab.tsx`, and `./src/ui/settings/SettingsScreen.tsx` (Exists, stage 5)

*   **Proposed Changes**: Laid out as in [Screens](#screens).
    *   **Household:** spouses only: birth year and month, sex at birth, retirement year, life expectancy target with the 25%-survival note, CPP estimate, residence years, and gross pay while working (the working marginal rate and after-tax pay were replaced by gross pay in A8).
    *   **Savings:** collapsible sections with summaries: accounts, DB pensions, the investment mix (sliders that keep the total at 100%, return overrides, fee level, rebalance), "As you get older" shapes, and placement with its comparison and the face-value note; a note that returns are the same every year, so a shape shows only its effect on returns, not on protection from a bad market.
    *   **Spending:** "By category" or "One total"; category groups with "Different later?" overrides and group notes; the three phases with "from year" fields and keep-share sliders.
    *   **Withdrawals:** the three setup sections (closed by default, with summaries); the three strategy cards with "Learn more" dialogs; the options row; the income chart with its year slider and the fixed breakdown (its rows are listed once, under Withdrawals breakdown in the Screens section).
    *   **Estate:** survivor percentage, legacy goal, home value, probate strip, beneficiary assumption.
    *   **Results:** status line, the two goal cards with the summary line, warnings, and the four charts.
    *   **Settings:** every rule value by section, with default, source, "changed" mark and Reset; deep links from Edit strips on other screens.

##### 47. `./src/ui/results/Goals.tsx`, `./UpdatingState.tsx`, `./ResultsBadge.tsx`, `./WarningsList.tsx`, `./ConfigNotice.tsx`, `./IntegrityError.tsx` (Exists, stage 5; warnings in stage 6; `ChangeSummary.tsx` removed 2026-12-15, RA8)

*   **Proposed Changes**:
    *   **Goals:** Goal 1, whether spending is covered every year (with its label, the year strip, and the first shortfall year if not); Goal 2, the after-tax legacy against the goal; Goal 3, the stress test (WI7, WI11). The line with lifetime tax, clawback years and the change summary was removed by RA8.
    *   **Updating state:** while a run is in progress, the previous figures stay, faded, under "Updating…"; no Recalculate button.
    *   **Results badge:** on the tab label: warning count, "Incomplete", "Updating", "Short from <year>" or "Error".
    *   **Change summary:** what the last change did, naming the edit; shown under the goals until 2026-12-15, removed from the screen by RA8.
    *   **Warnings:** each with tips and links that focus the related input; "Finding tips…" until the tips arrive; a plan warning with no tip says that no related input, moved one step, changes it, and links to its first input. A link opens the input's tab (start ages and conversion ages are on Withdrawals) and any closed section holding it.
    *   **Config notice:** shown when values are unvalidated or out of date.
    *   **Integrity error:** shows the details with a "Copy details" button.

##### 48. `./src/ui/charts/charts.tsx`, `./data.ts`, `./ChartTable.tsx` (Exists, stage 5)

*   **Proposed Changes**: Charts in today's dollars for the user's plan, as described in [Results tab](#results-tab). `charts.tsx` holds `BalancesChart`, `IncomeChart`, `TaxChart` and `EstateWaterfall`; `data.ts` turns the engine's future-dollar rows into chart rows. Every chart has a table view (`ChartTable`), and labels say "today's dollars". There is no separate year-by-year table. `IncomeChart` is the Withdrawals tab's stacked area chart (sources in a legend, the spending-need line, the spending-need-plus-tax line, the year marker driven by the year slider); it draws any strategy's rows from `StrategyResult` without a rerun. The yearly charts mark the first death; animation is off, so switching strategy only redraws.

##### 49. `./src/ui/inputs/Field.tsx`, `./CurrencyInput.tsx`, `./PercentInput.tsx`, `./AgeInput.tsx`, `./SegmentedChoice.tsx` (Exists, stage 5)

*   **Proposed Changes**:
    *   Labels sit above inputs, with glossary tooltips.
    *   Currency fields use comma formatting that keeps the cursor position.
    *   Segmented choices are built from real radio inputs, so they work by keyboard.
    *   Inline validation messages don't shift the layout.

##### 50. `./src/ui/content/glossary.ts`, `./explanations.ts`, `./disclaimer.ts` (Exists, stage 5)

*   **Proposed Changes**:
    *   **`glossary.ts`:** the terms in the [Glossary](#glossary), which lists only terms users see.
    *   **`explanations.ts`:** fixed templates for each preset, shape, strategy and comparison, all in conditional wording. Each strategy's "Learn more" text has: what it does; effect on income, taxes and savings; pros; cons; when it makes sense; and, for "Fill lower brackets first" and "Early RRSP drawdown", a note on choosing the level or the ages.
    *   **`disclaimer.ts`:** placeholder text: "This tool shows projections under the assumptions you enter. It uses the same return every year; real markets go up and down, and many sequences of returns would leave you with less. It is not financial, tax or legal advice." It is replaced when O20 is resolved.

#### Tools (stage 0)

##### 51. `./tools/configBundle.ts`, `./tools/configCheck.ts`, `./tools/configCompare.ts`, `./tools/lib.ts` (Exists, stage 0; `configCheck` changed at stage 2)

*   **Proposed Changes**:
    *   **`configBundle`:** generates `src/engine/config/bundle.ts` for `CURRENT_YEAR`.
    *   **`configCheck`:** validates every config file against the schema, checks that `SOURCES.md` and `keys.ts` list exactly the same keys (both directions), and prints the number of unfetched and unvalidated entries (with `--strict`, it lists them and fails). It exits non-zero on schema or key-list errors. (Its stage 2 yield warning was removed after A29.)
    *   **`configCompare a b`:** lists every key whose value, unit, year or indexed flag differs.
    *   **`lib.ts`:** shared helpers: reading `CURRENT_YEAR`, reading a year's config files, and reading the key column of `SOURCES.md`.

#### Tests and fixtures

##### 52. `./tests/fixtures/tax-cases.json` (Exists, stage 0)

*   **Proposed Changes**: 21 cases (at least 20 for any later version) in the format `{ id, pairId?, age, income: TaxableIncome, federalTax, ontarioTax, clawback, source: "TaxTips.ca Ontario calculator", checkedOn }`.
    *   `federalTax` excludes the OAS recovery tax, which goes in `clawback`, matching how TaxTips.ca reports it.
    *   `income` is after any pension split.
    *   The two spouses of a split case share a `pairId`.

    The cases include:
    *   a death-year return;
    *   a clawback case;
    *   a high-dividend case;
    *   a pension-split pair.

    Federal tax, Ontario tax and the clawback must each match within $1.

    **How the cases were made:** an agent entered the 21 cases in `private/tax-cases-checklist.md` into the TaxTips.ca calculator (2026, Ontario, single) and recorded its results; the author re-ran 3 cases by hand (`65-rrif-99k`, `65-high-dividends`, `split-a`), all matching to the dollar, before the file was committed. TaxTips' "Ontario tax" is line 42800, which includes the Health Premium; its federal tax is line 42000, without the clawback.

##### 53. `./tests/fixtures/reference-plan/inputs.json` and `./expected-rows.csv` (Exists, stage 3)

*   **Proposed Changes**: A made-up couple at fixed returns. The expected rows are built by a separate AI session from this design, `docs/units-and-conventions.md` and the config, without seeing engine code. Columns follow `YearRow`. The engine must match within $1 per cell.

##### 54. `./tests/fixtures/saved-plans/v1.json` and `./v1-single.json` (Exist, stage 7)

*   **Proposed Changes**: Version 1 exports, frozen for future schema tests (P2): `v1.json`, a made-up couple with every optional field a couple can have (care periods, a CPP estimate at a start age, a year of arrival, positions and an original cost, a DC pension, the 50% unlock, a bridge and a fixed-indexed DB pension, mortgage renewals, a HELOC part borrowed to invest, a reverse mortgage, a downsize with a new mortgage, a rental with expenses and a sale year, a cottage bought later and sold when care starts, a group's own amount, later amounts, living costs while working, own returns, a custom fee and a rule override); `v1-single.json`, one person with survivor income and care. `tests/unit/persistence.test.ts` checks each loads with every field as written (except the DB pension ids SC6 adds), passes the readiness check and runs. They are never changed.

##### 55. `./tests/fixtures/paid-tool-comparison.md` (Not made)

*   **Proposed Changes**: The manual comparison record:
    *   the tool, its version and the date;
    *   the sample couple's inputs as entered in that tool;
    *   headline results from both tools, side by side;
    *   for each difference, the assumption that explains it, or "unexplained — investigated".

    An agent may draft it; the author completes and commits it.

##### 56. `./tests/unit/` (Exists, stages 0–3; files below by stage)

*   **Proposed Changes**: Test files and their cases. Shared stage 2 helper: `tests/unit/helpers/couplePlan.ts`, a minimal two-spouse `PlanInputs` and a `yearContext(yearIndex)` built from the bundle, with test-only values (never rule values) for entries still unfetched.

    | File | Stage | Test cases |
    |---|---|---|
    | `personalTax.test.ts` | 1 | Every `tax-cases.json` case within $1 |
    | `ontario.test.ts`, `federal.test.ts` | 1 | Each step of the [Ontario calculation order](#tax-scope-o11), checked separately. Health Premium at each band's start, $1 above it and at the income where it reaches the cap. Surtax at, $1 below and $1 above each threshold, and above both. Tax Reduction: full (tax brought to zero), partial, and zero at high tax; the Health Premium is never reduced. Dividend credit and other credits can't make basic tax negative. Bracket indexing in a later year: rows marked `indexed: false` keep their threshold while the rest grow with `ctx.deflator`. Expected values are worked out in the test from the config entries in use, not typed in as numbers |
    | `split.test.ts` | 2 | Eligibility (no RRIF splitting under 65; DB at any age); hand-checked pairs; both directions; the tie rule |
    | `cpp.test.ts`, `oas.test.ts`, `db.test.ts`, `survivor.test.ts` | 2 | Start ages 60/65/70; birth-month pro-rating; OAS residence and the 75+ increase; DB bridge stop; DB indexing for `full`, `fixed` (nominal at start, then `indexRate`) and `none` (nominal, flat); survivor cap, both age bands |
    | `rrspRrif.test.ts`, `liraLif.test.ts`, `tfsa.test.ts`, `nonRegistered.test.ts` | 2 | TFSA room: unrounded indexed limit, withdrawals added back next January 1; minimums against the config table; the minimum at ages 60 and 70 from the base age, and above 95; zero minimum in the opening year; LIF maximum from the table and from last year's earnings, and above age 90; a LIRA is never drawn; unlock; TFSA room and successor; original cost on partial sales; a realized loss offsets same-year gains and carries forward, never against other income; sheltered yield reinvested, net of withholding on foreign dividends |
    | `returns.test.ts` | 2 | Override before the fee; the fee subtracted; price = total − yield; one row per class; the optimistic-return limit at +0.5 and +0.51 points |
    | `overrides.test.ts` | 2 | Unit ranges; table structure (rising `from`, no age gaps, caps never fall, equal surtax lengths); cross-key rules; a monthly override × 12 through `publishedUnit`; an override of a 5-year life-expectancy table is accepted; an object override (`planning.shapes`) checked by `checkValue`; an unknown or invalid key dropped on import with a message; a stale override marked |
    | `glide.test.ts`, `placement.test.ts`, `rebalance.test.ts` | 2 | Shape interpolation and end points applied to the user's mix, measured from the plan start (plan starts before and after retirement give today's mix in year one); clamped at 0% and 100%, with 100%-stock and 0%-stock mixes; fill order for six classes; baseline mix; realized gains; rebalancing off (no shape, drift with returns) |
    | `registeredLast.test.ts`, `fillBrackets.test.ts`, `earlyRrsp.test.ts`, `surplus.test.ts` | 2 | Draw order; pro rata between spouses; LIF cap overflow; bracket top-up creates surplus; top-up with dividends and realized gains in income; both levels follow a changed rule value; survivor keeps the level; draw-down years from the start ages, including the last start year, a death before benefits start and zero draw-down years; the fill-up rule with equal incomes and with one spouse exhausted; surplus to TFSA within room |
    | `yearSolve.test.ts` | 2 | Converges for the helper couple at spending of $0, $60,000 and $200,000 today; shortfall recorded; a working spouse in a retired-household year; the split passes |
    | `bisect.test.ts` | 2 | Converges; precision on *x*; reports non-convergence |
    | `workingYear.test.ts` | 2 | Each step of the working-years list: yield taxed at the marginal rate, benefits while working, TFSA overflow to non-registered, contributions at year end |
    | `runPath.test.ts` | 2 | Logs the time of one 40-year couple run (no assertion). Row span from the start year to the second death year; `full` and `summary` detail; `PlanSummary` totals, including lifetime tax and shortfall in today's dollars summed year by year, with final-return tax and probate in lifetime tax |
    | `invariants.test.ts` | 2 | Each conservation identity holds on a normal year and fails on a broken account |
    | `read.test.ts` | 2 | `ageTable` above the last row and below the first; `planValue` |
    | `death.test.ts` | 2 (first-death transfer); 3 (the rest) | Stage 2: accounts keep id and change owner, a LIRA or LIF passing as an RRSP or RRIF (A20); the survivor's age drives minimums; the deceased's carried loss is dropped; the TFSA transfer uses no room. Stage 3: rollover at original cost; same-year deaths; final return includes unconverted RRSP/LIRA; probate |
    | `units.test.ts` | 2 | `normalizeInputs` and `toDisplay` round trip; DB `fixed` and `none` amounts left nominal; `rebaseConfig` with `planStartYear = taxYear + 3` for each value kind (number, bracket rows by their flags, list, phase-in `from` and `cap`; age tables untouched), including a stale override rebased from its own year |
    | `compare.test.ts` | 4 | Spending-covered and legacy-goal flags (including `no_goal`), Goal 1 counted from the plan start (A6); differences against a baseline; opposite-direction flag; the year-one sale tax (gain, loss, working year); the estate figures add up |
    | `simulate.test.ts`, `engineIndex.test.ts` | 4 | Variants and reuse of the chosen strategy; chart rows by source; `runPlan` on the reference plan (strategy comparisons, placement comparison without the year-one sale tax, overrides applied); `engineError`; `configDefaults` in published units |
    | `worker.test.ts` | 4 | `handleRun` posts result then tips, only an error on failure, empty tips when tips fail; the client drops older revisions, terminates a busy Worker, reuses an idle one, reports a crash |
    | `warnings.test.ts`, `tips.test.ts` | 6 | Each trigger at and around its threshold; collapsed years; tips ranked by effect |
    | `planState.test.ts` (draft paths, readiness, labels, the mix sliders, formats, the change summary), `store.test.ts` (the store and the defaults; plain Node, as it needs no DOM) | 5 | Diff fields; the single named edit and "N changes"; no summary after a load; a run scheduled 500 ms after the last edit; every action raises the revision; an older revision's result and tips dropped; rule overrides set and reset; `readyToRun` with a half-typed birth year and a mix not at 100 (nothing sent, "Incomplete", the missing list) |
    | `store.test.ts` (defaults) | 5 | `defaultLifeExpectancy` for each sex at a table row, between rows, above 100 and never below age + 1; the store fills an empty target once and never replaces a typed one; the empty plan's defaults (Balanced, Index ETFs, Registered last) |
    | `ui.test.tsx` (React Testing Library, happy-dom; the real engine behind a synchronous fake Worker, `helpers/renderApp.tsx`) | 5 | Each tab renders from the store and writes through `setInput`; the Spending mode switch keeps both sets of values; the O28 note; card colours (legacy only, neutral when opposite); the Incomplete list's links |
    | `persistence.test.ts` | 7 | Round trip including rule overrides; newer-version refusal; the frozen v1 file loads (Stage SC extends it, Commit 3) |
    | `config.test.ts` (exists from stage 0) | 0 (changed at 2) | Key list has no duplicates and matches `SOURCES.md`; entry shape by value kind; structured planning values; missing, unknown and wrong-year keys; unfetched and out-of-date status; monthly amounts × 12 on load; the committed config passes; `configCompare` differences |

##### 57. `./tests/property/` (Exists, stages 2–3)

*   **Proposed Changes**: The property tests listed in [Verification](#verification-g10). They use fast-check. The zero-tax config is built in `tests/property/helpers/zeroTax.ts` from the bundle with `applyRuleOverrides`, setting to 0: every rate in `federal.tax.brackets` and `ontario.tax.brackets`, both `ontario.surtax.rates`, every `rate` and `cap` in `ontario.health_premium.schedule`, and `federal.oas.recovery.rate`. Plans used with it have `workingMarginalRate = 0` for both spouses. It is never part of the validated config.

    | File | Properties | Stage |
    |---|---|---|
    | `tests/property/determinism.test.ts` | The same inputs give the same result | 2 |
    | `tests/property/solver.test.ts` | After-tax cash rises when the withdrawal rises; the chosen split never gives more tax than a 0% split; the split passes are never below the full search and within 1% of it | 2 |
    | `tests/property/symmetry.test.ts` | Swapping the spouses gives the same totals (identical spouses skipped); moving money between two accounts of the same type and owner changes nothing | 2 |
    | `tests/property/zeroTax.test.ts` | With zero tax, the loop matches the closed-form annuity | 2 |
    | `tests/property/legacy.test.ts` | Higher spending never raises the after-tax legacy (needs the final return) | 3 |

##### 58. `./tests/reference/referencePlan.test.ts` (Exists, stage 3)

*   **Proposed Changes**: Runs the reference inputs at fixed returns and compares every cell with `expected-rows.csv`, within $1.

##### 59. (Removed: no benchmark script; the speed check is manual)

##### 60. `./tests/e2e/*.spec.ts` (Exists, stage 5; more at stage 7)

*   **Proposed Changes**: One spec per CUJ, plus one check. Stage 5 built CUJ 2, 3, 4 and 6 (without export and import) and the no-network check; they enter a made-up couple through the screens (`helpers.ts`). CUJ 1 and 5 need the sample plan and export, in stage 7. Locally, `PW_CHANNEL=msedge` runs them in an installed Edge.
    *   **CUJ 1 (`sample.spec.ts`):** load the sample plan; results appear without a button press. Both goal cards show their result, the lifetime tax is shown, each yearly chart's table view has one row per year, and the plan survives a page reload.
    *   **CUJ 2 (`cross-tab.spec.ts`):** click each strategy card on Withdrawals. The cards, chart and breakdown keep their positions; after selecting one, the Results tab shows "Updating" and then "Up to date", and the cards show lifetime tax and clawback years (RA8).
    *   **CUJ 3 (no spec; the placement comparison was removed by AR-S3):** change the preset. The comparison shows lifetime tax and the after-tax legacy for the preset and the baseline.
    *   **CUJ 4 (`first-death.spec.ts`):** with targets 78 and 94, the rows after 78 show one spouse not alive, the survivor benefits started, and the survivor percentage applied.
    *   **CUJ 5 (`session.spec.ts`):** export, clear storage, import. The inputs are identical. A file with a newer `schemaVersion` is refused with both versions named, and a file from before Stage A is refused as an earlier pre-release version (A7).
    *   **CUJ 6 (`settings.spec.ts`):** change the OAS clawback threshold in Settings. It is marked changed with the default beside it, the header reads "1 value changed", results update, the change survives export and import, and Reset restores the default. Once every bundled default is validated (2026-11-26), this journey checks that no config notice shows; the unit tests mark one default unchecked to test the notice and the Settings filter.
    *   **`no-network.spec.ts`:** a full session makes no request outside the app's own origin.

#### Stage A (Assets) files

##### Stage placement

*   The work is one stage, **Stage A (Assets)**, after the `stage-5` tag and before stage 6 (warnings and tips), tagged `stage-assets`. Stages 6–8 keep their numbers.
*   **Where an SA entry and an earlier file entry in this plan differ, the SA entry wins.**
*   **Three pushes,** each passing `npm run typecheck && npm run lint && npm test` and, for the second, `PW_CHANNEL=msedge npx playwright test`:
    1.  **Push 1: rule sources and documents** (SA1–SA5). BA-7 closes here.
    2.  **Push 2: the whole feature** (SA6–SA26). The engine, the fixtures, the plan file, state, screens and their tests change together, because the protected reference plan, the types, the working-year path and the screens depend on each other. Work in this order, committing locally as each part passes its own tests: the rebuilt and new reference fixtures arrive first (built by the separate sessions, see [Assets (Stage A) verification](#assets-stage-a-verification)), then the types and asset module, the year solver, death and estate, results, the plan file and state, the screens, and the end-to-end tests. Only the finished set is pushed.
    3.  **Push 3: timing and READMEs** (SA27, SA28).
*   **Every file this stage changes is listed below**; an agent changes no other file without asking. Each entry names its tests.

##### Push 1: rule sources and documents

###### SA1. `./docs/designs/retirement-planner.md` (Modify)

*   **Proposed Changes**: Done on 2026-11-26: the Assets amendment and the resolution of its reviews are merged into this document. In push 1, correct any rule in [Assets at death](#assets-at-death-stage-a) that its source states differently, and update "stages 0 to 5 are done".

###### SA2. `./concepts_brief.md` (Modify)

*   **Proposed Changes**: Done on 2026-11-26 (the review's reversals are recorded). Changes only if push 1 corrects a rule.

###### SA3. `./config/SOURCES.md` (Modify)

*   **Proposed Changes**: A "Rules without numbers" section after the key tables, one line per rule in [Assets at death](#assets-at-death-stage-a)'s source list, each with the URL, the date read and the locator. Run `npm run config:check` to confirm the key tables still parse.

###### SA4. `./docs/units-and-conventions.md` (Modify)

*   **Proposed Changes**: The amounts in [Assets (Stage A) units](#assets-stage-a-units).

###### SA5. `./AGENTS.md` (Modify)

*   **Proposed Changes**: Only `src/engine/assets/` changes asset state, and asset kinds are defined only in `assets/kinds.ts`; `stage-assets` in the Stages section; and one exception to "Never modify an existing file under `tests/fixtures/`": in Stage A, `tests/fixtures/reference-plan/` is replaced by the separate session's rebuild (A7), and the author reviews the diff before the tag.

##### Push 2: the whole feature

###### SA6. `./tests/fixtures/reference-plan/` (Modify) and `./tests/fixtures/reference-plan-assets/` (Create)

*   **Proposed Changes**: The two reference plans in [Assets (Stage A) verification](#assets-stage-a-verification), from the separate sessions the author starts; the implementer waits for them to be committed to the working tree.

###### SA7. `./tests/reference/referencePlan.test.ts` (Modify), `./tests/reference/referencePlanAssets.test.ts` (Create)

*   **Proposed Changes**: Flatten the `ownedAssets` columns; remove the `AS_BUILT` pin; the new test mirrors the existing one.

###### SA8. `./tests/fixtures/tax-cases-assets.json` and `./tests/unit/taxCasesAssets.test.ts` (Create)

*   **Proposed Changes**: The three tax cases in [Assets (Stage A) verification](#assets-stage-a-verification), each checked against the Government of Canada's or TaxTips.ca's 2026 calculator within $1, and the test that runs them. The existing `tax-cases.json` is not changed.

###### SA9. `./src/engine/types.ts` (Modify)

*   **Proposed Changes**: Every type in [Assets (Stage A) data contracts](#assets-stage-a-data-contracts), the removal of `homeValueToday`, `homeNom`, `homeToday`, `workingMarginalRate` and `afterTaxPayToday`, `PreparedYear.assets` and the new `assembleIncome` argument's type.

###### SA10. `./src/engine/assets/kinds.ts`, `./mortgage.ts`, `./tax.ts`, `./step.ts`, `./README.md` (Create)

*   **Proposed Changes**:
    *   `kinds.ts`: `KINDS: Record<Kind, { fields, principalResidence, personalUse, incomeProducing }>` with the flags above.
    *   `mortgage.ts`: `monthlyRate(rate)`; `loanMonthlyRate(rate, kind)` (a vehicle loan: rate ÷ 12, A14); `yearSchedule(balance, rateMonthly, payment) → { interest, payments, endBalance }`, 12 payments, the last capped.
    *   `tax.ts`: `gainOnSale(asset, proceedsNom) → number`.
    *   `step.ts`: `startOfYear(state, inputs, ctx) → { state, amounts }`, `endOfYear(state, amounts, ctx) → state`, `yearRecord(state, amounts) → { [id]: OwnedAssetYear }`, `atSecondDeath(assets, ctx) → { deemedGainsNom, propertyNom, realPropertyMortgagesNom, mortgagesNom }`.
    *   Tests: `tests/unit/assetsMortgage.test.ts` ($100,000 at 0.06 with a $1,000 payment: the first month's interest from `monthlyRate`, worked out by hand; the payoff year; the last payment capped), `assetsTax.test.ts`, `assetsStep.test.ts` (sales before purchases, a downsize keeping its id, sell at the first death, the joint handover, same-year deaths, a new mortgage on a purchase).

###### SA11. `./src/engine/units.ts`, `./src/engine/project/initialState.ts` (Modify)

*   **Proposed Changes**: `normalizeInputs` converts the asset amounts ([units](#assets-stage-a-units)), resolves growth modes, builds `assetEvents`, sets `workingMonthlyNom` (0 when unused) and `grossPayNom`, and reads a missing `ownedAssets` as `[]`. `initialState` builds `PlanState.ownedAssets`, `purchaseDebtNom` = 0 and `nonCapitalLosses` = []. Tests: `tests/unit/units.test.ts`.

###### SA12. `./src/engine/solver/yearSolve.ts`, `./incomeAssembly.ts` (Modify)

*   **Proposed Changes**: Every step in [Assets in the year](#assets-in-the-year-stage-a): `prepareYear` and `PreparedYear.assets`; `assembleIncome`'s `operatingIncome` argument; gains into `setup.rebalanceGains` and `gainsBy`; the non-capital loss; the solve target and shortfall order; the combined surplus shares; `assets.endOfYear`; the working-year contributions moved from `workingYear.ts`; the row's new fields. Tests: `tests/unit/yearSolve.test.ts` (rent in step 3; a sale gain taxed in its year and netted with a carried loss; a sale paying the year first; a purchase shortfall; a non-capital loss carried and deducted; sale money to its owner sharing TFSA room; contributions at year end with the TFSA overflow), `incomeAssembly` cases there.

###### SA13. `./src/engine/project/runPath.ts`, `./spendingNeed.ts`, `./death.ts`; delete `./workingYear.ts`; `./src/engine/results/compare.ts` (Modify, delete)

*   **Proposed Changes**: `runPath` runs every year through the year solver; `spendingNeed` returns the working-year need; `secondDeath`, `finalReturn` and `estate` take the asset figures ([Assets at death](#assets-at-death-stage-a)); the deceased's income is taxed with `personalTax`. `compare.ts`'s `yearOneSaleTax` calls `solveYear` only; `goals()` counts working and retirement years and ignores `purchaseShortfallNom`; `estateSummary` returns the new estate fields. `workingYear.ts` and `tests/unit/workingYear.test.ts` are deleted. Tests: `runPath.test.ts`, `spendingNeed.test.ts`, `death.test.ts` (a mortgage and a vehicle at the second death; a non-capital loss on the final return), `compare.test.ts`.

###### SA14. `./src/engine/tax/split.ts` (Modify)

*   **Proposed Changes**: A still-working spouse's other income is taxed with `payroll.ts`'s `incomeTax` as in A8. Tests: `tests/unit/split.test.ts` (a large gain while working; a rental operating loss while working).

###### SA15. `./src/engine/jurisdiction/types.ts`, `./ontario.ts`, `./README.md` (Modify)

*   **Proposed Changes**: `Jurisdiction.probate` with its breakdown. Tests: `tests/unit/ontario.test.ts` (probate with a mortgage; a vehicle's value with no deduction).

###### SA16. `./src/engine/simulate/simulate.ts`, `./README.md`, `./src/engine/index.ts` (Modify)

*   **Proposed Changes**: `chartRows` adds `rent` (Σ gross rent), `sales` (Σ sale proceeds after payoff, each not below 0), `assetCostsNom` (Σ costs + other expenses + mortgage payments + replacement + the payoff beyond a sale's price, A21) and `purchasesNom` (Σ purchase cash out). The non-registered cash yield the year puts back into non-registered counts as reinvested (`nonregYieldShown`, A23): it leaves both `nonreg` and `savedToNonregNom`. Tests: `tests/unit/simulate.test.ts`.

###### SA17. `./src/engine/invariants.ts` (Modify)

*   **Proposed Changes**: The checks in [Assets (Stage A) verification](#assets-stage-a-verification), replacing the working-year identity. Tests: `tests/unit/invariants.test.ts`.

###### SA18. `./src/state/persistence/planSchema.ts`, `./exportImport.ts` (Modify)

*   **Proposed Changes**: The schema with its rules: `homeValueToday`, `workingMarginalRate` and `afterTaxPayToday` removed; `grossPayToday` required while working; `ownedAssets` a required array. `draftShape` requires `ownedAssets`; a file without it, or with `estate.homeValueToday`, is refused: "<file> was saved by an earlier pre-release version of the app and can't be loaded. Enter the plan again." Tests: `tests/unit/planState.test.ts`, `exportImport.test.ts`.

###### SA19. `./src/state/draft.ts`, `./readiness.ts`, `./labels.ts`, `./changeSummary.ts`, `./defaults.ts`, `./categories.ts`, `./store.ts` (Modify)

*   **Proposed Changes**: Paths by asset id; the "empty means not used" rules; readiness messages for every field and range; labels such as "Cottage: sale year"; asset edits in the change summary; an empty plan with `ownedAssets: []`; the notice's category map; `addOwnedAsset(kind)` (the defaults in the field table), `removeOwnedAsset(id)`, `setAssetCostsExcluded(on)`; `TabId` gains `assets`. Tests: `tests/unit/planState.test.ts`, `store.test.ts`.

###### SA20. `./src/ui/tabs/AssetsTab.tsx` (Create)

*   **Proposed Changes**: The tab in [the mockup](mockups/Assets.html). Tests: `tests/unit/ui.test.tsx` (add, edit, remove, the 6-asset limit, each kind's fields).

###### SA21. `./src/ui/App.tsx`, `./src/ui/tabs/HouseholdTab.tsx`, `./SpendingTab.tsx`, `./EstateTab.tsx`, `./WithdrawalsTab.tsx`, `./ResultsTab.tsx`, `./src/ui/results/Goals.tsx`, `./MissingSections.tsx` (Modify)

*   **Proposed Changes**: Assets in `TABS` and `case 'assets'` in `View()`; gross pay only on Household; Spending's notice and living costs while working; Estate's pointer and lines; the 15-row breakdown; `tabFor` sending `ownedAssets.*` to Assets; Goal 1's years and the purchase-shortfall line in `Goals.tsx`; Assets in `TAB_NAMES`. Tests: `tests/unit/ui.test.tsx`.

###### SA22. `./src/ui/charts/data.ts`, `./charts.tsx`, `./IncomeChart.tsx`, `./src/ui/content/glossary.ts`, `./src/ui/styles.css` (Modify)

*   **Proposed Changes**: The property band and its colour in `BALANCE_COLOURS`, the estate bars; the Rent and Sales sources and colours; the Glossary terms; the asset table's styles. Tests: `tests/unit/chartData.test.ts`, `ui.test.tsx`.

###### SA23. `./tests/unit/helpers/draftPlan.ts`, `./couplePlan.ts`, `./accounts.ts`, `./yearInProgress.ts` (Modify)

*   **Proposed Changes**: Gross pay instead of a marginal rate; living costs while working; `ownedAssets`; the new state fields; an asset-holding helper plan.

###### SA24. `./tests/property/assets.test.ts` (Create), `./tests/property/legacy.test.ts`, `./tests/property/zeroTax.test.ts` (Modify)

*   **Proposed Changes**: The property tests in [Assets (Stage A) verification](#assets-stage-a-verification); `legacy.test.ts` uses a home asset; `zeroTax.test.ts` uses gross pay.

###### SA25. `./tests/unit/yearSolve.test.ts`, `./startOfYear.test.ts` (Modify)

*   **Proposed Changes**: The working-year cases moved from `workingYear.test.ts`, under gross pay.

###### SA26. `./tests/e2e/assets.spec.ts` (Create), `./tests/e2e/helpers.ts`, `./cross-tab.spec.ts`, `./no-network.spec.ts` (Modify)

*   **Proposed Changes**: CUJ 7; `addAsset` and gross pay in the helper; 15 breakdown rows; Assets in the tab list.

##### Push 3: timing and READMEs

###### SA27. Timing (by hand; recorded under [Performance](#performance))

*   **Proposed Changes**: On the reference machine, time `tests/fixtures/reference-plan-assets/inputs.json` in Node, as in the stage 4 check: one run, the first message (4 runs) and 100 tip runs. Pass: the first message under 1 second; the tip runs no more than 10% slower than the stage 4 figure for the nearest plan length (the tips target stays deferred to the check before stage 8). Record the figures with the date.

###### SA28. `./src/engine/README.md`, `./src/engine/project/README.md`, `./src/engine/solver/README.md`, `./src/engine/tax/README.md`, `./src/engine/results/README.md`, `./src/state/README.md`, `./src/ui/README.md` (Modify)

*   **Proposed Changes**: The new module, files and functions, and the removed `workingYear.ts`.

##### Stage A verification

*   `npm run typecheck`, `npm run lint`, `npx prettier --check .`, `npm test` and `npm run config:check` (86 keys, all validated) pass at each push; push 2 also passes `PW_CHANNEL=msedge npx playwright test`. Push 2 runs both reference plans and both tax-case files.
*   Coverage: engine 90%, state and worker 80%, UI 70%.
*   The author reviews `git diff tests/fixtures config` before the `stage-assets` tag.
*   Manual: enter a made-up plan with a home, a cottage and a mortgage, and check one year's breakdown by hand.

#### Stage S (one-person plans) files

##### Stage placement

*   **Stage S (one-person plans)**, after the `stage-6` tag and before stage D (A31), tagged `stage-s`. Decisions [S1 to S4](#decisions-for-the-one-person-stage-s-from-2026-12-03); behaviour in [One-person plans](#one-person-plans-stage-s).
*   **Where an SS entry and an earlier file entry in this plan differ, the SS entry wins.**
*   **Two pushes,** each passing `npm run typecheck && npm run lint && npm test` and `PW_CHANNEL=msedge npx playwright test`:
    1.  **Push 1: the engine and the plan file** (SS1–SS8). No screen changes; a one-person plan can be built in tests and by import.
    2.  **Push 2: the screens and the checks** (SS9–SS15). Done 2026-12-04.
*   **Every file this stage changes is listed below**; an agent changes no other file without asking. Each entry names its tests.
*   **Existing fixtures do not change.** A couple's plan gives the same rows as before; both reference plans and both tax-case files pass untouched.

##### How one person is carried in the engine

*   `normalize` (`units.ts`) pads a one-person plan to two spouse slots. Slot 1 is `present: false`: never alive (its death year is the year before `planStartYear`), owning nothing, with no pay, CPP, OAS or pension. Everything after `normalize` already handles a spouse who is not alive, as it does after a first death, so the year solver, the withdrawal strategies, the split (skipped when a spouse is not alive) and the estate need no new branch.
*   `firstDeathYear` is never set for an absent spouse, so there is no first-death transfer, no computed survivor benefit and no survivor percentage (`spendingNeed.ts` already applies it only after a first death).
*   Rows keep both slots; slot 1 is `alive: false` with age 0 and every amount 0 in every year. The screens and the workbook show slot 1 only when `plan.spouses.length === 2`.

##### Push 1: the engine and the plan file

###### SS1. `./src/engine/types.ts` (Modify)

*   **Proposed Changes**: `PlanInputs.spouses: [SpouseInput] | [SpouseInput, SpouseInput]`; `SpouseInput.survivorIncome?` as in [Data contracts](#data-contracts); `NormalizedSpouse.present: boolean` and `survivorIncome` in future-dollar form.

###### SS2. `./src/engine/units.ts` (Modify)

*   **Proposed Changes**: `normalize` pads one person to two slots as above, and converts `survivorIncome` (the CPP amount × 12 as a yearly amount; the DB share as a DB pension's indexing). `deathYears` uses the absent slot's death year.
*   Tests: `tests/unit/units.test.ts` (a one-person plan normalizes to an absent slot 1; a couple is unchanged).

###### SS3. `./src/engine/benefits/survivor.ts` (Modify)

*   **Proposed Changes**: `paidSurvivorIncome(spouse, ownCppNom, year, ctx): { cpp, db }`: the CPP survivor amount grown with inflation from `planStartYear`; once own CPP is above 0, `min(survivorCpp, max_combined − ownCpp)`, not below 0; the DB share by its indexing. The cap is the one `survivorBenefits` uses (one helper, shared).
*   Tests: `tests/unit/survivor.test.ts` (growth with inflation; the cap before and after own CPP starts; the DB share's three indexing kinds; zero when no survivor income).

###### SS4. `./src/engine/solver/incomeAssembly.ts`, `./startOfYear.ts` (Modify)

*   **Proposed Changes**: `paidSurvivorIncome` is added to the living person's fixed income each year: CPP as CPP income, the DB share as eligible pension income (pension credit). It stops after the person's death year.
*   Tests: `tests/unit/startOfYear.test.ts`, `tests/unit/yearSolve.test.ts` (a one-person year: fixed income includes the survivor income; no split is searched).

###### SS5. `./src/engine/project/death.ts`, `./initialState.ts` (Modify)

*   **Proposed Changes**: an absent slot never triggers `firstDeathTransfer`; `initialState` gives it no TFSA room, accounts or losses.
*   Tests: `tests/unit/death.test.ts` (a one-person plan: no first death; the final return, probate and legacy in the person's death year).

###### SS6. `./src/engine/warnings/tips.ts` (Modify)

*   **Proposed Changes**: nudges for spouse 2's inputs and the survivor percentage are not made for one person.
*   Tests: `tests/unit/tips.test.ts` (a one-person plan makes no slot-1 or survivor-percentage nudge).

###### SS7. `./src/state/persistence/planSchema.ts`, `./src/state/readiness.ts`, `./src/state/defaults.ts` (Modify)

*   **Proposed Changes**: the one-or-two tuple; `survivorIncome` allowed only on a one-person plan (refused on a couple with "Survivor income is only for a plan for one person"); no account, pension or asset owned by slot 1 or jointly in a one-person plan; readiness checks only the people present. A new plan stays a couple.
*   Tests: `tests/unit/exportImport.test.ts` (a one-person plan round-trips; each refusal).

###### SS8. `./tests/fixtures/reference-plan-single/` (Create), `./tests/reference/referencePlanSingle.test.ts` (Create), `./tests/property/single.test.ts` (Create)

*   **Proposed Changes**:
    *   The reference plan in [One-person plans](#one-person-plans-stage-s) (S4), built in a separate session the author starts from this design, not from the engine; the implementer waits for it to be committed. Its test mirrors `referencePlan.test.ts`.
    *   The property test: for random couple plans in which spouse 2 owns nothing and dies in the plan's first year, a one-person plan for spouse 0 starting the next year, with that year's balances and the survivor benefits the couple plan computed entered as survivor income, gives the same rows for spouse 0, the accounts and the estate within $1. A second property: a one-person plan with no survivor income never has a pension split, a survivor percentage or a `survivor_tax_jump` warning.

##### Push 2: the screens and the checks

###### SS9. `./src/state/store.ts`, `./src/state/labels.ts`, `./src/state/defaults.ts`, `./src/state/readiness.ts`, `./src/engine/budget.ts` (Modify)

*   **Proposed Changes**: `setHousehold('single' | 'couple')`. To one person: refused while slot 1 owns anything, returning the list of items (account, pension or asset, each with its `data-path`); otherwise slot 1 is removed. To a couple: a new slot 1 from the defaults. Labels say "you" for one person where they say a spouse's name. Readiness drops empty survivor income amounts; the working-years budget (A26) applies to one person while they work ("while you work"), not only to two working spouses.
*   Tests: `tests/unit/store.test.ts` (the refusal and its list; the switch both ways; empty survivor amounts), `tests/unit/budget.test.ts` (one person while working).

###### SS10. `./src/ui/tabs/HouseholdTab.tsx`, `./src/ui/common.tsx`, `./src/ui/App.tsx` (Modify)

*   **Proposed Changes**: the "Just me" / "The two of us" choice; the refusal list with links (`setView` and focus, as warnings do); one profile column; the "Paid to you as a survivor" section. `useSpouseName` gives "You" for one person with no name; the header shows the one name.
*   Tests: `tests/unit/ui.test.tsx`.

###### SS11. `./src/ui/tabs/SavingsTab.tsx`, `./AssetsTab.tsx`, `./EstateTab.tsx`, `./WithdrawalsTab.tsx` (Modify)

*   **Proposed Changes**: no owner choice (Savings, Assets); no "When one of you dies" (Estate); one CPP and OAS row and no pension-splitting line (Withdrawals).
*   Tests: `tests/unit/ui.test.tsx`.

###### SS12. `./src/ui/tabs/ResultsTab.tsx`, `./src/ui/results/Goals.tsx`, `./src/ui/results/AuditDownload.tsx`, `./src/ui/charts/data.ts`, `./src/ui/charts/charts.tsx`, `./src/ui/export/auditWorkbook.ts`, `./src/ui/export/auditFile.ts` (Modify)

*   **Proposed Changes**: one person's series on the tax and income charts (the chart button reads "Tax"; no first-death marker); the shortfall banner and the estate note without "the second death"; the workbook's spouse columns for slot 0 only, no first death on its Assumptions sheet, its checks unchanged.
*   Tests: `tests/unit/chartData.test.ts`, `tests/unit/auditWorkbook.test.ts`.

###### SS13. `./tests/e2e/single.spec.ts` (Create)

*   **Proposed Changes**: CUJ 8: choose "Just me" with an account owned by spouse 2 and see it refused with a link; remove it; choose "Just me"; enter a CPP survivor benefit; Results show one person, and the Estate tab has no survivor section.

###### SS14. Documents (Modify)

*   **Proposed Changes**: `AGENTS.md` (`stage-s` in the Stages section); the READMEs of `src/engine`, `src/engine/benefits`, `src/engine/project`, `src/engine/solver`, `src/state` and `src/ui`; this design's stage table and file entries marked done.

###### SS15. Timing (by hand; recorded under [Performance](#performance))

*   **Proposed Changes**: time the one-person reference plan as in SA27; it should be faster than a couple's, as the split search is skipped.

##### Stage S verification

*   `npm run typecheck`, `npm run lint`, `npx prettier --check .`, `npm test` and `npm run config:check` pass at each push, with `PW_CHANNEL=msedge npx playwright test`. No config key is added: the cap and inflation already exist.
*   Coverage: engine 90%, state and worker 80%, UI 70%.
*   The author reviews `git diff tests/fixtures config` before the `stage-s` tag: only the new `reference-plan-single/` appears.
*   Manual: enter a made-up widowed person with a CPP survivor benefit that starts below the cap, delay their own CPP to 70, and check that year's cap by hand.

#### Stage D (borrowing) files

##### Stage placement

*   **Stage D (borrowing against property)**, after the `stage-s` tag and before stage C (A31), tagged `stage-d`. Decisions [D1 to D17](#decisions-for-the-borrowing-stage-d-from-2026-12-04); behaviour in [Borrowing against property](#borrowing-against-property-stage-d).
*   **Where a DD entry and an earlier file entry in this plan differ, the DD entry wins.**
*   **Three pushes,** each passing `npm run typecheck && npm run lint && npm test` and `PW_CHANNEL=msedge npx playwright test`:
    1.  **Push 1: the engine and the plan file** (DD1–DD9). No screen changes; a plan with borrowing can be built in tests and by import. Done 2026-12-04.
    2.  **Push 2: the reference plan** (DD10), built by a separate session from this design without seeing the engine code, then matched. Done 2026-12-04.
    3.  **Push 3: the screens and the checks** (DD11–DD17). Done 2026-12-04; `store.ts` and `ResultsTab.tsx` needed no change (the store's `addOwnedAsset` still takes any kind, so a vehicle or "other" asset can be added in tests; the Results table and breakdown read the income lines from `IncomeView.tsx`).
*   **Every file this stage changes is listed below**; an agent changes no other file without asking. Each entry names its tests.
*   **Existing fixtures do not change.** A plan with no `borrowing` and no `renewals` gives the same rows as before; all three reference plans and both tax-case files pass untouched. The vehicle and "other" kinds stay in the engine (D9, D10, BD-1).
*   **First step (D13):** read the rule on deducting interest on borrowed money from the Income Tax Act's page and cite it in `config/SOURCES.md`, "Rules without numbers". No config key is added.

##### Push 1: the engine and the plan file

###### DD1. `./src/engine/types.ts` (Modify)

*   **Proposed Changes**: the Stage D additions in [Data contracts](#data-contracts); `'borrows_against_property'` in `WarningCode`.

###### DD2. `./src/engine/units.ts` (Modify)

*   **Proposed Changes**: `normalizeInputs` converts `borrowing` (`limitPct` as given; a HELOC's `rateMonthly` = `rate ÷ 12`, a reverse mortgage's = `monthlyRate(rate)`; `fromYear` = the latest owner birth year + `fromAge`, or `planStartYear` for a HELOC; `balanceNom` as given) and each mortgage's `renewals` (`monthlyRate`, ascending). A purchase's or downsize's renewals ride on its `AssetEvent.newMortgage`. Tests: `tests/unit/units.test.ts`.

###### DD3. `./src/engine/assets/mortgage.ts` (Modify)

*   **Proposed Changes**: `monthsLeft(balance, rateMonthly, payment)` and `renewedPayment(balance, oldRateMonthly, payment, newRateMonthly)` (D6). Tests: `tests/unit/assetsMortgage.test.ts`: a renewal at the same rate keeps the payment; the renewed mortgage ends in the same month.

###### DD4. `./src/engine/assets/step.ts`, `./src/engine/assets/kinds.ts` (Modify)

*   **Proposed Changes**: `startOfYear` applies the year's renewals, sets each loan's limit and the HELOC interest on the January 1 balance (in `cashOutNom`), and a sale repays the loan after the mortgage (D14). `initialAssets` takes `borrowing.balanceNom` (D18). New `loanMonths(state, amounts, yearGapNom) → { state, drawnNom, repaidNom, interestNom, leftNom, byAsset }`: the 12 months of D19, drawing HELOCs, then reverse mortgages, in list order, each to its limit, and repaying HELOCs first. Tests: a year with a steady balance charges 12 months of interest; a month's draw pays interest in the months after it. `yearRecord` fills the loan fields; `atSecondDeath` counts what is owed in `realPropertyMortgagesNom` and a new `propertyLoansNom`. `kinds.ts`: `KINDS[kind].canBorrow` (home, cottage, rental). Tests: `tests/unit/assetsStep.test.ts`.

###### DD5. `./src/engine/solver/yearSolve.ts` (Modify)

*   **Proposed Changes**: step 6: the year's gap (the shortfall left after the purchase shortfall, offered only when not every living spouse works) or its surplus goes to `loanMonths`; what it draws is `borrowedNom`, what it can't cover stays `shortfallNom`, and what is left after repaying HELOCs goes to `placeSurplus`. Tests: `tests/unit/yearSolve.test.ts`.

###### DD6. `./src/engine/project/death.ts`, `./src/engine/results/compare.ts`, `./src/engine/simulate/simulate.ts`, `./src/engine/invariants.ts`, `./tests/reference/referencePlan.test.ts` (Modify)

*   **Proposed Changes**: the estate takes `propertyLoansNom` off the legacy and, with the mortgages, off the probate base (D16); `Result.estate.propertyLoansToday`; `StrategyResult.rows[].propertyLoanNom`. Invariants: per loan, start + interest + drawn − repaid − paid at a sale = end, never below 0; a draw never takes what is owed above the limit; the year's cash check counts `borrowedNom` as money in. The shared reference-plan check leaves `estate.propertyLoansNom` out of the older reference files' columns and checks instead that every loan amount in those plans is 0 (their fixtures stay untouched). Tests: `tests/unit/death.test.ts`, `tests/unit/yearSolve.test.ts` (a reverse mortgage covering a short couple end to end).

###### DD7. `./src/engine/warnings/definitions.ts`, `./evaluate.ts`, `./tips.ts` (Modify)

*   **Proposed Changes**: `borrows_against_property` as in the [Warning contract](#warning-contract-m1-approved-by-the-author-2026-12-03); its tips move the inputs it links to. Tests: `tests/unit/warnings.test.ts`, `tests/unit/tips.test.ts`.

###### DD8. `./src/state/persistence/planSchema.ts`, `./src/state/readiness.ts`, `./src/state/labels.ts` (Modify)

*   **Proposed Changes**: the schema takes `borrowing` (home, cottage or rental only; `limitPct` 0 to 1; `fromAge` required for a reverse mortgage, a whole number from 18 to 110, only a check on typing: the lender's minimum is what the user enters, D5) and `renewals` (years after the plan start, or after the purchase, ascending; rate 0 to 0.25). Labels for each field. Tests: `tests/unit/planState.test.ts`, `tests/unit/exportImport.test.ts`.

###### DD9. `./tests/property/borrowing.test.ts` (Create)

*   **Proposed Changes**: the two property tests of D12 over `randomPlan` with a loan added.

##### Push 2: the reference plan

###### DD10. `./tests/fixtures/reference-plan-borrowing/` (Create), `./tests/reference/referencePlanBorrowing.test.ts` (Create)

*   **Proposed Changes**: a made-up retired couple whose savings run out, with a HELOC on the cottage already owing at the start, a reverse mortgage on the home that opens at an age, and a mortgage renewal; its calculator works month by month (D19) and is built by a separate session from this design. Matched within $1 per cell. The author reviews its rows before the `stage-d` tag.

##### Push 3: the screens and the checks

###### DD11. `./src/ui/tabs/AssetsTab.tsx`, `./src/state/store.ts`, `./src/state/defaults.ts` (Modify)

*   **Proposed Changes**: "Add asset" offers a home, a cottage and a rental (D9, D10); an existing vehicle or "other" asset still shows and edits as before. Each real-estate editor gains "Borrowing against it" (none, HELOC, reverse mortgage; limit %, rate, what is owed today, and the age it opens from) and, in the mortgage section, renewals (year and rate; Add and Remove) (D17). Tests: `tests/unit/ui.test.tsx`, `tests/unit/store.test.ts`.

###### DD12. `./src/ui/charts/IncomeView.tsx`, `./src/ui/charts/IncomeChart.tsx`, `./src/ui/charts/data.ts`, `./src/ui/tabs/ResultsTab.tsx`, `./src/ui/tabs/EstateTab.tsx`, `./tests/e2e/cross-tab.spec.ts` (Modify)

*   **Proposed Changes**: "Borrowed against property" as money in, in the breakdown, chart and table; what is owed on the Estate chart with the mortgages. Tests: `tests/unit/chartData.test.ts`, `tests/unit/accountBars.test.tsx`. The breakdown gains a line, so `cross-tab.spec.ts` counts 24 rows, not 23 (added during push 3).

###### DD13. `./src/ui/export/auditWorkbook.ts` (Modify)

*   **Proposed Changes**: each asset's loan columns (start, interest, drawn, repaid, end; the months are summed for the year) and the year's borrowing; the checks still balance. Tests: `tests/unit/auditWorkbook.test.ts`.

###### DD14. `./src/ui/tabs/SpendingTab.tsx`, `./src/state/categories.ts` (Modify)

*   **Proposed Changes**: "Auto payment" reads "Auto payment or lease" (D8); the mapping of an older file's vehicle loan to that category stays. Tests: `tests/unit/ui.test.tsx`.

###### DD15. `./tests/e2e/borrowing.spec.ts` (Create)

*   **Proposed Changes**: a retired couple short of money adds a reverse mortgage on the home; the shortfall clears, the warning names the years, and the legacy falls by what is owed.

###### DD16. Documents (Modify)

*   **Proposed Changes**: `AGENTS.md` (`stage-d` in the Stages section); the READMEs of `src/engine`, `src/engine/assets`, `src/engine/solver`, `src/engine/warnings`, `src/state` and `src/ui`; `config/SOURCES.md` (D13); this design's stage table and file entries marked done.

###### DD18. Money borrowed to invest (added after push 3; D20 to D24)

*   **Files:** `src/engine/types.ts`, `src/engine/units.ts`, `src/engine/assets/step.ts`, `src/engine/solver/yearSolve.ts`, `src/state/persistence/planSchema.ts`, `src/state/readiness.ts`, `src/state/labels.ts`, `src/state/defaults.ts`, `src/ui/tabs/AssetsTab.tsx` ("Owed today for investments" and "Investments held by"), `src/ui/tabs/spendingTotals.ts` (its interest in every stage), `src/ui/export/auditWorkbook.ts` (two more loan columns), `config/SOURCES.md` (D20's rule), the READMEs and the brief.
*   **Tests:** `tests/unit/units.test.ts`, `assetsStep.test.ts` (interest, the deduction's owner and survivor, the shared limit, repaying only the spending part), `yearSolve.test.ts` (worked: $6,000 of interest lowers the household's taxable income by $6,000; interest only; repaid at a sale; joint), `planState.test.ts`, `ui.test.tsx`, `auditWorkbook.test.ts`, `spendingTotals.test.ts`, `death.test.ts` (the state's new field).

###### DD17. Timing (by hand; recorded under [Performance](#performance))

*   **Proposed Changes**: time the borrowing reference plan as in SA27; the loan draw is outside the withdrawal solve, so it should cost little.

##### Stage D verification

*   `npm run typecheck`, `npm run lint`, `npx prettier --check .`, `npm test` and `npm run config:check` pass at each push, with `PW_CHANNEL=msedge npx playwright test`. No config key is added.
*   Coverage: engine 90%, state and worker 80%, UI 70%.
*   The author reviews `git diff tests/fixtures config` before the `stage-d` tag: only the new `reference-plan-borrowing/` appears.
*   Manual: a renewal's new payment against a bank's mortgage calculator, and one year's HELOC interest by hand.

#### Stage C (long-term care) files

##### Stage placement

*   **Stage C (long-term care costs)**, after the `stage-d` tag and before stage R (A31), tagged `stage-c`. Decisions [C1 to C7](#decisions-for-the-long-term-care-stage-c-from-2026-12-04); behaviour in [Long-term care](#long-term-care-stage-c).
*   **Two pushes,** each passing typecheck, lint, prettier, `config:check`, `npm test` and the e2e tests: push 1, the engine, config and plan file (DC1–DC7); push 2, the screens (DC8–DC12).
*   **Every file this stage changes is listed below**; an agent changes no other file without asking.
*   **Existing fixtures do not change.** A plan with no `care` gives the same rows as before; the four reference plans and both tax-case files pass untouched.
*   **First step (C4, C5):** read the medical expense thresholds and Ontario's basic-room co-payment from their pages into five new config entries, `unvalidated` until the author validates them; cite the rule that full-time nursing-home fees are medical expenses, claimable by either spouse, in `config/SOURCES.md`, "Rules without numbers".

##### Push 1: the engine, config and plan file

###### DC1. `./config/2026/federal.json`, `./config/2026/ontario.json`, `./config/SOURCES.md`, `./src/engine/config/keys.ts`, the Config contract in this design (Modify)

*   **Proposed Changes**: `federal.medical.threshold` (CAD_per_year, indexed), `federal.medical.income_rate`, `ontario.medical.threshold` (CAD_per_year, indexed), `ontario.medical.income_rate`, `ontario.ltc.basic_copayment` (CAD_per_month, indexed). Tests: `npm run config:check`; `tests/unit/config.test.ts`.

###### DC2. `./src/engine/types.ts`, `./src/engine/units.ts` (Modify)

*   **Proposed Changes**: `SpouseInput.care`, `NormalizedSpouse.care` (`monthlyNom`), `OwnedAssetInput.sale` gains `{ whenCareStarts: true }`; `TaxableIncome.medicalExpensesNom`; `YearRow.careNom`; `SpouseYear.medicalExpensesNom`. `normalizeAssets` turns "when care starts" into a sale event in the first year nobody lives at home (C3). Tests: `tests/unit/units.test.ts`.

###### DC3. `./src/engine/jurisdiction/federal.ts`, `./src/engine/jurisdiction/ontario.ts` (Modify)

*   **Proposed Changes**: the medical expense credit amount with the other credits (C4). Tests: `tests/unit/federal.test.ts`, `tests/unit/ontario.test.ts`, and the new `tests/fixtures/tax-cases-care.json` with `tests/unit/taxCasesCare.test.ts` (Create).

###### DC4. `./src/engine/project/spendingNeed.ts`, `./src/engine/project/care.ts` (Create) (Modify)

*   **Proposed Changes**: `care.ts`: `inCare(inputs, o, year)`, `careCostNom(inputs, state, ctx)`, `atHome(inputs, state)`; `spendingNeed` applies C2. Tests: `tests/unit/spendingNeed.test.ts`, `tests/unit/care.test.ts` (Create).

###### DC5. `./src/engine/solver/yearSolve.ts`, `./src/engine/solver/incomeAssembly.ts`, `./src/engine/simulate/simulate.ts` (Modify)

*   **Proposed Changes**: the need includes the care costs; `evaluate` places the medical expenses on the return that gives the lower household tax; the row fields. Tests: `tests/unit/yearSolve.test.ts`.

###### DC6. `./src/state/persistence/planSchema.ts`, `./src/state/readiness.ts`, `./src/state/labels.ts` (Modify)

*   **Proposed Changes**: `care` (years 1 to 15, whole; monthly cost 0 or more); "sell when care starts" only on real estate and only with a care period. Tests: `tests/unit/planState.test.ts`.

###### DC7. `./tests/property/care.test.ts` (Create)

*   **Proposed Changes**: the two property tests of C7.

##### Push 2: the screens

###### DC8. `./src/ui/tabs/SpendingTab.tsx`, `./src/ui/tabs/spendingTotals.ts`, `./src/ui/styles.css` (Modify)

*   **Proposed Changes**: the "Care at the end of life" section and the "Care" column (C6). Tests: `tests/unit/ui.test.tsx`, `tests/unit/spendingTotals.test.ts`.

###### DC9. `./src/ui/tabs/AssetsTab.tsx` (Modify)

*   **Proposed Changes**: "Sell when care starts" with the year it gives, or "Not sold: the last death comes without care". Tests: `tests/unit/ui.test.tsx`.

###### DC10. `./src/ui/charts/IncomeView.tsx`, `./src/ui/charts/data.ts`, `./tests/e2e/cross-tab.spec.ts` (Modify)

*   **Proposed Changes**: "Long-term care" as money out in the breakdown (one more row in `cross-tab.spec.ts`). Tests: `tests/unit/chartData.test.ts`.

###### DC11. `./src/ui/export/auditWorkbook.ts` (Modify)

*   **Proposed Changes**: the care column and each spouse's medical expenses; the checks still balance. Tests: `tests/unit/auditWorkbook.test.ts`.

###### DC12. Documents (Modify)

*   **Proposed Changes**: `AGENTS.md` (`stage-c`), the READMEs of the folders changed, the brief, and this design's stage table.

###### DC13. Files changed beyond DC1 to DC12 (recorded as built, 2026-12-04)

*   **Proposed Changes**: `src/ui/settings/SettingsScreen.tsx` and `src/ui/settings/names.ts` (a Settings row for each new key: the medical expense credit with the other credits, and the co-payment in a "Long-term care" group of the Estate section; a test requires every shown key to have one); `src/engine/types.ts`'s `StrategyResult` rows carry `careNom` for the breakdown; `tests/reference/referencePlan.test.ts` (the shared check leaves the medical expenses out of the older reference files' columns and checks that every care amount there is 0; the fixtures stay untouched); test rows in `tests/unit/units.test.ts`, `warnings.test.ts` and `accountBars.test.tsx` gain the new fields; `tests/unit/auditWorkbook.test.ts` (the tax sheet's last columns); `src/engine/README.md`, `src/engine/project/README.md`, `src/engine/jurisdiction/README.md`, `src/engine/solver/README.md`, `src/state/README.md`, `src/ui/README.md`.
*   **Not modelled:** Ontario's refundable seniors' care at home tax credit (age 70 and older, based on medical expenses, for lower family incomes), which tax software shows beside the medical expense credit.

##### Stage C verification

*   All checks pass at each push; coverage as before.
*   The author validates the five new config entries and re-checks `tax-cases-care.json` in a tax calculator, then reviews `git diff tests/fixtures config` before the `stage-c` tag: only the new tax-case file and the new config entries appear.

#### Stage R (random outcomes) files

##### Stage placement

*   **Stage R (random lifespans and returns)**, after the `stage-c` tag and before stage 7 (A31), tagged `stage-r`. Decisions [R1 to R10](#decisions-for-the-random-outcomes-stage-r-from-2026-12-05); behaviour described in the R decisions (the stage was removed 2026-12-14 by WI1).
*   **Two pushes:** push 1, the config, the engine and the Worker (DR1–DR6); push 2, the Results section (DR7–DR8). Each passes typecheck, lint, prettier, `config:check`, `npm test` and the e2e tests.
*   **Every file this stage changes is listed below**; an agent changes no other file without asking.
*   **Existing fixtures do not change:** the main plan's rows are untouched; the range is a separate result.

##### Push 1: the config, the engine and the Worker

###### DR1. `./config/2026/planning.json`, `./config/SOURCES.md`, `./src/engine/config/keys.ts`, `./src/engine/config/schema.ts` (Modify)

*   **Proposed Changes**: `planning.random.volatility` and `planning.random.correlation` (author decisions citing FP Canada's 2026 Addendum, R2, R9); `planning.mortality.cpm2014.male` and `.female` (age tables, 18 to 115) and `planning.mortality.cpm_b` (the scale by sex, age and year, 2015 to 2030), from the CIA's CPM2014 tables (R3). Each object key gets its schema. Tests: `npm run config:check`; `tests/unit/config.test.ts`.

###### DR2. `./src/engine/random/rng.ts`, `./returns.ts`, `./lifespans.ts`, `./range.ts` (Create), `./src/engine/constants.ts` (Modify)

*   **Proposed Changes**: a seeded generator with standard normal draws; the Cholesky factor and the yearly correlated returns; `q(x, y)` and the death-age draw; `runRange(inputs, runs, seed)`. `RANDOM_RUNS`, `RANDOM_SEED`. Tests: `tests/unit/random.test.ts`, `tests/property/range.test.ts`, and a check that the mortality tables reproduce `planning.life_expectancy.*` (FP Canada's 25% ages) within a year.

###### DR3. `./src/engine/types.ts`, `./src/engine/solver/yearSolve.ts`, `./src/engine/project/runPath.ts` (Modify)

*   **Proposed Changes**: `YearContext.returns?`, read by `solveYear` in place of `classReturns`; `runPath` takes an optional per-year returns function and a per-row callback. `RangeResult`. Tests: `tests/unit/runPath.test.ts`.

###### DR4. `./src/engine/index.ts` (Modify)

*   **Proposed Changes**: `runRange(inputs): RangeResult`, with the plan's config as `runPlan` uses it.

###### DR5. `./src/worker/protocol.ts`, `./src/worker/client.ts` (Modify)

*   **Proposed Changes**: the third message and `onRange`; the Worker stays busy until it is posted. Tests: `tests/unit/worker.test.ts`.

###### DR6. `./src/state/store.ts` and the state that holds results (Modify)

*   **Proposed Changes**: the latest range, cleared on a new run. Tests: `tests/unit/store.test.ts`.

##### Push 2: the Results section

###### DR7. `./src/ui/tabs/ResultsTab.tsx`, `./src/ui/results/RangeOfOutcomes.tsx` (Create), `./src/ui/charts/RangeChart.tsx` (Create), `./src/ui/styles.css` (Modify)

*   **Proposed Changes**: the "Range of outcomes" section (R7). Tests: `tests/unit/ui.test.tsx`, `tests/e2e/range.spec.ts` (Create).

###### DR8. Documents (Modify)

*   **Proposed Changes**: `AGENTS.md` (`stage-r`), the READMEs of the folders changed, the brief, this design's stage table, and [Performance](#performance) (the range's time on the reference machine).

###### DR9. Files changed beyond DR1 to DR8 (recorded as built, 2026-12-05)

*   **Proposed Changes**: `src/ui/settings/names.ts` (a plain name for each new key; Settings shows them read-only in Planner defaults); `src/engine/README.md`, `src/engine/random/README.md` (Create), `src/engine/project/README.md`, `src/engine/invest/README.md`, `src/worker/README.md`, `src/state/README.md`, `src/ui/README.md`; `tests/unit/helpers/renderApp.tsx` (an option to post a small range); `tests/unit/worker.test.ts` (the third message).
*   **Timing (DR8):** in Node on the reference machine, 500 runs take about 9 s for the 34-year reference plan and about 15 s for a larger couple plan with a home, a HELOC and a downsize (about 18 to 30 ms a run). In the browser the end-to-end test sees the range within 15 s.

##### Stage R verification

*   All checks pass at each push.
*   The author validates the five new config entries and reviews `git diff tests/fixtures config` before the `stage-r` tag: only the new config entries appear.

#### Stage SC (saved scenarios) files

*   **Every file this stage changes is listed below**; an agent changes no other file without asking.
*   **Where an SC entry and an earlier file entry in this plan differ, the SC entry wins.** Files 43 and 45 describe the version 1 save and export; Commits 3 and 4 replace them. Decisions (SC1 to SC16) are not overridden by this list: user-facing text quoted in a decision is used word for word.
*   Built in four commits, in this order; each one passes every check (typecheck, lint, format, config, unit, property and end-to-end tests) on its own. No config value or protected reference file changes, and no existing fixture changes; one new fixture is added (Commit 3).

##### Commit 1: the SC5 rename (no behaviour change)

Every `Scenario*` or `scenario*` identifier, file name and message type in the stress-test code becomes `StressTest*` or `stressTest*` (SC5). The files:

| File | Change and why |
|---|---|
| `src/engine/scenarios/` → `src/engine/stressTests/` | The whole folder moves with `git mv`: `scenarios.ts` → `stressTests.ts` and its `README.md`, names and wording by the rule. Frees the word "scenario" and leaves no empty folder. |
| `src/engine/types.ts`, `src/engine/index.ts` | Types and re-exports by the rule. |
| `src/worker/protocol.ts`, `src/worker/client.ts` | The third reply becomes `'stressTests'`; the callback `onStressTests`. |
| `src/state/store.ts` | `PlanState.scenarios` → `stressTests`. |
| `src/ui/charts/ScenarioChart.tsx` → `src/ui/charts/StressTestChart.tsx` | Moved; every exported and local name by the rule (the component, the name and combo helpers, the colours and the row types), and its importers' import lines. |
| `src/ui/results/WhatIf.tsx` | Names by the rule. The table's column header "Scenario" → "Stress test"; its label "What if: each scenario’s outcome, today’s dollars" → "Each stress test’s outcome, today’s dollars" (curly apostrophes, as now). |
| `src/engine/README.md`, `src/worker/README.md`, `src/state/README.md`, `src/ui/README.md`; the comments at `src/engine/config/keys.ts:164` and in `src/ui/styles.css` | Names and wording by the rule (`runScenarios`, `ScenarioOutcome`, `ScenarioChart.tsx`, the `scenarios` message). |
| `tests/unit/scenarios.test.ts` → `tests/unit/stressTests.test.ts` | Moved; names by the rule. Same assertions. |
| `tests/property/scenarios.test.ts` → `tests/property/randomHouseholds.test.ts`; `tests/property/helpers/randomPlan.ts` | Moved; "scenario" in names, descriptions and the helper's header comment ("scenario pressure tests") becomes "random household". Same assertions. |
| `tests/unit/worker.test.ts`, `tests/unit/helpers/renderApp.tsx`, `tests/unit/knownGaps.test.ts` | Names by the rule; `knownGaps.test.ts` only has its comment's file name updated. |
| `tests/unit/ui.test.tsx` | Expects the new header and label (its regex at line 475). New test, in this file: the Goal 3 card, the What if table and the stress-test chart never show the word "scenario". |
| `docs/designs/retirement-planner.md` | WI section and WI decisions: code names by the rule. |

##### Commit 2: DB pension ids and never-reused ids (SC6)

| File | Change and why |
|---|---|
| `src/engine/types.ts` | `DbPensionInput` gains `id?: string` (optional; the engine never reads it), so the reference fixtures, which have no ids, still load unchanged. |
| `src/state/persistence/planSchema.ts` | The strict `dbPension` object accepts `id: z.string().optional()`, so `readyToRun` still passes a plan whose pensions have ids. |
| `src/state/defaults.ts` | `withDbPensionIds(draft)`: gives every DB pension without an id `db-<owner>-<n>`, in list order, where `<owner>` is the stored owner (0 or 1) and `n` starts one above the highest already used for that prefix. `emptyPlan` has no pensions, so it is unchanged. |
| `src/state/samplePlan.ts` | Its DB pension gets `id: 'db-0-1'`. |
| `src/state/persistence/exportImport.ts` | Applies `withDbPensionIds` after a plan is read, so plans saved before this commit get ids. `storage.ts` reads through `importPlan` and needs no change. |
| `src/state/store.ts` | `withDbPensionIds` also runs on `StoreOptions.initial` and in `loadPlan`, so drafts built in memory get ids. `nextId(prefix, drafts)`: one above the highest `n` used for `prefix` in every draft passed (for now just the open plan; Commit 3 passes every scenario). Used by `nextAccountId`, `addOwnedAsset`, `setHousehold('couple')` (instead of its fixed `${t}-1-1` ids) and `addDbPension`, which now gives each new pension an id. `removeDbPension(index)` → `removeDbPension(id)`; `householdBlocks` uses `dbPensions.<id>`. |
| `src/state/draft.ts` | `getAt`, `setAt` and `deleteAt` resolve `dbPensions.<id>` by id, as they already do for `accounts.<id>` and `ownedAssets.<id>`. |
| `src/state/labels.ts` | `fieldLabel` reads `dbPensions.<id>.<field>` by id. A pension is named like an account (`labels.ts:151`): "Alex’s workplace pension", with " 2", " 3" added in list order when the same owner has more than one. Its fields use the labels `SavingsTab.tsx` shows (lines 724-746): Yearly pension, Starts at age, Bridge, yearly, Bridge until age, Yearly increase, Survivor gets, and the indexing choice's label. |
| `src/state/readiness.ts` | `inputPath` maps `dbPensions` indices to ids, like `accounts` and `ownedAssets`, so missing inputs and the household check report `dbPensions.<id>.<field>`. |
| `src/ui/tabs/SavingsTab.tsx` | Rows key on and write to `dbPensions.<id>`; Remove passes the id. |
| `tests/unit/store.test.ts`, `planState.test.ts`, `sessionActions.test.ts`, `units.test.ts` | Every `dbPensions.0` path becomes the pension's id. New tests: an id freed by a delete is not reused while a higher number exists; a plan without DB pension ids gets them on load; results for a plan are identical with and without the ids; a plan with pension ids passes `readyToRun`; two pensions of one owner get different labels. |
| `tests/unit/persistence.test.ts` | Its exact round-trip `toEqual` (line 205) expects the added pension ids. |

##### Commit 3: scenarios in the store, the file and the second Worker

| File | Change and why |
|---|---|
| `src/state/scenarios.ts` (new) | Types, constants and pure helpers for scenarios. Details below. |
| `src/state/persistence/planFileSchema.ts` (new) | `planFileSchema`, the one check on a version 2 file. Kept apart so `scenarios.ts` and `planSchema.ts` never import each other. Details below. |
| `src/state/persistence/planSchema.ts` | `draftShape` moves here from `exportImport.ts` as the exported `draftSchema`, with the pre-release check. It imports nothing from `scenarios.ts`. |
| `src/state/store.ts` | Scenarios, revisions, the second client and export tracking. Details below. |
| `src/state/othersQueue.ts` (new) | The queue for client #2. Details below. |
| `src/engine/types.ts`, `src/engine/solver/yearSolve.ts`, `src/engine/project/runPath.ts` | SC14: the year solver returns the year's income tax on pay (the sum of each working spouse's `workingTax(...).payTax`, which it already works out for net pay) beside the row, not in `YearRow`; `runPath` sums it into `PlanSummary.payTaxNom` and `payTaxToday` as it sums lifetime tax. No `YearRow` field or reference CSV column changes, so `referencePlan.test.ts` is untouched. |
| `tests/unit/payTaxSummary.test.ts` (new) | A plan with pay: `payTaxNom` equals the sum of each year's pay tax; a plan with no pay has 0; a scenario retiring 2 years later has more pay tax; a one-person plan whose person dies while working counts that year's pay tax once (the final-return tax excludes it). |
| `src/worker/protocol.ts` | `RunRequest` and every reply gain `scenarioId`; `RunRequest` gains `tips?: boolean` (default true); when false, `handleRun` skips `runTips` and posts no tips message. |
| `src/worker/client.ts` | `run(inputs, revision, scenarioId, opts?: { tips?: boolean })`. The client keeps `latest = { revision, scenarioId }` and drops any reply whose pair differs. Every callback gains `scenarioId` as its last argument, and a Worker `onerror` reports `latest.scenarioId`. New `stop()`: terminates a busy run without starting another and clears `latest`. With `tips: false`, `busy` clears on the `stressTests` or `error` message. Client #1 and client #2 use separate Workers, so neither cancels the other. |
| `src/worker/README.md` | The protocol's `scenarioId` and `tips`, and `stop()`. |
| `src/state/persistence/exportImport.ts` | `EXPORT_SCHEMA_VERSION = 2`. `exportPlan(file: PlanFile, { appVersion, disclaimer, now })` returns `{ name, text, problem? }`: it writes the file with `meta.savedAt`, `meta.lastExportedAt` set to `now`, `appVersion` and `disclaimer`; `name` is `exportFileName(open scenario's inputs, now)` as today; `problem` is `planFileSchema`'s message when the check fails (the file is still written). `importPlan(text, name)` returns `{ ok: true, file: PlanFile }` or the refusal as today: version 1 is wrapped with `singleScenario`; version 2 must pass `planFileSchema`; above 2 is refused with the "newer version" message. |
| `src/state/persistence/storage.ts` | Saving, reading, conversion and recovery. Details below. |
| `src/main.tsx` | `readSaved(localStorage, { appVersion, now: new Date() })`; passes `file` as `StoreOptions.initial` and `recovered` as `StoreOptions.recovered`. Its `connect` already makes a new Worker on each call, so nothing else changes. |
| `src/ui/App.tsx` | Kept compiling in this commit: Export builds the file with `toPlanFile` and calls `exportPlan`, then `markExported(now)`; Import passes `r.file` to `loadPlan`. The new text waits for Commit 4. |
| `src/state/README.md` | Describes scenarios, the shared fields, the queue and recovery. |
| `AGENTS.md` | Code: "A new input field is classed as shared by every scenario or per scenario (SC3) and, if shared, added to `SHARED_PATHS`." Stages: `stage-sc` added after `stage-r`. |
| Test fakes: `tests/unit/helpers/renderApp.tsx`, `store.test.ts`, `sessionActions.test.ts`, `persistence.test.ts`, `birthYear.test.ts`, `knownGaps.test.ts`, `heldScale.test.ts`, `adjusters.test.tsx` | Each fake client gains `stop() {}`; its `run` takes `scenarioId` and its replies pass it to the callbacks; direct calls such as `cb().onResult(r, 0)` pass `'s1'` last. `renderApp`'s fake, given `tips: false`, posts the result and then `stressTests` (the fake's `scenarios` option, or `null`), so the queue moves on. With one scenario `connect` is still called once. |
| `tests/unit/worker.test.ts` | Every request and reply carries `scenarioId: 's1'`. New: `tips: false` posts a result and stress tests and no tips; a reply with the right revision and another `scenarioId` is dropped; `stop()` ends a busy run and the next `run` starts a new Worker. |
| `tests/unit/sessionActions.test.ts` | The export and import round trip uses `toPlanFile`, the new `exportPlan` signature (line 287) and `r.file`. |
| `tests/unit/scenarioStore.test.ts` (new) | Listed under Tests below. |
| `tests/unit/othersQueue.test.ts` (new) | Listed under Tests below. |
| `tests/fixtures/saved-plans/v2.json` (new) | A frozen version 2 plan with 3 scenarios, read by every later version (G-SC7). |
| `tests/property/sharedFields.test.ts` (new) | G-SC2: random edits across scenarios; the shared fields are equal in every scenario after each. |
| `tests/unit/exportImport.test.ts`, `tests/unit/persistence.test.ts` | Listed under Tests below. The existing "refuses a newer version" case (`persistence.test.ts:249-256`) uses version 3 instead of 2. |
| `tests/e2e/session.spec.ts`, `tests/e2e/sample.spec.ts` | The key becomes `rp.plan.v2`; the exported file is read as `scenarios[0].inputs`. Clearing the saved plan removes `rp.plan.v2`. |

**`src/state/scenarios.ts`:**

*   **Types:** `ScenarioEntry { id: 's1' | 's2' | 's3', name, inputs: PlanDraft }` and `PlanFile { schemaVersion: 2, scenarios, openScenarioId, meta: { savedAt, appVersion, disclaimer, lastExportedAt? } }`, exactly as the [data contract](#saved-scenarios-sc). `changedAt` is store state only and is never saved.
*   **Constants:** `MAX_SCENARIOS = 3`, `MAX_SCENARIO_NAME = 40`.
*   **`SHARED_PATHS`**, in the dotted form `Field` and `syncShared` use: `spouses.length`; for each spouse `i` (0 or 1), `spouses.<i>.name`, `.sexAtBirth`, `.birthYear`, `.birthMonth`, `.arrivedInCanadaYear`, `.yearsInCanadaAt65`; `planStartYear`; `ruleOverrides` and everything under it. `isSharedPath(path)` answers for one path; `syncShared`, `Field`'s notice and `planFileSchema` all use it.
*   **`NOT_COMPARED`**: `investing.presetId`, `investing.mixFromAccount` (each account's stored mix is compared instead) and `spending.assetCostsExcluded` (display only). Ids (`id`, and the keys of id-matched lists) are matched on, not compared, by rule.
*   **Helpers:** `sharedOf(draft)`, the projection compared for G-SC2. `syncShared(before, after, other, cfg)` (contract below). `nextScenarioId(scenarios)`: the lowest of `s1`, `s2`, `s3` not in use. `validName(name, others)`: leading and trailing spaces removed, 1 to 40 characters, unique ignoring case; returns the trimmed name or a reason. `defaultScenarioName(scenarios)`: "Scenario <n>" with the lowest `n` from 2 not in use. `singleScenario(inputs, meta?)`: a one-scenario `PlanFile` named "Scenario 1", with `meta` as given or empty dates. `toPlanFile(state, { appVersion, disclaimer, now })`: builds the `PlanFile` from the store's `scenarios` (with the open scenario's current `inputs`), `openScenarioId` and `lastExportedAt`; used by autosave and Export.
*   **Moved helpers:** `keepRetirementAge(inputs, spouse, newBirthYear)` is extracted from the inline AR-H1 code in `setInput` (`store.ts:279-289`). `fillLifeExpectancy(inputs, spouse, cfg)` replaces the closure `fillLifeExpectancy(inputs, path)`; `setInput` maps the path to the spouse index. Both import `BIRTH_YEAR_MIN` and `latestBirthYear` from `planSchema.ts`; `scenarios.ts` imports nothing from `store.ts` or `planFileSchema.ts`.

**`src/state/persistence/planFileSchema.ts`:** imports `draftSchema` from `planSchema.ts` and the constants and helpers from `scenarios.ts`. `planFileSchema` checks: 1 to 3 scenarios; unique ids; names valid by `validName`; `openScenarioId` present; each `inputs` passes `draftSchema` (shape only); `sharedOf` equal across scenarios (the message names the fields that differ). This one check runs on import, start-up, autosave and Export. On failure: import refuses with the message; start-up backs the save up and recovers (`storage.ts` below); autosave skips the write and sets the save problem `{ kind: 'invalid', message }`; Export writes the file anyway and returns `problem`.

**`src/state/store.ts`:**

*   **Starting values:** `revision = 0`; `changedAt[id] = 0` for every scenario at start-up and on `loadPlan`; so the first `client.run(..., 0, id)` matches as today. `inputsRevision` is kept and always equals `changedAt[openScenarioId]`, so `statusOf`, `useStatus` and the existing tests are unchanged.
*   **Revisions:** every change takes `revision + 1`. `change()` sets `changedAt` on the open scenario and on each other scenario `syncShared` changed. `newScenario` sets it on the new scenario. A reply counts only when its `revision` equals its scenario's `changedAt`.
*   **Client #1's replies** are applied only when their `scenarioId` is the open scenario's; any other is dropped. `openScenario` also calls client #1's `stop()` before sending the new scenario, so a late result or error from the scenario just left can't reach the new one.
*   **`openScenario(id)`**, in order: client #1 `stop()`; the open scenario's `inputs` go back into `scenarios`, and its `result`, `stressTests`, `error` and `missing` into `others[old]` (tips are dropped); the chosen scenario's values come out of `others[id]` and `others[id]` is removed; `tips` is cleared; `edits`, `summary` and `previousResult` are cleared (SC10); `chartTops` is reset; `inputsRevision` becomes `changedAt[id]`; the state is marked reopened, so the next `onResult` for that revision keeps the cached stress tests, sets no `previousResult` and computes no summary; client #1 is sent the scenario at once (with tips); if client #2 is running it, client #2 `stop()` and `queue.remove(id)`.
*   **Other actions:** `newScenario()`: copies the open scenario under `nextScenarioId` named `defaultScenarioName`, opens it, and returns its id (the dialog then starts renaming it). `renameScenario(id, name)` and `deleteScenario(id)` (refused on the last one; if client #2 is running it, `stop()` first). `loadPlan(plan: PlanDraft \| PlanFile, opts?: { keepExportDate?: boolean })` and `StoreOptions.initial?: PlanDraft \| PlanFile`; a lone `PlanDraft` is wrapped with `singleScenario`, so existing callers that pass a draft are unchanged. `keepExportDate` is true at start-up and for another tab's "Reload"; Import, Sample and Start a new plan leave it false, so the plan starts with no export date. `setHousehold` checks `householdBlocks` in every scenario, edits only the open draft, and `change()`'s `syncShared` carries it to the others. `nextId` passes every scenario's draft.
*   **Household blocks across scenarios:** `HouseholdBlock` gains `scenarioId`. A block in another scenario is labelled "<item> in <scenario name>", and its link opens that scenario and then the item's tab. The list is keyed on `scenarioId + path`.
*   **Export tracking:** `lastExportedAt?` and `changedSinceExport`. At start-up `changedSinceExport` is worked out from the saved `meta`: true when there is no `lastExportedAt` or `savedAt` is later than it. During a session it is set by every action that makes autosave write: an input change, new, open, rename and delete. `markExported(now)` sets `lastExportedAt` and clears it.
*   **Notices:** `recovered?: { leftOut: string[]; message?: string }` from `StoreOptions.recovered`, cleared when dismissed. `saveProblem` becomes `{ kind: 'failed' | 'not_kept' | 'invalid'; message?: string }`; `'invalid'` clears on the next autosave that passes the check.
*   **Clients:** client #2 is connected (a second call to `StoreOptions.connect`) the first time the plan holds 2 or more scenarios (`newScenario`, or `loadPlan`/`initial` with 2 or more), and disposed when it goes back to 1. With one scenario `connect` is called exactly once, as before Stage SC.
*   **Driving the queue:** after every store update the store asks `queue.next(...)`; it sends client #2 what `next` returns, with `tips: false`, or records `missing` in `others`. It calls `edited()` in `change()`; `openGate()` on client #1's first message for the open scenario, on its error, when the open scenario isn't ready to run, and on a load or start-up; `done(id, revision)` on client #2's `stressTests` or `error` reply, never on its first message. On a shared edit, a load, or deleting or opening the scenario `queue.running()` names, it calls client #2's `stop()` and `queue.remove(id)`.

**`src/state/othersQueue.ts`:** a pure object, kept out of `store.ts` so it can be tested alone. Staleness is worked out from the state passed to `next`, so there is no separate "mark stale" call:

```text
createOthersQueue(): {
  edited(): void           // closes the gate
  openGate(): void
  running(): string | undefined   // the scenario client #2 is running, if any
  remove(id): void         // forget it; frees the run slot if it is the running one
  done(id, revision): void // client #2's stress tests or error arrived; frees the slot
  next(scenarios, openId, changedAt, others, cfg):
      { id, revision, inputs }   // send this to client #2
    | { id, revision, missing }  // not ready to run: record it
    | undefined                  // nothing to do now
}
```

`next` returns `undefined` while the gate is closed or a run is in progress. Otherwise it takes the scenarios other than the open one, in list order, and returns the first stale one: no result, a result older than its `changedAt`, or `stressTests` still `undefined` at its current `changedAt` (`null`, a failed run, is final). A scenario that isn't ready to run (`readyToRun` with `cfg`) is returned as `missing` once per `changedAt`, then skipped until its `changedAt` changes.

**`src/state/persistence/storage.ts`:**

*   **Keys:** `STORAGE_KEY = 'rp.plan.v2'`, `LEGACY_KEY = 'rp.plan.v1'`, `BACKUP_KEY = 'rp.plan.v2.backup'`.
*   **`readSaved(storage, { appVersion, now })`** returns `{ file?: PlanFile; recovered?: { leftOut: string[]; message?: string } }`. It tries v2. If there is no v2, it reads v1, converts it with `singleScenario` (dates empty) and writes v2 at once; it never writes or removes v1.
*   **An unreadable v2 (author, 2026-12-16):** it is copied to `BACKUP_KEY` first; if a backup is already there, it is kept and the new copy goes to `rp.plan.v2.backup.2` (only these two are kept; a third bad save is not copied, and the notice says so). Then `recoverPlan(data: unknown): { file?: PlanFile; leftOut: string[] }`: if `data` is a version 2 plan, it keeps every scenario whose `inputs` pass `draftSchema` and whose shared fields equal those of the saved open scenario (or, if that one is unreadable, the first readable one). It makes names valid: leading and trailing spaces removed, then cut to 40 characters; an empty name becomes "Scenario <position>"; a duplicate gets " (2)", cut first so the result stays within 40 characters. It opens the saved open scenario if kept, else the first kept. `leftOut` names the scenarios dropped (by their saved names, or "Scenario <position>"). If nothing can be kept, the text doesn't parse, or `schemaVersion` is above 2, there is no `file`, the app starts with an empty plan, and `message` says which of those three it was. It never opens v1 in place of an unreadable v2.
*   **Autosave** writes `toPlanFile(...)` with `meta.savedAt = now`, and fires when `inputs`, `scenarios`, `openScenarioId` or `lastExportedAt` changes. The `storage` event watches v2; `otherTabPlan` holds a `PlanFile`.

`syncShared(before, after, other, cfg)`, the contract (the rules are in part 2 of [Saved scenarios](#saved-scenarios-sc)): after every change the shared paths are equal in `after` and the returned scenario; the birth-year rule (`keepRetirementAge`, AR-H1) is applied to the other scenario; a change in the number of spouses follows part 2 (using `fillLifeExpectancy` for a new spouse 2); `other` is not mutated, a new object is returned.

**Tests for Commit 3:**

*   **`scenarioStore.test.ts`:** new, open, rename, delete (and their refusals); `newScenario` names "Scenario 2", then "Scenario 3"; switching away before a scenario's third message, after which client #2 fills its stress tests; reopening a scenario keeps its stress tests and sets no `previousResult` or summary; after a switch, a late result or error from the scenario left is not shown on the new one; a shared edit (name, birth year, Settings, household) reaches every scenario; birth year +1 moves every scenario's retirement year +1, the open one's and the others' alike; a month change moves none; switching to one person is refused when another scenario has a spouse-2 item, and the block names that scenario; ids never reused across scenarios; client #2 is connected at the second scenario and disposed at the return to one; a reply for a deleted scenario, or one whose revision isn't its scenario's `changedAt`, is dropped; new, open, rename and delete set `changedSinceExport`, and `markExported` clears it; Import starts with no export date, while another tab's Reload keeps it.
*   **`othersQueue.test.ts`:** order; staleness from `changedAt` and `others`; a not-ready scenario returned as `missing` once per `changedAt`; the gate closes on `edited` and opens on `openGate`; `next` returns nothing while a run is in progress and until `done`; a scenario left before its stress tests arrived is run again; `remove` of the running scenario frees the slot; typing in the open scenario sends nothing to client #2.
*   **`exportImport.test.ts`, `persistence.test.ts`:** round trip of 1, 2 and 3 scenarios; a version 1 file opens as "Scenario 1" with identical results; imported files with mismatched shared fields are refused naming the fields; files with 4 scenarios, a missing open id or duplicate names are refused on import; Export of a plan that fails the check returns `problem` and still writes the file; a plan with one scenario out of range saves, reloads and opens, showing that scenario's readiness problems; autosave fires on a rename and a switch; a passing autosave clears `'invalid'`; v1 key read once, converted, written to v2 and left untouched; after a reload, `changedSinceExport` is true when `savedAt` is later than `lastExportedAt`. Recovery: an unreadable v2 is copied to the backup key and never overwritten, and a second goes to `.backup.2`; a saved plan with one scenario that fails the shape check opens the others and names the one left out; one whose shared fields differ keeps the scenarios that match the open one; names are repaired by the rule; text that doesn't parse, or `schemaVersion` 3, starts empty with the backup kept and the right message.

##### Commit 4: the screens

`tabFor` moves from `src/ui/tabs/ResultsTab.tsx` to `src/state/labels.ts`, so `scenarioDifferences` (state code) doesn't import from the UI; `labels.ts` imports the type `TabId` from `store.ts`, which doesn't import `labels.ts`, so there is no cycle. Every importer is listed below.

| File | Change and why |
|---|---|
| `src/state/labels.ts` | Receives `tabFor`. Exports `hasLabel(path)`: true when `fieldLabel` has a label for the path, not its fallback. Gains a label for every draft field the walk test (below) finds without one; known today: `dcPension`, `survivorIncome.*`, `laterOverrideToday` and mortgage `renewals`. |
| `src/state/differenceKinds.ts` (new) | `DIFFERENCE_KINDS`: an ordered list of path patterns, each with a `kind`: `money`, `percent` (stored 0 to 100), `fraction` (stored 0 to 1, shown as a percent), `year`, `year-as-age` (`retirementYear`, shown as the spouse's age), `age`, `count`, `boolean`, `choice`, `text` or `list` (a list of rows, such as mortgage renewals, shown as one line per row). `kindOf(path)` returns the first match. |
| `src/state/scenarioDifferences.ts` (new) | `scenarioDifferences(scenarios)` (part 6 of [Saved scenarios](#saved-scenarios-sc)) returns `{ tab, label, path, kind, values: Record<scenarioId, unknown> }[]`, values raw. It skips shared paths, `NOT_COMPARED` and ids; matches accounts, DB pensions and owned assets by id and spending categories by key; labels each entry with `fieldLabel` read from the open scenario, or, for an item not in the open scenario, from the first scenario in list order that has it. It needs no `cfg`. |
| `src/ui/results/differenceFormat.ts` (new) | `formatDifference(kind, path, value, inputs)` turns a raw value into the text the input shows, for every kind. Choice names come from `CHOICE_NAMES` in this file, and the withdrawal strategy's from `STRATEGIES` in `src/ui/content/explanations.ts`. |
| `src/ui/tabs/AssetsTab.tsx` (options at lines 98, 115, 136, 243, 489, 546, 603), `src/ui/tabs/HouseholdTab.tsx` (301), `src/ui/tabs/SavingsTab.tsx` (897), `src/ui/tabs/SpendingTab.tsx` (351), `src/ui/tabs/WithdrawalsTab.tsx` (its strategy and order choices) | Each `options` list on those lines moves into `CHOICE_NAMES` in `differenceFormat.ts`, keyed by the field's path pattern, and the tab builds its options from it, so the screen and the differences list use one wording. No visible change. `HouseholdTab.tsx` also imports `tabFor` from `src/state/labels`. |
| `src/ui/results/MissingSections.tsx`, `src/ui/results/WarningsList.tsx` | Import `tabFor` from `src/state/labels`. |
| `src/ui/App.tsx` | The header button, the confirmations and the notices. Details below. |
| `src/ui/scenarios/ManageScenarios.tsx` (new) | The dialog. Details below. |
| `src/ui/results/CompareScenarios.tsx` (new) | The table and "What differs" (part 7 of [Saved scenarios](#saved-scenarios-sc)), from `others`, the open result and `scenarioDifferences`, formatted by `formatDifference`. Cards and folded groups on a phone (`usePhone`). |
| `src/ui/tabs/ResultsTab.tsx` | Renders `<Adjusters key={openScenarioId} result={result} />`, so switching scenarios drops unapplied slider moves (SC10). `ResultsBody` is split into two `UpdatingState` wrappers: the first holds the banner and `Goals`, the second `Adjusters`, `WarningsList`, `Charts` and `AuditDownload`. With 2 or more scenarios, `CompareScenarios` renders between them, outside both fades. When the open scenario is incomplete or in error (no `ResultsBody`), `CompareScenarios` renders below the missing list or the error. `tabFor` moves out. |
| `src/ui/inputs/Field.tsx` | With 2 or more scenarios, a field for which `isSharedPath(path)` is true shows "Same in every scenario" in its hint line (after any hint of its own). Covers Name, Born, Sex at birth and Year you arrived in Canada on Household. |
| `src/ui/tabs/HouseholdTab.tsx` | The "Who the plan is for" card shows "Same in every scenario" under the choice with 2 or more scenarios (it is a `SegmentedChoice`, not a `Field`). The household block list shows other scenarios' blocks as described under `store.ts`. |
| `src/ui/settings/SettingsScreen.tsx` | "Settings apply to every scenario." at the top with 2 or more scenarios. |
| `src/ui/styles.css` | The existing `.household-names` rule (`styles.css:2180-2186`) changes `flex: 1` to `flex: 0 1 auto`, so the household name is shortened (with its ellipsis) first and the scenario button sits right after it; the button gets `flex-shrink: 0`. The text stays "Alex and Sam" for the sample. Dialog rows, comparison table and cards. |
| `tests/unit/helpers/renderApp.tsx` | Takes per-scenario fake outcomes, so the comparison tests can fill each column. |
| `src/ui/README.md`, `src/state/README.md` | `tabFor`'s new home (`src/ui/README.md:86`); the new files and the `src/ui/scenarios/` folder. |
| `tests/unit/safariReminder.test.tsx` (new) | Safari and not Safari; a changed and an unchanged plan; an export 6 and 8 days old; no export; after a reload with `savedAt` later than the export; the reminder goes when the user exports. |
| `tests/unit/compareScenarios.test.tsx` (new) | Each column's own legacy goal and the note when goals differ (SC16); columns, rows and values in today's dollars; "Working out…" and "Incomplete"; the comparison still shows while the open scenario is incomplete or in error, and doesn't fade while it updates; the differences list for a sold-versus-kept cottage, a changed retirement age and an account only in one scenario; nothing shown with one scenario. |
| `tests/unit/scenarioDifferences.test.ts` (new) | Matching by id; "only in"; spending modes; `mixFromAccount` not compared and the stored mix compared; shared fields skipped; labels for items not in the open scenario. The walk: every leaf path `draftSchema` allows is shared, in `NOT_COMPARED`, an id, or has `hasLabel` true and a `kindOf` match; every `choice` value the schema allows has a name in `CHOICE_NAMES`. `syncShared`, `Field`'s notice and `planFileSchema` all answer through `isSharedPath`. |
| `tests/unit/ui.test.tsx`, `tests/unit/phone.test.tsx` | The header name, the dialog (including focus returning on close), the confirmations, the recovery notice and the save-problem text; switching scenarios drops unapplied slider moves. |
| `tests/e2e/scenarios.spec.ts` (new) | Load the sample, create a scenario and rename it "Sell the cottage", change the cottage's sale, compare on Results, switch back and forth, reload the page and find every scenario, export and import them; on a phone, the name shows and the comparison has no sideways scroll. |
| `docs/designs/retirement-planner.md` | The status line (line 4) "Stage SC (saved scenarios) is proposed, not built" becomes "and SC"; the overview's "(Stage SC, 2026-12-15; proposed)" becomes "(Stage SC, built <date>)"; the Saved scenarios status "Proposed: drafted with the author and reviewed on 2026-12-15; not built." becomes "Built <date>."; the stages paragraph's "SC is designed, not built" becomes "SC is built". |
| `concepts_brief.md` | Line 74's "(proposed, 2026-12-15; designed as Stage SC, not built)" becomes "(built <date>)"; line 306's "(2026-12-15, proposed)" becomes "(2026-12-15, built <date>)". |

**`src/ui/App.tsx`:**

*   **Header:** the open scenario's name as a button after the household name (G-SC6); it opens `ManageScenarios`. The one header serves desktop and phone (PH1). The "·" between them shows only when `HouseholdNames` renders a name. On Settings, where `HouseholdNames` is hidden, the scenario button still shows. (Replaced by SC17: a plan with no scenario yet shows "Create Scenario"; once named, the name and a "Manage Scenarios" button.)
*   **Empty:** `useEmptyPlan` checks every scenario, not just the open one. It also decides whether the welcome screen shows, which then needs every scenario empty; with one scenario nothing changes.
*   **Confirmations:** with 2 or more scenarios, Start a new plan, Sample and Import add a sentence after their current text: "This replaces all <N> scenarios in this plan."
*   **Save notices (`SaveNotices`)** shows, each on its own line:
    *   The recovery notice: when some were kept, "Your saved plan couldn't be fully read. A copy was kept. Left out: <names>."; when none were, "Your saved plan couldn't be read (<message>). A copy was kept, and a new plan was started." Both have a button "Export the copy", which downloads the backup as it is, named `retirement-plan-backup-<date>.json`. When a third bad save couldn't be copied, it adds "An older copy is already kept; this one wasn't copied."
    *   The save problem `'invalid'`: "This plan couldn't be saved: <message>. Your last save is kept."
    *   The two-tab notice with 2 or more scenarios replaces its current sentence with "Another tab changed this plan's scenarios. Reload them, or keep this version."
    *   **The Safari reminder (SC15):** when `isSafari(navigator.userAgent)` (true for `/^((?!chrome|android|crios|fxios).)*safari/i`; injectable for tests), `changedSinceExport` is true and `lastExportedAt` is unset or more than 7 days old: "Safari may delete this plan if the site isn't visited for 7 days. Export a copy." (SC15's text). It goes when the user exports.
*   **Export:** builds the file with `toPlanFile` and calls `exportPlan`; when `problem` is set, `ExportButton` shows "Exported with a problem: <problem>." under the button. Then `markExported(now)`.

**`src/ui/scenarios/ManageScenarios.tsx`:** the dialog of part 7 of [Saved scenarios](#saved-scenarios-sc).

*   **Rows:** one per scenario: its name; "Open" (not on the open one); "Rename" (an inline field checked by `validName`, its reason shown under it); "Delete" (not on the last one).
*   **Delete** asks: "Delete “<name>”? This can't be undone." with "Delete" and "Cancel".
*   **New scenario (a copy of <open name>)**, while there are fewer than 3: calls `newScenario()`, which opens the copy as "Scenario <n>", and puts that row straight into Rename with the name selected. (Replaced by SC17: Clone on each row.)
*   **Focus and keys:** `role="dialog"` and Escape to close, as in `FullScreenEditor` (`src/ui/phone.tsx`), but without its history entry. Focus moves to the dialog's heading on open and, new in this dialog, back to the header's scenario button on close.

##### Verification

*   **G-SC8 (nothing changes with one scenario):** the reference fixture tests pass unchanged after each commit, and every other existing unit and e2e test passes with only the changes listed in Commits 1 to 4.
*   **G-SC7:** the frozen `tests/fixtures/saved-plans/v1.json` and `v1-single.json` each open as one scenario and give the same `Result` as before, compared field by field (the only change on load is the DB pension ids SC6 adds, which the persistence test allows). A new frozen fixture, `tests/fixtures/saved-plans/v2.json`, holds 3 scenarios and is read by every later version.
*   **G-SC2:** a property test makes random edits across scenarios and checks `sharedOf` is equal in all of them after each.
*   **G-SC5:** the queue and store tests show that an edit to a per-scenario field sends no request to client #2 and stops none of its runs, and that the other columns fill in list order.
*   **Fixtures:** before the `stage-sc` tag, the author reviews `git diff tests/fixtures config`; the only change is the added `saved-plans/v2.json`.
*   **By hand, before the `stage-sc` tag:**
    1.  **Screens:** in the preview at desktop width and at 393 px (iPhone 14 Pro width): the header name, the dialog and the comparison, with a screenshot for the author.
    2.  **Timing,** on the reference machine, recorded under [Performance](#performance), with 3 scenarios, in two cases: a Settings change, and an edit to the open scenario made while the second Worker is mid-run. In both, the open scenario meets the existing targets (first message under 1 s, tips under 2 s, stress tests under 3 s from the end of the 500 ms pause). The time for the comparison to fill is recorded, with no target. A missed target goes back to the author (see Risks).
    3.  **Memory** of the second Worker on a physical iPhone 14 Pro, recorded; from it the author decides whether the rejection of SC-J (running the other scenarios on the same Worker) stands.

#### Stage UX (simpler screens) files

Every file Stage UX changes is listed below; an agent changes no other file without asking. One exception: a test that asserts text a step removes or renames (found with `rg '<old text>' tests`) may be updated to the new text. Text quoted in UX1 to UX12 is used word for word; for anything else on a mockup page the author approved, the page wins, and this design is amended in the same commit. No step edits a file under `tests/fixtures/` or a config value. Phone width is 393 px throughout, as in PH.

##### Step UX-1: named colours and fonts

| File | Change and why |
|---|---|
| `src/ui/styles.css` | Every colour outside `:root` becomes a named property in `:root`, with the same value, including the `rgba(...)` values. Chart series get `--chart-…` names. The font families become `--font-body` and `--font-display`. |
| `src/ui/charts/IncomeChart.tsx`, `src/ui/charts/charts.tsx`, `src/ui/charts/StressTestChart.tsx`, `src/ui/charts/IncomeView.tsx`, `src/ui/common.tsx`, `src/ui/results/Goals.tsx`, `src/ui/tabs/SavingsTab.tsx`, `src/ui/tabs/WithdrawalsTab.tsx` | Colour literals (hex and `rgba`) become `var(--chart-…)` strings for chart series and `var(--…)` for other colours. No other change. |
| `tests/unit/theme.test.ts` (new) | Fails if a `.ts`/`.tsx` file under `src/ui` (except `src/ui/export/xlsx.ts`) or a `styles.css` rule outside `:root` holds a colour literal: `#` followed by 3, 4, 6 or 8 hex digits in a string or CSS value, `rgb(`, `rgba(`, `hsl(`, or a CSS colour keyword used as a value. Anchors such as `href="#x"` don't match. |

Exit: every check green; the author compares before and after screenshots of each tab at 1280 px and 393 px and sees no change.

##### Step UX-2: looks, layout mockups and text lists

**Amended 2026-12-18 by UX13 and UX14.** The look was chosen from the shadcn mockups, so `src/ui/looks.css` and the `?look=` switch are removed rather than applied. The step adds, in this order:

1. **Foundation:** `tailwindcss`, `@tailwindcss/vite`, `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge` and `lucide-react` in `package.json`; the Tailwind plugin and an `@` alias for `src` in `vite.config.ts`; `components.json`; `src/lib/utils.ts` (`cn`); `src/ui/theme.css` with the blue theme as shadcn variables and Tailwind's `@theme` mapping, imported before `styles.css`; the UX3 named values in `styles.css` pointing at the theme variables.
2. **Components:** `src/components/ui/card.tsx`, `badge.tsx`, `button.tsx`, `tabs.tsx`, `slider.tsx`, `alert.tsx` from the shadcn source.
3. **App shell (UX14):** `src/ui/App.tsx` and `src/ui/AppSidebar.tsx` (new): the sidebar on a desktop, the top bar and tab row on a phone.
4. **Results (UX14):** `src/ui/tabs/ResultsTab.tsx`, `src/ui/results/Goals.tsx` (the goal tiles), `src/ui/results/Adjusters.tsx`, `src/ui/results/WarningsList.tsx` and the chart card, rebuilt with the components.
5. **Tests:** the unit and e2e tests that read the header, tabs, goal cards and warnings, updated; a test that the built app's CSS holds the theme variables.

The original step follows.


| File | Change and why |
|---|---|
| `src/ui/looks.css` (new, removed at the end of the step) | Three blocks of values, `[data-look='a']`, `'b'` and `'c'`, each overriding the `:root` colours and fonts. |
| `src/main.tsx` | In the dev server and preview builds only (`import.meta.env.DEV` or a `VITE_LOOKS` build flag), reads `?look=a\|b\|c` and sets `data-look` on `<html>`, and imports `looks.css`. The deployed build has neither. Removed at the end of the step. |
| `docs/designs/mockups/ux/landing.html`, `household.html`, `spending.html`, `assets-home.html` (new) | Static layout pages at 1280 px and 393 px, in the approved look, using system fonts or font files copied under `docs/designs/mockups/ux/fonts/` with their licence. They show empty, stale, error and two-scenario states. Numbers are copied from the sample plan run in the preview. Spending also shows a made-up couple 8 years apart: the sample with Sam 8 years younger than Alex. |
| `docs/designs/mockups/ux/text-lists.md` (new) | For every screen (Landing, Household, Savings, Assets, Spending, Retirement income, Estate, Results, Settings): each hint, ⓘ note and notice, marked keep, move or remove, with its new text and its condition, written in plan fields (for example `spouses.length === 2`). |
| `docs/designs/mockups/README.md` | Lists the UX pages. Says that, once approved, they replace the 2026-11-19 mockups' look and these screens' layouts. |
| `src/ui/styles.css` | At the end of the step, `:root` takes the approved look's values. |
| `package.json`, `package-lock.json` | Only if the approved look names a font that isn't installed: its `@fontsource` package, whose licence is checked. |
| `docs/designs/retirement-planner.md` | Records the approved look and each page's approval, with dates, under "Where the mockups are overridden". |

Exit: the author's dated approvals.

##### Step UX-3: text, names and notices

| File | Change and why |
|---|---|
| `src/ui/inputs/Field.tsx` | Adds `info?: ReactNode`. An ⓘ button after the label (`aria-expanded`, `aria-controls`) shows or hides the note in a line under the input. The glossary `term` uses the same button, replacing its hover-only `title`. |
| `src/ui/inputs/CurrencyInput.tsx`, `src/ui/inputs/PercentInput.tsx`, `src/ui/inputs/AgeInput.tsx`, `TextInput` in `src/ui/inputs/Field.tsx` | Pass `info` through to `Field`. |
| `src/ui/common.tsx` | `Section` takes an optional `info` shown with the same button after its heading. |
| `src/ui/tabs/HouseholdTab.tsx`, `SavingsTab.tsx`, `AssetsTab.tsx`, `SpendingTab.tsx`, `WithdrawalsTab.tsx`, `EstateTab.tsx`, `ResultsTab.tsx`, `src/ui/results/*.tsx`, `src/ui/settings/SettingsScreen.tsx` | Apply the approved text lists: kept text stays `hint`, moved text becomes `info`, removed text goes, and each conditional notice gets its listed condition. FP Canada leaves guidance text (`HouseholdTab.tsx` and `SavingsTab.tsx`); Settings keeps it as a source. |
| `src/ui/content/disclaimer.ts` | Deletes `RETURNS_NOTE`, which names FP Canada and is unused. |
| `src/engine/warnings/definitions.ts` | The optimistic-returns warning says "above the planning guideline" instead of naming FP Canada. Text only. |
| `src/ui/App.tsx` | `TABS`: "Withdrawals" becomes "Retirement income". Exports a `TAB_LABELS` map from `TABS`. `TaxYearChip` is removed from the header. |
| `src/ui/results/CompareScenarios.tsx`, `src/ui/results/MissingSections.tsx` | Use `TAB_LABELS` instead of their own maps. |
| `src/ui/tabs/WithdrawalsTab.tsx` | "Which accounts pay for your spending" becomes "Withdrawal order", with the ⓘ note "Advisors call this a decumulation strategy." |
| `src/ui/tabs/HouseholdTab.tsx` (line 283), `src/ui/tabs/ResultsTab.tsx` (line 271), `src/ui/tabs/SpendingTab.tsx` (line 670), `src/ui/export/auditWorkbook.ts` | Their text naming the Withdrawals tab says "Retirement income". The warning title "Withdrawals force extra income" stays, because it means withdrawals, not the tab. |
| `src/ui/results/ConfigNotice.tsx` | Removes `TaxYearChip`. `ConfigNotice` adds "You changed N rule values · Review in Settings" (UX7), one line per message, hidden on the Settings screen. The link sets the view to Settings with the "changed" filter. |
| `src/ui/settings/SettingsScreen.tsx` | "Tax year <year> rules" at its top. |
| `src/state/labels.ts`, `src/ui/styles.css`, `src/ui/README.md` | Comments and README text naming the tab, the chip or the hover ⓘ. |
| `tests/unit/infoNote.test.tsx` (new) | The ⓘ opens and closes by click and by keyboard, sets `aria-expanded`, and the glossary term uses it. |
| `tests/unit/configNotice.test.tsx` (new) | The rules-changed line counts overridden keys but not `planning.stress.*`, uses the singular for one, links to Settings, and doesn't show on Settings. |
| `tests/unit/ui.test.tsx`, `phone.test.tsx`, `screenScenarios.test.tsx`, `compareScenarios.test.tsx`; e2e `sample.spec.ts`, `settings.spec.ts`, `assets.spec.ts`, `borrowing.spec.ts`, `cross-tab.spec.ts`, `no-network.spec.ts`, `phone.spec.ts`, `session.spec.ts` | Tab name "Retirement income"; no chip; moved text opened through ⓘ where a test reads it. |

Exit: every check green; each screen matches its approved text list. Built 2026-12-18 with three differences from this table: the tab names live in `src/ui/tabLabels.ts` (`TABS`, `TAB_LABELS`), not `App.tsx`, so the results screens can use them without importing the app; "Same in every scenario" stays until step UX-5 brings its replacement (UX8); and the Spending headers, the asset-costs fine print and the Home form groups, which move text and layout together, are left to step UX-6.

##### Step UX-4: landing page, New, screenshots, About

| File | Change and why |
|---|---|
| `src/ui/planButtons.tsx` (new) | `SampleButton`, `NewPlanButton`, `ImportButton`, `ReplacesAll` and `useEmptyPlan`, moved from `App.tsx` unchanged, except that `useEmptyPlan` also counts as not empty a plan with a name entered. |
| `src/ui/landing/Landing.tsx` (new) | The landing page (G-UX2): greeting, what it is, the screenshots (`<picture>` with the phone image below 760 px, each with alt text), the areas covered, what it is not, the three buttons with one line each, and the acceptance line. It reads nothing from the store except through the buttons. |
| `src/ui/landing/NewPlanSteps.tsx` (new) | "Just me" or "The two of us", then the name or names. Back returns to the page. Start calls `startPlan` and opens Household. |
| `src/ui/content/landing.ts` (new) | The page's text, the About text, and the button lines, including "Back again? Open a plan file you exported earlier." and the acceptance line. Conditional wording, never "you should" (AGENTS.md). |
| `src/ui/landing/shots/*.png` (new, generated) | `income-desktop.png`, `income-phone.png`, `balances-desktop.png`, `balances-phone.png`, `estate-desktop.png`, `estate-phone.png`. |
| `tools/landingShots.spec.ts` (new), `tools/playwright.shots.config.ts` (new) | A Playwright script, not part of the test suite: it opens the built app, loads the sample, and saves each chart element's screenshot at 1280 px and 393 px into `src/ui/landing/shots/`. |
| `package.json` | `"landing:shots": "playwright test -c tools/playwright.shots.config.ts"`. |
| `tools/README.md` | Describes the screenshot script and when to rerun it (when one of the three charts changes). |
| `src/state/store.ts` | `startPlan({ people: 1 \| 2, names })`: an empty plan with that household and those names, as one change, using `setHousehold` for one person. |
| `src/ui/App.tsx` | Removes `Welcome` and `FirstRunDialog`; renders `Landing` while `useEmptyPlan()` and nothing was started in this session. Any of the three buttons sets `rp.disclaimer.seen`. The header's "Start a new plan" keeps its confirmation, then shows `NewPlanSteps`. The footer gets the "About this planner" link, which opens `About` in the existing dialog style. Updates the header comment. |
| `src/ui/landing/About.tsx` (new) | The what-it-is and what-it-is-not text in a dialog, from `landing.ts`. |
| `src/ui/styles.css` | The landing page, the steps and About, from the approved mockup. |
| `src/ui/README.md` | Lists the new files; drops `Welcome` and `FirstRunDialog`. |
| `tests/unit/landing.test.tsx` (new) | The page renders its sections and images without reading the store; New creates a one-person and a two-person plan with names, and a reload of such a plan doesn't show the landing page; each button sets the flag; About opens from the footer. |
| `tests/unit/helpers/renderApp.tsx` | Starts with a plan that has names, so tests open on the tabs; a `landing: true` option opens on the landing page. |
| `tests/unit/ui.test.tsx`, `tests/unit/compareScenarios.test.tsx` | Use the landing page's buttons where they used the welcome card's. |
| `tests/e2e/helpers.ts` | `openApp(page, { start: 'sample' \| 'new' })`, default `'new'`: no "I understand"; it clicks the chosen button. |
| `tests/e2e/landing.spec.ts` (new) | First visit shows the page with images and no network request; New creates a couple with names; Sample loads the sample; About opens; no sideways scroll at 393 px. |
| `tests/e2e/no-network.spec.ts`, `phone.spec.ts`, `sample.spec.ts`, `scenarios.spec.ts`, `session.spec.ts`, `single.spec.ts` | Start through `openApp` instead of "I understand" and the welcome card. |

Exit: every check green; `landing.spec.ts` passes. Built 2026-12-19. Differences from this table: the landing page shows the balances chart beside the greeting and the income and estate charts in a row of their own; `renderApp` still starts on an empty plan, so screen tests take New's steps through a `newPlan` helper; and nothing reads `rp.disclaimer.seen` any more, though starting still sets it.

##### Step UX-5: shared mark and Household

| File | Change and why |
|---|---|
| `src/ui/inputs/Field.tsx` | Drops "Same in every scenario". A shared field (2+ scenarios, `isSharedPath`) gets the `shared` class, the link icon (`aria-hidden`) and a hidden span with the id passed as `children(id, describedBy)`. |
| `src/ui/inputs/CurrencyInput.tsx`, `PercentInput.tsx`, `AgeInput.tsx`, `TextInput` in `Field.tsx`, `src/ui/tabs/HouseholdTab.tsx` (its direct `Field` uses) | Put `describedBy` on their input as `aria-describedby`. |
| `src/ui/inputs/LinkIcon.tsx` (new) | The link icon as inline SVG in `currentColor`. |
| `src/ui/App.tsx` (`ScenarioControl`) | The key "[link icon] Same in every scenario" next to the scenario name while there are 2+ scenarios. |
| `src/ui/settings/SettingsScreen.tsx` | "Settings apply to every scenario" stays (Settings has no fields per scenario). |
| `src/ui/tabs/HouseholdTab.tsx` | Removes its "Same in every scenario" note. The one-person/couple switch becomes an "Add a spouse" or "Remove Spouse 2" link at the bottom, with the S2 checks and confirmation. The two ages use `RetirementAgePicker` and `LifeExpectancyPicker`. |
| `src/ui/inputs/AgePicker.tsx` (new) | A select with "Choose" (empty) and the UX9 ranges. Disabled with "Enter the birth year first." until there is a birth year. A saved value outside the range is added as "74 · outside the usual range". Retirement's "Already retired (since <year>)" keeps a stored past year. |
| `src/ui/results/Adjusters.tsx` | The retirement slider's range comes from the same helper as `AgePicker` (UX9). |
| `src/state/ages.ts` (new) | `retirementAges(draft, i)` and `lifeExpectancyAges(draft, i)`: the UX9 ranges, used by the picker and the slider. |
| `src/ui/styles.css` | `.field.shared` outline, the icon and the key. |
| `tests/unit/agePicker.test.tsx` (new) | The ranges; "Already retired" keeps 2016 and stores the plan start only for a future year; an out-of-range saved value shows marked; empty and disabled states. |
| `tests/unit/sharedMark.test.tsx` (new) | A shared input's accessible description is "Same in every scenario" with 2+ scenarios and absent with one; the key shows. |
| `tests/unit/ui.test.tsx` (lines 178–190), `compareScenarios.test.tsx`, `screenScenarios.test.tsx`, `phone.test.tsx`, `adjusters.test.tsx` | Pickers instead of typed ages; the mark instead of the text. |
| `tests/e2e/helpers.ts` (`enterCouple`), `tests/e2e/single.spec.ts` | `selectOption` instead of `fill` for the two ages. |
| `tests/e2e/scenarios.spec.ts`, `phone.spec.ts` | The link and the key. |

Exit: every check green. Built 2026-12-22. Two choices made while building: retiring at the current age means retiring this year, which is what "Already retired" stores, so the retirement picker lists ages from the current age + 1 (the Results slider, which is for a future retirement, does the same); and "Remove Spouse 2" names the spouse ("Remove Sam") and asks first, saying it applies to every scenario when there are two or more. The shared outline's colour is `--shared` (#7c3aed) in `theme.css`.

##### Step UX-6: layouts and entry aids (tag `stage-ux`)

| File | Change and why |
|---|---|
| `src/ui/tabs/SpendingTab.tsx`, `src/ui/tabs/spendingTotals.ts` | From the approved Spending mockup: the summary line and headers, the one-total box in the Active tile, the Before-retirement font, and the asset-costs line under the table with its switch. The phase cards' "From year" boxes become `PhaseAgePicker`. |
| `src/ui/inputs/PhaseAgePicker.tsx` (new), `src/state/ages.ts` | The phase ages offered (one year after the first retirement age up to 105 for Slower; Later from one year after Slower), each showing both spouses' ages. Storing `fromYear` = chosen age − the older spouse's age at the first retirement. |
| `src/ui/tabs/SavingsTab.tsx` | The workplace-pension row (`PensionsSection`'s summary) shows "You $A · Employer $B a year" from `annualContributionToday` and `employerContributionToday`. DC rows show "≈ N% of pay" while gross pay is above 0. The presets lead; the six-class mix is in a fold, open when the preset is "custom". |
| `src/ui/tabs/AssetsTab.tsx` | The Home form regrouped per the mockup. Borrowing, renewals and sale-when-care-starts are `Section` folds with `focusPaths`, so a link to a field inside opens them; they start open when they hold a value. |
| `src/ui/styles.css` | The layouts above. |
| `tests/unit/phaseAgePicker.test.tsx` (new) | The ages offered, and the `fromYear` stored for a couple 8 years apart. |
| `tests/unit/spendingTotals.test.ts`, `ui.test.tsx`, `phone.test.tsx`; e2e `assets.spec.ts`, `borrowing.spec.ts`, `phone.spec.ts` | Moved controls; a link into a folded Home group opens it and focuses the field. |
| `docs/designs/retirement-planner.md`, `concepts_brief.md` | The Status line (line 4) adds ", UX"; the decisions' preamble says "Built 2026-MM-DD"; the brief's amendment heading says "built as Stage UX". |
| `AGENTS.md` | Adds `stage-ux` to the stage tags. |

Built 2026-12-22. Differences from this table: the Home form's folds are a small `Fold` in `AssetsTab.tsx` that opens for any link into its paths (a prefix, so a renewal or a downsize field added later opens it too), not `Section`; "Buying and selling costs" has no fold of its own, since those fields sit with the purchase and the sale; the Spending tab gains a row of stage tiles above Total spending, as in the mockup, and Total spending's header line now says what is in the table instead of repeating the tiles' totals; and the six-class mix is a `<details>` fold under the presets.

##### Stage UX verification

*   **Every step:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run config:check`, `npm test` and the e2e suite pass. `git diff tests/fixtures config` is empty.
*   **By hand, before `stage-ux`:**
    *   screenshots of every tab at 1280 px and 393 px, compared with the approved mockups and text lists;
    *   the contrast of text, outlines and chart marks checked against G-UX12 in the chosen look;
    *   every ⓘ, the shared mark, the New steps and the age pickers used by keyboard alone and with a screen reader;
    *   the landing page with the network off.
*   **After `stage-ux`:** the re-test (G-UX13). Its result decides the later stage.

##### Documentation

*   **Done 2026-12-17:** decisions UX1 to UX12, goals, non-goals, alternatives, this file plan, and the markers on G9, RA7, PH1, PH8, S2, SC3, SC11, G-SC8 and the other passages named in [Risks & Mitigations](#risks--mitigations) and Screens.
*   **Still to do, by step:**
    *   **UX-2:** "Where the mockups are overridden".
    *   **UX-3:** the Screens text for names and notices.
    *   **UX-4:** the Screens subsection for the landing page; Persistence's "welcome screen".
    *   **UX-5:** the Glossary's Scenario row.
    *   **UX-6:** the Status lines.


#### Stage EV (future plans) files

Designed 2026-12-22; built 2026-12-22 to 2026-12-23. The shapes are in [Future plans (Stage EV) data contracts](#future-plans-stage-ev-data-contracts); the behaviour is EV1 to EV21 and [Future plans (EV)](#future-plans-ev).

##### Order of the work

Stage EV is built in seven commits on `main`. Each passes `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run config:check`, `npm test`, `npm run build` and `npm run test:e2e`, and `git diff tests/fixtures config` shows only the new fixture folder (from EV-2) and config only at EV-6. Before EV-5 no screen can add an event, so no commit before it changes a saved plan's results; the four existing reference tests (`referencePlan`, `referencePlanAssets`, `referencePlanSingle`, `referencePlanBorrowing`) pass after every commit.

| Commit | Content | Results change? |
| :-- | :-- | :-- |
| EV-1 | Types, timing (`When`, `EventWhen`, `resolveWhen`) with the age form for purchase, downsize and sale; the `futureEvents` schema and its rules; `ID_LISTS` and `nextId`; plan file version 3 under `rp.plan.v3` | No |
| EV-2 | The fifth reference plan, written by a separate session after EV-1's types and `resolveWhen` and before any event logic, without reading `src/engine/`; `referencePlanEvents.test.ts` added with `describe.skip`; the Stage EV fixture exception in AGENTS.md | No |
| EV-3 | Engine: renovation, inherited property, cash events, the HELOC's event parts, left-out costs, event-part interest; `isShortYear` in all four places; the event notices | Only for plans with events (none can be saved yet) |
| EV-4 | Engine: life insurance premiums and payouts, the term notice; `describe.skip` removed from the fifth plan's test | Only for plans with a policy |
| EV-5 | Screens: Future plans, Assets, Spending, Results rows, Estate bar, markers, notices, scenarios; the sample plan's renovation and inheritance; landing screenshots retaken | The sample plan's results |
| EV-6 | The Early death stress test, its chart tab, its Settings value and config key; the sample plan's policy; landing screenshots retaken | The sample plan's results throughout: its $60 a month becomes a fixed $720 a year premium ending at 75, and its Goal 3 gains Early death |
| EV-7 | Design and brief updates, the audit workbook, READMEs, AGENTS.md's stage list (`stage-ev` after `stage-ux`); the timing check; tag `stage-ev` | No |

Gates, in commit order (also in the stage-order row): the author approves the fifth reference plan before EV-3; the author approves the Future plans mockup before EV-5; the author gives, and validates, the value and source of `planning.stress.early_death_age` before EV-6.

##### Engine

* **(EV-1) [src/engine/types.ts](../../src/engine/types.ts).** Add the input and normalized shapes from the data contracts. `'early_death'` in `StressTestId` waits for EV-6, and the five `WarningCode`s for the commits that fire them, so no unused union member breaks `STRESS_TEST_COLOURS` or `DEFINITIONS`.
* **(EV-1) [src/engine/constants.ts](../../src/engine/constants.ts).** `MAX_FUTURE_EVENTS = 20`. **(EV-3)** `isShortYear(row)`.
* **(EV-1) [src/engine/units.ts](../../src/engine/units.ts).** `resolveWhen(when, { planStartYear, spouses }): number | undefined`, accepting a `PlanDraft`'s nullable fields as well as `PlanInputs`; it reads the old year fields and the new `when` forms through one adapter. `normalizeAssets` uses it for purchase, sale, downsize and (EV-3) `inherit` and `renovation` events. Sorting: by year, then sales, then purchases and inherits, then renovations.
* **(EV-3) `normalizeEvents` in [units.ts](../../src/engine/units.ts).** Builds `cashEvents` in nominal dollars (today's dollars × inflation to the year; a repeat with `growsWithInflation: false` fixed from its first year). Each occurrence of a repeat is its own entry; `until` is inclusive. **(EV-4)** premiums and payouts (fixed dollars), with payouts placed in the insured's death year from the same death years `normalizeAssets` uses, so every run, Early death included, gets them right.
* **(EV-3) [src/engine/assets/step.ts](../../src/engine/assets/step.ts).**
  * `initialAssets` starts `loanEventNom` at 0 and `loanEventDeductibleNom` at `{}`.
  * `startOfYear`: the HELOC limit is set first (`loanLimitNom`, line ~260), then renovations are applied: `valueNom += addsToValueNom`, and on a cottage or rental `costNom += costNom` of the renovation; `improvementNom` and `inheritedNom` record them, and `growthNom` excludes them. A renovation in a downsize year applies to the new home. A renovation or tied cost whose property isn't held is skipped and its id goes to `noYearIds`. Events in `options.excludedEventIds` are skipped.
  * Every place that sums a loan's parts adds `loanEventNom`: `loanStartNom` (~169), what a sale owes (~188), the reset at a purchase or downsize (~228), base interest (~266, also reported as `eventInterestNom`), `loanMonths` start, room and write-back (~359, ~388, ~426), `loanEndNom` (~517) and `atSecondDeath` (~551, ~553).
  * `loanMonths(state, amounts, inputs, gapNom, surplusNom, eventGaps)`: `eventGaps` is `{ eventId, assetId?, rentalId?, amountNom }[]` in list order. Each month the living gap draws first (D4 order); then each event gap draws its tied HELOC, then every other HELOC in D4 order, never the investment part or a reverse mortgage. Draws add to that HELOC's `loanEventNom`, and a rental's renovation also to `loanEventDeductibleNom[rentalId]`. Repayments from money left over reduce `loanBalanceNom` and `loanEventNom` in proportion to their balances, and the deductible entries in proportion to `loanEventNom`. It reports, per event, what it couldn't cover.
  * A sale repays all parts (D14). When a rental is sold, its entries in every other HELOC's `loanEventDeductibleNom` are removed (the balance stays in `loanEventNom`).
  * The deduction: interest on each `loanEventDeductibleNom` entry is added to `bySpouse[o].interestDeductionNom` by the rental's owner shares, beside D20's (~267).
* **(EV-3) [src/engine/solver/yearSolve.ts](../../src/engine/solver/yearSolve.ts).**
  * `SolveOptions.excludedEventIds`, passed through `prepareYear` to `assets.startOfYear` and to the year's cash events.
  * Each cash event's money in joins cash in, placed by recipient through `saleProceedsByOwner`, widened to cash in by owner (`combinedShares`, step 6). A cost joins the need as `eventCostNom`, outside `spendNeedNom`. Event-part interest stays in the asset costs (`assetCashOutNom`).
  * In every year, working years included, savings may be drawn for event costs and event-part interest, as for purchase cash (A28's exception, EV6); the working-year draw goal is purchase cash plus event costs plus event-part interest.
  * What savings can't pay is assigned to purchase cash (A9), event costs, event-part interest, then living; the event-cost part goes to `loanMonths` as `eventGaps`.
  * **Judging:** solve the year with every event. If `loanMonths` reports an event cost it couldn't cover in full, solve again with the first `k` costs kept in list order, adding one at a time, so each kept cost is paid in full; the costs that don't fit go to `excludedEventIds`, and the final solve's figures are the year's. The "$X short" for a left-out cost is what was missing for it in the solve that first included it. `events.unaffordableNom` is their sum; nothing is added to `shortfallNom`.
  * `events.interestBorrowedNom` by EV8's formula; it is not in `shortfallNom`.
  * Fill `row.events` and the six `OwnedAssetYear` fields.
* **(EV-3) [src/engine/solver/incomeAssembly.ts](../../src/engine/solver/incomeAssembly.ts).** Add each spouse's taxable money in to their taxable income. (The rental deduction is in `step.ts`.)
* **(EV-3) [src/engine/project/runPath.ts](../../src/engine/project/runPath.ts).** Use `isShortYear`; `totalShortfall` adds `shortfallNom` and `unaffordableNom`. Collect `happenedIds`, `leftOutIds` and `noYearIds` for the notices.
* **(EV-3) [src/engine/results/compare.ts](../../src/engine/results/compare.ts).** `goals()` (~77) uses `isShortYear`, so the Goal 1 tile and the summary agree. **(EV-4)** `estateSummary` (~128) adds `payoutToBeneficiaryNom` as its own bar.
* **(EV-3) [src/engine/warnings/evaluate.ts](../../src/engine/warnings/evaluate.ts), [tips.ts](../../src/engine/warnings/tips.ts), [definitions.ts](../../src/engine/warnings/definitions.ts).** `isShortYear` at `evaluate.ts:110` and `tips.ts:290`. `event_left_out`, `event_interest_borrowed` and `event_no_year` (EV-3), `term_ends_before_death` (EV-4) and `early_death_skipped` (EV-6), with `DEFINITIONS` and `ORDER` entries as in the data contracts. D11's `borrows_against_property` also fires for `events.helocDrawnNom`.
* **(EV-3, EV-4) [src/engine/invariants.ts](../../src/engine/invariants.ts).** The household identity gains event money in, event costs paid, event HELOC draws and repayments (EV-3), and premiums and payouts (EV-4); the loan identity includes `loanEventNom`; the asset identity subtracts `improvementNom` and `inheritedNom` (~99).
* **(EV-4) [src/engine/project/death.ts](../../src/engine/project/death.ts).** Only `payoutToBeneficiaryNom`, added to the after-tax legacy and not to the probate base. Money owed to a spouse who has died goes to the survivor in `yearSolve`'s cash placement (EV5); after the second death, to the estate, with taxable money in on the final return.
* **(EV-6) [src/engine/stressTests/stressTests.ts](../../src/engine/stressTests/stressTests.ts).** `early_death` and `StressSizes.earlyDeathAge`, with EV12's selection and skip rules.
* **(EV-6) [src/engine/config/keys.ts](../../src/engine/config/keys.ts).** `planning.stress.early_death_age`.
* **(EV-7) [src/engine/README.md](../../src/engine/README.md), [assets/README.md](../../src/engine/assets/README.md), [solver/README.md](../../src/engine/solver/README.md), [project/README.md](../../src/engine/project/README.md), [stressTests/README.md](../../src/engine/stressTests/README.md), [warnings/README.md](../../src/engine/warnings/README.md).**

##### Config

* **(EV-6) [config/2026/planning.json](../../config/2026/planning.json)** and **[config/SOURCES.md](../../config/SOURCES.md).** `planning.stress.early_death_age` (value 70, `unit: 'age'`, `indexed: false`, source "author decision (EV12, 2026-12-22)"), validated by the author before the commit, so the "every bundled default validated" tests (`ui.test.tsx`, `settings.spec.ts`) pass and no "not checked yet" notice shows. **(EV-3)** `SOURCES.md` cites ITA s. 20(1)(c) for the rental deduction (a rule, no value). The design's Config contract row is added in the same EV-6 commit.

##### State and saved files

* **(EV-1) [src/state/draft.ts](../../src/state/draft.ts).** Add `'futureEvents'` to `ID_LISTS` (~28).
* **(EV-1) [src/state/persistence/planSchema.ts](../../src/state/persistence/planSchema.ts).** The per-scenario inputs keep `schemaVersion: z.literal(1)` and gain the optional fields. Rules, each with its message and path: a record with both a year and a `when` is refused; at most `MAX_FUTURE_EVENTS`; `atFirstDeath` and `joint_*` not allowed for one person; `heldYears` and the one-home check (~572, ~577) use `resolveWhen`.
* **(EV-1) [planFileSchema.ts](../../src/state/persistence/planFileSchema.ts), [storage.ts](../../src/state/persistence/storage.ts), [exportImport.ts](../../src/state/persistence/exportImport.ts), [src/state/scenarios.ts](../../src/state/scenarios.ts).** The file version becomes 3 (`planFileSchema.ts:29`; `scenarios.ts:32, 227, 251, 268`; `storage.ts:85, 120, 157`). `importPlan` and `isPlanFile` accept 2 and 3 and lift 2 to 3 in memory (`exportImport.ts:112`); `EXPORT_SCHEMA_VERSION = 3`. Keys: `STORAGE_KEY = 'rp.plan.v3'`, `V2_KEY = 'rp.plan.v2'`, `LEGACY_KEY = 'rp.plan.v1'`; read order v3, then v2 (copied to v3, left in place), then v1 (converted as today); backups `rp.plan.v3.backup` and `rp.plan.v3.backup.2`; the "newer version" message above 3; the `storage` event watches v3.
* **(EV-1) [src/state/store.ts](../../src/state/store.ts).** `nextId` (~454) also scans `futureEvents`. **(EV-5)** the `future` tab id (with `ICONS` in `AppSidebar.tsx`); add, update and remove events; removing a property removes its renovations and unties its extra costs; `copyToScenarios` (EV16), each checking every target scenario for the property a renovation needs, the 6-property cap and the 20-event cap ("No room"); `householdBlocks` (~961) also blocks for any event or property timing that names spouse 2 and for a joint policy.
* **(EV-5) [src/state/readiness.ts](../../src/state/readiness.ts).** Messages for: a missing required field (for example a renovation's "adds to value"); a renovation timed when its property isn't held; an age-timed event that breaks the one-home or 6-property rule after a shared edit.
* **(EV-5) [src/state/labels.ts](../../src/state/labels.ts).** `tabFor(path, draft)`: `futureEvents.*`, purchase, sale and downsize paths, and every path of a property not owned now go to `'future'`. Callers: `scenarioDifferences.ts:133, 146`, `MissingSections.tsx:17`, `WarningsList.tsx:15`, `HouseholdTab.tsx:308`, `ResultsTab.tsx:74`. Labels for every new field.
* **(EV-5) [scenarioDifferences.ts](../../src/state/scenarioDifferences.ts), [differenceKinds.ts](../../src/state/differenceKinds.ts).** Events matched by id, grouped under Future plans.
* **(EV-5) [src/state/categories.ts](../../src/state/categories.ts).** `life_insurance` gains `hiddenAtZero: true` (EV13).
* **(EV-5, EV-6) [src/state/samplePlan.ts](../../src/state/samplePlan.ts).** EV-5: one renovation and one inheritance. EV-6: the $60 a month in `life_insurance` becomes a single-life term policy on the older spouse, $250,000, $720 a year, end age 75, so the sample shows the Future plans tab and the Early death stress test.
* **(EV-7) [src/state/README.md](../../src/state/README.md).** The v3 keys and `futureEvents`.

##### Screens

* **(EV-5) `src/ui/tabs/FuturePlansTab.tsx` (new).** From the approved mockup `docs/designs/mockups/ux/future-plans.html` (EV18). The property editor uses the Assets card's sections, moved from `AssetsTab.tsx` (lines ~188-631: `Basics`, `Growth`, `Mortgage`, `Borrowing`, `Selling`) into `src/ui/tabs/PropertyEditor.tsx`.
* **(EV-5) [src/ui/tabs/AssetsTab.tsx](../../src/ui/tabs/AssetsTab.tsx).** Properties owned now only; no purchase, sale or downsize fields; the pointer lines; the A3 cap message counts properties on Future plans (~861).
* **(EV-5) [tabLabels.ts](../../src/ui/tabLabels.ts), [App.tsx](../../src/ui/App.tsx), [AppSidebar.tsx](../../src/ui/AppSidebar.tsx), [phone.tsx](../../src/ui/phone.tsx).** Future plans after Assets.
* **(EV-5) [src/ui/tabs/spendingTotals.ts](../../src/ui/tabs/spendingTotals.ts), [src/ui/results/differenceFormat.ts](../../src/ui/results/differenceFormat.ts).** Use `resolveWhen` for held years and sale years, and describe inherited and age-timed properties.
* **(EV-5) [src/engine/simulate/simulate.ts](../../src/engine/simulate/simulate.ts), [src/ui/charts/IncomeView.tsx](../../src/ui/charts/IncomeView.tsx).** The new `StrategyResult.rows` fields and their breakdown rows, with the two lines outside the totals.
* **(EV-5) [EstateTab.tsx](../../src/ui/tabs/EstateTab.tsx), [charts/charts.tsx](../../src/ui/charts/charts.tsx), [charts/data.ts](../../src/ui/charts/data.ts), [IncomeChart.tsx](../../src/ui/charts/IncomeChart.tsx), [ResultsTab.tsx](../../src/ui/tabs/ResultsTab.tsx), [WithdrawalsTab.tsx](../../src/ui/tabs/WithdrawalsTab.tsx).** The life insurance bar; one marker per event year beside the survivor marker.
* **(EV-5) [Goals.tsx](../../src/ui/results/Goals.tsx), [CompareScenarios.tsx](../../src/ui/results/CompareScenarios.tsx), [WarningsList.tsx](../../src/ui/results/WarningsList.tsx).** The Goal 1 line naming an event; the notices. **(EV-6)** "x of 3" or "x of 4"; ranking by share.
* **(EV-6) [ResultsTab.tsx](../../src/ui/tabs/ResultsTab.tsx), [WhatIf.tsx](../../src/ui/results/WhatIf.tsx), [StressTestChart.tsx](../../src/ui/charts/StressTestChart.tsx).** The Early death tab in `CHARTS` (~53, ~350), `STRESS_TEST_COLOURS` and `stressTestCombos` (~39, ~63).
* **(EV-6) [SettingsScreen.tsx](../../src/ui/settings/SettingsScreen.tsx), [names.ts](../../src/ui/settings/names.ts).** "Early death: age".
* **(EV-5) [src/ui/content/explanations.ts](../../src/ui/content/explanations.ts), [glossary.ts](../../src/ui/content/glossary.ts).** ⓘ notes for "adds to value", fixed dollars on a policy and how an event cost is paid (UX10).
* **(EV-5, EV-6) `src/ui/landing/shots/*.png`.** Retaken from the sample plan.
* **(EV-7) [src/ui/export/auditWorkbook.ts](../../src/ui/export/auditWorkbook.ts), [auditFile.ts](../../src/ui/export/auditFile.ts).** An Events sheet with each year's `row.events`; the Year by year sheet shows the two lines outside the totals. **(EV-7) [src/ui/README.md](../../src/ui/README.md).**

##### Tests

* **(EV-1) New: `tests/unit/when.test.ts`.** `resolveWhen` for every form: a dead spouse's age, care that never starts, an inclusive `until`, a draft with empty fields.
* **(EV-1) New: `tests/unit/futureEventsSchema.test.ts`.** Each schema and readiness rule refused with its message (both forms, the cap, one-person forms); **(EV-5)** the readiness messages, including a renovation whose year becomes invalid.
* **(EV-1) [persistence.test.ts](../../tests/unit/persistence.test.ts), [exportImport.test.ts](../../tests/unit/exportImport.test.ts).** v3 read order (v3, v2 copied and left, v1); a v2 file imports and lifts to 3; above 3 gets "newer version"; backups. **(EV-5)** a stored `life_insurance` amount loads unchanged and gives the same results.
* **(EV-2) New: `tests/fixtures/reference-plan-events/`** (`inputs.json`, `calculator/`, `expected-rows.csv`, `NOTES.md`): a made-up couple with a renovation on a home and on a rental with a HELOC, a cash and a property inheritance, a single-life term policy and a joint second-death policy (so Early death runs on the term policy), a repeating taxable money in, a cost that savings and HELOC room can't pay, and a year whose HELOC draws pay event-part interest. **New `tests/reference/referencePlanEvents.test.ts`**, comparing with `events: true`.
* **(EV-2) [tests/reference/referencePlan.test.ts](../../tests/reference/referencePlan.test.ts).** `ReferenceOptions.events?: boolean`, default off, leaving the four existing headers byte-identical; `differences` checks every `events` figure is 0 for plans without events.
* **(EV-3) New: `tests/unit/futureEvents.test.ts`.** Each kind's money in a hand-checked year; renovation value and tax cost on a home and a rental; the limit set before renovations; a renovation in a downsize year; an inherited property's tax cost; repeats, inflation on and off, taxable money in; EV5's survivor and second-death rules; in a stress run, a renovation on a property not held is left out.
* **(EV-3) New: `tests/unit/futureEvents.test.ts`.** The order (savings, the tied HELOC, other HELOCs in D4 order, never the investment part or a reverse mortgage, the living gap first) in a working and a retired year; all-or-nothing, several costs in list order, each repeat occurrence alone; the parts and repayments; the deductible map, its owner shares and the rental-sale transfer; EV8's formula on a worked example; borrowed interest a short year, not in `shortfallNom` or `totalShortfall`; the draw year not failing by itself; event-part interest in a working year from savings then the HELOC.
* **(EV-3) [compare.test.ts](../../tests/unit/compare.test.ts).** The Goal 1 tile and the summary agree on a plan with a left-out cost (`isShortYear`).
* **(EV-3, EV-4) [invariants.test.ts](../../tests/unit/invariants.test.ts), [warnings.test.ts](../../tests/unit/warnings.test.ts).** The identities with events and policies; the five notices and D11 for an event draw.
* **(EV-4) New: `tests/unit/lifeInsurance.test.ts`.** Premiums by policy type, never scaled by phase, survivor, care or Lifestyle creep, and kept when unpaid; term lapse and the end-age year; payout to the survivor in the death year and to a beneficiary outside probate; joint first and second death; a second-death premium after the first death.
* **(EV-3) [tests/property/helpers/randomPlan.ts](../../tests/property/helpers/randomPlan.ts), [tests/property/assets.test.ts](../../tests/property/assets.test.ts).** Not built: random event lists. The identities are checked on fixed plans (`futureEvents.test.ts`, `breakdownEvents.test.ts`). **(EV-1) [sharedFields.test.ts](../../tests/property/sharedFields.test.ts).** No event path is shared.
* **(EV-5) New: `tests/unit/futurePlansTab.test.tsx`.** List order, the Add menu, editing a sale from the tab, Assets no longer showing it, the left-out line on a row.
* **(EV-5) [scenarioDifferences.test.ts](../../tests/unit/scenarioDifferences.test.ts), [scenarioStore.test.ts](../../tests/unit/scenarioStore.test.ts), [compareScenarios.test.tsx](../../tests/unit/compareScenarios.test.tsx).** Events by id under Future plans; copy (added, replaced, "No room", a renovation's missing property, a property with its sale); **(EV-6)** ranking by share.
* **(EV-5) [tests/unit/ui.test.tsx](../../tests/unit/ui.test.tsx).** The Assets "Sell or downsize" cases (~424, ~1085, ~1335) move to `futurePlansTab.test.tsx`.
* **(EV-5) [tests/e2e/cross-tab.spec.ts](../../tests/e2e/cross-tab.spec.ts).** The breakdown's row count with the new rows. **(EV-1)** [session.spec.ts](../../tests/e2e/session.spec.ts), [sample.spec.ts](../../tests/e2e/sample.spec.ts), [landing.spec.ts](../../tests/e2e/landing.spec.ts) and [scenarios.spec.ts](../../tests/e2e/scenarios.spec.ts) use `rp.plan.v3`.
* **(EV-5) [tests/e2e/assets.spec.ts](../../tests/e2e/assets.spec.ts).** A sale year moved from Future plans. Adding events is covered by `futurePlansTab.test.tsx`; there is no browser test of its own.
* **(EV-6) [stressTests.test.ts](../../tests/unit/stressTests.test.ts).** Early death for a couple with a single-life and with a joint first-death policy; none for no policy, a second-death policy only, or one person; the largest policy in force, the tie rule, no policy in force at the age; skipped at or below the current age. **(EV-6)** [sample.spec.ts](../../tests/e2e/sample.spec.ts) and [landing.test.tsx](../../tests/unit/landing.test.tsx) figures, with the change named in the commit.
* **(EV-7) Timing.** The sample plan, and a plan of 3 scenarios each with a never-affordable yearly repeat, timed against the Performance targets on desktop and on the reference phone; the result goes in the stage's Status line.
* **Not changed:** every existing file under `tests/fixtures/`.

##### Documents

* **(EV-2) [AGENTS.md](../../AGENTS.md).** The Stage EV fixture exception (author, 2026-12-22): "Until the `stage-ev` tag, `tests/fixtures/reference-plan-events/` may be rebuilt only by a separate session working from the design, and each rebuild needs the author's approval. The author reviews `git diff tests/fixtures` before each commit. After the tag it is protected like the other reference plans."
* **(EV-6) This design.** The Config contract row for `planning.stress.early_death_age`.
* **(EV-7) This design.** The Screens entries for Future plans, Assets and Spending; the "changed by" markers listed under "Earlier text this stage changes" become "changed by"; the Status line says built; EVR-1 to EVR-7 stay open. **[concepts_brief.md](../../concepts_brief.md):** the amendment "built as Stage EV". **AGENTS.md:** `stage-ev` after `stage-ux` in the stage list.

#### Stage PU (purchases) files

Designed and built 2026-12-23. Behaviour: [Purchases that can't be paid (PU)](#purchases-that-cant-be-paid-pu).

| Commit | What | Gate |
|---|---|---|
| PU-1 | AGENTS.md gains the Stage PU exception (PU7). The separate session rebuilds the fixture. The engine and its tests change in the same commit, so the reference test never fails on `main`. | The author approves the rebuilt fixture before the commit |
| PU-2 | Screens, notices, the downsize limit, the audit workbook | PU-1 |
| PU-3 | Documents, markers, the timing check; tag `stage-pu` | The author reviews `git diff tests/fixtures config` |

**PU-1, engine:**

| File | Change |
|---|---|
| `AGENTS.md` | "Stage PU exception (author, 2026-12-23): until the `stage-pu` tag, `tests/fixtures/reference-plan-assets/` may be rebuilt only by a separate session working from the design, and each rebuild needs the author's approval. After the tag it is protected like the other reference plans." |
| `tests/fixtures/reference-plan-assets/` | Rebuilt by the separate session: inputs, calculator, expected rows, notes |
| `src/engine/assets/step.ts` | `startOfYear` takes the left-out property ids and skips their purchase, and both halves of a downsize |
| `src/engine/solver/yearSolve.ts` | Purchases join the judged costs, first; their unpaid part goes to `loanMonths` as an event gap; no purchase shortfall or debt is recorded; `events.leftOutAssetIds` and `leftOutNom` |
| `src/engine/types.ts` | `EventsYear.leftOutAssetIds`, `leftOutNom`; `EventCost.buysId` |
| `src/engine/invariants.ts` | Purchase shortfall is 0; a left-out property is not held |
| `src/engine/README.md`, `solver/README.md`, `results/README.md` | The new rule |
| `tests/unit/yearSolve.test.ts`, `workingYearsNoDraws.test.ts` | Their purchase-shortfall cases become left-out cases |
| `tests/unit/purchases.test.ts` (new) | Paid by savings; by a HELOC; left out; a downsize left out; a same-year sale and purchase; two costs in PU6's order; a rental's deductible interest; a later sale and renovation of a left-out property; each stress test judging for itself |

**PU-2, screens:**

| File | Change |
|---|---|
| `src/engine/units.ts` | `downsizeLimits` |
| `src/state/readiness.ts` | Refuses a downsize above the limit (PU4) |
| `src/engine/warnings/` | `event_left_out` also covers a property; the new `no_home_after_sale` |
| `src/ui/tabs/FuturePlansTab.tsx`, `PropertyEditor.tsx` | "Can't be paid · left out" on a property; the limit's message |
| `src/ui/results/Goals.tsx`, `src/ui/tabs/EstateTab.tsx`, `src/ui/charts/data.ts` | Goal 1 names the property; the purchase-debt lines go away |
| `src/ui/export/auditWorkbook.ts` | The purchase-debt line and step 6's text; left-out properties on Future plans |
| `tests/unit/` for each, `tests/e2e/` | A plan with a purchase it can't pay; a saved plan with a pricier downsize opens and names the field |

**PU-3, documents:** the markers "to be changed by PU, Stage PU" on A6, A9, G13, A28, EV6, EVR-5 and Alternative AJ become "changed by"; the Status line; AGENTS.md's stage list; the "How this works" brief drops to 14 entries.

#### Stage HW (How this works) files

Designed and built 2026-12-23. Behaviour: [How this works](#how-this-works-hw). Commits stayed on this computer until HW-4's approval (HW10).

| Commit | What | Gate |
|---|---|---|
| HW-1 | The content file, the page, its three ways in; About goes | The author's approval of this design |
| HW-2 | The links from goals, stress tests, warnings and the Estate chart | HW-1 |
| HW-3 | The "In your plan" marks | HW-1 |
| HW-4 | The direction checks, the final wording, documents; push and tag `stage-hw` | The author approves every entry's wording and tag |

| File | Commit | Change |
|---|---|---|
| `src/ui/content/howItWorks.ts` (new) | HW-1, HW-2 | The page's text, the 14 entries, and the typed link map |
| `src/ui/howItWorks/HowItWorks.tsx` (new) | HW-1, HW-3 | The page |
| `src/ui/howItWorks/marks.ts` (new), `src/ui/portfolio.ts` (new) | HW-3 | One function per entry: its mark from the inputs and rule values, or none. The portfolio's mix and return move out of `SavingsTab.tsx`, so both use one version |
| `src/ui/howItWorks/WhyLink.tsx` (new) | HW-2 | The "Why?" link |
| `src/ui/phone.tsx` | HW-1 | The Back, Escape and scroll handling moves into a hook that `FullScreenEditor` and the page share |
| `src/ui/App.tsx` | HW-1 | The footer link is renamed; a context opens the page at an entry; `About` goes |
| `src/ui/landing/About.tsx`, `ABOUT` in `content/landing.ts` | HW-1 | Removed |
| `src/ui/landing/Landing.tsx`, `src/ui/tabs/ResultsTab.tsx` | HW-1 | The other two ways in |
| `src/ui/results/Goals.tsx`, `WhatIf.tsx`, `WarningsList.tsx`, `src/ui/tabs/ResultsTab.tsx` | HW-2 | The links |
| `src/ui/styles.css`, `src/ui/README.md` | HW-1 to HW-3 | The page's styles, with the named sizes and colours (UX16) |
| `AGENTS.md` | HW-1, HW-4 | HW9's rule; the stage list |
| `tests/unit/howItWorks.test.tsx` (new) | all | Every entry has all its texts, decision ids that exist in this document, and a test file that exists; no typed $ or % figure, and no "you should"; every "either" gives both ways; marks on and off, for a couple and one person; the map covers every warning code; Close, Escape and Back; slider moves kept |
| `tests/unit/landing.test.tsx`, `tests/e2e/landing.spec.ts` | HW-1 | Look for the page, not the About dialog |
| `tests/e2e/how-it-works.spec.ts` (new) | HW-2 | From a goal to its entry and back to the same chart; no sideways scroll on a phone |

#### Stage HC (changes to the home) files

Built 2026-12-23. Behaviour: [Changes to the home (HC)](#changes-to-the-home-hc). Pushed and tagged `stage-hc` after HC-3's approval.

| Commit | What | Gate |
|---|---|---|
| HC-1 | The sources, the inputs and file version 4, the engine, and the sixth reference plan from the separate session, in one commit | The author's approval of this design; the author approves the reference plan before the commit |
| HC-2 | The forms, the timeline, the notice, totals, the audit workbook | HC-1 |
| HC-3 | "How this works" wording, documents, markers, the timing check; push; tag `stage-hc` | The author approves the wording and reviews `git diff tests/fixtures config` |

**HC-1, inputs and engine:**

| File | Change |
|---|---|
| `config/SOURCES.md` | The rules without numbers listed above; no config value changes |
| `src/engine/types.ts` | The new inputs, the `rent_out` event, `housingRentNom` |
| `src/engine/units.ts` | The `rent_out` event, the later sale and its costs, housing rent |
| `src/engine/assets/step.ts` | The change of kind and tax cost; HC4's skip; rent only while a rental |
| `src/engine/solver/yearSolve.ts` | Housing rent in the year's cash out |
| `src/engine/invariants.ts` | HCR-4's check; no housing rent while a home is held |
| `src/state/persistence/planSchema.ts`, `planFileSchema.ts`, `storage.ts` | The fields' rules, version 4 and its key (HC8) |
| `src/state/readiness.ts`, `labels.ts`, `differenceKinds.ts`, `store.ts` | Empty fields, names, differences between scenarios, copying (EV16) |
| `tests/fixtures/reference-plan-home/` (new) | A couple whose home is rented out in the year they buy another; the first is sold later; the second is downsized, then sold, then rent is paid to the end. By the separate session |
| `tests/reference/referencePlan.test.ts` | Compares the sixth plan |
| `tests/unit/homeChanges.test.ts` (new) | The tax cost at the move; interest before and after; a HELOC kept; HC3; HC4; HC6; rent stopping for care and for a new home; death as a rental; a sale at the first death before the move |
| `tests/unit/` storage and schema tests | A version 3 save opens unchanged, and stays in place |

**HC-2, screens:**

| File | Change |
|---|---|
| `src/ui/tabs/PropertyEditor.tsx` | Three choices, the later sale, "Where you live from …" |
| `src/ui/tabs/FuturePlansTab.tsx`, `AssetsTab.tsx` | Rows, the Add menu, the notice and its buttons |
| `src/ui/tabs/SpendingTab.tsx`, `spendingTotals.ts` | Housing rent; a rented-out home's costs |
| `src/ui/results/`, `src/ui/charts/data.ts`, `src/ui/howItWorks/marks.ts` | Left-out steps, the income table, difference names, marks |
| `src/engine/warnings/` | The wider notice |
| `src/ui/export/auditWorkbook.ts` | Housing rent, the move, the later sale |
| `tests/unit/` for each, `tests/e2e/` | Both cases from feedback, entered on a computer and a phone |

**HC-3, documents:** `src/ui/content/howItWorks.ts` (entry 12 and "Not in the planner"); the markers "to be changed by HC, Stage HC" on A2, EV16, IF3, PU5 and BA-2 become "changed by"; the Status line; the engine's README files; AGENTS.md's stage list.

### Verification Plan

*   **Compilation/Build**: `npm run typecheck` and `npm run build` succeed.
*   **Unit Tests**: `npm test` passes, including every tax fixture, the reference plan and the property tests.
*   **Static Analysis & Linting**: `npm run lint`, `npm run format:check` and `npm run config:check` pass.
*   **Test Coverage Requirement**: from the `stage-2` tag (CI sets `ENFORCE_COVERAGE`): 90% branches for `src/engine/**`; 80% for `src/state/**` and `src/worker/**`; 70% for `src/ui/**`, with screen tests written with React Testing Library in happy-dom.
*   **E2E/Integration**: `npm run test:e2e` passes in Chromium, including the no-network test.
*   **Fixtures**: before each stage tag, the author reviews `git diff tests/fixtures config`.
*   **Paid-tool comparison (manual, before stage 8)**: not recorded; no file was made. Any difference the tools' assumptions don't explain is investigated before stage 8.
*   **Performance (manual, before stage 8)**: results within 1 second and tips within 2 seconds of the end of the 500 ms pause after the last edit, on the reference machine; no main-thread task over 50 ms while a run is in progress (Chrome DevTools Performance panel).
*   **Stage 8 (people)**: the author judges each tester against the [Success Criteria](#success-criteria-for-version-1).

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
