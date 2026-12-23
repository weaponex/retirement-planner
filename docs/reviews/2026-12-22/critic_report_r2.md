# Critic Review, round 2 (Stage 7 re-audit): Stage EV (Future plans)

**Target:** `docs/designs/retirement-planner.md`, lines 1-3060 (the implementation plan from 3061 is out of scope). Only Stage EV and how it fits the rest of the design.
**Round 1:** `critic_report.md` (Majors 1-14, Minors 1-27). Also read: `zoom_out_report.md`, `zoom_out_report_r2.md`, `comprehension_report.md`.
**Date:** 2026-12-22

## Reviewer status

| Reviewer | Standard | Status |
| --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed |
| `egm-structural` | feature-spec-standard.md | completed |
| `egm-style` | none | completed |

Each reviewer also checked claims against the code: `storage.ts`, `App.tsx`, `types.ts`, `constants.ts`, `step.ts`, `store.ts` and `tabLabels.ts`. The synthesizer confirmed the storage claim in finding M1 against `src/state/persistence/storage.ts:140-173`.

**Result:** 0 Blocker, 4 Major, 16 Minor, new or remaining. Of the 41 round-1 findings, 26 are Resolved, 15 are Partly resolved and none is Not resolved. Where the reviewers disagreed, the table uses the stricter status.

## Round-1 findings: status

| # | Status | Note (design line) |
| --- | --- | --- |
| Major 1 | Resolved | Markers at O16 (336), A15 (479), A28 (492), D1 (515), D3 (517), D8 (522), D16 (530), D19 (533), WI11 (641). Other passages are still unmarked; see M4. |
| Major 2 | Resolved | 19, 152, 181, 400, 416, 442, 551, 656, 666, 667, 2996 now read as future changes. |
| Major 3 | Resolved | EV risk rows at 2978-2985. Rows 2979, 2980 and 2985 overclaim; see M1 and m1. |
| Major 4 | Partly | 2858, 2876, 2887, 2899, 2901 now give a trade-off. 2888, 2892, 2898, 2902, 2903, 2907-2909, 2915 still only restate the decision; see m15. |
| Major 5 | Partly | Rows, Estate bar and Goal 1 line are at 1459-1461, but the new "not covered" rows break the identity they claim to keep; see M2. |
| Major 6 | Resolved | EV6 (704): premiums are fixed dollars, added after scaling, counted by A26. |
| Major 7 | Resolved | EV6 (704) judges costs one at a time in list order. Repeat message at 1451. |
| Major 8 | Resolved | EV7 (705): a map per rental, moved to the plain event part at sale. |
| Major 9 | Partly | EV19 (717) moves the file to version 3, but under the same key, and the stated rollback behaviour is wrong; see M1. |
| Major 10 | Resolved | Conditional wording at 239, 704, 1451. 1462 states the rule. |
| Major 11 | Resolved | EV12 wording at 126, 181, 641, 656, 695, 1443, 2996. |
| Major 12 | Resolved | `EventWhen` at 1390 and 1427. |
| Major 13 | Resolved | 1437, 299, 238 and 703 agree. |
| Major 14 | Resolved | HELOC draws dropped from 2876. Birth-year reason at 2869, repeated at 2870 (m15). |
| Minor 1 | Resolved | 243. |
| Minor 2 | Partly | G-EV2 (231) fixed, but the sale pointer is not specified in Screens (1452) and 2246 has no note; see m5. |
| Minor 3 | Partly | 420-422 fixed, but "marked on the Results charts" is stated before the branch that leaves the renovation out; see m10. |
| Minor 4 | Partly | CUJ 9 is marked (416). The CUJ 1 marker (365) is pasted mid-sentence; see m6. |
| Minor 5 | Resolved | 2130. |
| Minor 6 | Resolved | EV4 (702). |
| Minor 7 | Resolved | 1469. |
| Minor 8 | Partly | 1461 is fixed, but the built Goal 1 tile text (2221) has no marker; see M4. |
| Minor 9 | Resolved | EV6 (704), EVR-6. |
| Minor 10 | Partly | Risk row at 2980, but its bound is wrong and Performance (2021-2084) has no EV entry; see m1. |
| Minor 11 | Resolved | EV5 (703). |
| Minor 12 | Resolved | EV12 (710). 1443 leaves out the tie rule; see m3. |
| Minor 13 | Partly | 1443 defines the Goal 3 line and the tab, but not the tab's question, which WI11 requires; see m3. |
| Minor 14 | Resolved | 1437. |
| Minor 15 | Resolved | 1416. |
| Minor 16 | Resolved | EV8 (706) names `COVERED_TOLERANCE` (exists at `constants.ts:77`). |
| Minor 17 | Resolved | EV6 (704). |
| Minor 18 | Resolved | 130. |
| Minor 19 | Partly | 134-139 fixed. 2876 still says "the household events users asked about" with no source. |
| Minor 20 | Resolved | 136. |
| Minor 21 | Resolved | 144. |
| Minor 22 | Resolved | 143. |
| Minor 23 | Partly | 239 fixed. 2890 still says "borrowing on the HELOC is fine". |
| Minor 24 | Resolved | 230. |
| Minor 25 | Resolved | 241, 710. |
| Minor 26 | Partly | Status, Last revised, pointers, Future Improvements, glossary and 1429 are fixed. Still open: 695 (one long sentence, incomplete), EV6 length, 1463 wording, no Overview paragraph; see m13, m14, m16. |
| Minor 27 | Partly | 292, 294 and 309 are fixed. Still open: 2903 (three options, one reason), the untagged code block at 1388, and folder link text at 119, 693, 1384; see m15, m17. |

