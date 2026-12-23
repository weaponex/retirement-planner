# Critic Review (Stage 7): Stage EV, Future plans

**Target:** `docs/designs/retirement-planner.md` (lines 1-3033, feature spec only; Stage EV sections and how they fit the rest)
**Date:** 2026-12-22
**Earlier rounds given to reviewers:** `zoom_out_report.md`, `zoom_out_report_r2.md`, `comprehension_report.md`. Author decisions marked "Author, 2026-12-22" were treated as settled.

## Reviewer status

| Reviewer | Standard | Status |
| --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed (persona file is `agents/design_critic.md`) |
| `egm-structural` | feature-spec-standard.md | completed |
| `egm-style` | none (AGENTS.md writing rules) | completed |

**Totals after deduplication:** 0 Blocker, 14 Major, 27 Minor.

Line numbers are the ones the reviewers reported. They point to the design as it stands now.

---

## Blocker

None.

---

## Major

### 1. Earlier decisions that EV changes have no markers where they stand
* **Lens:** structural
* **Evidence:** line 694 lists O16, D1, D3, D16, D19, A28, D8 and WI11 as changed by EV. Their rows (335, 514, 516, 521, 529, 532, 491, 640) have no EV note. A15 (478) has none either, although line 1451 depends on it. WI11 still says "Goal 3 is met when all three pass … 'N of 3'". Line 4642, in the plan, says these reversal notes have already been merged.
* **Problem:** the Reading rule (line 8) says a replaced passage is marked where it stands. A reader who goes to WI11 or D1 gets the old rule.
* **Fix:** put a short dated marker at the start of each row, in the form used at C6 (550) and SC8 (655). For example: "(To be changed by EV12, Stage EV: a fourth test, Early death, …)". Then correct line 4642.

### 2. "Since Stage EV" notes describe an unbuilt stage as built
* **Lens:** structural
* **Evidence:** line 8 says a "designed, not built" stage is marked "to be replaced by …". Lines 692 and 4550 say EV is "Proposed; not built". Yet lines 19, 152, 181, 399, 415, 441, 550, 655, 665, 666 and 2976 read as if the Future plans tab exists. Line 19 counts it among today's tabs, and line 441 gives the current tab order with it included.
* **Problem:** a fresh reader can't tell whether the tab exists today.
* **Fix:** reword each note to "(To be changed by EVn, Stage EV: …)". Keep today's text at lines 19 and 441 and add the note beside it. At EV-7, change "to be changed" to "changed", as Stage UX did.

### 3. Risks & Mitigations has no Stage EV rows
* **Lens:** structural, design
* **Evidence:** lines 2935-2967 have rows for UX and A but none for EV. The EV risks appear only as EVR-1 to EVR-5 in the implementation plan (from line 3069), outside the spec. The standard's "Risks & Limits" section requires them in the spec.
* **Fix:** add "(Stage EV)" rows that point to existing decisions:
  - The fifth reference plan shares the design's misreadings (EV17).
  - Goal 3 counts differ between scenarios, 3 tests against 4. SC18 ranking by share mitigates this.
  - The all-or-nothing cliff: a small edit, slider move or tip can flip an event in or out, so results jump and tips can overstate an effect.
  - Working a year out again for each event left out costs time (EV17 timing check).
  - HELOC interest is handled two ways (EVR-1).
  - A renovation entered as part of a purchase is paid differently from one entered as an event (EVR-5).
  - One fixed early-death age could be read as a forecast.
  - Policies have no cash value or policy loans.
  - Premiums are counted twice if the old Spending line is kept (the EV13 notice mitigates this).
  - The rollback risk in Major 9.

### 4. Several EV rejections in Alternatives give no reason
* **Lens:** structural
* **Evidence:** lines 2846, 2856, 2864, 2875, 2887, 2889 and 2898 restate the decision ("the full scope goes in this stage", "premiums are on the policy", …) instead of giving a trade-off. The standard says a rejection must state a concrete technical or scope trade-off.
* **Fix:** add one clause per bullet naming the cost avoided. For example:
  - 2846: two editors for the same field, and which one wins.
  - 2875: a rule per event multiplies the readiness and reference cases.
  - 2887: premiums kept in two places get counted twice.

