# "How this works" page: brainstorm review

**Mode:** Brainstorm. **Date:** 2026-12-23. **Target:** the feature concept for a "How this works" page that replaces "About this planner".

**Verdict.** Worth building, as about 15 entries, not 30 or more. Length can be controlled. The larger danger is an entry that is out of date, because readers will trust it. One of the two examples behind the idea already is: the life insurance payout has mostly been fixed.

**How this was checked.** Seven reviewers read the code and design. The compiler then re-read the sources behind the main claims. Nothing was run: no engine, tests or browser. Anything resting on one reviewer, or on reasoning alone, is marked.

"Design" means `docs/designs/retirement-planner.md`; "design:732" means line 732 of it. Engine paths are under `src/engine/`, screen paths under `src/ui/`.

## Reviewer status

| Reviewer | Status |
| --- | --- |
| `egm-design` | completed |
| `egm-codebase-details` | completed |
| `egm-zoom-out` | completed |
| `egm-comprehension` | completed |
| `egm-implementation-readiness` | completed |
| `egm-structural` | completed |
| `egm-inventive-catalyst` | completed |

**Counts after removing duplicates:** 3 Blockers, 8 Major, 6 Minor.

---

## 1. Objections

### Blockers

#### B1. The inclusion rule does not limit length, and nobody can test it

- **Evidence.** "By a noticeable amount" has no threshold, and "makes people ask why" has no source. Read literally, the rule admits most of the A, D, C, WI and EV decisions, plus the Non-Goals (design:247-301) and Known gaps (design:3214-3239). One reviewer counted 31 candidates and about 27 after merging. Testers already called the app "busy, complicated, too much to read" (`concepts_brief.md:268`).
- **Suggested resolution.** A full entry must pass all three tests:
  1. The author chose it; the law or the user's own input did not settle it.
  2. It could plausibly change a goal, or move tax or legacy visibly, or a real person has asked about it.
  3. The screen where the question comes up does not already answer it.
- Decisions that answer the same reader question share one entry. Everything else gets one line under "Not in the tool".
- The approved entry table (section 2) then becomes the rule in practice: an entry is in because the author approved its row.
- **Result:** 15 entries, about 75 words each. With the limits, the yearly steps and the one-line list, the page is about 1,600 words.

#### B2. A link test proves an entry exists, not that it is true

- **Evidence: the insurance example is out of date.** Since EV20 (2026-12-23), the longer-life stress adds its years only to the last survivor, "so a policy that pays at it still pays" (design:732; `stressTests/stressTests.ts:113-137`). A test covers this (`tests/unit/stressTests.test.ts:244`).
- **What can still go missing.** The payout is made only if the insured is under the policy's end age in the year they die (`units.ts:540`). So it can still vanish when the policy pays at the *last* death and ends during the added years: a policy on the last survivor, a joint second-death policy, or a one-person plan. This comes from reading the code; no test was found that covers it.
- **Other text has already drifted.** See section 3: "three bad-luck tests", "not shown in version 1", "runs your plan three times".
- **Suggested resolution.**
  - Each entry stores its decision ids, out of sight of the reader.
  - Each entry that describes behaviour names a test that proves that behaviour.
  - AGENTS.md gains one rule: a change to a cited decision updates its entry in the same commit.
  - Optional and stricter: a test fails when a cited design row changes, until the entry is approved again.

#### B3. "Better, worse or either" does not say better at what

- **Evidence.** Tax and legacy can move in opposite directions; the app already has a sentence for that (`content/explanations.ts:179-180`). "Worse" could mean real life is harsher, the result is too gloomy, or the choice is a bad one. Some decisions are scoring rules with no real-life version, such as "borrowing counts as covered" (D11).
- **Suggested resolution.** Use one fixed sentence: "Real life would likely leave you with **more** / **less** than shown", or "It could go either way: more if…, less if…".
  - Name the measure (spending covered, tax or legacy) when they differ.
  - Allow a fourth value: "This is how the tool scores a plan, not a forecast."
  - Say once that directions cannot be added together.
  - An "either" with no condition is not allowed. It tells the reader nothing.

### Major

#### M1. Many of the "whys" are not recorded