## New or remaining findings

### Blocker

None.

### Major

#### M1. EV19 keeps the storage key, so a rollback overwrites the version 3 save, and the design says the opposite
* **Lens:** design, structural, style (all three).
* **Evidence:**
  * EV19 (717): "under the same storage key".
  * 1429: "An app from before Stage EV sees version 3 and shows its 'a newer version of the app saved this' message, leaving the save in place, as SC7 does for version 2".
  * 2985: "leaves the save in place (EV19)".
  * 2970: "New schema saves under a new key; old save kept".
  * G-SC7 (185) and SC7 (655): version 2 used a new key, `rp.plan.v2`, so that an older app wouldn't see the new save.
* **Problem:**
  * The design contradicts itself. SC7 avoided this exact problem by changing the key, so "as SC7 does" is false, and row 2970 conflicts with row 2985.
  * The built code doesn't behave as claimed. When an older app finds an unreadable save, `storage.ts:142-158`:
    1. copies it to `rp.plan.v2.backup`, or to `.backup.2`;
    2. sets `notCopied` and copies nothing if both backup slots are full;
    3. returns no plan.
  * The app then starts a new plan (App.tsx:104, "a new plan was started"), and `writeSaved` (line 173) autosaves it over `rp.plan.v2` on the first change.
  * Result: after a rollback, the Stage EV plan is replaced. If both backup slots are full, it is lost. When Stage EV is deployed again, the newer app silently reads the older app's plan.
* **Fix:** choose one.
  1. Save version 3 under `rp.plan.v3`. When `v3` is absent, read `rp.plan.v2` once, and never write or delete it, as SC7 did with v1. Update EV19, 1429, 2970 and 2985. The accepted edits-after-rollback risk (2976) then covers the rest.
  2. Keep the key, and rewrite EV19, 1429 and 2985 to say what actually happens: a copy goes to a free backup slot (or none, if both are full), a new plan is started, and it overwrites the save on the first edit; the export file is the lasting copy. Record this as an accepted risk and fix 2970. This reopens the author's EV19 choice, so it is the author's decision.

#### M2. The new breakdown rows break "in + not covered = out"
* **Lens:** design.
* **Evidence:**
  * 1459 puts "Left out, can't be paid" and "Interest borrowed on future plans" under "Then not covered", "so in + not covered = out still holds".
  * EV8 (706): `interestBorrowedNom` "is not added to `shortfallNom` … so the household identity counts the draw once".
  * EV6 (704): a left-out cost is removed, and the year is worked out again without it.
  * The identity is at `step.ts:406-407` and A18 (482). A17's workbook check expects 0 every year.
