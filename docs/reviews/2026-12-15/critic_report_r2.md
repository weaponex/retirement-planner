# Critic Review, round 2 (Stage 7)

**Target:** `docs/designs/retirement-planner.md`, lines 1-2431 (everything before "## Detailed Implementation Plan" at line 2432)
**Date:** 2026-12-15
**Line numbers** refer to the current working copy.

## Reviewer status

| Reviewer | Standard | Status |
| --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed (reviewed lines 1-2431) |
| `egm-structural` | feature-spec-standard.md | completed (reviewed lines 1-2431) |
| `egm-style` | own persona rules | completed (lines 1-2410 in the main run; lines 2411-2431 in a top-up run after the range was corrected) |

Every reviewer completed, so none needed a retry.

**Totals after merging and filtering:** 0 Blockers, 12 Majors, 39 Nits.

**What was filtered out:** findings that repeat the 25 Nits declined in round 1 were removed. They are listed at the end of this report, so the filtering can be checked.

---

## Majors

### design-2-1: G-SC2 says a file with mismatched shared fields is refused, but section 1 says it is repaired
- **Reviewer:** egm-design. **Also raised by:** egm-structural (M1).
- **Location:**
  - Goals > Saved scenario goals, G-SC2 (line 120);
  - Saved scenarios > 1. The plan file, "Checks on a version 2 file" (lines 1038-1039);
  - Alternative SC-N (lines 2315-2317).
- **Problem:** Three passages disagree on the same rule:
  - G-SC2 says: "A file whose scenarios disagree on them is refused."
  - Section 1 says such a file is not refused. On load and import, `syncShared` repairs it and a notice is shown. Only autosave and Export refuse to write one.
  - SC-N lists "no file refusal for mismatched fields" as a pro, which assumes the chosen design refuses the file.

  Two of the three passages say "refuse", so whoever builds this will write the tests and the import messages from whichever passage they read.
- **Fix:**
  - Reword G-SC2 to: "repaired on load and import, with a notice naming the fields; autosave and Export never write one."
  - Reword SC-N's pro to "no equality check or repair step".
  - Consider cutting G-SC2 to the outcome and linking to section 1 for how it works.

### design-2-2: The repair on load is a plain copy, which does not work for the number of spouses or the birth year
- **Reviewer:** egm-design
- **Location:** Saved scenarios > 1. The plan file (line 1038); 2. Shared fields (lines 1046-1050).
- **Problem:** The repair copies the open scenario's shared values into every other scenario.
  - **Number of spouses:** this cannot be copied.
    - From a couple to one person: the repair would have to build a whole spouse 2, with starting accounts.
    - From one person to a couple where spouse 2 owns accounts or assets: the S2 rule says that switch must be refused.
  - **Birth year:** a raw copy skips `keepRetirementAge`, so the retirement ages in every repaired scenario change without warning.
  - **The call itself:** `syncShared(before, after, other, cfg)` needs a before state and an after state. A repair on load has neither.

  The app never writes such a file, but it can still arrive by hand edits or through "a field a later stage makes shared", which the document says this path covers.
- **Fix:** Define the repair field by field:
  - copy name, sex, arrival year, `planStartYear` and `ruleOverrides`;
  - apply `keepRetirementAge` to the birth year;
  - refuse the file when the number of spouses differs, or say exactly how spouse 2 is built.

  Add one test fixture for each case.

