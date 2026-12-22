# Future plans: brainstorm review

**Mode:** BRAINSTORM
**Concept:** "Future plans" tab and new one-time event kinds (author weaponex, 2026-12-22)
**Date:** 2026-12-22

## Reviewer status

| Reviewer | Role | Status |
| --- | --- | --- |
| `egm-design` | Skeptical Architect Brainstormer | completed |
| `egm-codebase-details` | Codebase Accuracy Brainstormer | completed |
| `egm-zoom-out` | Simplicity and Scope Brainstormer | completed |
| `egm-comprehension` | Naive Reader and UX Ergonomics Brainstormer | completed |
| `egm-implementation-readiness` | Implementation Readiness Brainstormer | completed |
| `egm-structural` | Structural Brainstormer | completed |
| `egm-inventive-catalyst` | Inventive Catalyst Brainstormer | completed |

All seven reviewers completed on the first try. Two reviewers (inventive catalyst, implementation readiness) did not open `src/ui/tabs/AssetsTab.tsx`; the other five did. Several reviewers adapted their persona's ops or telemetry lens to this client-only app (engine run budget, protected fixtures, integrity checks).

## Summary

**Verdict:** the problem is real. Nothing in the plan models one-time costs or windfalls today. But the concept is not ready for a design.

**Three of its claims about today's engine are wrong:**
- how a purchase is paid for (decision 5);
- how inheritance cash would be saved (decision 6);
- what "identical results" for older files would take (decision 12).

**It reverses recorded decisions without dated entries:** the inheritance Non-Goal, D1, D7, O16 and D8.

**Its sharing rule fails twice (decision 10).** The current scenario mechanism can't share some items inside a list. And sharing blocks the comparisons users most want: "what if the inheritance never comes?" and "buy insurance or not?".

**Most reviewers converged on one simpler shape:**
- Future plans becomes a view over the existing property records, so no stored data moves.
- A small set of new cash primitives is added with one shared "When" type.
- Every event is per scenario.

With that shape, most of the Blockers below go away.

**Severity count after deduplication:** 8 Blockers, 16 Majors, 14 Minors.

---

## 1. Claims that don't match the engine

### 1.1 Decision 5 misdescribes how a purchase is paid. Blocker.
- **Lenses:** all seven.
- **Evidence:** in `src/engine/solver/yearSolve.ts:778-793` the year's shortfall goes to purchases first: `purchaseShortfall = Math.min(short - livingShort, am.purchaseCashNom)`.
  - That amount becomes `purchaseDebtNom` (line 837). It carries no interest, is never repaid and is taken off at the estate (A9, `death.ts:149-163`).
  - Only the remaining spending gap reaches `assets.loanMonths`.
  - `loanMonths` (`assets/step.ts:341-436`) draws every HELOC in list order, then reverse mortgages (D4), not "the property's HELOC".
  - While every living spouse works, `gap = 0` and nothing lends (A28).
- **Risk:** building decision 5 literally changes how existing purchases are funded, which breaks decision 12. Funding renovations differently from purchases gives users two rules to mix up.
- **Suggestion:** choose one rule and record it as a dated decision.
  - **(a) Recommended:** renovations follow A9 exactly (savings, then a labelled shortfall or debt). The HELOC is reached only through an explicit planned draw (1.2).
  - **(b)** A new order for every lump sum: savings, then that property's HELOC, then the other HELOCs, then debt. This changes reference results and needs the author's approval.
  - Either way, say whether planned borrowing is allowed in working years.

### 1.2 Planned "borrow on the HELOC" has no loan model, and today's code would repay it at once. Blocker.
- **Lenses:** design, codebase, implementation readiness, inventive, comprehension.
- **Evidence:** a draw added to the HELOC's spending part is repaid by any money left over in the same year (`step.ts:393-401`, D3), and its interest is never deductible (D13). It reverses D1 ("The user never enters a draw") and the Non-Goal "a draw the user plans on a HELOC" (design line 219). It also undercuts D7, which rejected refinancing because "the plan has no one-off expense that planned cash would pay for".
- **Suggestion:** reuse the borrowed-to-invest part (`investNom`, D20-D23):
  - interest only;
  - not repaid from money left over;
  - counts against the limit;
  - repaid at a sale or from the estate.