* **Problem:**
  * The borrowed interest is already in money in (the HELOC draw, "Borrowed for future plans") and in money out (the interest inside asset costs). Adding it under "not covered" counts it a third time.
  * A left-out cost is in neither money in nor money out, so adding it to "not covered" makes the left side larger than money out.
  * As written, the identity fails in every such year. That breaks the cross-tab e2e check and the workbook's 0 check.
* **Fix:**
  * Show both amounts as labelled lines outside the totals, below the identity line, following the D19 "of which" pattern. For example: "Not in the totals: left out, can't be paid $X; interest the HELOC lent on future-plans borrowing $Y."
  * State that "Future plans costs" excludes left-out costs.
  * Make the workbook's Year by year sheet match.

#### M3. EV8's formula fails Goal 1 even when cash flow pays the interest, which contradicts G-EV6
* **Lens:** design.
* **Evidence:**
  * EV6 (704) assigns what savings can't pay "in order, to purchase cash, event costs, interest on the HELOCs' event parts, and living costs".
  * EV8 (706): `interestBorrowedNom = min(eventInterest, max(0, unpaid − purchase cash − event costs))`.
  * These lines state a different rule:
    * G-EV6 (239): "passes Goal 1 while the year's cash flow pays the interest on the event part".
    * 144: "when the HELOC has to lend to pay interest".
    * 2890: "fine while cash flow pays its interest".
    * The glossary entry at about 2998-3001.
* **Problem:**
  * Event interest is placed ahead of living costs in the order. So in any year where savings can't pay everything, the shortfall is charged to event interest first.
  * Example: living costs are $50k, event interest is $3k, and savings pay $45k. Then `interestBorrowedNom` is $3k and Goal 1 fails, even though cash flow paid 15 times the interest.
  * In practice: once a renovation has been paid with the HELOC, every later year that borrows anything for living costs fails Goal 1. The same borrowing with no event part passes (D11).
  * This sharpens the inconsistency already noted in EVR-1, and the design says nothing about it.
* **Fix:** choose one, and add a unit case either way.
  1. Pay event interest from savings before living costs, so the formula becomes `min(eventInterest, max(0, unpaid − purchase cash − event costs − living gap))`. This matches G-EV6.
  2. Keep the formula, and reword G-EV6, 144, 2890 and the glossary to: "a year that borrows for anything while an event part is owed fails Goal 1, up to that part's interest". Extend EVR-1 or add a Risks row.

#### M4. Built text that Stage EV changes still has no marker
* **Lens:** structural (rated Major), design and style (rated Minor). This is the same gap as round-1 Major 1, now in passages that round-1 fixes touched.
* **Evidence:**
  * **EV19 (version 3):** G-SC7 (185) "The new format is version 2"; SC7 (655); 1234 "schemaVersion 2"; 1240; 1244 "A file with `schemaVersion` above 2 is refused"; Persistence 1999 "the file format version (2)". Only the data-contract block (1834) is marked.
  * **Other EV changes:**
    * A26 (490): premiums are now counted.
    * D11 (525): it also fires for event-cost draws (1458).
    * A18 (482): new rows.
    * SC16 (664): the stress-test counts change.
    * 1202-1205: "three combined tests", "four times", and `covered` no longer meaning only D11.
    * 1304: "Stress tests ('x of 3')".
    * The Goal 1 tile (2221).
    * Sale markers (2231).
    * The stress-test tabs (2236), which have no Early death tab.
    * The "Edit on Assets" link for a property bought later (2190-2191).
    * The Assets tab (2246).
    * The Settings "Stress test" section (2264).
  * Line 695, which lists the earlier decisions this stage changes, leaves out SC7, G-SC7, A15, A26, D11, SC18, SC19, CUJ 1, CUJ 9, G1 and the Withdrawals breakdown.