- **Evidence.** Several rows say only "Author, date". There is no reason for the HELOC rule the author named (D21, design:537), for borrowing counting as covered (D11, design:527), or for how the stresses are paired (WI11, design:646, "paired as the author chose"). A search of the repository's documents found none for D21 either.
- **In section 2:** 6 of 15 entries have a recorded reason, 7 have part of one, and 2 have none.
- **Suggested resolution.** One short sitting with the author over those 9 rows, before any drafting. Do not take facts from `concepts_brief.md` alone: its lines 103 and 674 list the CPP death benefit, which the design leaves out (design:256, 931).

#### M2. A link to the page would lose the reader's place

- **Evidence.**
  - Screens are one stored value, with no addresses (`src/state/store.ts:60`, `:895`).
  - The chosen chart and dollars view live inside Results (`tabs/ResultsTab.tsx:373-375`), as do slider moves not yet applied (`results/Adjusters.tsx:180`). Leaving the tab drops them.
  - Settings' "Back to plan" always goes to Household (`App.tsx:442`).
  - Only the phone editor handles the browser's Back button (`phone.tsx:73-82`), so Back from this page would probably leave the app (not tried).
  - With no plan, every view except Settings shows the landing page (`App.tsx:386`). An unknown view falls through to Settings (`App.tsx:240`).
- **Suggested resolution.** Show the page over the current screen, which stays loaded but hidden and inactive. Close, Escape and the browser's Back return to the same warning, goal or chart. On opening, move focus to the entry's heading. Charts drawn while hidden need a check.
- A shareable web address for each entry would be new scope.

#### M3. "In your plan" is undefined and could become a second rules engine

- **Evidence.** "You have a HELOC" is an input. "This plan borrows on it" is a result, and results can be missing or out of date. Only the open scenario's inputs are at hand (`src/state/store.ts:99-105`, one reviewer).
- **Suggested resolution.**
  - One yes/no check on inputs per entry, for the open scenario, named when there are two or more.
  - Future purchases count: "Your plan includes a rental from 2035."
  - Result-based marks come later, if at all, and only read existing results or warnings.
  - Entries that touch every plan say "Affects every plan" instead of carrying a mark.

#### M4. Marks and exclusions pull against "nothing is hidden, nothing is safe to ignore"

- **Evidence.** Marking some entries makes the rest look skippable. The biggest limits (steady returns, set death ages) apply to everyone and would carry no mark. Any inclusion rule also leaves things out.
- **Suggested resolution.** Put "Affects every plan" first. Say once: "A mark shows what is in your plan today. Other entries can matter if your plan changes." End with the "Not in the tool" list, and say the page is not a complete list.

#### M5. The page reverses written decisions and touches the open disclaimer question

- **Evidence.** UX10 sends how-it-works text to ⓘ notes and removes the rest (design:689). UX4 defines the About link (design:683). The disclaimer and FSRA check, O20, is still open (design:342).
- **Suggested resolution.** Add dated decisions amending UX4 and UX10. The split: an ⓘ says what this field or figure is; the page says why, and how far off it could be. Keep "not advice", "Ontario only" and the privacy line at the top. Add the page to what O20 must review.

#### M6. It could add one more copy of the same explanations

- **Evidence.** "Same return every year" is already in eight places: `content/disclaimer.ts:3`, `content/landing.ts:48` and `:62`, `results/Goals.tsx:96`, `tabs/ResultsTab.tsx:426`, `tabs/SavingsTab.tsx:964` and `:1080`, and `export/auditWorkbook.ts:1001`. The yearly steps are in the workbook (`auditWorkbook.ts:1061-1093`).
- **Suggested resolution.** One content file, `src/ui/content/howItWorks.ts`, owns each full explanation. Other screens keep one short line and a link. Section 3 lists what moves.

#### M7. Numbers can be stale, or disagree with the plan

- **Evidence.** Users can change rule values and stress sizes in Settings (WI9). Old results stay on screen while new ones are worked out. The tool never runs "without this decision", so few entries can show the size of an effect.
- **Suggested resolution.** The first version shows direction, plus rule values and stress sizes read *with the plan's own changes* (`useRule` and `useStressSizes` already do this). Leave plan dollar figures on Results, where the reader came from. If they are added later, show them only when results are up to date. Never add engine runs just to size an entry.