- **Deductibility (the open question):** a rental improvement's interest goes through `interestDeductionNom` (`step.ts:264-271`), citing ITA s. 20(1)(c) as D20 does. Read and cite the source in `config/SOURCES.md` under "Rules without numbers" rather than from memory.
- **Other changes needed:**
  - Lift the "owned now only" restriction on `investNom` (`planSchema.ts:334-340`) for draws on future properties.
  - Respect D2's January 1 limit timing.
- **Simpler option (zoom-out):** drop planned borrowing from the first version entirely. That removes the D1/D7 reversal, the limit and overflow logic, and the deductibility question.

### 1.3 Inheritance cash is not saved "like a surplus" first. Major.
- **Lenses:** codebase, inventive, design, implementation readiness, comprehension.
- **Evidence:**
  - Cash in (`AssetYearAmounts.cashInNom`) lowers that year's withdrawals before anything is saved (`yearSolve.ts:413-419`), as sale money does (brief decision 16).
  - Money left over repays HELOCs before any deposit (D3).
  - `combinedShares` (`yearSolve.ts:952-972`) steers only sale proceeds to their owner. An inheritance to one spouse would be spread across both spouses' TFSAs.
  - A deposit-only rule would reproduce the Stage A flaw: taxable RRIF draws in the same year as a TFSA deposit.
- **Suggestion:** route every non-taxable lump sum in (inheritance cash, insurance payout, untaxed money in) through cash in. It pays this year's needs, then repays HELOCs, then fills the recipient's TFSA room, then non-registered. Widen `saleProceedsByOwner` into "owned cash in by recipient", and say so in the year breakdown.

---

## 2. Migration, file format and protected fixtures

### 2.1 Moving the stored data conflicts with decision 12 and the protected fixtures. Blocker.
- **Lenses:** all seven.
- **Evidence:**
  - The plan schema is `schemaVersion: z.literal(1)`, strict (`planSchema.ts:426`). The file wrapper is version 2 (`scenarios.ts:32`). A7 says there is no input migration before release, and the UX-stage "version 3 with a conversion step" was deferred.
  - The protected fixture `tests/fixtures/reference-plan-assets/inputs.json` stores every case that would move: a `downsize` on home-1, a `sale` year on cottage-1, a future purchase of rental-1 in 2028, and `atFirstDeath` on other-1. So do the independent calculators (`tests/fixtures/*/calculator/assets.mjs`) and the saved-plan fixtures (`v1.json`, `v2.json`).
  - `tests/unit/persistence.test.ts:217-219` asserts that loading keeps every field as written.
- **Suggestion (all reviewers agree):** do not move the stored data. Decisions 2 and 7 are screen decisions.
  - `normalizeAssets` (`src/engine/units.ts:290-379`) already turns `owned.purchaseYear`, `sale` and `downsize` into one sorted `assetEvents` list (A2).
  - Make Future plans a view that edits those same paths.
  - Put only the genuinely new kinds in a new optional list that normalises into the same streams.
  - Then no fixture, reference test or file version changes for the moved kinds, and "identical results" holds by construction.

### 2.2 Asset order and ids drive results and reference columns. Blocker (only if data moves).
- **Lenses:** implementation readiness, structural, design.
- **Evidence:** order and ids matter in three places:
  - HELOCs are drawn in `state.ownedAssets` order.
  - Same-year events keep their insertion order (stable sort, `units.ts:376-377`).
  - The reference test names its columns `ownedAssets.<id>.<field>` (`referencePlan.test.ts:107`).
- A downsize is a sale plus a purchase on the same id (A2, "A downsize keeps the home's id"). If decision 7 made the new home a new entity, the assets reference plan would gain a column group.
- **Suggestion:** keep `PlanInputs.ownedAssets` as the engine contract, with one entry per property id in today's order. Define a downsize as an event on an existing property that keeps its id and its recurring fields (A9, D14: the new home starts with no loan). Write this as a dated amendment of A2 and A9.