* **Problem:** a reader of any of these lines gets the rule as it stood before Stage EV. The planned "to be changed" to "changed" pass will also miss them.
* **Fix:** add "(To be changed by EVn, Stage EV: …)" at each passage, and make line 695 a bulleted list that covers every marked passage. Note for the plan (out of scope here): its marker list at about 4671 also needs the EV19 markers.

### Minor

#### m1. The speed and tips mitigations overclaim, and Performance has no EV entry
* **Lens:** all three.
* **Evidence:**
  * 2980: "At most one extra solve per left-out event (20 events, EV3)". But each occurrence of a repeat is judged on its own (704), and the 20-item cap is at 1423, not in EV3.
  * 2979: "tips are shown as 'about' amounts (O14)". O14 (1503) shows exact effects, and the tip code has no "about" wording.
  * Performance (2021-2084) has no EV line.
* **Problem:** a yearly repeat that can never be paid adds one solve per plan year in every run, so the stated bound is too low. The tips mitigation describes a rule the design doesn't contain.
* **Fix:**
  * Restate the bound as "one extra solve per left-out occurrence; a yearly repeat over 40 years can add 40 per run (cap at 1423)".
  * Add a Stage EV bullet under Performance that covers this bound, the fifth stress-test run, and an EV17 timing case: 3 scenarios, each with a yearly repeat that can never be paid.
  * For tips, either add the "about" wording to EV6/O14 as a rule, or change the mitigation to "the row says why it was left out".

#### m2. Early death chooses the largest policy before checking whether it is still in force
* **Lens:** design.
* **Evidence:** EV12 (710) picks "the one with the largest amount", then skips the test "at or after that policy's end age".
* **Problem:** take a large term policy that ends before the early-death age and a smaller permanent policy on the other spouse. The test is skipped, even though the permanent policy would pay.
* **Fix:** choose among the qualifying policies still in force at `early_death_age`, then apply the largest-amount and tie rules.

#### m3. The Early death tab has no question, and 1443 drops the tie rule
* **Lens:** all three.
* **Evidence:**
  * WI11 (641) says each test's tab shows a question, and 2236 quotes one question per tab.
  * 1443 defines the Goal 3 line and the tab, but gives no question and leaves out EV12's tie rule.
* **Fix:** add the Early death question to 1443 word for word, and copy EV12's full selection rule (with the m2 fix) into 1443.

#### m4. A renovation or tied cost on a property not held in a stress run is undefined
* **Lens:** design.
* **Evidence:**
  * EV4 (702) blocks such a year in the editor and through readiness.
  * 1421 leaves out only timings that resolve to no year or to a year after the plan ends.
* **Problem:**
  * Early death and the +5-year tests move sales set for "at the first death" or "when care starts", and they move age-based timings.
  * Stress inputs skip readiness, so a renovation can land after its property's sale.
  * Neither the engine text nor the fifth reference calculator has a rule for this case.
* **Fix:**
  * State that, in any run, a renovation or `assetId`-tied cost whose property isn't held in its year is left out of that run, with no Goal 1 effect.
  * Say whether the notice shows for the base run only.
  * Add a unit case.

#### m5. The sale pointer is promised but not specified
* **Lens:** all three.
* **Evidence:**
  * G-EV2 (231) promises "Sold in 2034, see Future plans" on a home's card. 1452 and 1454 define only "Downsized in 2034, see Future plans".
  * The Assets tab text (2246: "owned now or bought later", "Sold 2041", "Downsize in 2041 to $600,000") has no EV note.
  * Sale markers (2231) and the Results line (2258) have no EV note either.
* **Fix:**
  * Add the sale line to 1452, and say whether cottage and rental cards get it too.
  * Add "(To be changed by EV2, Stage EV: …)" at 2246, and an EV note at 2231 and 2258.