### 5. The Withdrawals breakdown and the Estate waterfall don't show event money
* **Lens:** design
* **Evidence:** A18 (2238-2241) makes the breakdown "the one place the rows are set", with "in + not covered = out". Stages D and C each added rows there (1176, 1189). The EV Screens list (1439-1459) adds only markers (1451). YearRow.events (1436) carries money in, payouts, event costs, event HELOC draws and premiums. EV6 (703) keeps `unaffordableNom` separate, and EV8 (705) keeps `interestBorrowedNom` out of `shortfallNom`.
* **Problem:** in an event year, "in + not covered = out" no longer adds up. If a year fails Goal 1 only because an event was left out, or because event interest was borrowed, the Goal 1 strip turns red (2209) while "Then not covered" shows $0. A beneficiary payout added to the legacy (1435) has no Estate bar (2221), so the waterfall doesn't reach the legacy figure.
* **Fix:** add a Stage EV Screens entry, with forward notes at 2238 and 2221:
  - Money-in rows: "Inheritance and other money in", "Life insurance payout" and "Borrowed for future plans".
  - Money-out rows: "Future plans costs", with premiums as a sub-line under the spending need.
  - Under "Then not covered": "Left out, can't be paid: $X" and "Interest borrowed on future plans: $X".
  - An Estate bar: "Life insurance to beneficiary (outside probate)".
  - Update the row count in cross-tab.spec.ts.

### 6. "Premiums are living costs" doesn't say whether premiums are scaled
* **Lens:** design
* **Evidence:** EV6 (703), 1398 ("need = living (premiums included)"), 1430 and 2902. In the code, spendingNeed.ts (lines 3-5, 24, 42) scales living costs by keepPct and the survivor percentage, and sets them to 0 during care and before the first retirement. stressTests.ts:174 adds 15% for Lifestyle creep.
* **Problem:** if premiums are simply folded into living costs, a fixed second-death premium falls to 70% after the first death and to 0 during care, and rises under Lifestyle creep. It is also unclear whether A26 counts premiums while both spouses work. The fifth reference plan has both a term policy and a joint policy, so its calculator will pick one reading.
* **Fix:** add one sentence to EV6. Premiums are a fixed-dollar amount added after the phase, survivor, care and Lifestyle creep scaling, and are never scaled themselves. They are paid under A28 while working and D1 in retirement, and A26 counts them. Add a unit case for a second-death policy after the first death.

### 7. All-or-nothing doesn't say which event is left out when several in one year can't all be paid
* **Lens:** design
* **Evidence:** EV6 (703), 1406, 1432 ("once per such event"). EV17 (714) has the reference calculator written from the design alone.
* **Problem:** take two $20k costs with $30k available. Either one fits, but not both, and nothing says which is dropped. Repeats have the same gap, and the message "Can't be paid: $X short in YEAR" (1445) allows only one year.
* **Fix:** state the order. Judge the year's costs one at a time in `futureEvents` list order. Keep each one that can be paid in full, given those already kept, and leave out the rest. Judge each occurrence of a repeat on its own. The row then reads "Can't be paid in N years, first YEAR ($X short)".