### 2.3 New result fields would change the protected reference CSVs. Blocker.
- **Lenses:** design, structural, codebase, implementation readiness.
- **Evidence:** `flatten` builds spouse, account and estate columns from `Object.keys` (`referencePlan.test.ts:81-94`). It already filters `propertyLoansNom` out specially. Any new field on `SpouseYear` or `EstateYear` changes the header of all four protected tests. A renovation's added value also breaks the asset identity "start + purchase + growth − sale = end" (`invariants.ts:99`), because `growthNom` is a remainder (`step.ts:491`).
- **Suggestion:**
  - Put event money in a nested part of the row that the column builder ignores (for example `YearRow.events`), or beside the row as SC14 did, and assert that it is 0 for old fixtures.
  - Add `improvementNom` to `OwnedAssetYear`. Asset columns use an explicit `ASSET_FIELDS` list (`referencePlan.test.ts:21`), so this is safe.
  - Write this in the design's Verification section before any engine code.

### 2.4 File format, rollback and staged deploys are undecided. Major.
- **Lenses:** implementation readiness, codebase.
- **Evidence:**
  - `readSaved` refuses newer versions, and the app then starts empty.
  - Backup copies happen only if one of two keys is free (`storage.ts:143-149`).
  - Every green push deploys, so a revert is a live rollback.
  - With the file still version 2, an older cached build would show a newer file as "not ready" instead of giving the "newer version" message (`exportImport.ts:106-111`), because `planShape` is strict.
- **Suggestion:**
  - If 2.1 is followed, add optional fields and bump the inputs version for new top-level lists.
  - If data must move, use a new key (`rp.plan.v3`) and read `rp.plan.v2` once without ever writing it (the SC7 pattern). Show a one-time "what was converted" notice and add a frozen fixture.
  - Land the engine shape first with no visible change, then the conversion, tab and format together in one tagged commit.

### 2.5 "Identical results" needs a measurable test. Major.
- **Lens:** implementation readiness.
- **Suggestion:**
  - Every cell of the 4 reference plans and both saved-plan fixtures must equal today's output, within $1.
  - A property test: a plan with no new kinds gives identical `NormalizedInputs` (asset order and `assetEvents` order).
  - One test per old shape: future purchase, sale year, `atFirstDeath`, `whenCareStarts`, downsize with mortgage and renewals, and buying/selling cost %.
  - Decide whether new kinds need a fifth reference plan built by a separate session (as D24 and C7 decided).

---

## 3. Timing and death interactions

### 3.1 "Calendar year or a spouse's age" drops triggers that saved files use. Blocker.
- **Lenses:** all seven.
- **Evidence:** `OwnedAssetInput.sale` can also be `{ atFirstDeath: true }` (January 1 after the first death) or `{ whenCareStarts: true }` (C3, `nobodyHomeYear`) (`types.ts:295`, `units.ts:323-333`). Both appear in `v1.json`, `v1-single.json`, `v2.json` and the assets reference plan. The life insurance payout is itself death-triggered.
- **Suggestion:** one shared "When" type for every event, resolved only in `normalizeInputs`:
  - a year;
  - a named spouse's age (January 1 convention, year = birth year + age);
  - the first death (plus N years);
  - the second death;
  - the insured's death;
  - when care starts;
  - for repeating items, every N years until a year or age, inclusive.

  Store the trigger, not a computed year, so shared birth-year and life-expectancy edits move events consistently (AR-H1 precedent). The timeline shows derived years marked as computed ("about 2047, at Sam's death").

### 3.2 Order of events within a year is undefined. Major.
- **Lenses:** implementation readiness, structural, codebase.
- **Evidence:** `startOfYear` (`step.ts:153-297`) runs the first-death handover, then sales, then purchases, then renewals, costs, the schedule and the loan limit (`loanLimitNom = limitPct × valueNom`).
- **Suggestion:** write one numbered January 1 list:
  1. first-death handover;
  2. death-triggered payouts;
  3. sales;
  4. downsizes;
  5. purchases and inherited properties;
  6. renovations (after a same-year purchase, before the limit is set);
  7. planned draws;
  8. the year solve.

  Also say whether a renovation in its property's sale year is refused or raises the sale price. State where each cash flow enters step 5 and step 6.

