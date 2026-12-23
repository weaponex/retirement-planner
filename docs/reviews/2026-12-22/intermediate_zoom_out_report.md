# Intermediate Zoom Out Report (Stage 8): Stage EV, Future plans

**Target:** `E:\Documents\Projects\retirement-planner\docs\designs\retirement-planner.md`. Only the Stage EV parts are in scope.
**Standard:** `zoom-out-standard.md`
**Earlier reports read:** `zoom_out_report.md`, `zoom_out_report_r2.md`, `comprehension_report.md`, `critic_report.md`, `critic_report_r2.md`

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed |

Severity count: 0 Blocker, 1 Major, 8 Minor.

Settled author decisions are not re-raised. These include the full scope, every event per scenario, storage on each property, EV before the G-UX13 re-test, all-or-nothing event costs, and EV8's interest rule (EVR-7).

## What Stages 6 and 7 changed

The biggest change made the stage simpler. EV7 "No new loan" (line 714) removed the third borrowing system, and a Non-Goal now records that (line 294). In its place, the review rounds added:

- a HELOC sub-ledger: a spending part, an event part, and a map of the deductible amount for each rental
- a Goal 1 test in three parts: `shortfallNom`, `unaffordableNom` and `interestBorrowedNom`
- all-or-nothing costs, judged in list order, after which the year is worked out again
- a version 3 file under a new storage key (EV19)
- "not in the totals" lines in the breakdown, an Estate bar and a Goal 1 cause line
- an Early death tab with its own question
- a `copyProperty` action
- sale pointers on every property card

The overall shape still holds. Most of the added cost sits in EV6 to EV8, and some of it can still be trimmed or written down more plainly.

## Prioritized Findings

### Blocker

None.

### Major

#### M1. Event-part interest in a working year has no rule, and the shortfall can count it twice
- **Evidence:**
  - EV6 (line 713) makes event costs an exception to A28 in working years. It does not say what happens to the interest on a HELOC's event part.
  - EV8 (line 715) counts that interest in the year's need and sets `interestBorrowedNom = min(eventInterest, max(0, unpaid − purchase cash − event costs))`. It also says the interest "is not added to `shortfallNom`".
  - In the code, while everyone works, asset costs are paid from income only. Whatever income can't pay goes to `shortfallNom`, and the HELOC lends nothing (`yearSolve.ts:736-739`, `:783-791`, `const gap = working ? 0 : unfunded;` at line 791).
  - The runPath entry (line 4616) says "`totalShortfall` adds all three".
- **Problem:** EV6 to EV8 are written for retired years. Take a working year where pay can't cover the event-part interest:
  - A28 puts the unpaid interest into `shortfallNom`.
  - EV8's formula also reports it as `interestBorrowedNom`, even though no HELOC lent anything.
  - runPath then adds the two, so the interest is counted twice.

  The other reading is that the interest follows the event-cost route through savings and the HELOC. Under that reading the formula is correct, but the text never says so. The engine and the independent fifth reference calculator could each pick a different reading. EV8's "not added to `shortfallNom`" and line 4616's "adds all three" also pull in different directions.
- **Suggestion:** Add one clause to EV6. Pick one of these:
  1. "Event-part interest follows the event-cost route (savings, then HELOC) in every year."
  2. "In working years, event-part interest follows A28, and `interestBorrowedNom` is 0."

  Repeat the choice in the yearSolve entry (line 4611), and add a working-year case to `eventCosts.test.ts`.

### Minor

#### m1. Goal 1's total shortfall adds amounts that mean different things
- **Evidence:**
  - Line 4616: "`totalShortfall` adds all three, and the Goal 1 tile's total shortfall shows that sum."
  - Line 1468 lists the left-out cost and the borrowed interest under "Not in the totals".
- **Problem:** The three amounts are different kinds of money:
  - `interestBorrowedNom` was paid, by the HELOC.
  - `unaffordableNom` is a cost that was never spent.
  - `shortfallNom` is living need that nobody paid.

  Their sum matches no row in the breakdown, and it flows into the stress test's `totalShortfallToday` and into Compare. That works against the author's "too confusing" feedback.
- **Suggestion:** Use all three to decide whether a year is short. Make the dollar total `shortfallNom + unaffordableNom` only, and show the borrowed interest only as the cause line under the Goal 1 strip (line 1470).

#### m2. The deductible map for each rental is extra bookkeeping
- **Evidence:** EV7 (line 714) adds `loanEventDeductibleNom`, a map from rental id to the money drawn for that rental's renovation "on whichever HELOC paid". It comes with a rule for repaying in proportion and a rule for moving an entry when the rental is sold. It was added for critic Major 8.
- **Problem:** The deduction is in the settled scope, but tracking it for each rental across every HELOC is not. That tracking needs a map on each HELOC, a repayment rule and a transfer rule at sale time, all for an uncommon case: a rental renovation paid by another property's HELOC.
- **Suggestion:** Use the critic's own fallback. Deduct only the interest on the rental's own HELOC that was drawn for that rental's renovation. That is one number per HELOC, and D14 already clears it at the sale. Record the other-HELOC case as a new known gap, EVR-8. This is the author's call.

