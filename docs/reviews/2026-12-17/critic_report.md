# Stage 7: Critic review (Stage UX, simpler screens)

*   **Target:** `docs/designs/retirement-planner.md`, lines 1 to 2724 (the feature part), with Stage UX as the focus.
*   **Standards:** egm-design and egm-structural used `feature-spec-standard.md`; egm-style used its own rubric plus AGENTS.md.
*   **Reviewers:** egm-design (4 major, 9 minor), egm-structural (5 major, 15 minor), egm-style (7 major, 19 minor). All completed.
*   **Count after removing duplicates:** no blockers, 14 major, 26 minor. The reviewers skipped findings the earlier stages had already raised; "refines" marks where they built on one.

## Major

1.  **Risks & Mitigations has no Stage UX rows, and some existing mitigations now contradict it** (lines 2634–2661, NFR line 2621).
    *   Missing risks:
        *   a failed or approximate conversion, or a lost save;
        *   a rolled-back app version;
        *   a stale snapshot;
        *   tour targets that break;
        *   DC information lost in conversion;
        *   the CPP estimate overstating;
        *   contrast;
        *   stress-test overrides no longer visible;
        *   acceptance by starting while O20 is still open.
    *   Rows 2655 and 2656 rely on the header chip that UX7 removes. Row 2657 says a new schema saves under a new key, which UX13 doesn't do.
    *   Recommendation: add one row per risk, citing its UX decision. Restate 2655 and 2656 in terms of the notices, and mark 2621 and 2657.
2.  **The reading rule (line 8) makes an unbuilt stage look current.** The rule says the later dated decision wins, and the UX decisions are dated but not built. The markers also come in several forms. Recommendation: add one sentence saying a stage "designed, not built" doesn't replace built text and "to be replaced by X, Stage Y" marks a pending change. Use that one marker form everywhere.
3.  **About 20 more replaced passages have no marker** (refines the earlier list).
    *   SC7 and G-SC7: version 2 (UX13).
    *   Decision table rows at lines 352, 359 and 361 (UX-M3, UX11, UX-M1).
    *   A27: DC in dollars (UX-M2).
    *   O10 and O27, and O27's design values.
    *   Line 768 (UX7).
    *   Screens: lines 1929, 1943, 1949, 1951, 1957, 1961, 1980, 1993 and 1996.
    *   NFR line 2621, and Risks rows 2655 and 2656.
    *   The Glossary's "Scenario" row (UX8).

    The Replaces cells for UX10, UX-M2, UX-M3 and UX11 are also wrong or empty.
4.  **The landing charts can't reuse the chart components without touching the store** (UX5, lines 596 and 1235). `useToday` (`src/ui/hooks.ts`) reads the plan's overrides and start year, and `useHeldTop`/`useIncomeTop` write `chartTops` into the store. Recommendation: pass the today's-dollar conversion and a fixed scale in as props, from the snapshot's own start year, and test that rendering the landing page leaves the store unchanged.
5.  **G-UX8 and UX9 drop death before retirement without a dated decision** (lines 174, 600, 1241). A5 models a death while working, and the schema only requires life expectancy above the current age. RA2 keeps retirement one year below life expectancy, the other way round. Recommendation: either offer life-expectancy ages from the current age up, or record a decision and mark A5. Derive the UX9 and RA2 ranges from one shared rule.
6.  **Under UX-M1, spending can step back up after a death** (refines B1). If the phase is picked each year from the oldest living spouse's age, the household moves back to an earlier phase when the older spouse dies. In reference-plan-borrowing, Slower starts in 2031, and after the 2034 death the survivor goes back to Active years until 2036. Recommendation: phases never go back.
7.  **UX-M1 leaves out the brief review's edge cases and silently changes RA2/RA3.** No rule covers an age at or before retirement, a spouse in care, or how the slider and tips move spending, which no longer follows retirement. Recommendation: add the rules, or defer them to the slice's decision with a cross-reference, and note the change on RA2.
8.  **The alternatives break the section's pattern** (lines 2492–2609).
    *   All entries say "Rejected by author" with no link.
    *   "At the review" isn't dated or linked.
    *   They use Idea / Rejected instead of Pros / Cons / Decision, and UX-K, UX-T and UX-W have no Idea line.
    *   UX-B is "deferred", not "rejected", and has no Future Improvements entry.

    Recommendation: add a lead-in linking the brief amendment and this review folder, convert the entries to Pros / Cons / Decision, mark UX-B "Deferred", and add it to Future Improvements.
9.  **Some alternatives rest on unsupported or misquoted claims.**
    *   Unsupported: UX-D "badly understates", UX-E "far from the truth", UX-F "how most people describe", UX-J "a rule nobody would guess", UX-S "where someone will look", UX-V "tidy", UX-K "no first-load cost".
    *   UX-P's claim about the security policy is wrong: `style-src 'self'` blocks style attributes written in HTML, not styles set from script. The app's own tour and popover face the same rule, and the design doesn't say how.
    *   UX-O misquotes the brief: "a way to look around" described Sample as a plain load.
    *   "Recharts accepts `var(--…)`" (line 1234) is assumed, not checked.

    Recommendation: give a figure for each claim or drop it; fix UX-P and UX-O; make the Recharts claim part of the UX-P1 test.