### 3.3 Events after a death, or after the plan ends. Major.
- **Lenses:** implementation readiness, design, inventive, comprehension.
- **Gaps:** these cases are undefined:
  - age-timed events for a spouse who has died;
  - inheritance to a dead recipient;
  - taxable money in for a dead spouse;
  - one-time costs after the first death (full amount, or times the survivor %?);
  - events after the last death.

  Today such sales are dropped silently (`units.ts:330`).
- **Suggestion:** a table by kind. Costs still happen if a spouse survives. Money in goes to the survivor, or to the estate if nobody survives. A term policy pays only if death comes before its end age. Events after the plan ends are ignored, with a visible notice.

### 3.4 Life insurance payout timing. Major (in 4.2).

---

## 4. Event taxonomy and scope

### 4.1 Scope is too large for the project's stage. Blocker.
- **Lenses:** zoom-out, design.
- **Evidence:** the next gate is the Stage UX re-test (G-UX13; UX1 says the re-test decides what goes into the later stage). Stage UX exists because testers found the app "busy, complicated, too much to read". The concept adds an input tab, eight kinds, chart markers and mixed sharing.
- **Suggestion:** run G-UX13 first. Add a question: "Do you have a one-time cost or windfall you couldn't enter?" Let the answers choose the first slice (section 9).

### 4.2 Life insurance is a policy, not an event, and a fixed-death plan can't show what it is worth. Major.
- **Lenses:** all seven.
- **Category error:** a policy is recurring premiums plus a payout whose year another tab sets.
- **Little teaching value:** death ages are fixed (WI1 removed random lifespans), so the result is a foregone yes/no:
  - term cover ending before the death age is a pure cost;
  - permanent cover is a guaranteed windfall.

  Users could take away false lessons.
- **Missing rules:**
  - Payout year: January 1 after the first death, matching A2, or the death year.
  - A same-year double death goes to the estate.
  - Probate: a named beneficiary bypasses Ontario Estate Administration Tax; a payout to the estate does not. O23 already assumes named beneficiaries for registered accounts. `probate()` takes only non-registered balances, property and real-property debts (`death.ts:120-167`).
  - Premiums: fixed nominal or indexed? Which bucket: asset-like costs outside phases and the survivor % (recommended), or spending?
  - Joint policies: first-to-die premiums stop at the first death; second-to-die premiums continue. Whose age is the end age on a joint policy? Does a death in the end-age year pay?
  - The longevity stress (+5 years, `stressTests.ts:160`) can lapse a term policy. That is correct but needs a note.
  - Joint and spouse-2 policies must be refused in a one-person plan.
  - The Estate chart needs an "Insurance" bar (RA12).
  - Known gaps: cash surrender value, policy loans, corporate-owned policies.
- **Suggestion:** defer life insurance. If kept, model `lifePolicies[]` as its own list. Show the payout as a derived, read-only timeline marker and the premium years as a span. Default to a named beneficiary, outside probate, with an optional "payable to the estate" switch. Add a note that a fixed-death plan can't show the protection insurance buys.

### 4.3 Premiums double-count the Spending "Life insurance" category. Major.
- **Lenses:** codebase, zoom-out, comprehension, design.
- **Evidence:** `src/state/categories.ts:37` has `life_insurance`, and the sample plan fills it with $60/month.
- **Suggestion:** an A4-style "counted elsewhere" notice on Spending naming the policy. Consider the same notice for one-time costs that match a category such as maintenance.