#### M8. Links need a complete map, and most warnings do not need one

- **Evidence.** There are 16 warning codes (`warnings/definitions.ts:241-258`), and several explain themselves. Warnings already carry one or more links to inputs (`results/WarningsList.tsx:30-46`).
- **Suggested resolution.** Keep a typed map in `src/ui/content/` from every warning, goal and stress test to an entry, or to an explicit "none". A new warning then fails the type check until someone chooses. This is stronger than the proposed test, and keeps screen text out of the engine.
- Show at most one link each, worded as the question: "Why does the plan do this?" Suggested targets are at the end of section 2.

### Minor

1. **Titles.** "Decision" is the author's word. Title entries by what the reader noticed: "Money borrowed to invest is never paid down".
2. **Jargon.** Define on first use, or avoid: deemed income, final return, probate, clawback, event part, solve, draw.
3. **Advice wording.** End some entries with "A question an advisor could answer: …", never an instruction. Not on all 15.
4. **"Sketch" can undersell the tool.** Say what is worked out exactly (tax rules and arithmetic on what was entered) and what is uncertain (markets, lifespans, future rules).
5. **Tests that must change.** `tests/unit/landing.test.tsx:94` and `tests/e2e/landing.spec.ts:22-23` look for the About dialog.
6. **Wording tests.** Reject typed `$` and `%` figures and "you should" across all entry text.

---

## 2. Candidate entries

### How to read this table

- **Direction** compares real life with what the tool shows. Every direction is the reviewers' reasoning, **not a recorded fact**. The author should confirm each one; those about tax may need an outside check.
- **Reason:** "Recorded" quotes the design. "Partial" means only part of the choice is explained. "Missing" means none was found.
- **In your plan** names the input that would switch the mark on.

### Affects every plan

| # | Entry (decisions) | What the tool does | Reason | Direction | Number available | In your plan |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **The same return and inflation every year** (O3, O1, RA10) | Every investment type earns one fixed return each year, less fees, and prices rise at one fixed rate. A safer mix shows only its lower return. `invest/returns.ts:40-49` | **Recorded.** Random returns need "volatility and correlation figures to source and validate" and are "harder to trace, test and explain" (design:2421). One inflation rate is "simpler to test and explain" (design:2480) | **Either.** Less if bad years come early in retirement; more if markets do better | Stress test results; the rates in use | Every plan |
| 2 | **You die at the ages you set** (design:845; Risks, design:3093) | Each person dies at the end of the year they reach their target age, and the plan stops at the last death. | **Partial.** "Accepted; 25%-survival default" (design:3093) | **Either.** A longer life costs more and usually leaves less; a shorter one the reverse | Bad timing and Lifestyle creep add years | Every plan |
| 3 | **Spending changes only in set steps, and care is there only if you add it** (O27, survivor share, C1, C2) | Spending drops at two set points after the first retirement, and to a set share after a death or while one of a couple is in care. Care costs appear only when turned on. `project/spendingNeed.ts:13-45` | **Partial.** Survivor share: "about 1/√2 ≈ 71%… to keep the same standard of living" (design:1646). Care "follows the death age, as every other end-of-life rule does" (C1). **Missing:** why spending slows, and by how much (design:1606) | **Less** if spending does not slow, or care is needed and not entered | No effect figure | Every plan; add a line when no care is entered |
| 4 | **CPP is the figure you enter** (O10) | Uses the entered estimate, or the average if blank, adjusted for the start age. It is not lowered for stopping work early. `benefits/cpp.ts:20-46`; `src/state/readiness.ts:93-97` | **Missing.** The design records only "user estimate plus help note" (design:332) | **Less** for someone who stops work well before 65 and enters an estimate that assumes work to 65; otherwise either | None for the gap | CPP left blank, or a retirement year before 65 |
| 5 | **Withdrawals follow one order every year** (O7, surplus rule) | The chosen order is used every year and never adjusted for a better result. Required withdrawals not needed for spending are saved, TFSA first. A LIRA cannot be used until it becomes a LIF. `withdraw/registeredLast.ts`, `withdraw/surplus.ts` | **Recorded** for the order: a custom order means "many combinations to test, and odd orders silently cost tax" (design:2497) | **More**, slightly: a plan adjusted each year can pay less tax | Strategy cards already compare three orders | Every plan |
| 6 | **Tax and probate at each death** (O23, A12, BA-3) | At the first death everything passes to the survivor with no tax or probate. At the last, all registered money is taxed as income in one year and other assets, except the home, as if sold. Registered accounts and TFSAs skip probate. `project/death.ts:36-167` | **Partial.** The tax treatment follows the law. The probate assumption was "confirmed by the author" (design:345), with no why. No probate at the first death is a known gap with no reason | **Less** if accounts name no beneficiary, or something owned alone goes through probate at the first death | Final tax and probate on the Estate chart | Every plan |