### 8. The rental-renovation deductible part is one number per HELOC
* **Lens:** design
* **Evidence:** EV7 (704: `loanEventDeductibleNom`, "on whichever HELOC paid"), 1434 (deductible by the rental's owners in their shares) and 2903. The types.ts entry at 4568 is one field on OwnedAssetState.
* **Problem:**
  - Two rentals with different owners drawing on one home HELOC can't be split by owner.
  - When a rental is sold, D14 clears only that property's own HELOC. The home HELOC's deductible part stays, and its interest is still deducted with no rental income left. This breaks G12.
* **Fix:** track the deductible part per rental, as a map from rental id to balance on each HELOC, repaid in proportion. At the rental's sale, move its entry into the non-deductible event part, or repay it from the proceeds. Cite the rule in config/SOURCES.md and add a unit case. Or limit the deduction to a rental owned the same way as the HELOC and record a Known gap.

### 9. The file stays version 2 while its contents change, which undercuts rollback
* **Lens:** design
* **Evidence:** line 1423 ("the file stays version 2"); the Risks row at 2958 and the rollback NFR at 2926-2929. planSchema.ts is `.strict()` throughout. storage.ts:143-148 copies an unreadable save to one of two backup slots, or sets `notCopied` when both are full.
* **Problem:** after a rollback past EV, the older app rejects `futureEvents` and the new owned and sale forms. It calls a valid newer save unreadable instead of showing its "a newer version of the app saved it" message (storage.ts:158). If both backup slots are full, the save isn't copied. An exported EV file can't be imported into the older app.
* **Fix:** write version 3 with no conversion step, and keep reading version 2 as it is. Or add an accepted-risk row that says exactly what an older app does.

### 10. The "Can't be paid" notice breaks the rule that user-facing text is conditional
* **Lens:** style
* **Evidence:** lines 239, 703, 1445: "Can't be paid: $24,000 short in 2031, left out of the plan". WI10 (639) shows the house style: "Under these assumptions, …".
* **Fix:** "Under these assumptions, savings and HELOC room can't pay this: $24,000 short in 2031, so it is left out of the plan." Use the same text in G-EV6, EV6 and Screens. Require the new notices at 1453 to follow the same rule.

### 11. Early death's scope is described four ways
* **Lens:** style, structural
* **Evidence:**
  - EV12 (709) and G-EV8 (241) say "a couple with a single-life policy on either spouse or a joint first-death policy".
  - Lines 126, 181, 655 and 694 say "a plan with a (life insurance) policy". That wrongly includes one-person plans and second-death-only policies.
  - Lines 1437 and 2976 still say "a policy that pays at the first death", the phrase comprehension finding 14 flagged.
  - The glossary (2976) still says "One of three combined runs … Goal 3 passes when all three do".
* **Fix:** copy EV12's wording into every place. Rewrite the glossary entry to "One of the combined runs … Goal 3 passes when every test run passes (WI11, EV12)."

### 12. Timing types contradict EV4
* **Lens:** style, structural
* **Evidence:** line 1384 has `{inherited: When, valueToday}` and line 1421 has `until: When`. EV4 (701) and lines 1415-1416 say both use `EventWhen`. `When` also allows `atFirstDeath` and `whenCareStarts`, which EV4 and line 2905 rule out for these kinds. The reference calculator would build this error in.
* **Fix:** change both to `EventWhen`.

### 13. A payout with no survivor has two destinations, and "estate" has two meanings
* **Lens:** style, design
* **Evidence:** EV10 (707) and 2889 say the payout goes to a named beneficiary, outside probate, and is added to the after-tax legacy. Line 1431 says "otherwise it goes to the estate (EV10)". The Non-Goal at 299 excludes "probate on a policy paid to the estate", a case EV10 says never happens. G-EV5 (238) and EV5 (702) say "to the estate after the second death" without saying whether that means the probate base or the after-tax legacy.
* **Fix:**
  - Line 1431: "otherwise it goes to a named beneficiary outside probate and adds to the after-tax legacy (EV10)".
  - Line 299: "a policy paid to the estate, and its probate".
  - G-EV5 and EV5: say which estate is meant.

### 14. Alternatives contradict the decided scope
* **Lens:** style, structural
* **Evidence:**
  - Line 2864 rejects deferring "Planned HELOC draws, …" because "the full scope goes in this stage". But planned HELOC draws are a Non-Goal (292, D1 at 514), and line 2876 rejects them.
  - Line 2858 justifies keeping age timing because "every event kind is timed the same way". EV4 (701) and 2905 narrowed this: a sale has four timing forms, every other event two.
* **Fix:** remove "Planned HELOC draws" from 2864. Change the reason at 2858 to the one already given at 2857: "a corrected birth year would leave the event at its old year".

---

## Minor

### Content and consistency

1. **G-EV10 promises more than Screens delivers** (style, structural). G-EV10 (243) says "Each event has a labelled marker". Line 1451 draws at most one marker per year and none for premiums. Fix: "Each year with events, other than premiums, has one labelled marker; with several events it gives their count."
2. **G-EV2 says "only on Future plans", but Assets shows a downsize line** (style, design). Line 231 conflicts with 1446 ("Downsized in 2034, see Future plans"). No such pointer is defined for a sale. The Assets text at 2234 and the Results line at 2246 have no EV note. Fix: say "edited only on Future plans". Add or rule out a pointer for a sale. Add forward notes at 2234 and 2238/2246.
3. **CUJ 10 doesn't test copying, and its outcome contradicts itself** (design, style). Lines 420-421: the second scenario is cloned after both events exist, so copying changes nothing. "The home's value rises by $30,000 from 2029" is stated without a condition, then a branch leaves the renovation out. Fix: clone before adding the events, copy only the inheritance, and have Compare list the renovation as the one difference. Make the value rise conditional, or split the CUJ into 10a and 10b.
4. **CUJ 9 contradicts itself, and CUJ 1 leaves out the new tab** (structural). Line 415's note doesn't match its own sentence ("the cottage's sale, under Assets"). CUJ 1 (364) has no marker. This was raised at r2 N11 and only partly fixed. Fix: put the note beside the clause it corrects, and mark CUJ 1.
5. **Screens still gives the old tab list** (structural). Line 2118 has no EV marker. Fix: "(To be changed by EV1, Stage EV: Future plans after Assets.)"
6. **Renovating in a sale or downsize year is undefined** (design). Step order (1396): sales, then inherits and purchases, then renovations. A renovation in a sale year is left out, and in a downsize year it isn't clear which home it applies to (a downsize keeps one asset id, units.ts:334-346). Fix: state both cases in EV4, or don't offer such a year in the editor.
7. **Edits from outside a scenario can break its rules** (design). A shared birth-year edit (SC3) moves age-timed events in every scenario. This can break the one-home rule or the 6-asset cap (1935). Copy to other scenarios (1459) doesn't handle a target already at 6 properties or 20 events (1417). Fix: make these readiness messages ("Incomplete" in Compare), and mark a full target "No room" in the copy list.
8. **The Goal 1 tile doesn't explain event-only shortfalls** (design). The tile at 2209 says "spending covered every year". Fix: for such a year, name the cause, for example "2031: renovation left out, can't be paid".
9. **The living gap takes HELOC room before reverse-mortgage room** (design). Lines 703 and 1403: an event can be left out even though total borrowing would cover both. Fix: record this as deliberate (EV6 or an EVR row), or change the order.
10. **Performance has no EV note** (design). Lines 2009-2072. Working a year out again for each event left out multiplies solves across base runs, stress tests, tips and scenarios. Fix: state the limit (at most one extra solve per event left out, 20 events) and time a yearly repeat that can never be paid, in 3 scenarios.
11. **Taxable money in the second-death year** (design). EV5 (702) doesn't say whether it goes on the final return or reaches the estate untaxed. Fix: one sentence in EV5.
12. **There is no tie rule for "the policy with the largest amount"** (design). Lines 709 and 1437. Fix: the older spouse first, then list order.
13. **Early death's screens are undefined** (style). Line 1437 says "like the others", but no Charts-card tab, question or Results line is defined for it (WI11 at 640). Fix: specify them, or narrow the sentence to "passes on the same rule".
14. **A "named beneficiary" with no field to hold the name** (style, structural). Lines 236, 707, 1420, 2889. Fix: say no name is stored ("named" means outside the will), or add a field.
15. **The new row part is said to exist "only in the fifth reference plan"** (style). Line 1410 is left over from N6. Fix: "compared only by the fifth reference plan (EV17)".
16. **EV8 says "above the tolerance" without naming it** (style). Line 705. Fix: name the constant in src/engine/constants.ts.
17. **EV6 wording** (style). Line 703: "HELOC limits as they stand without the renovation" is unclear, because the HELOC limit is entered by the user (D1). Say which limit could change and why, or drop the phrase. Drop "By design".

### Problem statement wording (style)

18. Line 130: the testers' complaint came before Stage UX and led to it. Fix: "the testers' main complaint, which led to Stage UX, …".
19. Lines 134 and 139: "Users ask about:" has no source. "Selling a business" can't be modelled correctly (it is a capital gain; Non-Goal at 298). Fix: "Plans often include:". Drop the business sale or qualify it.
20. Line 136: "The only workaround is … which the Spending tab can't do" contradicts itself. Fix: "There is no workaround: spending is a monthly amount per phase."
21. Line 144: "fail Goal 1 when the borrowing gets out of hand" is vague. Fix: name the EV6 and EV8 conditions.
22. Line 143: the $900,000 figure doesn't state its inflation rate. Fix: add the rate.
23. Lines 239 and 2878: "is fine". Fix: "passes Goal 1 while the year's cash flow pays the interest on the event part (EV8)".
24. G-EV1 (230) can be misread, and it says "Add button" where line 1443 says "Add menu". Fix: "A Future plans tab, between Assets and Spending, lists …", and use "Add menu" in both places.
25. Lines 241 and 709: "not earlier than the planned death". Fix: "at or after the insured's planned death age".

### Document structure and format

26. **Long cells, citations, ids and front matter** (style, structural):
   - Line 694's nine-clause sentence should be a bulleted list.
   - EV6 (about 230 words, four topics) should be split into sub-bullets or rows EV6a to EV6d.
   - Line 1423 should cite EV2 as well as EV13.
   - Line 1453's "an event that can't happen" should use the definition at 1415.
   - The ids paragraph (316) still says "CUJ 1-9" and doesn't define EV1-EV18, G-EV, EVR or the commits EV-1 to EV-7. Add the warning "EV-n is a commit, EVn a decision".
   - Status (4), Last revised (6) and the Overview have no EV entry. Add one marked "designed 2026-12-22, not built".
   - Components and data flow (717-805), Config contract (832) and Data contracts (1611) have no pointer to "### Future plans (EV)" (1376). Add one-line pointers.
   - Future Improvements (3017-3032) doesn't include the deferrals from line 293 and EVR-1.
   - The glossary (2969-3008) has no EV terms. Add "Future plans", "event part (of a HELOC)", "Early death", "Adds to value", "Can't be paid" and "Life insurance payout".
27. **The EV Alternatives don't follow the section's format, and formatting differs from the rest of the document** (style, structural):
   - The EV entries have no ids (other groups use A-BF, SC-A, UX-ALT-A), so line 293's "see Alternatives" points nowhere. Add EV-ALT-A … and cite them.
   - "Decided in the Stage 6 review" (2900) groups entries by review round. Move them under their topics and tag each "(Stage 6 review)".
   - Line 2891 rejects three alternatives with one reason. Give each its own reason.
   - Line 292: "Borrowing on purpose" should be "Planned borrowing". Line 294 should cite EV11.
   - Formatting: the code block at 1382 has no `text` tag; the EV sections use `* ` bullets where the rest uses `*   `; the EV table uses `:--` and an "Id" header; the links at 119, 692 and 1378 show a folder but open one file.
   - Success Criteria (301-308) has no EV tester line. For example: "enter a renovation and name the year Goal 1 changes".

---

## Outside scope (noted, not graded)

* Line 4571 in the implementation plan says to "Add to `shortfallNom` the event cost `loanMonths` couldn't cover", split three ways. This contradicts EV6's all-or-nothing rule, its four-way order and `unaffordableNom` (structural).
* Line 4642 says reversal notes were merged when they were not (see Major 1).
