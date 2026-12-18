# Consolidated review: Stage UX (simpler screens), 2026-12-17

*   **Target:** `docs/designs/retirement-planner.md`. Feature part: lines 1 to 2724. Implementation plan: lines 2725 to 4216. Focus: Stage UX.
*   **Mode:** one report, all stages, run in order without stopping. The goldfish context was the project files the design links to; no outside pages.
*   **Stage reports in this folder:**

| Stage | Report | Blocker | Major | Minor |
|---|---|---|---|---|
| 5. Zoom out | [zoom_out_report.md](zoom_out_report.md) | 1 | 9 | 13 |
| 6. Comprehension | [comprehension_report.md](comprehension_report.md) | 0 | 9 | 11 |
| 7. Critic | [critic_report.md](critic_report.md) | 0 | 14 | 26 |
| 8. Second zoom out | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | 1 | 4 | 3 |
| 9. Implementation readiness | [implementation_readiness_report.md](implementation_readiness_report.md) | 0 | 17 | 22 |

## The bottom line

Every stage reached the same verdict. **The presentation track (UX-0 to UX-P5) is sound and fits the complaint, but its file plan still leaves real decisions to whoever builds it. The model track (UX-M1 to UX-M4, file version 3) is not ready, and it is where almost every serious finding sits.** Stage 8 recommends taking the model track out of Stage UX entirely, into a later stage that starts only after the presentation track has been re-tested with the same family and friends.

## Actions by priority

### 🔴 Blockers

| # | Action | From |
|---|---|---|
| A1 | **Decide the scope.** Either move the model track (UX-M1 to UX-M4, UX12, UX13, version 3) out of Stage UX into a later stage gated by a re-test, or keep it and fix B1. | S8-1; S5-M1 |
| A2 | **If the model track stays, fix UX-M1's conversion,** which breaks the protected `reference-plan-borrowing` fixture (the survivor rule moves Later years 5 years), and stop phases stepping back after a death. | S5-B1; S7-6 |

### 🟡 Major: the presentation track

| # | Action | From |
|---|---|---|
| A3 | Cut the presentation track's ties to the model track: G-UX8's phase-age clause, and the "simple returns on" mockup. Bring the CPP "Have your Service Canada estimate?" fold in as wording only. | S8-2; S5-M4; S6-13 |
| A4 | Decide the guided tour: cut it (Sample becomes a plain load), or keep a 3–4 step version built last. UX-O also misquotes the brief. | S8-4; S5-M6; S7-9 |
| A5 | Make the landing page lighter: a shape test instead of the freshness test, no `DISCLAIMER_VERSION`, and About reusing the page's text. Fix the snapshot spec: its type, `today`, `readyToRun`, a shared builder, and Prettier. | S8-5; S9-1, 2; S5-m9 |
| A6 | The landing charts must not touch the store: pass the today's-dollar conversion and the scale in as props. | S7-4 |
| A7 | One ⓘ: an inline fold, not a popover, used for glossary terms too. Add `info` to the input wrappers. | S8-6; S5-M7; S9-4 |
| A8 | The landing page's "empty" and "started" rules; the menu's New; the import cycle for the plan buttons; the desktop place for About (and the tour if kept); the `renderApp` and `openApp` changes. | S9-6, 7, 8 |
| A9 | Household ages: fix "Already retired" so it never rewrites a past year; don't drop death before retirement without a decision; derive the UX9 and RA2 ranges from one rule; target `RetirementAge`, not `AgeInput`; empty and disabled states; the e2e helper `enterCouple`. | S5-M10; S7-5; S9-10, 11; S6-10 |
| A10 | Shared mark: the `aria-describedby` wiring in `Field`; an SVG instead of the emoji; an outline unlike focus and error. | S9-9; S7-17 |
| A11 | UX-0 pages for every screen UX-P2 edits, each with a "shown when" column; folded Home groups that open when a link points into them. | S9-3, 12 |
| A12 | The rename list (every remaining "Withdrawals" string); tab labels derived from one list. | S9-5 |
| A13 | Risks & Mitigations rows for Stage UX; restate the rows that rely on the chip. | S7-1 |
| A14 | The reading rule for designed, not-built stages; one marker form; about 20 more replaced passages marked, including A7, CUJ 5 and CUJ 6, the Glossary and the NFR; correct the Replaces cells. | S7-2, 3; S5-m2; S6-14 |
| A15 | The file plan follows its neighbours: a closed list, an exit check for each step and a verification part, quoted text used word for word, "Step UX-n" in place of "Stage UX-Pn", and documentation tied to steps. | S9-13, 14, 15, 16, 17; S7-26 |

### 🟡 Major: the model track (only if it stays)