### Depends on what is in the plan

| # | Entry (decisions) | What the tool does | Reason | Direction | Number available | In your plan |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | **Taxable investments are taxed only when sold** (A29; Risks, design:3095) | Outside an RRSP or TFSA, no yearly interest or dividends are paid or taxed. All growth is taxed as a capital gain when sold, including at the yearly rebalance. `invest/returns.ts:33-49` | **Partial.** The trigger is recorded: "the tax on its dividends was more than pay had left" (design:495). Why this is a fair simplification is not | **Less**, probably, and most for bonds and cash: real interest is taxed fully each year, while the tool taxes it later and as a gain. Yearly rebalancing pulls slightly the other way ("Realizes gains real investors might avoid", design:3095) | None | An account of type `nonreg` |
| 8 | **While everyone works, savings do not pay living costs** (A26, A28) | Until the first retirement, living costs come only from that year's income. Any gap counts as short even with savings in the bank. Purchases and future costs are the exception. `solver/yearSolve.ts:897-911` | **Recorded** (A26): "after a plan saved $20k a year by drawing $18k of it back out" (design:492) | **More** years covered: people would use savings, leaving somewhat less later | Goal 1's short years | A first retirement after the plan start |
| 9 | **What "covered" means, and borrowing against property** (D1, D3, D4, D11, EVR-1) | When savings run out, the plan borrows on a HELOC, then a reverse mortgage, and counts the year as covered. With neither, the gap is simply unpaid. Property is never sold to fill it. `solver/yearSolve.ts:966-978`; `assets/step.ts:458-545` | **Partial.** HELOC first, "since money left over repays them, then reverse mortgages, whose balance only grows" (D4). **Missing:** why borrowing counts as covered (D11), and why property is never sold | **Scoring rule.** Also **less** if a lender refuses or raises its rate | Warning `borrows_against_property`; owed at the end | A property with borrowing set up |
| 10 | **Money borrowed to invest is never paid down** (D20-D23, RA10) | The amount owed for investments stays the same. Its interest is paid and deducted each year. A sale repays it, or else the estate does. In today's dollars it looks smaller over time. `assets/step.ts:199-206`, `:300-312`, `:426-440` | **Missing.** D21 states the rule only (design:537) | **Either.** Paying it down saves interest but uses money that could stay invested | Owed at the end, on the Estate chart | `borrowing.investNom` above 0 |
| 11 | **A purchase always happens, even if savings cannot pay** (A9, EVR-5) | The missing part becomes a debt with no interest, taken off the estate. It does not fail Goal 1. `solver/yearSolve.ts:951`, `:1021`; `results/compare.ts:66-69` | **Partial.** "Skipping hides the problem; refusing blocks the whole plan over one year" (design:2627). **Missing:** why it carries no interest and leaves Goal 1 alone | **Less:** real borrowing costs interest, or the purchase would not happen | `estate.purchaseDebtToday`; a note under the goals | A property bought later, or a downsize |
| 12 | **Another future cost is paid in full or left out** (EV6, EV8, EVR-6, EVR-7) | A renovation or extra cost that savings and HELOC room cannot fully pay is left out, and Goal 1 counts the year as short. Borrowing to pay the interest also fails it. `solver/yearSolve.ts:766-800` | **Recorded.** Paid in full "would show a better home on money that wasn't there"; left out silently "would hide an unaffordable cost" (design:3049) | **Either:** people could do a smaller job, or do it later. The legacy shown leaves out a cost that might still be paid | Warnings `event_left_out` and `event_interest_borrowed` | A renovation or extra cost in `futureEvents` |
| 13 | **Simplified tax on property** (A11, A30, BA-1, BA-2, BA-4, BA-5) | The home is always tax-free and a cottage always taxed. Rent is taxed with no depreciation. Buying and selling costs count only if entered. `assets/tax.ts`; `assets/step.ts:198-203`, `:290-295` | **Recorded.** Depreciation "moves tax between years rather than changing totals much" (design:2591). A home-or-cottage switch "would let a user mark a property that doesn't qualify" (design:2645) | **Either.** More if the cottage could be exempted; less if sale costs are blank | Gains on the Estate chart's note | A cottage or rental, or a planned sale |
| 14 | **What each stress test changes** (WI3, WI11, EV12, EV20) | Each test runs the plan again with set changes. The market fall hits every investment, bonds and cash included, but not property or pensions. Only the last survivor lives longer. `stressTests/stressTests.ts:113-137`, `:237-275` | **Partial.** Who lives longer is recorded (EV20). **Missing:** the pairing, the sizes and why bonds and cash fall too | **Scoring rule.** These runs are harsh on purpose, and are not odds | Every test's result; the sizes in use | Every plan; name Early death when it runs |
| 15 | **When life insurance pays, and when it does not** (EV9, EV10, EV20, EVR-3) | A fixed amount, tax-free, paid only if the policy is still in force at the death. It goes to the survivor, or to a named beneficiary outside probate. A longer life in a stress test can outlast a policy that pays at the last death. `units.ts:486-543` | **Recorded.** "Most policies name a beneficiary, and one more field changes only the probate fee" (design:3034); EV20's reason (design:732) | **Either.** More if the policy has a cash value (not counted); less if payment is delayed or refused | `estate.lifeInsuranceToday`; warning `term_ends_before_death` | A `life_insurance` event |

