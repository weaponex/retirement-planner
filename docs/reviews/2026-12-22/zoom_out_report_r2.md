# Stage 5 (Initial Zoom Out), re-audit: Stage EV (Future plans)

**Target:** `docs/designs/retirement-planner.md`, the Stage EV parts only (G-EV1..G-EV10, EV Non-Goals, CUJ 10, EV1..EV17, Technical Plan "Future plans (EV)", EV stage row, EVR-1..EVR-4, EV Alternatives, "Stage EV (future plans) files").
**Earlier round:** `docs/reviews/2026-12-22/zoom_out_report.md`
**Date:** 2026-12-22

## Reviewer status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed |
| `egm-inventive-catalyst` | completed |

Line numbers are approximate. The two reviewers agreed on every status below. Where they differed, the stricter status is used. The synthesizer checked N1 against `src/engine/assets/step.ts:328-407` and against EV7, EV8 and the yearSolve entry (~4556).

These points were not re-raised, because the author decided them: full scope is kept (M8), every event belongs to one scenario, storage stays on each property, and EV comes before the G-UX13 re-test. Neither reviewer found the design contradicting itself on any of them. The one exception is the Compare scoring in N2, which follows from per-scenario policies.

## Earlier findings

| ID | Status | Why |
| --- | --- | --- |
| M1 Early death | Partly | Fixed: EV12 and G-EV8 (~241, ~709) run the test only when the plan has a policy, and skip it when the age is out of range. Not fixed: Compare scoring now mixes "x of 3" and "x of 4" (N2), and the insured spouse is still chosen by list order (N5). |
| M2 Third borrowing system | Partly | Fixed: new loans are an entry in `loanMonths` inside `assets/` (EV7, ~1428, ~4555). New problem: the monthly interest this brings creates N1. Not fixed: the A9 entry-order gap is kept on purpose but has no Known gaps row (N14). |
| M3 Interest rule vs HELOC | Resolved | EV8 states the rule. EVR-1 (~3055) records the HELOC and reverse-mortgage difference. The accrual and identity wording is still open (N4). |
| M4 Life insurance category | Resolved | EV13 keeps `life_insurance` stored and hides it only at $0. The persistence test is listed (~4606). One stale line remains in the SpendingTab entry (N11). |
| M5 Timing encodings | Partly | Fixed: EV4 defines one `When` type and states the payout year. Not fixed: purchase and downsize still have a year field and a `when` field side by side, with no rule for which wins (N8). |
| M6 Chart markers | Partly | Fixed: the premise is corrected (~1445). Not fixed: "a marker for every event that happened" (~4590) will still overlap, and `IncomeChart` drops markers that overlap (N9). |
| M7 Stage row and gate | Partly | Fixed: the EV row is in the stage table (~3089), with the re-test waiver dated. Not fixed: there is no mockup gate for the new tab, and `stage-ev` is not added to AGENTS.md (N10). |
| M8 Scope | Not resolved (author's decision) | Full scope kept (~2857). Not re-raised. |
| m1 `nextId` | Resolved | ~1412 and ~4579 scan `futureEvents` in every scenario (SC6). "Never-reused ids" claims more than the code does (N11). |
| m2 Stale cross-references | Partly | C6, CUJ 7, G-SC3, SC8 and the tab order are fixed. G1 ("six input tabs", ~152), CUJ 1 (~364), CUJ 9 (~415) and SC19 (~666) are still stale (N11). |
| m3 Known gaps | Resolved | EVR-1..EVR-4 are added (~3055-3058). Skipping the reverse mortgage is stated as by design in EV6. |
| m4 Reference plan | Resolved | EV17 adds the fifth reference plan and the timing check (~713, ~4617). |
| m5 CUJ 10 warning | Resolved | CUJ 10 (~421) cites the D11 warning. |
| m6 HELOC order | Resolved | EV6 gives the order: tied HELOC, then the other HELOCs, never a reverse mortgage. It also covers interest in working years. |
| m7 Rate with no HELOC | Resolved | Readiness (~4582) requires a rate on the event when no property has a HELOC. One edge case remains (N12). |
| m8 Recipient | Resolved | `owner` is used as the recipient (~1411, ~4553). |
| m9 Sale proceeds by owner | Resolved | Widened into cash in by owner (~1424). Matches `step.ts:177` and `yearSolve.ts:952-963`. |
| m10 Asset row fields | Resolved | `improvementNom` and `inheritedNom` added (~4555). |
| m11 Household blocks | Resolved | Events join `householdBlocks` across scenarios (~4578). |
| m12 Tab routing and cap | Resolved | `tabForAssetPath` is added, and the cap wording is fixed (~4580). |
| m13 Older vehicle and "other" sales | Resolved | Covered at ~1441. |
| m14 Sample plan | Resolved | Named in EV-4 (~4546, ~4615). A follow-on problem is in N7. |
| m15 Payout year | Resolved | Stated in EV4 and at ~1426. |

## New and remaining findings

Summary: 0 Blocker, 3 Major, 12 Minor.

### N1. The year a new loan is first drawn always fails Goal 1. Severity: Major
* **Lens:** both reviewers
* **Scope:** EV7 (~704), EV8 (~705), G-EV6 (~239), CUJ 10, Engine "New loans" (~1428), loanMonths and yearSolve entries (~4555-4556)
* **Problem:**
  * EV7 charges new-loan interest "month by month like a HELOC's". In `loanMonths` (`step.ts:379`), interest on money drawn since January 1 joins that month's gap.
  * A new loan is drawn only after savings and every HELOC's room are used up. So in the draw year, interest on that year's draws can be paid only by growing the new loan.
  * Under EV8, that growth counts as shortfall, and yearSolve adds it to `shortfallNom`. Goal 1 therefore fails in every year a new loan is first drawn. Example: a $30k gap spread over the year at 7% gives about $1k of interest, and Goal 1 fails.
  * This is the "Goal 1 fails whenever a new loan is used" outcome the author rejected (~2871). It also contradicts G-EV6, and CUJ 10's renovation story will always show a failed Goal 1.
  * The fifth reference calculator is written from the design alone, so this behavior would be built in as written.
* **Suggestion:** Pick one and state it in EV7 and EV8.
  1. A new loan charges interest only on its January 1 balance, as a cost of the year, starting the year after the draw. EV8 then holds as intended. The cost is that draw-year interest is slightly understated.
  2. Keep monthly interest, but don't count interest accrued during the year on draws made that year as shortfall. Only interest on the January 1 balance that can't be paid counts.
  3. Accept the outcome, and reword G-EV6 and CUJ 10 to say "a year that needs a new loan fails Goal 1". If you choose this, weigh whether the loan is still worth its machinery compared with a plain shortfall and a notice.

  For option 1 or 2, add an `eventLoans.test.ts` case for a loan first drawn in March.

### N2. Compare scenarios ranks "x of 4" against "x of 3". Severity: Major
* **Lens:** both reviewers
* **Scope:** G-EV8 (~241), ~1447, SC18 (~665), SC16 note (~663), CompareScenarios entry (~4591)
* **Problem:**
  * The headline comparison (EV11, ~2878) is "buy the policy or not". It puts a column with four stress tests next to one with three.
  * SC18 marks "most stress tests passed" by raw count. So 4 of 4 beats 3 of 3 only because it ran one more test, and 3 of 4 ties 3 of 3 even though it failed a test.
  * If two scenarios have policies on different spouses, their Early death tests are different events.
  * SC18 and SC16 were not amended; only the label changed.
* **Suggestion:** Rank "Best" on the three shared tests only. Show Early death as its own Compare row with three states: passes, fails, or "not run: no policy". As a simpler fallback, rank by fewest tests failed. Amend SC18 and SC16 with a dated EV pointer.

### N3. The living gap and the event-cost gap share HELOC room, and nothing says which goes first. Severity: Major
* **Lens:** `egm-inventive-catalyst`
* **Scope:** EV6 (~703), data flow step 5 (~1398-1400), loanMonths entry (~4555: "takes the year's event-cost gap beside the living gap"), yearSolve entry (~4556)
* **Problem:**
  * The two gaps fall back to different lenders. The living gap goes from HELOCs to reverse mortgages, and only in retired years (A28). The event-cost gap goes from HELOCs to the new loan, which has no limit.
  * Within one month of `loanMonths`, no rule says which gap takes HELOC room first.
  * If the event cost goes first, a living gap that HELOC room could have covered becomes a reverse-mortgage draw or a shortfall. Goal 1 can then fail even though the event gap had an unlimited fallback.
  * yearSolve's "purchases, event costs, living, in that order" says how the shortfall is split up. It does not say which gap gets a lender first.
* **Suggestion:** Each month, give HELOC room to the living gap first, then to the event gap, then draw the new loan. The gap without an unlimited fallback should get the limited resource first. State this in EV6 and the loanMonths entry, and add a unit case to `eventLoans.test.ts`. The cost: more new-loan notices and more estate debt.

### N4. The path for loan interest is described three ways, and the identity may count it twice. Severity: Minor
* **Lens:** both reviewers
* **Scope:** data flow (~1398-1401), EV8 (~705), Engine (~1428), yearSolve entry (~4556), invariants entry (~4564)
* **Problem:**
  * The data flow sends loan interest straight to "added to the loan, counted as shortfall". EV8 and ~1428 use HELOC room first. The yearSolve split has no loan-interest part.
  * If the loan books interest it has to borrow as drawn (`borrowedNom`), and yearSolve also adds it to `shortfallNom`, the household identity at `step.ts:406-407` counts it twice.
* **Suggestion:** Use one sequence everywhere, the one in EV8. Accrue interest that has to be borrowed on the new loan the way a reverse mortgage accrues it (`step.ts:380`), not as a draw. Name it as an explicit identity term, for example `interestAccruedShortNom`, and state in the invariants entry that it is an accrual.

### N5. Early death misses its purpose for second-death policies and one-person plans. Severity: Minor
* **Lens:** `egm-inventive-catalyst`
* **Scope:** Problem (~145), EV12 (~709), ~1432, ~4605
* **Problem:**
  * On a joint second-death policy, the test kills one spouse, the policy doesn't pay, and premiums are still due.
  * In a one-person plan, an early death shortens the plan. Goal 1 almost always holds, and the payout only adds to the legacy.
  * In both cases Goal 3 still becomes "x of 4".
  * The insured spouse is taken from "the first policy in the list".
* **Suggestion:** Run Early death only in a couple plan with a policy that pays at the first death (single-life or joint first-death). Choose that policy explicitly rather than by list order. Otherwise, skip the test with the existing notice. Add two unit cases.

### N6. EV15 contradicts EV17. Severity: Minor
* **Lens:** both reviewers
* **Evidence:** EV15 (~714) says the `events` part is one "which the reference tests don't compare". The data flow (~1405) says "not in reference files". EV17 (~713) and ~4616 compare the `events` columns in the fifth plan.
* **Suggestion:** Reword to "the four existing reference plans don't compare it; the fifth does (EV17)". Also list EV15 before EV17 in the table.

### N7. The commit table contradicts itself, and the sample's results change twice. Severity: Minor
* **Lens:** both reviewers
* **Evidence:**
  * ~4539 says "Commit 5 is the first that changes a result (Goal 3)". But EV-2 to EV-4 already change results for plans with events and for the sample.
  * EV-5 says "which no saved plan has", yet the sample gains a policy in EV-4.
  * The UX landing screenshots of the sample's charts will change, but they are missing from the file list.
* **Suggestion:** Say "Commits 1 to 4 change no result for a plan without events". Either move the sample's policy into EV-5, or note in EV-5 that the sample's Goal 3 changes too. List the screenshot retake under the commit that changes them.

### N8. "One timing type" still has paired fields. Severity: Minor
* **Lens:** both reviewers
* **Evidence:** `{purchaseYear | purchaseWhen}` and `downsize: {year | when}` (~1383-1385, ~1411), compared with EV4 and G-EV5.
* **Suggestion:**
  * Have the schema refuse a record that sets both forms.
  * Have the Future plans editor write only `when` and clear the old field.
  * Read every timing through one adapter inside `resolveWhen`.
  * Add a case to `when.test.ts`.

### N9. Chart markers will overlap and be dropped. Severity: Minor
* **Lens:** both reviewers
* **Evidence:** ~1445 and ~4590 say "a marker for every event that happened". It is unclear whether a yearly premium counts as an event that "happened". Repeating costs add a marker every year, and `IncomeChart` drops markers that overlap.
* **Suggestion:** State that premiums never get a marker; only the payout does. Draw at most one marker per year ("3 events") that opens that year's rows on Future plans.

### N10. Stage gate: no `stage-ev` tag and no mockup gate. Severity: Minor
* **Lens:** both reviewers
* **Evidence:**
  * AGENTS.md (~47-51) lists stage tags without `stage-ev`, and EV-7 (~4549) doesn't name AGENTS.md. Earlier stages did (~4256, ~4508).
  * The EV row's gate (~3089) names only the go-ahead and the config value. Earlier new screens (OA6, PH, UX2, UX13/UX14) were gated on an approved mockup.
  * Because EV comes first, testers in the re-test will see the new tab before anyone has reviewed its layout.
* **Suggestion:** Add "AGENTS.md: `stage-ev` after `stage-ux`" to EV-7. Gate EV-4 on an approved Future plans mockup covering the list, the Add menu and one editor, or record that the tab follows the approved shadcn look without one. This does not change the decided order of EV before the re-test.

### N11. Stale or inconsistent text. Severity: Minor
* **Lens:** both reviewers
* **Items:**
  * SpendingTab entry (~4588) says "No life insurance line". EV13 and ~1443 show the line, with a notice, when it has an amount. Suggested wording: "hidden at $0, shown with the notice otherwise (EV13)".
  * "Four notices" (~1446, ~4563, ~4610) leaves out the Early death skipped notice that EV12 and G-EV8 require. Make it five, and add it to `warnings.test.ts`.
  * G1 (~152) still says "six input tabs". CUJ 1 (~364) leaves out Future plans.
  * CUJ 9 (~415) says the cottage sale is a difference "under Assets". ~1451 now groups it under Future plans.
  * SC19 (~666) counts "every cost of a home on the Assets tab", but a home bought later now sits on Future plans. Say whether it counts.
  * ~4578 says "never-reused ids". `nextId` (`store.ts:454-461`) only avoids ids that some scenario still holds. Reword to "not reused while any scenario holds it (SC6)".
  * Removing a property removes its tied renovations (~4578). Say what happens to extra costs tied by `assetId`.

### N12. The rate fallback can pick a property that isn't held that year. Severity: Minor
* **Lens:** both reviewers
* **Evidence:** EV7 says "the first property with a HELOC in list order". Readiness (~4582) checks only that some HELOC exists. If that property is sold, or not yet bought, in the event's year, the run has no rate even though readiness passed. Also, removing a HELOC on Assets can block a run because of an event on Future plans.
* **Suggestion:** Either take the rate from the inputs whether or not the property is held, or use the first HELOC property held in the event's year, with readiness requiring the event's own rate when there is none. A simpler alternative is a sourced config default (`planning.event_loan_rate`) in place of the per-event rate, which would remove the conditional readiness rule.

### N13. Copy covers more than the `copyEvent` interface. Severity: Minor
* **Lens:** `egm-zoom-out`
* **Evidence:** ~1452 copies a bought or inherited property together with its sale or downsize. `copyEvent(eventId, scenarioIds)` (~4578) covers `futureEvents` only. The sale of a property owned now is a field on an `ownedAssets` entry, and nothing says whether it can be copied.
* **Suggestion:** State what can be copied for each row kind, and give property rows a form of the copy action that takes an asset id. Alternatively, limit Copy to `futureEvents` and say so.

### N14. The A9 entry-order gap is kept but not recorded. Severity: Minor
* **Lens:** both reviewers
* **Evidence:** EV6 says "Purchases ... keep A9". A renovation entered as part of a purchase price gets interest-free A9 treatment, while the same renovation entered as a separate event pays loan interest. There is no Known gaps row for this.
* **Suggestion:** Add EVR-5 to record the difference as deliberate.

### N15. The fifth reference plan comes after the engine and the screens. Severity: Minor
* **Lens:** `egm-inventive-catalyst`
* **Evidence:** The reference plan is EV-6 (~4548), after EV-2 to EV-4. It needs only the design, so engine errors would show up only after the screens are built on top of them.
* **Suggestion:** Write the fixture beside EV-1 and compare it from EV-3. If the design changes during the build, the author re-approves the fixture.
