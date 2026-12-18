# Stage 6: Comprehension test (Stage UX, simpler screens)

*   **Target:** `docs/designs/retirement-planner.md`. Feature part: lines 1 to 2724. Implementation plan: lines 2725 to 4216.
*   **Reviewer:** egm-comprehension. It read only the design, with no other context and no document standard.
*   **Result:** the presentation track can be paraphrased and built from the document alone. The model track and its plumbing have contradictions and missing links. No blockers, 9 major, 11 minor.

### What this proposes (paraphrase)

Testers found the planner busy and wordy, so Stage UX redesigns how it looks and reads, in two tracks.

The **presentation track** changes no input, result, file format, config value or fixture:

*   **UX-0, mockups:** three look-and-feel options. The author picks or combines one, then approves a detailed mockup of every changed screen, with each hint marked keep, move behind ⓘ, or remove.
*   **UX-P1, named colours:** every colour moves into named CSS properties.
*   **UX-P2, text:**
    *   hints are trimmed or moved behind ⓘ popovers;
    *   FP Canada leaves guidance text;
    *   "Withdrawals" becomes "Retirement income";
    *   the tax-year chip becomes notices that show only when the rules are out of date or changed.
*   **UX-P3, landing page:**
    *   it replaces the welcome card and the first-run dialog, with charts from a committed snapshot of the sample;
    *   Sample loads the sample and starts a guided tour; New asks one person or a couple, and the names; Import works as today;
    *   any button counts as accepting that it's a learning tool.
*   **UX-P4, shared fields and Household:**
    *   shared fields get an outline and a 🔗 instead of "Same in every scenario";
    *   the household switch moves to the bottom of Household;
    *   the age pickers offer only sensible ages.
*   **UX-P5, layouts:** Spending, Savings and Assets are re-laid out. Tagged `stage-ux`.

The **model track** (UX-M1 to UX-M4) needs a dated decision for each slice:

*   UX-M1: spending stages that start at an age;
*   UX-M2: DC contributions as a % of pay, with a one-for-one match up to a cap;
*   UX-M3: one simple return instead of the mix;
*   UX-M4: CPP estimated from pay.

### How it will be built, per this document (paraphrase)

*   **Presentation track:** new UI files `Landing.tsx`, `NewPlanSteps.tsx`, `About.tsx`, `Tour.tsx` and `steps.ts`, `InfoPopover`; changes to `Field`, `ConfigNotice`, `App.tsx` and `styles.css`.
*   **Snapshot:** `tools/sampleSnapshot.ts` writes `sampleSnapshot.json`, and a test fails if it's stale.
*   **Acknowledgement:** `rp.disclaimer.seen` becomes a version number.
*   **Model track:** the draft stores the new fields, and `toEngineInputs`, called from `readyToRun`, turns them into the engine's existing inputs:
    *   ages become `fromAge`, and the engine picks the stage from the oldest living spouse's age (its one change);
    *   percentages become dollars;
    *   the one return becomes the same override on every class, with fee 0;
    *   pay becomes `cppAt65Today` through `estimateCpp`.
*   **File version 3:** it arrives with UX-M1. `migrate.ts` converts version 1 and 2 plans after taking a backup, with a one-time notice. The reference plans keep their old fields, and their tests run `migrate` and the conversion first.

## Findings

### Major

1.  **The ids collide and the id paragraph is garbled** (lines 242, 593–608, 1262–1270, 2494–2609).
    *   Line 242 reads as if the UX ids were the saved-scenario decisions.
    *   The alternatives UX-A to UX-W and the stages UX-0 and UX-P1 to UX-P5 aren't registered.
    *   Alternative "UX-M" clashes with UX-M1 to M4, and "UX-P" with UX-P1 to P5.

    Recommendation: fix the sentence, register the ids, and rename the alternatives (for example UX-ALT-A).
2.  **"Dollars stay until pay is entered" contradicts "old fields are dropped"** (lines 606 and 4181). Recommendation: name the field that holds the dollars, or say the plan converts when pay is entered and is listed in the notice.
3.  **"Turning it on changes no number" can't hold** (lines 607 and 1256).
    *   The "after-fee average of the mix" isn't defined.
    *   Per-account mixes and the growth-to-safety shape can't be matched by one constant return.
    *   Rule overrides are shared, while the simple return is per scenario.

    Recommendation: define the average, weaken the claim, and say the overrides are built only in `toEngineInputs` and never stored in `ruleOverrides`.
4.  **Does simple mode replace the mix?** G-UX7 and UX-M3 say it "replaces the mix", but alternative UX-H rejects "replace the mix" in favour of a layer. Recommendation: one wording everywhere, for example "overrides the mix while on; the mix is kept".
5.  **How converted inputs reach the Workers isn't shown** (lines 603, 1214–1226, 3234, 4185). `readyToRun` returns only ready or missing, and nothing says what the store sends to the two Workers or where tips, stress tests and the sliders get their inputs. Recommendation: state `readyToRun`'s new return, or the call site.
6.  **Engine messages aren't mapped back to the new inputs.** Tips, readiness messages such as A26's "lower contributions by $X", and out-of-range links work in dollars and years. Recommendation: state, for each slice, how they refer to the new fields.
7.  **Version 3 storage and backup aren't specified** (lines 604, 1258, 2605, 1797, 4010, 4059).
    *   The backup key is a single slot already used for unreadable saves.
    *   Whether version 3 saves under `rp.plan.v2` or a new key isn't said, nor what happens when the slot is full, nor how the backup covers a rolled-back app.
    *   There's no rule for version 3 files from a newer slice.

    Recommendation: name the keys and state those rules.
8.  **Whether UX-M1's conversion is exact isn't stated** (lines 605, 1254, 180).
    *   The switch moves if the older spouse dies first, birth months are ignored, and the RA2 slider no longer moves the stages.
    *   There's no rule for an age that falls before a changed retirement.
    *   The name `fromYear` reads like a calendar year, but it counts years after retirement.

    Recommendation: state when the conversion is exact and when it is listed.
9.  **CPP from pay has no rule for no pay** (lines 608, 1257). Recommendation: state the no-pay case now, and name the known gap the slice will add.

### Minor

10. **"Already retired" and "the current age" both store `planStartYear`,** so a reload can't tell them apart.
11. **The non-goal at line 225 contradicts UX12,** which adds the age switch to the engine.
12. **UX6 replaces a non-goal ("a guided tour") that doesn't exist.**
13. **UX-0 says "no code" but adds a script and a JSON file.** Its "simple returns on" mockup shows an undecided slice.
14. **CUJ 5 and CUJ 6 still describe the tax-year chip,** with no UX7 marker.
15. **UX-M4's unvalidated keys would show a notice to everyone,** and "out of date" isn't defined.
16. **"Landing page" means two things:** SC17's and the new one. Say the new page replaces `Welcome`.
17. **A returning user has no stated path to New's one-person-or-couple steps.** The Import welcome-back line isn't quoted.
18. **The tour's controls differ:** "Next and Skip" against Next, Back and Skip. Whether reloading the sample restarts it isn't stated.
19. **UX4 isn't related to O20,** the open disclaimer and FSRA question.
20. **Many details wait for the mockups.** That's deliberate. A worked keep / move / remove example per tab would help.

### Terms checked and found defined

`PlanDraft`, `isSharedPath` and `SHARED_PATHS`, `readyToRun`, `cppAt65Today`, the backup key, `fromYear`, the S2 checks, RA7, PH1, PH8, "Where the mockups are overridden", and ⓘ.