**Verified:** the "what the tool does" column was checked against the code or design for all 15, by at least one reviewer or the compiler. **Not verified:** the size of any effect; and whether entry 15's last case happens in practice.

### If 15 is still too many

- Ship **1, 2, 4, 7, 9, 10, 11, 12 and 15 first** (nine entries): the largest limits and the surprises, including both of the author's examples.
- Next to merge: 2 with 3, and 11 with 12.
- `egm-zoom-out` proposed 12 and `egm-design` 14. Their lists overlap heavily with this one.

### Merged

| Decision | Goes into |
| --- | --- |
| Fees, the safety shift, debts shrinking in today's dollars | 1 (debts also in 10) |
| Pension splitting; required withdrawals; LIRA locking (B5-5) | 5 |
| Yearly rebalancing | 7 |
| HELOC repaid only from money left over (D3) | 9 |
| Early death test (EV12) | 14, with a pointer from 15 |

### One line each under "Not in the tool"

- other provinces, and property outside Ontario
- alternative minimum tax and several smaller credits (design:256, 931)
- the CPP death benefit and CPP sharing
- using a younger spouse's age for RRIF minimums
- the GIS Allowance (ages 60 to 64). GIS can also be understated for a couple with a partial OAS pension (GS-1), so real life could be more
- depreciation on rentals, and repairs deducted in the year (EVR-2)
- land transfer tax worked out for you (BA-4)
- a lump sum instead of a workplace pension; annuities
- disability, critical illness and long-term care insurance; policy cash value (EVR-3)
- an inherited RRSP or TFSA, which arrives as plain cash (EVR-4)
- gifts made during life
- future changes to tax and benefit rules

### Cut

- **Too small or technical:** monthly interest (D19), proportional repayment (EV7), vehicles (A10, A14, A19, D8-D10, BA-9), TFSA rounding, first-year part payments, mix sharing (A22), sale below the mortgage (A21).
- **Already explained where it matters:** GIS lost by deferring OAS (GS5), strategy pros and cons (`explanations.ts`).
- **How the app behaves, not how it models:** all SC, UX, PH and IF decisions, plan files, saving.

### Suggested link targets

| From | To |
| --- | --- |
| Goal 1 | 9 |
| Goal 2 | 6 |
| Goal 3 and the stress test tabs | 14 |
| `borrows_against_property` | 9 |
| `event_left_out`, `event_interest_borrowed` | 12 |
| The "Purchases short by" note | 11 |
| `term_ends_before_death`, `early_death_skipped` | 15 |
| `rrif_forced_income`, `money_locked_in_lira` | 5 |
| `large_registered_at_second_death` | 6 |
| Estate chart, when an investment HELOC is owed | 10 |
| The other eight warnings | None; their text is enough |

