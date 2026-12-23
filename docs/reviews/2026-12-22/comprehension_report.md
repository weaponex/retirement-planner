# Stage 6 comprehension test: Stage EV (Future plans)

* **Date:** 2026-12-22
* **Target:** [docs/designs/retirement-planner.md](../../designs/retirement-planner.md), FeatureRange 1–3020, DetailedRange 3021–4648, Stage EV parts only.
* **Reviewer:** `egm-comprehension`, reading the design alone (no other file, no context).

## Paraphrase: what Stage EV does

Today a household's future plans are hidden inside each property's card on the Assets tab: buying a property later, selling one, downsizing. Some common events can't be entered at all: a one-off renovation, an inheritance, a life insurance policy, a wedding or gift, a few years of part-time income. Stage EV adds a "Future plans" tab between Assets and Spending. It lists every expected event for the open scenario in year order, and an Add menu groups the kinds as Property, Money in, Money out and Insurance. Assets then shows only what the household owns today.

The new kinds are:

- **Renovation.** A cost and a required "adds to value" amount. On a cottage or rental it also raises the tax cost.
- **Inheritance.** Either cash for one spouse, or a whole property that is kept or later sold.
- **Life insurance.** Fixed-dollar payout and premium, an optional end age, and single-life or joint first/second-death cover. The payout is tax-free to the survivor, or to a named beneficiary outside probate.
- **Extra cost and extra money in.** Each can repeat. Money in can be taxed as one spouse's ordinary income and can grow with inflation.

Every event is timed the same way: by a year, a spouse's age, the first death, or the start of care. The design is strict about costs the household can't afford:

- A renovation or extra cost is paid from savings first, then from unused HELOC room.
- Whatever is still missing fails Goal 1 (spending covered every year) and gets a notice naming the event.
- Borrowing on the HELOC for an event is acceptable while the household can pay the interest. A year in which the HELOC has to lend money to pay that interest fails Goal 1.
- No new loan is invented, because a retiree with no savings and no HELOC room would not qualify for one.

Couples with a policy that pays at the first death get a fourth stress test, "Early death", so a term policy has a case in which it pays. Events belong to each scenario separately, and each can be copied to other scenarios. Saved plans open with the same results as before.

## Paraphrase: how it will be built

**Data.** The stored sale, downsize and purchase fields stay where they are on each property, so old files and the protected test plans keep working; Future plans edits those fields.

- One timing type, `When`, is used everywhere: the existing sale union plus `{age, spouse}`. Purchase and downsize gain this `When` form beside their old year field.
- An inherited property is an owned asset with a new `owned` form.
- The five new kinds go in a new per-scenario list, `futureEvents`: at most 20 items, ids `ev-<n>`, not reused across scenarios.
- The file stays version 2 and nothing is converted on load.

**Engine.**

- `resolveWhen` in `units.ts` turns each `When` into a calendar year for both the engine and the screen. "At the first death" means the year after it.
- `normalizeAssets` adds `inherit` and `renovation` asset events. A new `normalizeEvents` builds cash events in nominal dollars; life insurance stays fixed.
- Each year, sales come first, then inherits and purchases, then renovations; then cash in, premiums and costs. The need includes premiums and event costs, then the withdrawal solve runs.
- Event costs that savings can't pay draw HELOC room month by month. The living gap draws first; event costs then draw the HELOC tied to the event, then the others; never the investment part, never a reverse mortgage, working years too.
- Each HELOC tracks an "event part" (`loanEventNom`). Repayments reduce it in proportion, and a sale clears it.
- If the HELOC has to lend to pay the January 1 interest on its event part, that amount is reported as `interestBorrowedNom` and the year is short for Goal 1. It is not added to `shortfallNom`.
- Interest on an event part drawn for a rental renovation is tax-deductible.
- Payouts happen in the insured's death year if the policy is still in force. Figures go in a new `YearRow.events`, which the four existing reference plans don't read.
- `early_death` sets the insured's life expectancy to a new Settings key and is skipped, with a notice, when it doesn't apply.

**Screens.**