#### m6. Malformed or non-standard markers
* **Lens:** all three.
* **Evidence:**
  * 365: "tab by tab:(To be changed by Stage EV: …)  on Household".
  * 2233: "a waterfall(To be changed by Stage EV: a life insurance bar.)  from balances".
  * 2250: the marker is wedged mid-sentence.
  * 479: "To be changed by EV," where "EV" is not a decision id; it should cite G-EV10.
  * 2223: "(Stage EV: …)" leaves out "To be changed by".
  * D8 (522): "(Stage EV, EV3: …)".
* **Problem:** missing and doubled spaces, markers that split clauses, and inconsistent wording. The later "to be changed" to "changed" pass relies on a uniform form.
* **Fix:** use the line-8 form, "(To be changed by EVn, Stage EV: …)", with the decision id, placed at the start of its row or sentence.

#### m7. The D1 marker reads against EV6's payment order
* **Lens:** style.
* **Evidence:** 515: "event costs draw HELOC room in every year, before a living shortfall would". EV6 (704) and 1439 say the living gap draws first.
* **Fix:** "event costs draw HELOC room in every year, even with no living shortfall; the living gap still draws first (EV6)."

#### m8. How the payout reaches the estate is described two ways
* **Lens:** structural.
* **Evidence:**
  * 1442: "Estate figures from events are folded into existing estate totals".
  * 1441: the payout "is not in the probate base".
  * 1460: a separate Estate bar.
  * 1141-1142: the probate base is built from account and property totals.
  * EV15 (713): no field is added to `EstateYear`.
* **Problem:** if the payout is folded into an existing total, it either enters the probate base or can't be shown as its own bar.
* **Fix:** say the payout is added only to the after-tax legacy, and that the Estate bar reads it from `YearRow.events`. Limit 1442 to the HELOC event part and event property.

#### m9. Life insurance is said to be timed like other events, but it has no timing
* **Lens:** style.
* **Evidence:**
  * G-EV5 (238): "Every other event is timed by a year or a spouse's age."
  * 1394: "futureEvents … (timed by EventWhen)".
  * 2907: "every event can be timed by age".
  * EV4 (702) and 1426 give life insurance no timing. G-EV1 (230) and 1448 say every row shows its year.
* **Fix:** write "every other event except life insurance". State where a policy sits in the list, for example first, labelled "From the plan start".

#### m10. Some goals and CUJ 10 overstate what events get
* **Lens:** style, design.
* **Evidence:**
  * G-EV7 (240): "Each event has a Copy to other scenarios button", but 1469 excludes the sale or downsize of a property owned now.
  * G-EV10 (243): "Each year with an event … has one labelled marker", and CUJ 10 (422): "Both events are … marked on the Results charts". But 1457 marks only events that happened.
* **Fix:**
  * In G-EV7, add "other than the sale or downsize of a property owned now".
  * In G-EV10, write "each year with an event that happened".
  * In CUJ 10, move "and marked on the Results charts" into the "can pay" branch.

#### m11. The fifth reference plan doesn't say which kind of joint policy it uses
* **Lens:** style.
* **Evidence:** EV17 (715): "a term and a joint policy". The payout year (1437) and whether Early death runs (EV12) both depend on the joint type.
* **Fix:** name the type, for example "a joint second-death policy", and say whether the fixture runs Early death.

#### m12. Hiding Life insurance in the breakdown: two rules
* **Lens:** structural.
* **Evidence:** G-EV9 (242) and 1455 hide "Life insurance" "while it is $0". EV13 (711) hides it only while it "(and any later-phase amount) is $0".
* **Fix:** add "and any later-phase amount" at 242 and 1455.

#### m13. Line 695 and EV6 are hard to read
* **Lens:** structural, style.
* **Evidence:**
  * 695 is one sentence of about 110 words.
  * The EV6 cell (704) is about 420 words on seven topics: payment order, unpaid order, all or nothing, the limit test, working years, premiums, and several costs.
* **Fix:** make 695 a bulleted list (see M4). Split EV6 into labelled sub-bullets, or into rows EV6a to EV6g.