### 4.4 Eight kinds can collapse into a few primitives. Major.
- **Lenses:** inventive, zoom-out, structural.
- **Suggestion:** keep friendly preset labels in the Add menu, but store a few general shapes:
  - **Money out:** amount, When, optional repeat, optional property link that adds to value and/or to tax cost. Renovation and one-time cost are presets of this.
  - **Money in:** amount, When, repeat, recipient, taxable or not. Inheritance cash, untaxed money in and an insurance payout are presets of this.
  - **Property in / out:** purchase; inheritance as a purchase with no cash out and tax cost equal to its value; sale; downsize as A2 has it now.
  - **Policy:** if kept at all (4.2).

  This matches the Assets IFR that was already adopted ("thin presets over one general model"). The solver learns two cash streams and one tax-cost adjustment, and nothing about "inheritance".

### 4.5 Repeating "one-time" items reopen O16 and D8. Major.
- **Lenses:** structural, design, zoom-out.
- **Evidence:** a taxable repeating money in "as a spouse's income" is the general other-income stream that O16 and Future Improvements list as still disputed. A cost repeating every N years is the vehicle-replacement pattern (A10) that D8 removed in favour of Spending.
- **Suggestion:** record whether this closes O16 or limits it. Name the items "Extra cost" and "Extra money in", with "Repeats every N years" as an option. Name sections, not a promise of "one-time": Property, Money in, Money out, Insurance.

### 4.6 Where an unfunded cost counts (Goal 1 or purchase debt). Major.
- **Lenses:** design, implementation readiness, comprehension, structural.
- **Risk:** under A9 an unfunded purchase is interest-free debt in the estate, outside Goal 1. If a $60k trip or roof can't be paid, the plan still says "spending covered every year". A cost repeated every N years would pile up as hidden estate debt.
- **Suggestion:**
  - Generic costs count in the year's need, so an unfunded amount is `shortfallNom` (Goal 1, red band).
  - Property purchases and renovations keep A9 debt.
  - The year breakdown gets one row per event family; its rows need author approval, as the design records.
  - Say whether WI2 (+15% spending) and RA3's spending slider scale event costs. They shouldn't.

---

## 5. Data model and structure

### 5.1 Events that contain properties split a property into two kinds of record. Blocker.
- **Lenses:** structural, design, zoom-out, comprehension, inventive.
- **Risk:** under decision 7 a future or inherited property lives inside an event. Its later sale, renovation or HELOC draw then points into another event's contents. Every consumer would need two lookup paths: readiness, planSchema, `labels.ts` and `differenceKinds.ts`, `spendingTotals.ts`, the A3 cap and SC6 id numbering. Deleting a purchase event would silently orphan its sale.
- **UX side:** a downsized couple's condo would not be on Assets. To edit its property tax, users have to remember when they bought it. Older files' "Owned: later" cottages would vanish from Assets with no explanation.
- **Suggestion:**
  - One flat property list is the only place a property is defined, with an `acquired` field: at the plan start, or an event id.
  - Every event has its own id and carries an `assetId`.
  - One property editor component, driven by `assets/kinds.ts`, with no duplicate editor.
  - Assets lists every property. Future ones appear as compact rows ("From 2031 · edit in Future plans"), and plan-start ones show a link to their events ("Sold 2041 →") in the "What happens" column.
  - Cascade rule: deleting a property deletes or flags its events. planSchema refuses an event on a property not held that year.

### 5.2 The module boundary for event processing. Major.
- **Lens:** structural.
- **Evidence:** AGENTS.md says "Only `src/engine/assets/` changes asset state."
- **Suggestion:** property events (purchase, sale, downsize, renovation, inheritance of property, planned draws) stay in `src/engine/assets/`. Cash events and policies go in a new `src/engine/events/` module that returns yearly amounts, which the solver reads the way it reads `AssetYearAmounts`. Give it an Overview / Interface / Invariants README.

### 5.3 Integrity checks and the audit workbook. Major.
- **Lenses:** codebase, implementation readiness.
- **Evidence:** `invariants.ts:52-95` checks "spending need" and "household identity" from row fields. New money in and out left out of those formulas would raise `EngineIntegrityError`. The A17 workbook rebuilds the same identity by formula.
- **Suggestion:** add `eventCashInNom` and `eventCashOutNom` plus a per-event record keyed by event id. Include them in both identities and in the workbook's Year by year sheet.