### Two sample entries

Both fit the 75-word limit. They are drafts for the author, not approved text.

> **Money borrowed to invest is never paid down**
> **What the tool does:** On a HELOC, a credit line on a property, the amount owed for investments stays the same. The plan pays its interest and deducts it from income. A sale repays it, or else the estate does.
> **Why:** [reason missing; ask the author]
> **In real life:** It could go either way. Paying it down saves interest but leaves less invested.

> **When life insurance pays in a stress test**
> **What the tool does:** A policy pays only if it is still in force at the death. Two tests have the last of you live longer. A policy that pays at the first death still pays; one that pays at the last death can end first and pay nothing.
> **Why:** The money has to last longer, without losing a payout the survivor relies on. [paraphrase of EV20; needs approval]
> **In real life:** It could go either way, depending on when the last death comes.

---

## 3. Existing texts that overlap or contradict

### They contradict the engine or the design

| Text | Problem |
| --- | --- |
| `content/glossary.ts:35`: sequence risk "(not shown in version 1)" | Bad timing now tests a fall at retirement (`stressTests.ts:264-266`). The design's own glossary says so (design:3164) |
| `content/landing.ts:21`: "Three bad-luck tests" | A couple with a qualifying policy gets a fourth (EV12) |
| `settings/SettingsScreen.tsx:729`: "runs your plan three times" | Same problem; line 562 of the same file mentions the fourth |
| `tabs/PropertyEditor.tsx:305`: a HELOC is "Drawn only once someone has retired" | Future costs can draw it in working years too (EV6, design:718; `yearSolve.ts:966-971`) |
| `tabs/PropertyEditor.tsx:575`: after a sale, "the rest goes to the TFSA, then non-registered savings" | HELOCs on other properties are repaid first (D3; `yearSolve.ts:966-984`) |
| `tabs/ResultsTab.tsx:110`, `:115`: "Money runs out at…" | Shows for any first short year (`project/runPath.ts:97-101`), including a future cost left out, or a working year with savings still there. **This may itself prompt "why did it do that?"** Entries 8 and 12 would help, but the wording also needs fixing |
| `export/auditWorkbook.ts:1080`: the draw pays spending, asset costs, purchases and contributions | Leaves out future costs, and the working-years rule |
| `export/auditWorkbook.ts:1084`: what is missing "is the shortfall"; spare money goes to the TFSA | Leaves out borrowing first, and repaying HELOCs before saving |
| `export/auditWorkbook.ts:1098`: a year is short "when the accounts that can be drawn are empty or capped" | Not so in working years, for left-out costs, or for borrowed interest (`constants.ts:28-37`) |
| `export/auditWorkbook.ts:966`: the survivor share is on the "Spending tab" | It is on Estate (`tabs/EstateTab.tsx:85-90`) |
| `content/glossary.ts:13`: enter a DC pension's money "as a LIRA" | Possibly out of date since A27 gave a DC pension its own inputs. Not checked on screen |
| Design:1231: longer life "adds 5 to each `lifeExpectancyTarget`" | EV20 changed this to the last survivor only |

Smaller wording points:

- `content/explanations.ts:103` says a level "suits most couples". That is unsupported and close to advice.
- `content/landing.ts:55` claims "more detail than most free tools". The brief says a similar claim "isn't checked" (`concepts_brief.md:358`).
- `auditWorkbook.ts:1076` says "Fill the low brackets"; the screen says "Fill lower brackets first".

### A likely bug, separate from this feature

The audit workbook's Estate sheet has no row for life insurance paid to a beneficiary, and its check formula leaves it out (`export/auditWorkbook.ts:865-886`). The engine includes that payout in the legacy (`project/death.ts:196`), and the Estate chart shows it (`charts/data.ts:287`). For those plans, "Difference (0)" should not come out as 0 once a spreadsheet recalculates it. The existing check uses a borrowing plan (`tests/unit/auditWorkbook.test.ts:325-331`). **Found by reading, not by running.**