### design-2-3: When the user switches scenarios, a reply can be dropped or sent to the wrong scenario
- **Reviewer:** egm-design
- **Location:**
  - Components and data flow (lines 567-568);
  - Saved scenarios > 3 (line 1059, the plan-wide counter and each scenario's `changedAt`);
  - `openScenario` (line 1063).
- **Problem:**
  - **The opened scenario's revision is usually lower.** Its `changedAt` is usually lower than the revision client #1 is already working on.
    - `client.ts` terminates a run only "when a newer revision is sent", so the run in progress is not stopped.
    - The built rule that drops a result for an older revision can then throw away the reply the user is waiting for.
  - **A revision does not identify a scenario.** After a shared edit, every scenario has the same `changedAt`.
    - Neither the request nor the reply (`Result.revision`, the `tips: false` request) carries a scenario id.
    - A late reply from the scenario that was open before (for example its third message) must go to that scenario's entry in `others`, not to the newly opened one.
- **Fix:**
  - State that both clients terminate on any new request whose (scenarioId, revision) differs from the one in flight.
  - Add `scenarioId` to the Worker request and echo it in all three replies.
  - Restate the drop rule: keep a reply only if its scenario still exists and its revision equals that scenario's `changedAt`.
  - Update lines 567-568 to match.

### design-2-4: The Safari export reminder appears only in the Risks table
- **Reviewer:** egm-design. **Also raised by:** egm-structural (M3).
- **Location:** Risks & Mitigations, row "Safari deletes unused site data" (line 2350).
- **Problem:** The mitigation is a reminder to export when no export has been made in 7 days. The reminder is described nowhere else:
  - it has no decision id;
  - nothing stores the time of the last export;
  - nothing says how Safari is detected;
  - there is no wording and no screen for it;
  - Persistence (lines 1620-1630) and Screens do not mention it.

  Nobody building from Persistence or Screens would build it. With saved scenarios, one deletion by Safari now loses up to 3 plans' worth of work.
- **Fix:** Either specify the reminder in Persistence, with a decision id, or reword the mitigation to what Persistence already does (the persistent-storage request and the prompt when it is refused). To specify it, cover:
  - where the time of the last export is kept, and what happens when Safari deletes it along with the plan;
  - how Safari is detected;
  - when the reminder shows, and its wording;
  - its file entry.

### design-2-5: The list of differences has no rule for stored fields that have no label or do not affect results
- **Reviewer:** egm-design
- **Location:** G-SC4 (line 122); Saved scenarios > 6 (lines 1087-1090).
- **Problem:** The list goes through each scenario's draft, skips the shared fields, and labels each difference with `fieldLabel`. But the draft also stores fields that have no label or do not change the results:
  - the saved alternative values for the spending mode;
  - the "Hide this" flag on the A4 overlap notice;
  - `presetId`, hidden since AR-S3;
  - `mixFromAccount`, which exists only for the screen;
  - vehicle and "other" kinds that are hidden but still present in older files;
  - other flags that only track the state of the screen.

  These would show up as unlabelled differences, or as differences that change nothing.
- **Fix:**
  - Add an explicit exclusion list beside `SHARED_PATHS`, for example `IGNORED_DIFF_PATHS`.
  - Add the test the brainstorm proposed (M10): `fieldLabel` covers every leaf path that is not excluded.

### design-2-6: Switching to one person does not check other scenarios for a sale at the first death
- **Reviewer:** egm-design
- **Location:** Saved scenarios > 2, `setHousehold` (line 1050); Screens > Household tab (line 1776).
- **Problem:** `setHousehold` checks only whether spouse 2 owns anything in any scenario. The Household tab rule also refuses "Just me" while an asset is sold at the first death, but that check is not applied across scenarios. As a result, another scenario that sells an asset at the first death could be switched to a one-person plan, which has no first death. The document also does not say that spouse 2's empty starting accounts are removed in every scenario.
- **Fix:**
  - Make `householdBlocks` check every blocking condition in every scenario.
  - Remove spouse 2's empty starting accounts in every scenario.

### design-2-7: The waiting-time limit in G-SC5 is too low, and nothing frees client #2 after a load or a delete
- **Reviewer:** egm-design
- **Location:** G-SC5 (line 123); Saved scenarios > 4 (line 1074).
- **Problem:**
  - **The stated limit is wrong.** Section 4 says a run already going on client #2 "is never stopped". So if a shared edit or a `loadPlan` arrives while client #2 is running an old revision, that run finishes and is thrown away before the new queue starts. A column can therefore wait one stale run longer than G-SC5 states.
  - **Runs are wasted.** `loadPlan` (import, sample, new plan) and `deleteScenario` leave client #2 busy on runs whose replies are certain to be dropped.

  Settled point, not re-raised: round 1's design-1-9 was declined. It said the gate opens at once on a load even though a first message will come.
- **Fix:** Either change the behaviour or correct the limit:
  - **Change:** terminate client #2 on `loadPlan`, on a `deleteScenario` of the scenario it is running, and on a shared edit that makes its current job stale. Typing in the open scenario alone still never terminates it.
  - **Or:** correct G-SC5's limit to include the stale run in flight.

### structural-2-1: Some decision ids are the same as finding ids from an earlier review
- **Reviewer:** egm-structural
- **Location:** Decisions for the Assets stage, "Chosen by" column (lines 324-331: "review (C5)", "(C1)", "(C2)", "(C3)", "(C6)", "(C7)", "(CB1)"); the paragraph that explains ids (line 180).
- **Problem:** C1-C7 are the long-term care decisions (lines 401-407). In the Assets table, the same labels mean findings from the 2026-11-26 review, so "review (C5)" in A4 leads the reader to the long-term care co-payment decision. The ids paragraph explains the difference between BD-1 and BD1, and the AR- prefix, but not this. Alternatives C, D, R and S overlap with the decision families C, D, R and S in the same way.
- **Fix:**
  - Qualify the review findings, for example "review 2026-11-26 C5", or link the review report in each cell.
  - Add one sentence about the overlap to the ids paragraph.

### structural-2-2: Alternative AQ is listed as rejected, but half of it was chosen
- **Reviewer:** egm-structural
- **Location:** Alternatives Considered > Alternative AQ (lines 2155-2159); the section's rule at line 1891 ("Each entry is an option that was rejected").
- **Problem:** The title offers "Additive version 1 schema, or changing version 1 before release". The entry's decision says the author chose to change version 1 in place (A7), so the second half of the title is the design that was adopted. Unlike every other entry, AQ has no "Rejected" verdict.
- **Fix:**
  - Retitle AQ to the rejected option only: "Additive version 1 schema, keeping estate.homeValueToday beside the new assets".
  - Give it the verdict "Rejected by author at review (A7)". Alternative BF already covers the version 2 migration.

### style-2-1: A Non-Goals bullet says it is no longer a non-goal and contradicts the Status line
- **Reviewer:** egm-style
- **Location:** Non-Goals (line 135). Compare the Status line (line 4, where PH is built) and the Overview (line 13).
- **Problem:** The bullet starts "Colour themes, PDF export." It then says the phone layout "is its own stage, PH …; until then the tabs are built for desktop". It ends: "Phones are a supported platform since 2026-12-15 …, so this is no longer a non-goal."
  - PH is built, so "until then" is no longer true.
  - The bullet reverses itself, in a list whose job is to exclude scope.
- **Fix:**
  - Reduce the bullet to "**Colour themes, PDF export.**"
  - Move the phone history to the PH decisions. The Overview and Supported browsers already state that phones are supported.

### style-2-2: The tax row in the Compare table has two names, and only one of them is defined
- **Reviewer:** egm-style. **Also raised by:** egm-design (finding 10).
- **Location:**
  - Saved scenarios > 7, Compare scenarios (line 1097): "Lifetime tax";
  - CUJ 9 (line 277): "lifetime tax";
  - SC8 (line 511), G-SC3 (line 121), Result definitions (line 1109) and Results tab (line 1846): "Lifetime tax, pay included";
  - Glossary (line 2393).
- **Problem:** The Glossary defines "Lifetime tax" as excluding tax on pay, and the Withdrawals cards show it under that label. Part 7 is the screen specification, so a builder will label the row "Lifetime tax". That row would then show a figure that includes tax on pay, under a name that excludes it everywhere else. The open scenario would show two different "lifetime tax" figures: one in its Compare column and one on its Withdrawals card.
- **Fix:**
  - Line 1097: write "Lifetime tax, pay included (SC14)".
  - Line 277: write "lifetime tax, pay included".
  - Add a Glossary entry for "Lifetime tax, pay included", and a one-line note under the Compare table.
  - From egm-design: SC14 has no rejected alternative recorded, as the Alternatives rule requires. Candidates are tax without pay plus a note, or after-tax lifetime income. Add one.

### style-2-3: CUJ 1 still describes two goals
- **Reviewer:** egm-style
- **Location:** CUJ 1, "Then" (line 229).
- **Problem:** The journey says the Results tab shows "their two goals first … then any warnings, then charts". Since WI7 and WI11, the Results tab has three goal cards (line 1840), and Compare scenarios and Try a change come before the warnings. Anyone who treats the journey as the acceptance description will expect the wrong screen.
- **Fix:** Write "… their three goals first (spending covered every year, or the first year it isn't; the after-tax legacy against their goal; and how many of the three stress tests pass), then …". Bring the rest of the sequence up to date as well.

---

## Nits

### Saved scenarios design (egm-design)

#### design-2-8: "No rolling backups" contradicts the new backup copy
- **Location:** Persistence (line 1624); Saved scenarios > 1 (lines 1039-1040).
- **Problem:**
  - Persistence says "There are no rolling backups", but section 1 adds `rp.plan.v2.backup`.
  - The document does not say whether an unreadable `rp.plan.v2` falls back to the older `rp.plan.v1`.
- **Fix:** Reconcile the two lines, and state that an unreadable v2 never falls back to v1.

#### design-2-9: The SC3 rule for shared fields is unclear for future fields
- **Location:** SC3 (line 506); line 1046 (AGENTS.md applies the rule to every new field).
- **Problem:** The rule is "facts about the people that no life choice changes". By that rule, a one-person plan's `survivorIncome` and the CPP statement estimate would be shared, yet they are kept per scenario.
- **Fix:** Sharpen the rule, for example "identity and household-composition facts only; amounts are per scenario". Otherwise, list these fields as deliberate exceptions.

#### design-2-10: The audit workbook and its file name do not name the scenario
- **Location:** A17 (line 336); export file name (line 1041).
- **Problem:** Two workbooks from different scenarios look the same, both by file name and in the Read me sheet. The brainstorm raised this ("Export", Minor).
- **Fix:** Add the scenario name to the Read me sheet and to the file name.

#### design-2-11: Rename and the file check use different rules for unique names
- **Location:** rename (line 1064); file check (line 1038); data contract (line 1465).
- **Problem:** Rename trims names and compares them ignoring case. The file check and the data contract only say "unique, non-empty". So a file with "Plan A" and "plan a", or with a name made only of spaces, passes the check, though the app could never create it.
- **Fix:** Use one rule in all three places.

#### design-2-12: The data contract types each scenario as a complete plan, but the store saves drafts
- **Location:** line 1465 (`ScenarioEntry.inputs: PlanInputs`); line 1036 ("plan draft"); line 1039.
- **Problem:** Autosave must never write a file that fails its check. If that check used the full `PlanInputs` schema, a new, incomplete plan could never be autosaved. Separately, the schema gains the optional DB pension `id`, so it is not exactly "as built".
- **Fix:** Type the entry as the draft shape, and name the schema the check uses.

#### design-2-13: SC10 does not say what carries over when the user switches scenarios
- **Location:** SC10 (line 513).
- **Problem:** The brainstorm asked whether RA11's dollars choice and the open chart tab, including a stress-test tab, carry over to the opened scenario. The design does not say.
- **Fix:** State what carries over.

#### design-2-14: CUJ 9 promises results "at once"
- **Location:** CUJ 9 (line 277); line 1063.
- **Problem:** A scenario whose run is still queued opens showing "Updating…", not its results.
- **Fix:** Add "once worked out".

#### design-2-15: On a phone, the Settings screen does not show the scenario name
- **Location:** G-SC6 (line 124); PH1 (line 443).
- **Problem:** G-SC6 says the name shows on every tab, including on a phone. But on a phone, PH1 replaces the header on Settings with a "‹ Plan" back link.
- **Fix:** Add a Settings exception to G-SC6, or show the name on Settings too.

#### design-2-16: A column being worked out again goes blank
- **Location:** Compare scenarios, column states (line 1097); compare line 569.
- **Problem:** After a shared edit, every other column changes to "Working out…". Everywhere else, the app keeps the previous figures, faded, with "Updating…". The brainstorm (M8) suggested the same treatment for Compare.
- **Fix:** Decide which behaviour Compare uses, and state it.

#### design-2-17: Opening a scenario whose cached result is current reruns all of it
- **Location:** `openScenario` (line 1063).
- **Problem:** Client #1 reruns everything for that scenario, including its stress tests. A current reply already running on client #2 is dropped. On a phone, that costs seconds of processor time on every switch.
- **Fix:** When the cached result is current, send a request for the tips only, and accept client #2's reply if its revision is current.

#### design-2-18: No text is defined for a scenario with no legacy goal
- **Location:** Compare scenarios (line 1097).
- **Problem:** The legacy row shows "meets goal" or "$x below goal". Nothing is defined for a scenario whose legacy goal is $0 (`no_goal`).
- **Fix:** Define the text for that case.

### Structure (egm-structural)

#### structural-2-3: Stage material is out of order outside the Overview
- **Location:** Components and data flow (line 574 before line 578); Data contracts (line 1454 before line 1472); Screens (line 1860 before line 1864); Screens > "Assets tab and the changes to other tabs".
- **Problem:**
  - In these sections, the SC material comes before the Stage A material.
  - The Assets tab subsection comes after Results, although Assets is third in the tab order (line 1754).
- **Fix:**
  - Order the stage additions by stage.
  - Move the Assets tab subsection so it follows the Savings tab.

  The Overview order is a settled point and is not re-raised here.

#### structural-2-4: The Assets decisions heading gives the wrong date range
- **Location:** heading of the Assets decisions table (line 319).
- **Problem:** The heading says "(2026-11-26)", but A13-A31 are dated 2026-12-02 to 2026-12-03.
- **Fix:** Retitle the heading "(from 2026-11-26)", like the other stage tables.

#### structural-2-5: The GIS and GAINS stage has two names, "G" and "GS"
- **Location:**
  - "G": Status line (line 4), the heading "GIS and GAINS (Stage G)" (line 744), Config keys (lines 643-644), Performance (line 1651);
  - "GS": the decisions heading (line 453), the ids paragraph (line 180), Known gap GS-1.
- **Fix:** Pick one name and use it everywhere.

#### structural-2-6: The same yield sentence appears four times
- **Also raised by:** egm-style (N1).
- **Location:** lines 679, 699, 784 and 794.
- **Problem:** "No class pays a yield (A29); `market.<class>.yield` and `market.foreign_withholding_rate` stay in config, unused …" is repeated word for word. Round 1's fix style-1-7 pasted it into each place.
- **Fix:**
  - Keep the sentence once, in Asset classes and returns (line 784).
  - At lines 679 and 699, replace it with a link to that section.
  - Delete the bullet at line 794.

#### structural-2-7: Alternative J holds verification evidence
- **Location:** Alternative J (line 1954).
- **Problem:** "External comparison, 2026-12-04" is a dated test result, not a rejected option.
- **Fix:** Move it to Verification (G10), or to a review note, and link it from J.

  The wording of Alternative J is a settled point (round 1's style-1-16 was declined).

#### structural-2-8: The main Components diagram still shows a single plan
- **Location:** lines 521-557; line 576.
- **Problem:** The SC subsection only says that the diagram is out of date.
- **Fix:** Caption the diagram "before Stage SC", or update it.

#### structural-2-9: Result definitions defines the narrower term before the broader one
- **Location:** Result definitions (line 1109).
- **Problem:** The same bullet defines "Lifetime tax, pay included" before the base term, "Lifetime tax".
- **Fix:** Split the bullet in two, base term first.

#### structural-2-10: The sections on the Household tab and Settings do not mention the SC field notices
- **Location:** Household tab (lines 1774-1778); Settings (lines 1881-1886); SC section 2.
- **Problem:** The notices "Same in every scenario" and "Settings apply to every scenario." are described only in SC section 2.
- **Fix:** Add a one-line pointer in each screen section, as was done for Manage scenarios (line 1862).

#### structural-2-11: The Stress tests bullet in the Results tab breaks its list
- **Location:** Results tab (lines 1838-1856).
- **Problem:** The bullet sits after a blank line, inside a list headed "The sections, in this order", and calls itself "not a section".
- **Fix:** Make it a sub-bullet of Charts, or move it after the list.

#### structural-2-12: Success Criteria and the performance requirement leave out the stress-test target
- **Also raised by:** egm-design (finding 20), egm-style (N13).
- **Location:** Success Criteria (line 174); Non-Functional Requirements > Performance (line 2330). Compare Performance (lines 1650-1651).
- **Problem:** Both lines give only the 1-second and 2-second targets. They leave out the 3-second target for the stress tests and the SC behaviour, where the other columns fill after the open scenario.
- **Fix:** Add both, or link to Performance.

#### structural-2-13: The Assets bullet in Future Improvements is out of date and vague
- **Also raised by:** egm-style (top-up finding 7).
- **Location:** Future Improvements, the bullet "Assets (deferred from Stage A)" (line 2430).
- **Problem:**
  - It still lists "transaction costs" and "renewals" as deferred, but Risks (line 2367) says A30 and D6 added them.
  - "(and its comparison)", "other joint shares" and "renewals and other borrowing" are vague.
- **Fix:**
  - Drop the items that have been delivered, or narrow them to match Non-Goals (line 148).
  - Spell out what is meant, for example "joint ownership shares other than 50/50" or "mortgage renewals". Check each item against BA-1 to BA-9.

#### structural-2-14: The Config contract still says the spending categories are "to be listed"
- **Location:** Config contract (line 658).
- **Problem:** It says the spending category ids are "to be listed on the Spending tab (Known gaps SR1-M8)". The Spending tab now lists them (lines 1797-1804).
- **Fix:** Link the table and drop the placeholder.

#### structural-2-15: The Glossary is missing terms the user sees
- **Location:** Glossary (lines 2375-2408).
- **Problem:** It has no entries for GIS/GAINS, HELOC, reverse mortgage, or long-term care and the care period.
- **Fix:** Add them.

  The sort order of the Glossary is a settled point and is not re-raised here.

#### structural-2-16: Some cross-references are not links
- **Location:** line 1010 ("described with SC14 and in Commit 3"); line 1074 ("(SC9, Performance)"); P1 (line 432, "file 44"); line 1636 ("(file 18)"). Line 204 does link file 18.
- **Fix:** Add anchor links.

  The "(section 4)" references are a settled point (round 1's structural-1-7 was declined) and are not re-raised here.

### Wording (egm-style)

#### style-2-4: In G-SC5, "the next one" has no clear antecedent
- **Location:** G-SC5 (line 123).
- **Problem:** The nearest noun before "the next one" is "the other scenarios' runs". The reader cannot tell whether it means the next edit, the next run or the next scenario.

  egm-style rated this Major. It is a Nit here because design-2-7 rewrites G-SC5 anyway. The plain-text "(section 4)" is a settled point.
- **Fix:** Write "the second Worker starts its next queued scenario only once the open scenario's first message has arrived". Fold this into the rewrite for design-2-7.

#### style-2-5: Text about yields is still written as current
- **Location:**
  - line 615 ("the sheltered accounts' yields are added");
  - line 700 ("Foreign dividends … taxed as ordinary income");
  - line 732;
  - line 780;
  - line 790 (the `incomeType` mapping);
  - lines 817 and 821 ("the non-registered cash yield");
  - line 1341 (`cashYieldNom`).
- **Problem:** No class has paid a yield since A29, but these passages describe yields as if they were paid.
- **Fix:** Add "(0 since A29)" to each, or delete the clause.

#### style-2-6: The placement text is described as present, but AR-S3 removed it
- **Location:** Decisions table (line 288); line 809; Alternative N (line 1981). Compare line 2359.
- **Fix:** Add "(removed from the screens by AR-S3)" to each.

#### style-2-7: Some replaced text lacks the marker that line 8 promises
- **Location:**
  - line 285 (the Decisions table says "no random markets or stress paths");
  - line 287 (two named presets);
  - A23 (line 342);
  - A31 (line 350);
  - PH3 (line 445);
  - PH7 (line 449);
  - RA1 (line 467);
  - WI7 (line 492).
- **Fix:** Add "(replaced by …)" to each row or cell.

#### style-2-8: WI10 quotes the rejected wording first
- **Also raised by:** egm-structural (N3, which notes that WI11's wording is folded into WI10).
- **Location:** WI10 (line 495); line 1843.
- **Problem:** WI10 quotes the unconditional sentences first. The current wording appears only after "Changed by the author…", so a reader who skims picks up the wrong text.
- **Fix:**
  - State the current text first, and move the 2026-12-15 history to a closing parenthesis. Alternatively, mark WI10 as replaced by WI11.
  - At line 1843, name WI10 in "with the met or failed sentence".

#### style-2-9: "Today" still means "as built"
- **Location:**
  - line 126 (G-SC8);
  - line 506 (SC3);
  - line 923;
  - line 1615;
  - line 1623;
  - line 2062;
  - line 2091;
  - line 2273 (SC-G);
  - line 2285 (SC-I).
- **Problem:** Several of these uses sit next to "today's dollars", where "today" means something else. Round 1's fix style-1-6 left these behind.
- **Fix:** Write "as built" or "before Stage SC" instead.

#### style-2-10: The claim that the engine does not change still goes too far
- **Location:** line 1010; G-SC8 (line 126).
- **Problem:** Round 1's design-1-8 was folded into the round 1 fixes, but the text still says "nothing else" in the engine changes. The same section renames the engine code (SC5), adds a `tips` flag and adds an optional DB pension `id`.
- **Fix:** Write: "Apart from the SC14 figure, the engine's calculations and the protected reference fixtures are unchanged; the SC5 rename, the `tips` flag and the DB pension `id` touch engine code and tests but no result."

#### style-2-11: The document disagrees on what happens when the browser refuses persistent storage
- **Location:** Persistence (line 1625: "prompts an export"); Risks (line 2349: "prompts export"); P4 (line 435: "a quiet line in the footer, not an alert").
- **Problem:** Two passages say a refusal prompts an export, and P4 says it shows only a quiet line in the footer.
- **Fix:** Use P4's wording in lines 1625 and 2349.

  The duplicated bullet and the blank line in Persistence are a settled point (round 1's structural-1-8 was declined).

#### style-2-12: It is unclear whether Android is tested
- **Location:** Supported browsers (line 2332).
- **Problem:** Chrome on Android is listed as supported. But each release is checked only at a desktop width and an iPhone 14 Pro width, and "other browsers … are not tested".
- **Fix:** Say how Chrome on Android is checked, or say that it is supported but not tested.

#### style-2-13: The Glossary keeps "Placement", which users no longer see
- **Location:** Glossary (line 2400); the Glossary's scope sentence (line 2373).
- **Problem:** By the Glossary's own scope sentence, only terms that users see belong in it.
- **Fix:** Drop the entry, or mark it as historical.

#### style-2-14: Filler wording
- **Location:** WI11 ("as the author chose"); line 1754 ("There is no results panel on the input tabs, apart from the results bar").
- **Fix:**
  - Drop "as the author chose".
  - Rewrite line 1754 as: "The input tabs show only the results bar at the bottom (RA6, RA7) and the results that belong to them …".

#### style-2-15: "Other stress paths" is garbled and carries history
- **Location:** Future Improvements (line 2420).
- **Problem:**
  - "since" appears twice with two meanings; "since WI11" can be read as "because of WI11".
  - The bullet carries history.
  - It is unclear whether "random returns" means bringing back Stage R.
- **Fix:** Keep only the forward-looking items, and leave the history to the decision log.

#### style-2-16: "A general 'other income' stream" has an unrelated note
- **Location:** Future Improvements (line 2422).
- **Problem:** "(One-person plans were added in Stage S.)" has nothing to do with this item, and "for a public release" is a fragment.
- **Fix:** Drop the parenthetical, and write "not needed by the test group (O16); needed before a public release."

#### style-2-17: "Editable growth-to-safety settings" is vague and carries history
- **Location:** Future Improvements (line 2425).
- **Problem:** The AR-S3 parenthetical is history, and "user-set points for the shift" is vague.
- **Fix:** Link to [Placement and the growth-to-safety shift](#placement-and-the-growth-to-safety-shift-o4-o5), and drop or move the parenthetical.

#### style-2-18: "Bad start" overlaps "Other stress paths"
- **Location:** Future Improvements (lines 2420 and 2427).
- **Problem:** "Bad start" is another stress path, and it calls itself "one extra run" instead of a stress test.
- **Fix:** Make it a clause of "Other stress paths", call it a stress test, and shorten its parenthetical.

#### style-2-19: "Let the planner pick" does not say which goal
- **Location:** Future Improvements (line 2426).
- **Problem:** "the one best meeting a goal" does not say which goal counts, so the item cannot be scoped.
- **Fix:** Name the candidate goals, for example lowest lifetime tax or largest after-tax legacy.

#### style-2-20: One bullet is a bare list
- **Location:** Future Improvements (line 2429), "DB commuted value comparison, sync between devices, PDF export".
- **Problem:** Unlike every other bullet, it gives no explanation, and "DB" is not spelled out.
- **Fix:** Split it into three bullets, each with a one-clause purpose, and spell out "defined benefit (DB) pension".

#### style-2-21: The first Additional Resources bullet leads with a file the reader cannot open
- **Location:** Additional Resources (line 2413).
- **Problem:** The bullet starts with an uncommitted file, and "history only" is clipped.
- **Fix:** Lead with the committed `docs/history/` link, and mention the private file second.

#### style-2-22: One bullet joins two resources
- **Location:** Additional Resources (line 2416).
- **Fix:** Split it into two bullets.

  The wording about FP Canada at line 2415 is a settled point (round 1's style-1-17 was declined).

---

## Filtered out: repeats of the Nits declined in round 1

| Round 2 finding | Repeats | Subject |
| --- | --- | --- |
| structural M2 | structural-1-6 | The two warning tables disagree |
| structural N2 (A12 order), N3 (column headers, stale intros, RA12) | structural-1-10 | Decision tables are inconsistent |
| structural N6, N7, N8 | structural-1-12 | Alternative letters, undefined "Rejected in review", `**Pros:**` style |
| structural N10; style N14 (second half) | structural-1-8 | Persistence repeats itself; stray blank line |
| structural N1 (Overview), N18 (sort order), N20; style N16 (Glossary order, Overview order, blank lines) | structural-1-13 | Blank lines and ordering |
| structural N19 ("section 4"); style M2 (second half) | structural-1-7 | Numbered SC headings and plain-text references |
| style N8, N9 | structural-1-11, style-1-12 | Stale cross-references, removed file, "what if" name |
| style N10 | style-1-10, style-1-11 | Unsourced or persuasive phrasing |
| style N11 | style-1-14, style-1-15 | Adjectives, "1,054 test plans" |
| style N12 | style-1-16 | Alternative J's voice |
| style N16 (history notes in the Overview and Goals) | style-1-9 | History notes |
| style top-up 9 (first half) | style-1-17 | FP Canada overclaim |
| design 13 | design-1-13 | Household-size notice and the path-based mechanism |
| design 7 (part: the gate opens at once on a load) | design-1-9 | Gate on load |
