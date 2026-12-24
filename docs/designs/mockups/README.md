# Mockups

The author's mockup canvas "Retirement planner screens" (2026-11-19), copied from its claude.ai
artifact on 2026-11-24. Each `.dc.html` file is one screen; `canvas.json` lists them in order.
They are part of the design: see [Screens](../retirement-planner.md#screens), Look and feel.
The files open only in the canvas (they use its runtime); read them as HTML for the markup,
styles and wording. Numbers in them are illustrative.

| File | Screen |
|---|---|
| `Main.dc.html` | 1. Household tab |
| `Investing.dc.html` | 2. Savings tab |
| `Spending.dc.html` | 3. Spending tab |
| `Withdrawals.dc.html` | 4. Withdrawals tab |
| `Estate.dc.html` | 5. Estate tab |
| `Results.dc.html` | 6. Results tab |
| `Settings.dc.html` | 7. Settings |
| `FirstRun.dc.html` | 8. First run: empty plan and disclaimer |
| `States.dc.html` | 9. Updating and error states |
| `Assets.html` | 10. Assets tab (Stage A). Drawn 2026-11-26 and approved by the author; a plain HTML page that opens in any browser, not a canvas file |
| `Phone.html` | 11. Phone layout for every screen (BD10). Drawn 2026-12-08 with the sample plan and approved by the author the same day (PH1 to PH9); a plain HTML page |

## Stage UX (simpler screens), in `ux/`

Plain HTML pages that open in any browser through a local web server (the charts read
`sample-data.js`). Numbers come from the sample plan run through the engine.

| File | What it is |
|---|---|
| `ux/results-a.html`, `results-b.html`, `results-c.html` | First three Results directions (2026-12-18); not chosen |
| `ux/shadcn-a.html`, `shadcn-b.html`, `shadcn-c.html` | Results in three shadcn/ui themes (2026-12-18); not chosen |
| `ux/shadcn-d.html` | Results in the blue look: **approved 2026-12-18** (UX13, UX14) |
| `ux/spending.html` | Spending: **approved 2026-12-18** |
| `ux/assets-home.html` | Assets, the Home form: **approved 2026-12-18** |
| `ux/household.html` | Household: **approved 2026-12-18** |
| `ux/landing.html` | The landing page: **approved 2026-12-18** |
| `ux/forms.html` | Every input form in one layout (`#buy`, `#sell`, `#asset`, `#money`, `#life`, `#pension`, `#household`): **approved 2026-12-23** (IF1 to IF5); replaces the form layouts in `assets-home.html`, `household.html` and `future-plans.html` |
| `ux/home-changes.html` (`#downsize`, `#rental`, `#timeline`) | Selling the next home after a downsize, renting out the home and selling it later, where you live next, and the "no home" notice. Approved 2026-12-23 |
| `ux/life-insurance.html` (`#section`, `#policy`, `#total`) | Life insurance as a section on Spending: the premium and the benefit together, and the premium in Total spending. Approved 2026-12-23 |
| `ux/winters-away.html` (`#menu`, `#form`, `#list`) | Winters away on Future plans: its place in the Add menu, the form and the timeline row. Approved 2026-12-23 |
| `ux/phone-header.html` | The phone header: option 2, the scenario bar, **approved 2026-12-23** (PH10) |
| `ux/logo.html`, `logo-sun.html`, `logo-dark.html` | Logo options: number 6 in `logo-sun.html`, the same on light and dark, **approved** (UX15) |
| `ux/how-it-works.html` | The "How this works" page, 14 entries since Stage PU; drawn 2026-12-23, layout **approved** the same day (each entry's wording is approved separately, before release) |
| `ux/feedback-spending.html`, `feedback-retirementincome.html`, `feedback-estate.html`, `feedback-resultsa.html`, `feedback-resultsb.html` (style: `feedback.css`) | The author's feedback of 2026-12-23: header, results bar, version, Spending, Retirement income, Estate, and two layouts for the Results sliders. **Approved 2026-12-23** with the sliders of `feedback-resultsa.html` (UX17 to UX21); `feedback-resultsb.html` was not chosen |
| `ux/text-lists.md` | Keep / move / remove for every screen's text: **approved 2026-12-18** |
| `ux/dark-mode.css` | Dark mode colours, laid over the real app for review. Approved 2026-12-24; built as `src/ui/dark.css` (UX26) |
| `ux/shadcn.css`, `mockup-charts.js`, `sample-data.js` | Shared styles, chart drawing and sample numbers |

Once approved, these replace the 2026-11-19 mockups' look and these screens' layouts and wording.