### Who should own each text

| Text | Suggested role |
| --- | --- |
| `ABOUT` (`content/landing.ts:52-66`) | Moves to the top of the page: not advice, Ontario only, privacy |
| Landing "What it's not" | Stays, short, with a link |
| `DISCLAIMER` | Stays on exports |
| ⓘ notes | Stay: what this field or figure is. Add a link only where section 2 lists one |
| Goal 1's "Assumptions" note (`Goals.tsx:95-98`) | One sentence, then a link to entry 1 |
| Glossary | Stays; the page does not redefine terms |
| Strategy "Learn more" | Stays; entry 5 points to it |
| Workbook "How the engine works out a year" | Stays as the detailed version. The page has five or six plain steps, and both are updated together |

Accurate text to reuse: `EstateTab.tsx:95-107` and `:131-143`; `WhatIf.tsx:239-245` and `:293-303`; `HouseholdTab.tsx:268-269`.

---

## 4. Alternatives

| Option | For | Against |
| --- | --- | --- |
| **A. 15 entries plus a one-line list (recommended)** | Meets both purposes; limited; every word can stay visible | Needs the author's reasons, and upkeep |
| **B. Nine entries first** | Faster; answers the real questions | The page must say the list is not complete |
| **C. Limits only:** six universal entries, the yearly steps, no links or marks | Cheapest page; serves the main purpose | Drops the surprises people asked about |
| **D. More ⓘ notes, no page** | Smallest change; fits UX10 | No single place for the limits. The HELOC note already exists (`PropertyEditor.tsx:347`), and people still asked |
| **E. A longer About pop-up** | No navigation work | Poor for 1,600 words, on phones and for links |
| **F. Build entries from the design tables** | No second copy | Rejected by both reviewers who raised it: technical, includes replaced rules, often no reason |

**Suggested page order (A):**

1. What makes this a sketch: at most seven short lines, including "not advice" and privacy.
2. How a year is worked out: five or six steps.
3. Affects every plan: entries 1 to 6.
4. Depends on what is in a plan: entries 7 to 15.
5. Not in the tool.

**Where the reviewers disagreed: folding.** Three would fold the "why" and detail, keeping the title and direction in view. Two would fold nothing, because folded text may look hidden and may not print. At 15 entries, folding is not needed. A contents list with an "In your plan" jump list is enough. Revisit this if the page passes about 2,000 words.

**Suggested build order:**

1. The author fills in the missing reasons and approves the table.
2. Fix the contradictions in section 3.
3. The page, its content file and the typed link map.
4. The links.
5. The "In your plan" marks.

---

## 5. Questions only the author can answer

One decision each. The first four hold up drafting.

1. **Why is money borrowed to invest never paid down (D21)?** For example: to keep the interest deduction, because that is how these loans are usually used, or to keep the tool simple.
2. **Was the insurance complaint made before the EV20 change on 2026-12-23?** If so, is entry 15's remaining case worth keeping?
3. **What should "more or less" measure?** Money left over in general, or spending, tax and legacy separately when they differ?
4. **Is 15 full entries plus a one-line list acceptable as "nothing is hidden"?**
5. **Why does a year paid for by borrowing count as covered (D11)?**
6. **Why does an unaffordable purchase carry no interest and leave Goal 1 alone (A9)?**
7. **Why do taxable investments pay no yearly interest or dividends (A29)?** Is "to keep the tool simple" the honest answer?
8. **Why are the stress tests paired and sized as they are, with bonds and cash falling too (WI3, WI11)?**
9. **Where do the slower and later spending steps come from (O27)?**
10. **Why is CPP not lowered for early retirement (O10)?**
11. **Why are registered accounts assumed to name a beneficiary, and probate left out at the first death (O23, BA-3)?**
12. **Why is property never sold to cover a gap?**
13. **When no reason can be recalled, does the entry ship without a "why", or wait?**
14. **Who checks the directions, especially on tax?** The author alone, or an advisor?
15. **Does "In your plan" cover the open scenario only, with future purchases counted?**
16. **Must O20 (the disclaimer and FSRA check) cover this page before wider sharing?**
17. **What other "why did it do that?" questions have testers asked?** They should outrank the reviewers' guesses.