- A new FuturePlansTab with the list, the Add menu and editors; a property editor reuses the Assets card fields.
- Assets is trimmed and gets a link line to Future plans. Spending hides "Life insurance" at $0.
- Results charts get one marker per year with events. Five new notices. Goal 3 shows "x of 4" or "x of 3".
- Compare scenarios lists events that differ and ranks stress tests by the share passed; each event editor has a copy button.

**Order of work.** Seven commits: EV-1 types and schema; EV-2 a fifth reference plan written from the design alone; EV-3 engine events and HELOC rules, with the fifth plan's comparison on; EV-4 life insurance; EV-5 screens, gated on an approved mockup; EV-6 Early death, gated on the author's age value; EV-7 docs, the timing check and the `stage-ev` tag.

## Findings

### Major

1. **The fifth reference plan is compared from EV-3, but its life insurance arrives in EV-4** (Order of the work; EV17). EV-3 can't pass against a fixture with policies. Fix: compare from EV-4, or say EV-3 skips the policy columns and EV-4 adds them.
2. **The payment order of purchases, living costs and event costs contradicts itself** (data flow step 5 against the `yearSolve.ts` entry). One says "purchases (A9), then living, then event costs", the other "purchases, event costs and living". "Goes to purchases first" is also ambiguous. Fix: one sentence stating what savings pay in order and what is left unpaid in order, used in both places.
3. **The borrowed-interest rule (EV8) can't be computed as written** (EV8; data flow steps 3 and 5; "The HELOC's event part"). It is unclear whether "interest on the event part as of January 1" is twelve months on the January 1 balance or only January's, how a short draw is split between the living gap, spending-part interest and event-part interest, and what "cash in that month" means. Fix: a worked formula, a month-level priority and a numeric example.
4. **Premiums fit neither payment rule in working years** (data flow step 3; EV6; G-EV6). Fix: say whether premiums are paid as living costs (A28, D1) or as event costs, and whether an unpaid premium lapses the policy.
5. **The rental-renovation interest deduction can't be tracked** (Rental renovations; `incomeAssembly.ts`). A HELOC's single event part can mix home, rental and other draws, and a rental's cost can spill onto another property's HELOC. Fix: a deductible sub-balance (for example `loanEventDeductibleNom`) or a stated share rule, and whose income the deduction reduces.
6. **What happens to a renovation whose cost goes unpaid is not stated** (G-EV6; EV6; data flow steps 1 and 5). Fix: state in EV6 whether the renovation still adds value and tax cost when part of its cost is a shortfall.
7. **`{ whenCareStarts }` and `{ atFirstDeath }` are not defined for cash events or one-person plans** (EV4; `When`). Fix: say whose care counts for an event with no owner, what the first death means for one person, and whether the care year itself is the event year.

### Minor

8. The spouse-died rule covers only age-timed events; say it applies to any event whose recipient has died, and what happens to taxable money in (EV5; G-EV5).
9. The `eventCosts.test.ts` line says borrowed interest is "counted as shortfall", against EV8; say "a short year for Goal 1 and in `totalShortfall`, not in `shortfallNom`", and say what the Goal 1 tile's total shows.
10. `warnings.test.ts` says "four notices"; five are listed elsewhere.
11. The Documents list names the same items as both still to add at EV-7 and already done.
12. Built text still reads "x of 3" with no forward marker: Glossary "Stress test" and Results Goal 3.
13. "x of 4" when Early death is skipped is ambiguous; state it.
14. "A policy that pays at the first death" misleads for a single-life policy on the spouse expected to die second; phrase as "a single-life policy on either spouse, or a joint first-death policy", and say what happens when a term ends before the early-death age.
15. The edges of a policy's term are not stated: whether the end-age year is covered, and what "current age" means.
16. Whether a repeat's `until` is inclusive, and whether an event whose `When` resolves to no year is left out.
17. CUJ 10 lacks the step that makes the second scenario, and relies on D11 firing for event-cost draws, which the Engine section doesn't say.
18. EV7's proportional repayment doesn't say whether the investment part is included.
19. The sample policy gives only its premium.
20. Who writes the fifth reference plan is not stated (earlier ones were written by a separate AI session).
21. Where a downsize's new home is shown and edited is not stated.
22. The EV decision table lists EV16 before EV15.
23. The money-in placement relies on `saleProceedsByOwner` and `combinedShares` without a cross-reference to the step 6 surplus rule.