#### m14. The Overview has no Stage EV paragraph, and the ids paragraph is garbled
* **Lens:** structural, style.
* **Evidence:**
  * The Overview has paragraphs for stages S (25), SC (27), UX (29) and A (31), but none for EV.
  * 317: "**SC1–SC19. UX1–UX14 are the simpler-screens decisions, … UX-ALT-A to UX-ALT-X its alternatives** are the saved-scenario decisions". This garble predates Stage EV.
* **Fix:** add a "Future plans (Stage EV, designed 2026-12-22, not built)" paragraph to the Overview. Split 317 so that "SC1–SC19 are the saved-scenario decisions" and the UX sentence stand apart.

#### m15. Some Alternatives still restate the decision, and older wording has come back
* **Lens:** all three. Style rated this Major; the other two rated it Minor. It is the remainder of round-1 Major 4, Minor 19, Minor 23 and Minor 27.
* **Evidence:**
  * 2888: "borrowing happens only when savings and HELOC room run out (D1 stands)". This also misstates D1: the HELOC is drawn when savings run out.
  * 2892, 2898, 2907 and 2908 also restate.
  * 2902: "Rejected by author: both."
  * 2903: three options with one reason.
  * 2909: "they still happen (EV5)."
  * 2915: "a deductible part is tracked on whichever HELOC paid".
  * 2890: "is fine".
  * 2876: "the household events users asked about" (no source).
  * 2869 and 2870 give the same reason twice.
* **Fix:** give one trade-off per bullet. For example:
  * 2888: "a planned draw needs a draw editor and a rule for colliding with the automatic fallback".
  * 2898: "a switch per amount doubles the unit cases".
  * 2902: "the notice alone can't show the payout's value; the test alone can't flag a term ending before death".
  * 2909: "a choice per event doubles the readiness cases".
  * 2915: "leaving it out overstates rental tax; using only the rental's HELOC misses the common case where the home's HELOC pays".

  Then:
  * Split 2903 into three bullets.
  * At 2890, say "passes Goal 1 while cash flow pays its interest". Make sure this matches the M3 fix.
  * At 2876, say "the events in the brief".
  * Merge 2869 into 2870.

#### m16. Wording that doesn't match its definition, and glossary placement
* **Lens:** structural, style, design.
* **Evidence:**
  * 1463: "an event that can't happen". The term is defined at 1421 as a timing that resolves to no year or past the plan's end.
  * The EV glossary terms (2997-3002) sit between "Stress test" and "After-tax legacy", which breaks the alphabetical order.
  * "Adds to value" cites EV3, which doesn't define it; G-EV4 and 1424 do.
  * "Event part (of a HELOC)" never appears on screen, where the label is "Borrowed for future plans". The glossary is for terms users see (2991).
* **Fix:**
  * At 1463, write "an event whose timing resolves to no year or past the plan's end (Plan inputs)".
  * Put the glossary terms in alphabetical order, and cite G-EV4 for "Adds to value".
  * Move "event part" into the EV7 text, or give the label users see.

#### m17. Format leftovers
* **Lens:** structural, style.
* **Evidence:**
  * The code block at 1388 has no `text` tag. Every other diagram has one (723, 783, 1216, 1317, 1833).
  * The links at 119, 693 and 1384 read "docs/reviews/2026-12-22/" but open `future_plans_brainstorm_review.md`.
  * 1384: "Decisions EV1 to EV19 (above)" has no anchor link, while other stage sections link theirs (1157, 1169, 1188, 1313).
* **Fix:** tag the block as `text`, use the file name as the link text, and link to `#decisions-for-future-plans-ev-from-2026-12-22`.

## Outside scope (noted, not graded)
* 1313 still says "Stage UX is designed, not built" and "UX1 to UX12", but UX is built and UX13 and UX14 exist.
* `concepts_brief.md` line 535 ("Old plan files load with the same results, except where the Early death stress test changes Goal 3") contradicts the brief's own line 501 and the design's G-EV3.
* The plan's marker list (about line 4671) leaves out the EV19 markers (see M4).

Not re-raised, as accepted: no ids on the Stage EV alternatives, Stage 6 entries grouped by round, bullet and table style.