10. **Line 99 credits the author's opinion to users** ("a plain look … bland"). Recommendation: label it as the author's view.
11. **"Stage" means both a spending phase and a build stage.** Recommendation: use "spending phases" throughout Stage UX.
12. **On-screen text has about eight names** (hint, note, guidance text, help text, how-it-works text, explanation, fine print, notice, tooltip). Recommendation: define three terms (hint, ⓘ note, notice), use only those, and fix G-UX12, since tooltips were rejected.
13. **G-UX11 contradicts itself and UX13.** "Exact if it can be (within $1)" makes two promises, and "every field converted approximately" differs from "what was converted". Recommendation: rewrite G-UX11 as "within $1, except for cases each slice's decision names as approximate", and align UX13.
14. **What the UX-M rows decide is unclear, and "optional" has two readings.** The rows carry a date and formulas, yet are said to need their own decision later. Recommendation: add a status ("scope only; formula pending its slice's decision"), and rewrite G-UX7 as "candidates, each needing its own dated decision".

## Minor

15. **The out-of-date notice will fire for every user from 2027-01-01** (`load.ts:161`). Define the trigger.
16. **The colour test catches only hex values.** 11 `rgba(...)` colours and some named colours remain.
17. **🔗 is an emoji,** coloured by the system font, which breaks UX3 and can't be contrast-checked. Use an SVG in `currentColor`, and say how the shared outline differs from the focus and error outlines.
18. **The landing page leaves out the "same return every year" caveat** that the brief requires.
19. **UX-M3's warning compares an after-fee return with a before-fee limit.**
20. **There's no first-load or bundle-size target** for the landing charts and snapshot.
21. **A missing alternative: let the user choose the input form** (dollars or %, age or years after retirement, mix or one return). It avoids lossy conversion and maybe version 3.
22. **A reworded disclaimer may never reach existing users.** The landing page shows only for an empty plan, and the old flag isn't a version.
23. **The UX non-goals block** doesn't follow the other blocks' pattern, and repeats lines 185 and 190, UX11 and UX10.
24. **G-UX2 list formatting and wording:** line 161 is indented 2 spaces; "sells" and "live-looking"; the second person.
25. **The technical section lacks cross-links** to its goals, alternatives and files, and a Data contracts note for version 3.
26. **Verification has no Stage UX subsection** for G-UX1, G-UX10 and G-UX12.
27. **The diagram:** a `text` fence is needed; emoji break the border alignment; version 3 is shown as current; "M1–M4" clash with other ids.
28. **The decision table's Replaces column** needs explaining.
29. **The Glossary has no UX terms.**
30. **UX-M4's known gap has no id.**
31. **Duplicate headings make "-1" anchors** (lines 152, 177, 1203).
32. **Stray blank lines** (lines 131–133, 609–610).
33. **The engine-change claim conflicts three ways:** line 225, UX12 and `cppEstimate.ts` under `src/engine`.
34. **The Problem's evidence needs a source.** Link the brief. The hint counts add to 62 of "about 115", so say how they were counted. Avoid "wall of text" and the guess "may give up".
35. **The same rule appears two or three times** (UX10, G-UX1 and line 1240; the no-change promise three ways).
36. **Goal titles state opinions,** and G-UX12 should cite WCAG 2.1 AA 1.4.3 and 1.4.11.
37. **The age ranges are unclear:** whose age, and whether the end age is included.
38. **Wording:**
    *   UX2's "one combined version";
    *   "our own component";
    *   name `rp.tour.done`;
    *   define "real rule values";
    *   UX9's phrasing and capitals.
39. **UX-I hides a requirement:** inflation shown beside the rate.
40. **Vague wording elsewhere:**
    *   "nobody has started";
    *   "two or three charts", "simplified" and "as mocked";
    *   "before tax";
    *   one name for the testers.

## Reviewer summaries

*   **egm-design:** the presentation track is close to ready once three things are fixed: the landing page can't be store-free with today's chart hooks, the age pickers drop death before retirement, and there are no Risks rows. Under the living-spouse rule, a phase can go backwards after a death.
*   **egm-structural:** not ready. It misses the standard in four ways: no Risks rows; alternatives with no links and outside the template; a reading rule that lets an unbuilt stage replace built text, plus about 20 unmarked passages; and UX-M1 dropping the brief's edge cases.
*   **egm-style:** mostly plain and direct. What's left is consistency: an opinion credited to users, "stage" with two meanings, eight names for on-screen text, inconsistent markers, unsupported claims in the alternatives, and G-UX11 against UX13.
