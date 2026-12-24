# ui

## Overview

The screens (design files 45–50; [Screens](../../docs/designs/retirement-planner.md#screens)):
the app shell, eight tabs, Settings, the result views and charts. Screens read the plan store with
`usePlan` and write through its actions; money is shown in today's dollars.

## Interface

- `App.tsx`: the header (the household's names, the scenario control, and the plan menu:
  Start a new plan (after a confirm, New's steps), Load sample plan, Import, Export, which
  downloads the plan as a file (AR2-X1), and Settings; on Settings its own header with Back to
  plan), the save notices (stage 7), the config notice, the sidebar of tabs, the landing page
  and New's steps for an empty plan (UX4), and the footer with "How this works".
- `planButtons.tsx`: `SampleButton`, `NewPlanButton`, `ImportButton` (each replacing an open
  plan only after a confirm, AR2-X2), `ReplacesAll` and `useEmptyPlan` (no birth year, no
  balance and no name entered, in every scenario).
- `howItWorks/` (HW1 to HW11): `HowItWorks`, the page over the app that says what makes the plan
  a sketch and explains the author's choices; `marks.ts` says what each entry touches in
  the open scenario, from inputs only; `context.ts`'s `useOpenHow` opens it, at an entry or the top; `WhyLink` is the "Why?"
  link on goals, stress tests, warnings and the Estate chart (`LINKS` says which has one). Its
  text is in `content/howItWorks.ts`.
- `landing/`: `Landing` (the landing page; its text is in `content/landing.ts`, its images in
  `landing/shots/`, made by `npm run landing:shots`), `NewPlanSteps` ("Just me" or "The two of
  us", then the names; Start calls the store's `startPlan`).
- `theme.ts` and `ThemeChoice.tsx` (UX26): light, dark or automatic. `startTheme` (called by
  `main.tsx`) and `chooseTheme` set `data-theme` on the page, which `dark.css` reads; `useTheme` is
  for what colours can't reach, such as the landing pictures. `public/theme.js` applies the same
  rule before the first draw; a test holds the two together.
- `tabLabels.ts`: `TABS` and `TAB_LABELS`, the tabs' names in order (UX11).
- `tabs/`: `HouseholdTab`, `SavingsTab`, `AssetsTab` (Stage A: the asset table, Add asset up to 6;
  each asset's form is `PropertyEditor`, shared with Future plans; Stage D: Add asset offers a home, cottage
  or rental only, each with "Borrowing against it" and mortgage renewals; a vehicle or "other"
  asset from a file still edits), `SpendingTab` (the stage boxes from before retirement to the later years; Total spending, each stage's living and asset costs from `spendingTotals.ts`, with its table behind a link, UX18; Care at the end of life, a row per spouse, with a Care column in Total spending, Stage C; the asset-costs notice, A4), `WithdrawalsTab` (Retirement income: the year's breakdown, with rent,
  sales, asset costs and purchases), `EstateTab` (the property lines point to Assets),
  `ResultsTab`.
- `scenarios/ManageScenarios.tsx` (Stage SC, SC17): the header's two scenario dialogs. Create
  Scenario asks for a first name; Manage Scenarios lists each scenario with Load, Rename, Clone and
  Delete.
- `settings/SettingsScreen.tsx`: a section list with badges, the filters and search, and one
  section at a time (AR2-T1); `SECTIONS` places every shown key once (`HIDDEN` leaves out the
  placement presets); `FILTER_UNCHECKED` is the focus value that opens the unchecked list.
  Credits and returns are tables; single values can be changed (Enter or leaving the field
  applies). `settings/names.ts`:
  `RULE_NAMES`, `ruleName` (plain names, never config keys).
- `results/`: `WhatIf` (`WhatIfGoal`, Goal 3, WI7; `WhatIfPanel`, the Charts card's What if tab, WI8: a row for the plan and each stress test, and total savings by year from
  `charts/StressTestChart.tsx` with a table view),
  `CompareScenarios` (Stage SC: a column per saved scenario and "What differs", formatted by
  `differenceFormat.ts`, whose `CHOICE_NAMES` the input tabs build their options from),
  `MissingSections` (what is missing, by tab, AR-W4), `Adjusters` ("Adjust to meet your goals": the retirement age,
  spending and legacy goal sliders, held until "Update" edits the plan itself, RA1–RA4, RA9), `Goals` (with the purchase
  shortfall line), `UpdatingState` and
  `StatusLine`, `ResultsBadge`,
  `WarningsList` (each warning's text, its tips with links to their inputs, the notes, and
  "Finding tips…" until the tips arrive), `ConfigNotice` (notices only when they apply, UX7), `IntegrityError`,
  `AuditDownload` (the audit workbook button, A17), `ResultsBar` (PH3, RA6: the bar at the
  bottom of every input tab).
- `results/` helpers: `goalStatus.ts` (how many goals are met), `shortYear.ts` (why a year is short,
  RA14), `leftOut.ts` (a property the run left out), `DollarsChoice` (today's or future dollars, RA10).
- `phone.tsx` (`useOnePersonWide`: Household shows one person at a time; stage PH, decisions PH1 to PH9): `useFullScreenLayer` (Escape, Back and no scrolling
  underneath, for a layer that fills the screen), `usePhone` (the 760-pixel media query the styles
  use; false in tests unless mocked), `FullScreenEditor` (PH5: Done, back, Escape and the phone's
  back gesture all close it) and `PhoneFold` (PH7: a long note folded under a summary). The
  header's plan menu is `PlanMenu` in `App.tsx` (PH1); on a desktop its wrappers are
  `display: contents`. Accounts, assets and spending groups switch to list rows on a phone
  (PH4); the phone styles are the last blocks of `styles.css`.
- `charts/`: `YearSlider` (a slider inset to a chart's x axis, AR-W5; `incomeInset(width)`,
  `AREA_INSET`), `charts.tsx` (balances, tax, estate in recharts), `IncomeChart.tsx` (the income
  chart in SVG; sales are markers, A15; where the money went and any shortfall as bands, A18),
  `IncomeView.tsx` (the chart, slider, legend, account bars and the balancing `Breakdown`, shared
  by Retirement income and Results, A18; a year with future plans links to them, G-EV10), `AccountBars.tsx` (the chosen year's drawdown, one bar per
  account type, with a y axis and Play and Pause, A16), `heldScale.ts` (the income chart's and account bars' scales held for the visit: `roundTop`, `useIncomeTop`, `useHeldTop`), `data.ts` (chart rows in today's dollars, `drawdownRows` for the account bars: rent
  and sales as income sources, and Property, Mortgages, and HELOC and reverse mortgage
  in the estate steps; Stage D's "Borrowed against property" as money in, a band
  on top of the income chart's sources in `LOAN_COLOUR`), `ChartTable`.
- `export/`: `xlsx.ts` (a small .xlsx writer: sheets, formulas, styles, a stored zip),
  `auditWorkbook.ts` (the audit workbook's sheets and formulas, A17; Stage D: the year's
  borrowing, each loan's columns rolled forward on Assets when the plan borrows, and what is owed
  on the Estate sheet), `auditFile.ts` (gathers
  the run's inputs and rules and names the file like the plan file, with `exportFileName`).
- `AppSidebar.tsx`: the tabs and the version on a desktop (UX17). `portfolio.ts`: the whole
  portfolio's mix and expected return.
- `inputs/`: `AgePicker` (`RetirementAgePicker`, `LifeExpectancyPicker`), `PhaseAgePicker` (UX12),
  `LinkIcon` (the shared-field mark, UX8), `useSelectOnTab` (selects a number when tabbed into), `Field`, `TextInput`, `CurrencyInput`, `PercentInput`, `AgeInput`, `SegmentedChoice`.
  `FormRows` is the one form layout (IF1, `docs/designs/mockups/ux/forms.html`): `FormSection`,
  `SelectRow`, `ChoiceRow`, `SwitchRow`, `WhoRow`, `Nested`, `SumBox`, `CardChoice`. A `Field` inside
  `.rows` lays itself out as a row; elsewhere its label stays above.
- `EditorSheet.tsx` (IF2): `Sheet` (side panel, bottom sheet on a phone) and `EditorPanel` (the same,
  full screen on a phone).
- `content/`: `glossary.ts`, `explanations.ts`, `disclaimer.ts`. `common.tsx`: `Section`,
  `Strip`, `useRule`, `RuleValue`, `useSpouseName`, `CLASS_COLOURS`, `SOURCE_COLOURS`.
- `styles.css`: the mockups' look (design: Look and feel). Fonts are bundled through
  `@fontsource` and imported in `main.tsx`. `config.ts`, `rules.ts`, `hooks.ts`: rule values and conversions.

## Invariants

- Wording is conditional and never "you should" (design: Advice wording).
- One person (Stage S): `plan.spouses.length === 1`. Household has "Just me" / "The two of us"
  with the refusal list and links, one card ("You") and "Paid to you as a survivor"; Savings and
  Assets have no owner choice; Estate has no survivor section; Retirement income one CPP and OAS row;
  Results and the audit workbook show one person's columns. A person with no name is "You".
- `[inputs/Field.tsx]` An empty field shows its message only after it is edited or linked to.
- `[tabs/WithdrawalsTab.tsx]` The options row has a fixed height and the Updating label overlays
  the content, so switching strategy never moves the chart or the breakdown.
- `[tabs/WithdrawalsTab.tsx:Difference]` Only the after-tax legacy difference is coloured, and not
  when tax and legacy move in opposite directions.
- A new named colour in `theme.css` or `styles.css` needs a value in `dark.css`; a test checks.

## Side Effects

- `theme.ts` keeps `rp.theme` in localStorage (`light` or `dark`; nothing for automatic).
- `landing/Landing.tsx` writes `rp.disclaimer.seen` in localStorage when Sample, New or
  Import is used (failures are ignored); nothing reads it now. `App.tsx`
  focuses the input a link points to: one frame after the tab opens, the element with that
  `data-path`, whose first input, select or button takes the focus. A `Section` whose
  `focusPaths` holds the link's path opens first. `tabFor` (in `src/state/labels.ts` since Stage SC) sends start ages and conversion ages
  to Retirement income.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`
- Unit tests: `tests/unit/ui.test.tsx`; journeys: `tests/e2e/*.spec.ts`

## Future plans (Stage EV)

- `tabs/FuturePlansTab.tsx`: the timeline by year, the
  grouped Add menu and the editor sheet (a bottom sheet on a phone), from the approved mockup
  `docs/designs/mockups/ux/future-plans.html` (EV18). `inputs/TimingInput.tsx`: a year or a
  spouse's age, for every timing.
- `tabs/LifeInsurance.tsx`: the policies, on Spending (EV21), with their wording and yearly
  premiums from `src/state/policies.ts`. `tabs/AlsoIn.tsx`: copying to other scenarios (EV16).
- Assets lists only what is owned now; its form is shared (`AssetEditor`, `Selling` in
  `tabs/PropertyEditor.tsx`).
- Results: event lines in the breakdown and chart, a life insurance bar in the Estate chart,
  event-year markers (`chartMarkers`), the Goal 1 line naming the event behind a short year, and
  the Early death test in Goal 3 and its chart tab.
- `export/inputsSheet.ts`: the Inputs sheet (A17), by tab with the labels of `state/labels.ts` and units.
- `export/auditWorkbook.ts`: the Future plans sheet and the Year by year columns for premiums and
  the two lines outside the totals.
- `keyboard.ts` (PH11): `followVisibleArea()` keeps the visible part of a phone's screen on the page's
  root, so pop-ups stay above the keyboard.
- `Logo.tsx` (UX15): the app's logo, from `public/logo.svg`.