### 5.4 Events skipped without notice. Major.
- **Lens:** codebase.
- **Evidence:** `startOfYear` skips events for unknown or unheld assets (`step.ts:183-185`). `normalizeAssets` drops sales after the last year (`units.ts:330`).
- **Suggestion:** make each such case a readiness error, or a recorded "event not applied" shown on the timeline.

### 5.5 Document placement and decision reversals. Major.
- **Lenses:** structural, zoom-out, design, codebase.
- **Decisions to supersede with dated entries:**
  - brief Non-Goals "an inheritance" (`concepts_brief.md:483`) and design Non-Goals (line 208);
  - D1 and the planned-draw Non-Goal (line 219);
  - D7;
  - D8;
  - O16;
  - A2, A9 and A15;
  - C3 and C6 (care sale on Assets);
  - D14;
  - G11, G13 and CUJ 7;
  - the Assets screen spec (line 2051);
  - the data contracts' Fields-by-kind rows;
  - SC3's rule text.
- **Placement:** follow the Simpler screens template.
  - In the brief: an Overview amendment, an Analysis section, Goals vs. Non-Goals, Alternatives Weighed and Key Decisions.
  - In the design: a decision table with a "Replaces" column (as UX1 to UX14 have), a technical section, data contracts, a Screens section, Known gaps (EV-n), EV-ALT-* alternatives and CUJ 10.
- **Prefix and tag:** use "EV" and `stage-ev`, not "FP", which collides with "FP Canada". Add the stage to AGENTS.md.
- **Drift to fix while editing:** the brief's Overview amendments are out of date order.

---

## 6. Scenarios and sharing

### 6.1 Mixed shared and per-scenario events don't fit the mechanism or the purpose. Blocker.
- **Lenses:** all seven.
- **Mechanism:**
  - `SHARED_PATHS` and `isSharedPath` are fixed scalar paths; only `ruleOverrides` matches by prefix (`src/state/scenarios.ts:52-64`).
  - `syncShared` (lines 141-186) can't add or remove list items across scenarios.
  - `recoverPlan` drops any scenario whose shared fields differ (`storage.ts:98-104`). A mismatched inheritance list would silently cost the user whole scenarios.
- **Purpose:**
  - SC3 shares "facts about the people that no life choice changes". Buying insurance is a life choice.
  - An inheritance is an uncertain expectation, and "what if it never comes, or is half, or late?" is the most natural comparison.
  - A shared inherited property with a per-scenario keep-or-sell choice blocks CUJ 9 / SC1's own example ("keep or sell the cottage") and leaves dangling references when it is deleted.
  - Per-scenario life expectancy already makes a "shared" policy pay in different years.
- **Suggestion (recommended):** make every event per scenario.
  - `newScenario` already clones everything with ids (SC6).
  - The "What differs" list (SC8) already reports an inheritance changed in one scenario.
  - SC4 already accepted typing a fact into up to 3 scenarios.
  - Nothing is added to `SHARED_PATHS`.
- **Fallback, if sharing is kept:**
  - Share only the inheritance fact (who, when, amount or value and kind), in its own top-level list shared as a whole subtree, like `ruleOverrides`.
  - Keep the property's costs, sale and a "count it" switch per scenario.
  - Split insurance into existing policies (shared) and new ones (per scenario).
  - Amend SC3's text.

---

## 7. Tax rules