| # | Action | From |
|---|---|---|
| A16 | UX12 restated: name the engine code it really adds (M3 warning, M4 estimate, M1 switch); a three-way conflict with the non-goal. | S5-M2; S6-11; S7-33 |
| A17 | UX-M3: drop "changes no number"; an explicit `simpleReturn` input; overrides never stored in shared `ruleOverrides`; the after-fee against before-fee warning; one wording ("overrides the mix while on"). Or defer it and lead with the presets. | S5-M3; S6-3, 4; S7-19 |
| A18 | UX-M4: the rule for no pay; a known-gap id; validate the keys before shipping. | S5-M4; S6-9, 15; S7-30 |
| A19 | UX13: a dated decision replacing A7; a new storage key for each format; backup slots; which version number changes; plan files from a newer slice. | S5-M5; S6-7; S7-1 |
| A20 | One "resolved inputs" selector, extending `fillUnused`, read by every screen; how the inputs reach the Workers; messages mapped back to the fields the user typed. | S5-M8; S6-5, 6 |
| A21 | UX-M2: an employer base share so every conversion is exact; the dollar fields while pay is blank. | S5-M9; S6-2 |
| A22 | UX-M1 edge cases: slider and tips, care, an age at or before retirement, exactness. | S7-7; S5-m1; S6-8 |
| A23 | The UX-M rows marked "scope only"; G-UX7's "optional" and G-UX11's exactness reworded. | S7-13, 14 |
| A24 | A missing alternative: entry aids that write today's fields (labels showing ages, "≈ % of pay", presets). | S8-3; S7-21 |

### 🟡 Major: wording and structure

| # | Action | From |
|---|---|---|
| A25 | Fix the id paragraph at line 242; register UX-A to UX-W; rename the alternatives "UX-M" and "UX-P", which clash with the slice and step ids. | S5-m5; S6-1 |
| A26 | Alternatives follow the template (Pros / Cons / Decision), link the brief and this review, mark UX-B as deferred and add it to Future Improvements, and drop or support the unbacked claims. | S7-8, 9 |
| A27 | Three terms only (hint, ⓘ note, notice); "spending phases" never "stages"; the author's view not credited to users. | S7-10, 11, 12 |

### 🟢 Minor

| # | Action | From |
|---|---|---|
| A28 | The out-of-date notice fires for everyone from 2027-01-01: define its trigger. | S7-15; S6-15 |
| A29 | The colour test also covers `rgba`, named colours and the files it misses; fonts become named properties; exempt `xlsx.ts`. | S7-16; S5-m6; S9-m1, m2 |
| A30 | The landing page includes "same return every year" and "Ontario only"; a first-load target. | S7-18, 20 |
| A31 | UX-0 is "one script, no app code"; mockup fonts and numbers offline; define the couple 7+ years apart; one phone width. | S5-m7; S6-13; S9-m3, m4 |
| A32 | UX6's "Replaces" cell names a non-goal that doesn't exist; the non-goals that repeat; A25 mis-cited (should be RA2). | S5-m3, m4; S6-12; S7-23 |
| A33 | Decisions keep to rules, not file paths or timings; the diagram, Glossary, headings, blank lines and Verification part. | S5-m11; S7-25, 27–32 |
| A34 | O20 is cited for acceptance by starting. | S5-m10; S6-19 |
| A35 | The remaining wording and small spec gaps:<ul><li>`startPlan`</li><li>the tour's controls</li><li>`RETURNS_NOTE`</li><li>the "rules changed" notice</li><li>the Problem's evidence</li><li>goal titles and WCAG references</li><li>age-range wording</li><li>UX-I's hidden requirement</li><li>vague phrases</li><li>merged rows</li><li>notation</li></ul> | S6-16–18; S7-34–40; S9-m5–m17 |

## Traceability

Each raw finding maps to one action. The ids are S5-B/M/m (zoom out), S6-n (comprehension), S7-n (critic), S8-n (second zoom out) and S9-n or S9-m (implementation readiness).

*   **S5:** B1→A2; M1→A1; M2→A16; M3→A17; M4→A3, A18; M5→A19; M6→A4; M7→A7; M8→A20; M9→A21; M10→A9; m1→A22; m2→A14; m3, m4→A32; m5→A25; m6→A29; m7→A31; m8→A5; m9→A5; m10→A34; m11→A33; m12→A26; m13→A22.
*   **S6:** 1→A25; 2→A21; 3, 4→A17; 5, 6→A20; 7→A19; 8→A22; 9→A18; 10→A9; 11→A16; 12→A32; 13→A3, A31; 14→A14; 15→A18, A28; 16–18→A35; 19→A34; 20→A11.
*   **S7:** 1→A13; 2, 3→A14; 4→A6; 5→A9; 6→A2; 7→A22; 8, 9→A26, A4; 10–12→A27; 13, 14→A23; 15→A28; 16→A29; 17→A10; 18, 20→A30; 19→A17; 21→A24; 22→A5; 23→A32; 24–33→A33, A16, A18; 34–40→A35.
*   **S8:** 1→A1; 2→A3; 3→A24; 4→A4; 5→A5; 6→A7; 7→A15; 8→A31.
*   **S9:**
    *   **Major:** 1, 2→A5; 3→A11; 4→A7; 5→A12; 6–8→A8; 9→A10; 10, 11→A9; 12→A11; 13–17→A15.
    *   **Minor:** m1, m2→A29; m3, m4→A31; m5–m17→A35.
    *   **Model track:** model 1–5→A19, A20.

## Decisions needed from the author

1.  **A1, scope:** move the model track out of Stage UX, behind a re-test, or keep it?
2.  **A4, the tour:** cut it, or keep a short tour built last?
3.  **A5, the landing page's extras:** keep or drop the freshness test and `DISCLAIMER_VERSION`?
4.  **A8, desktop menu:** where About (and the tour, if kept) goes on desktop.
5.  **A9, death before retirement:** keep it possible (life expectancy offered from the current age up), or drop it with a decision?
6.  **A24, entry aids:** use labels showing ages, "≈ % of pay" and presets in the presentation track?
7.  **Optional (S8-8):** show the look options in the real app rather than in static mockups?

The rest are fixes to the document with one clear answer.