#### m3. A HELOC limit used only for the affordability test
- **Evidence:**
  - EV6 (line 713) tests affordability with each HELOC's limit "worked out from the property's value without the renovation's added value".
  - In the code, `step.ts:260` sets `loanLimitNom` from `a.valueNom` inside `startOfYear`, and the design applies renovations in that same step (line 1411, step 1).
- **Problem:** This reads as a second limit that exists only for the test. The text doesn't say whether the year's real draws use the higher limit.
- **Suggestion:** State one rule instead: "the year's HELOC limits are set before that year's renovations are applied; added value raises the limit from the next year." Then no separate test limit is needed.

#### m4. Version 3 takes a number another stage was promised, and the read chain skips v1
- **Evidence:**
  - EV19 (line 726): "if there is none, it reads `rp.plan.v2` once".
  - Today's v2 reader falls back to `rp.plan.v1` (line 1254; `storage.ts:128-138`).
  - UX-ALT-V (lines 2845-2848) and the Non-Goal at line 286 give "Plan file version 3 with a conversion step" to the later input-changes stage. Neither passage has an EV marker.
  - EV19 names the backup `rp.plan.v3.backup2` (line 726). The existing pattern is `rp.plan.v2.backup.2` (`storage.ts:29`).
- **Problem:**
  - A browser that only has a v1 save is not covered.
  - The later stage's file silently becomes version 4, which will need another key and another read step.
  - The backup name doesn't follow the existing pattern.
- **Suggestion:**
  - State the chain as "read the newest key present: v3, then v2, then v1", so later versions can reuse it.
  - Add "(To be changed by EV19: that stage's file becomes version 4)" at UX-ALT-V and at line 286.
  - Name the backup `rp.plan.v3.backup.2`.

#### m5. The extra-solve limit and the timing test don't match
- **Evidence:**
  - The risk row (line 2991) says "At most one extra solve per left-out occurrence".
  - EV6 (line 713) judges several costs in one year "one at a time in `futureEvents` list order ... given those already kept". With k costs in a year, that can take up to k solves, not one per cost left out. Each solve already includes the split passes and the bisection (`yearSolve.ts:765-776`).
  - The cases timed don't match. Line 2991 times a 3-scenario case with yearly repeats that are never affordable. EV17 (line 724) says "a plan with events". The Tests entry (line 4674) times only "the sample plan with its events".
- **Suggestion:** Restate the limit as "up to one extra solve per event cost in a year where any cost is left out". Make line 4674 time the line-2991 case as well as the sample plan.

#### m6. `copyProperty` goes beyond EV16
- **Evidence:**
  - EV16 (line 723) says "Each event can be copied".
  - Line 4634 adds `copyProperty(assetId, scenarioIds)` alongside `copyEvent`.
  - SC4 is still deferred, and the brief (line 647) chose to ship copy-and-compare first.
- **Problem:** Copying a property means inserting it into another scenario's `ownedAssets` list. The order of that list decides the order HELOCs are drawn (D4) and the names of the reference columns (line 2878). That makes a second copy path with its own checks.
- **Suggestion:** Choose one:
  1. Cover property copying in EV16 and G-EV7, and say where the copied property goes in the target list.
  2. Limit Copy to `futureEvents`, and leave bought and inherited properties to cloning in Manage scenarios (as zoom-out r2 N13 offered).

#### m7. Repeated and broken text left from the review rounds
- EV12 (line 719) ends "at or after the insured's planned death age,." The "no policy in force" clause was moved earlier in that cell, and the end of the sentence was left broken.
- Line 1452 states the rule for choosing the insured twice. Keep only the reference to EV12.
- The yearSolve entry (line 4611) twice says that a cost that can't be paid is worked out again without it and recorded in `unaffordableNom`. Delete the second copy.

#### m8. Two lists of changed passages that disagree
- **Evidence:** Lines 697-704 list the earlier passages EV changes: A18, A26, D11, SC7, G-SC7, SC16, G1, the plan file format, Persistence, the Goal 1 tile, Income by source and Settings. The EV-7 list at line 4683, which drives the pass that turns "To be changed" markers into "changed", leaves all of those out.
- **Suggestion:** Replace the list at line 4683 with "every passage listed in 'Earlier text this stage changes' (Decisions for future plans)", so there is only one list.

## Verdict

Stage EV is ready for the implementation-readiness test once M1 is settled, which takes one sentence. The Minor items are cheap and can go into the same edit.

**Size and shape:** Dropping the new loan removed more than the review rounds added, and the settled scope fits the problem. The stage is at the top of a reasonable size, though, and EV6 to EV8 now hold most of the rules. The cuts still available are inside those decisions, not in the scope:

- m2: the deductible map for each rental
- m3: the limit used only for the test
- m1: the summed shortfall
- m6: `copyProperty`

There are no Blockers, and no part of the stage rebuilds something that already exists. It reuses `loanMonths`, `nextId`, `householdBlocks`, the SC7 key pattern and the existing cash split by owner. The only design dead-end found is the version-number clash in m4.
