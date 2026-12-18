# Stage 8: Second zoom-out (Stage UX, simpler screens)

*   **Target:** `docs/designs/retirement-planner.md`, focused on Stage UX, after the Stage 5, 6 and 7 reports in this folder.
*   **Reviewer:** egm-zoom-out (completed). It read the three earlier reports, the Stage UX sections, the brief's amendment, AGENTS.md and the relevant source.
*   **Count:** 1 blocker (scope), 4 major, 3 minor. Where its judgement differs from an earlier stage, it says so.

## Findings

### 1. Blocker (scope): move the model track out of Stage UX into its own later stage, started only after a re-test

*   **Problem:**
    *   As written, Stage UX can't pass its own checks: Stage 5's B1 sits inside it.
    *   Nearly every serious open finding is in the model track:
        *   Stage 5: B1, M2, M3, M4, M5, M8 and M9;
        *   Stage 6: findings 2 to 9, 11 and 15;
        *   Stage 7: findings 6, 7, 13, 14, 19, 21, 30 and 33, and most missing Risks rows.
    *   The presentation track promises no change to inputs or results and ends at its own tag, so the model track adds nothing to it.
    *   Each slice already needs its own decision, so the UX-M rows are placeholders that every review checks twice.
    *   Version 3, `migrate.ts`, `engineInputs.ts`, the engine changes and the A7 reversal exist only for the model track.
    *   The brief's own ideal result is: ship the presentation track, re-test, then justify each slice.
*   **Recommendation:**
    *   End Stage UX at UX-P5 (`stage-ux`).
    *   Keep a Future Improvements entry pointing to the author's decisions of 2026-12-17 as the starting scope, and a stage-table row: "re-test with the original testers; the author decides which slices go ahead".
    *   Design that stage afresh after the re-test, starting from the existing resolve-on-read pattern (`fillUnused`, AR-H2), not version 3.

    This re-orders the author's choices rather than reversing them, but needs a dated author decision.
*   **Differs from Stage 5 M1,** which kept the model track in Stage UX behind a gate.

### 2. Major: the presentation track stands alone once three ties to the model track are cut

*   **G-UX8:** its third clause (ages for the spending phases) belongs to UX-M1. Drop it.
*   **UX-0's "Savings with simple returns on" mockup:** replace it with the Savings pension row that UX-P5 actually changes.
*   **CPP:** bring UX-E's fold into UX-P2 as wording only: "Have your Service Canada estimate? Enter it, or leave it blank to use the average." A blank CPP already uses the average at 65.

With these cuts and the fixes already raised (Stage 5 M10, Stage 7 findings 4 and 5), the presentation track meets G-UX1 to G-UX6 on its own.

### 3. Major: a missing middle option: entry aids that write today's fields

*   **Problem:** the alternatives offer only "leave the inputs alone" or "new fields with conversion, version 3 and engine work". A third choice fits in the presentation track, with no file, engine or fixture change.
*   **The aids:**
    *   **Spending phases:** label each "From year" with the ages it means ("15 years after retiring · Alex 80, Sam 75"), or offer an age picker that writes `fromYear` using the older spouse's age at the first retirement. This matches today's engine exactly. It doesn't give the living-spouse rule.
    *   **DC:** "≈ 5% of pay" beside the dollar amounts.
    *   **CPP:** the fold from finding 2.
    *   **Returns:** lead with the existing Conservative, Balanced and Growth presets.
*   **Why:** these give the re-test something real to judge. This differs from Stage 7 finding 21, which still stores whatever form the user chooses.

### 4. Major: cut the tour, don't trim it

*   **Problem:**
    *   The brief's Sample is "a way to look around", which a plain load already is.
    *   The tour also lands in the wrong order: built in UX-P3, then UX-P4 and UX-P5 rearrange the screens it targets.
    *   It brings an overlay, a wait for targets, phone placement, focus handling, a flag, a menu item and new e2e paths, in a stage about "too much".
*   **Recommendation:** Sample becomes a plain load; reword G-UX3 and G-UX9. A tour becomes a candidate after the re-test, built last if kept.
*   **Differs from Stage 5 M6,** which allowed 3 or 4 steps.

### 5. Major: the support machinery around the landing page outweighs its purpose

*   **Problem:**
    *   **The freshness test** fails on every future engine, config or sample change, for charts that are illustrations labelled "Sample plan". Sample itself runs the engine live.
    *   **`DISCLAIMER_VERSION`** handles a rewording nobody has planned, while O20 is open.
*   **Recommendation:**
    *   Keep the script and the committed JSON.
    *   Replace the freshness test with a shape test, plus a checklist line at each stage tag ("regenerate if the sample or engine changed").
    *   Drop `DISCLAIMER_VERSION`; if the wording ever changes, rename the key (for example `rp.disclaimer.seen.2`).
    *   About reuses the landing page's text in the existing dialog.

### 6. Minor: use an inline fold for the ⓘ notes, not a popover

*   **Recommendation:** an ⓘ button with `aria-expanded` that shows the note under the field, or a `<details>`, as in `phone.tsx`, `CompareScenarios.tsx` and `IncomeView.tsx`. It works by keyboard, touch and screen reader with no positioning code. Move the glossary tooltip to the same fold, so there is one ⓘ.
*   **Differs from Stage 5 M7,** which proposed one popover.

### 7. Minor: split the presentation stages by screen, not by kind of change

*   **Problem:** UX-P2 edits every tab's text, then UX-P5 re-lays out three of them, so the same files and tests are edited twice.
*   **Recommendation:** one stage per screen (text and layout together, from that screen's approved mockup).

### 8. Minor: let the real app show the look options (optional; the author's call)

*   **Recommendation:** make UX-P1's no-visible-change colour commit first, then show the three looks as three `:root` blocks in preview builds of the real app. UX-0 then needs only layout mockups.

## The smallest Stage UX that meets G-UX1 to G-UX6

| Goal | What meets it |
|---|---|
| G-UX6 | UX2 and UX3 (choose a look; named colours and the theme test) |
| G-UX1 | UX10, notes that show only when they apply, the inline ⓘ fold, the CPP fold and the entry aids |
| G-UX4 | UX7 notices |
| G-UX5 | UX8 outline and mark (an SVG) |
| G-UX2 | the landing page with snapshot charts passed in as props, the acknowledgement line, and About reusing the page's text |
| G-UX3 | Sample as a plain load, Import with a welcome-back line, New's two steps |
| Kept because the brief decided them | UX9 (with Stage 5 M10 and Stage 7 finding 5 fixed), UX11, the UX-P5 layouts |

**Not needed:**

*   the tour;
*   the freshness test;
*   `DISCLAIMER_VERSION`;
*   `InfoPopover`;
*   UX12, UX13 and UX-M1 to UX-M4;
*   version 3, `migrate.ts` and `engineInputs.ts`;
*   all engine changes.

## Summary

Together, the earlier stages change the shape of Stage UX.

*   **The presentation track** is sound and fits the complaint.
*   **The model track** holds nearly every blocker and major finding, and the only reversals of recorded decisions.
*   **The cut:** move the model track to a later stage, gated by a re-test. That turns about thirty open findings into a future design question.
*   **Inside the presentation track:** the tour, the freshness test, the disclaimer version and the popover each add more than the problem needs. Entry aids that write today's fields give the re-test a fair trial of "inputs people know".
*   **Verdict:** approve the presentation track once findings 1, 2, 4 and 5 and the earlier presentation-track fixes are made. Don't approve the model track in this stage.