### 7.1 Renovation: ACB, repairs and defaults. Major.
- **Lenses:** design, implementation readiness, comprehension, inventive, codebase.
- **Gaps:**
  - Adding the full cost to the ACB treats every renovation as capital. On a rental, repairs are current expenses. State the simplification as a known gap, alongside CCA (Alternative AD and BA-1).
  - On the home there is no ACB effect (`gainOnSale` in `assets/tax.ts:15-20` ignores the home's cost).
  - "Adds to value" blank = $0, combined with full cost to ACB:
    - creates a capital loss on a rental by default;
    - on a cottage the loss is floored at 0;
    - a $120k addition raises the estate by nothing, with no message;
    - the HELOC limit doesn't rise (correct, but state it).
- **Suggestion:**
  - Make "adds to value" a required field (0 allowed), labelled "How much more it will be worth afterwards (today's $)".
  - Say whether it can exceed the cost.
  - Name the kind "Renovation or improvement" and point ordinary repairs to Upkeep.
  - Refuse a renovation outside the years the property is held.
  - Say whether renovations change property tax or insurance (presumably not).

### 7.2 Taxable money in. Major.
- **Lenses:** design, implementation readiness, codebase, comprehension.
- **Suggestion:** write down its tax class.
  - It is ordinary income (`otherOrdinary`), not pension income: no splitting and no pension credit.
  - It counts in the OAS clawback and next year's GIS (GS4).
  - It is taxed by the A8 difference while that spouse works.
  - Keep it in its own field rather than the rental `operatingIncomeNom` path, so a negative amount never becomes a carried loss.
  - Default to "not taxable", with examples: a gift is not taxable; severance or a contract payment is taxable.

### 7.3 Inherited property. Major.
- **Lenses:** comprehension, design, implementation readiness, codebase, inventive.
- **Rules needed:**
  - A recipient and owner (spouse 1, spouse 2 or joint).
  - "Value then" is ambiguous. Use today's dollars grown to the year at the property's growth rate, and take the cost base at that value.
  - No buying-cost %.
  - No mortgage on arrival (the estate clears it).
  - The one-home rule (`planSchema.ts:576-590`): an inherited house next to the home must be a cottage or rental.
  - It counts toward A3's cap of 6.
  - An inherited RRSP from a parent arrives as tax-free cash and never enters GIS income.
  - Known gaps: foreign inheritances, registered rollovers.

### 7.4 Units: today's dollars versus contract dollars. Blocker.
- **Lenses:** comprehension, inventive, design.
- **Risk:** only generic events say "today's dollars". A life insurance face amount and a level premium are fixed nominal amounts, like mortgages (`…Nom`). Indexing them overstates a 2055 payout by about 1.8x.
- **Suggestion:** every amount field carries its unit in its label, "(today's $)" or "as on the policy". Store insurance as `faceNom` and `premiumYearNom`. Write each field's unit into the design's input list.

---

## 8. UX and comprehension

### 8.1 Tab position is ambiguous. Minor.
The order is Household, Savings, Assets, Spending, Retirement income, Estate, Results (`App.tsx:34-39`, `tabLabels.ts:5-13`). "Between Assets and Estate" spans two tabs. Put Future plans right after Assets, which also eases 5.1. Add a `TabId` (`store.ts:56`), a `tabFor` mapping (`labels.ts:216-229`), the UX14 sidebar, the PH2 phone scroller and Copy/Differences grouping.

### 8.2 Removing spouse 2 must check events. Major.
S2 and `householdBlocks` must refuse switching to one person while any event insures, belongs to, is taxed to or is timed by spouse 2. Each blocking event links to its row on Future plans. Joint kinds are not offered in a one-person plan (like `oneOrTwoIssues`, `planSchema.ts:386-391`).

### 8.3 Readiness and validation paths. Major.
New error paths and tab routing are needed. Checks:
- a sale before the purchase;
- two sales of one property;
- a sale of a property already sold at first death or care start;
- a renovation on a property not held;
- a borrow without a HELOC, or on a reverse mortgage;
- a downsize of a non-home;
- an event outside the plan years;
- an end age at or below the current age;
- an "until" before the start;
- every N = 0;
- events with no year yet (show them in an "Incomplete" group on the timeline).

### 8.4 Caps and run budget. Minor.
- A3 caps assets at 6, and about 100 tip runs already take about 2 s. Each other scenario also runs a full result plus 3 stress tests (SC9).
- Cap events per scenario (for example 12, counting a repeating item once). Count future and inherited properties within the cap of 6, and add a timing case to Performance.
- Tips and `fieldLabel` must cover the new input paths. New ids follow SC6's never-reused rule.

### 8.5 Chart markers. Minor.
- **Current code:** `IncomeChart.tsx:330-366` drops markers near the plan's edges and any that overlap, and keys markers by label. Today only a "survivor" marker is passed. The codebase reviewer reports that A15's sale markers no longer appear in the code; check this against A15.
- **Suggestion:**
  - Key markers by event id.
  - Group a year's events into one marker ("3 events") with a list in the readout.
  - Show repeats once ("Travel every 5 years").
  - Mark computed years differently from entered ones.
  - Keep A18's "short" precedence.
  - Use text labels, not colour alone (G-UX12), plus a table version for screen readers.
  - Or defer markers, since the timeline already shows the events by year.

### 8.6 Wording. Minor.
- Drop "(moved)" from "Downsize (moved)".
- "Over-limit goes to savings" reads as a deposit. Say "the part above the limit is paid from savings".
- "Purchase" applies only to real estate. Point cars and trips to Extra cost.
- Use one "Add a plan…" menu grouped as Property / Money / Insurance, not eight buttons.
- Keep help text conditional (AGENTS.md); never "you should buy coverage".

### 8.7 Smaller loose ends. Minor.
- Decision 2 should list `investNom` and `investOwner` (D17) as staying on Assets.
- A downsize's new home: keep A9's "inherits owner and costs unless edited". `downsize` has no cost fields today (`types.ts:297`).
- SC19 "non-home spending": say whether home renovations and premiums count.
- Update the Spending care section, which points to "the Assets tab" for the care sale.
- Timing by age: store the trigger, offer the conversion as an entry aid (UX12 precedent), and always show both forms ("= 2034 · Sam 70, Alex 67").
- Repeating costs: the vehicle-replacement logic (`replacementYearNom`, `units.ts:369`) smooths into a yearly amount. A lump-sum repeat needs its own logic.

---

## 9. Inventive resolutions and simpler alternatives

| Contradiction | Resolution |
| --- | --- |
| Separate tab for events vs. identical results for old files | **One record, two views.** Leave storage as it is. Future plans is a timeline projection that edits the same fields, and new kinds get a new optional list. |
| Assets shows only plan-start properties vs. users look for every property in one place | **Separation in space.** Assets lists every property, with future ones as compact read-only rows linked to their event. Future plans links back. |
| Year or age timing vs. existing death- and care-triggered sales | **Segmentation.** One "When" type that covers every trigger, resolved once in `normalizeInputs`; the solver never sees triggers. |
| Shared facts vs. per-scenario comparisons | **Inversion.** Everything per scenario, compared through the existing "What differs" list. Fallback: share only the inheritance fact, in its own subtree. |
| Planned HELOC borrowing vs. D3 auto-repayment and the A28 working-year block | **Reuse D20.** A fixed planned segment, like `investNom`. |
| Eight kinds vs. a small engine | **Primitives with presets.** Money out, money in, property in/out. |
| Contract amounts vs. today's-dollar entry | **Reuse the mortgage convention.** Insurance fields are "as on the policy". |

**Suggested smallest useful slice, after the G-UX13 re-test:**
1. Future plans tab as a timeline view over the existing purchase, sale and downsize fields (all four sale triggers kept), with no change to stored data.
2. "Extra cost": optionally tied to a property, with a required "adds to value" and ACB on a cottage or rental. Counts toward Goal 1 when unfunded, except property-linked renovations, which follow A9.
3. "Extra money in": tax-free or taxable for one spouse, with a recipient, paid through cash in like sale money.
4. Both are year- or trigger-based, with an optional repeat, all per scenario.

**Defer:** planned HELOC draws, inherited property, life insurance and joint policies, and chart markers.

This covers renovations, big trips, helping children, cash inheritances and most insurance payouts, with about two new engine inputs instead of eight.

---

## Open questions for the author

1. Renovation and cost funding: today's A9 order (recommended), or a new order that changes reference results?
2. Should every event be per scenario (recommended), or only the inheritance fact shared?
3. Should the stored data stay where it is, with Future plans as a view (recommended)?
4. Should the scope be cut to the slice above until the G-UX13 re-test?
5. Life insurance: defer it, or keep it with a named beneficiary outside probate and nominal amounts?
6. Do unfunded generic costs count against Goal 1?
7. Does taxable repeating money in close O16, or is it limited to one-off amounts?
