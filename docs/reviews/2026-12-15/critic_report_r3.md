# Critic Review, round 3 (Stage 7)

**Target:** `docs/designs/retirement-planner.md`, lines 1-2436 (everything before "## Detailed Implementation Plan" at line 2437; the heading's line was checked before the reviewers started)
**Date:** 2026-12-15
**Line numbers** refer to the current working copy.

## Reviewer status

| Reviewer | Standard | Status |
| --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed (whole range) |
| `egm-structural` | feature-spec-standard.md | completed (whole range) |
| `egm-style` | own persona rules | completed (whole range) |

Each reviewer ran once and returned a report, so none needed a retry.

**Totals after merging and filtering:** 0 Blockers, 8 Majors (4 of them re-opened), 21 Nits.

**What was filtered out:** findings that repeat Nits declined in rounds 1 and 2. They are listed at the end of this report, so the filtering can be checked. Under the rules for this loop, a Major that repeats an earlier Major at the same place is reported again and marked "re-opened".

**Severity changes made in merging:**
- style-3-1: egm-style rated it Major and egm-design rated it Nit. The higher rating is kept.
- style-3-4 (the two-tab sentence): egm-style rated it Major. It is a Nit here, because the problem statement's conclusion still holds: two tabs are not a substitute for scenarios.

---

## Blockers

None.

---

## Majors

### design-3-1: Each scenario has its own legacy goal, so the Compare table's legacy and stress-test rows don't measure scenarios against the same bar
- **Reviewer:** egm-design
- **Severity:** Major
- **Location:** G-SC3 (line 121); SC3 (line 506); SC8 (line 511); Saved scenarios > 7, Compare scenarios (line 1101); RA4 (line 470); WI7 (line 492); Success Criteria (line 172). `estate.legacyGoalToday` is at line 1277.
- **Problem:**
  - `estate.legacyGoalToday` is not in `SHARED_PATHS`, so each scenario keeps its own value. The RA4 slider can change it in one scenario only.
  - So a scenario can show "meets goal" just because its goal is lower.
  - Under WI7, a stress test passes only if the legacy meets that scenario's own goal. So "Stress tests x of 3" is also judged against a different bar in each column.
  - The design says the comparison is on a common basis ("the same for every scenario, because the start year and inflation are shared"), but leaves out the one figure that two of its rows are judged against.
  - The SC success criterion, "name a goal that differs between them", can then be met by a difference that is only a goal edit.
- **Fix:** Choose one option and record why:
  1. Make `estate.legacyGoalToday` a shared field. It is a household preference, not a life choice, and SC3's rule can be extended to cover it.
  2. Or keep it per scenario. Show each column's goal in the legacy cell, and show a visible note when the goals differ (for example "Goals differ: see What differs").

### design-3-2 (re-opened design-2-2): The file repair still doesn't say what a one-person scenario gets when the open scenario is a couple
- **Reviewer:** egm-design
- **Severity:** Major (re-opened: round 2's design-2-2 raised the repair and the number of spouses at the same place)
- **Location:** Saved scenarios > 1, "Checks on a version 2 file" (line 1039); 2, "One person or two" (line 1052).
- **Problem:**
  - The repair now runs `syncShared(before = that scenario, after = the open scenario, ...)`, so that "the spouse-count rule applies as for an edit".
  - That rule is written for the `setHousehold` action. It gives every scenario "the same new spouse 2 and the open scenario's new starting accounts". A repair has no *new* spouse 2 and no *new* starting accounts: the open scenario's spouse 2 already exists, maybe with balances.
  - If the open scenario is a couple and another scenario has one person, the design doesn't say:
    - whether spouse 2's per-scenario fields (retirement year, CPP, care, life expectancy target) are copied or set to defaults;
    - whether every spouse-2 account is copied with its balances, or only empty starting accounts are created;
    - what happens to that scenario's survivor income.
  - Each answer gives different results and a different "What differs" list.
  - Only the other direction (a couple repaired to one person while spouse 2 owns something) is now covered: the file is refused.
- **Fix:** Write the repair as its own rule, not by reference to the edit action. A safe default:
  - spouse 2 gets the open scenario's shared spouse-2 fields and defaults for the per-scenario ones;
  - spouse 2 gets empty starting accounts with new ids;
  - the scenario's survivor income is dropped, as SS7 does.

  Add a test fixture for each direction.

### design-3-3 (re-opened design-2-5): The `fieldLabel` coverage test checks only the sample plan, so unlabelled differences can still reach the screen
- **Reviewer:** egm-design
- **Severity:** Major (re-opened: round 2's design-2-5 raised unlabelled stored fields in the differences list at the same place)
- **Location:** Saved scenarios > 6 (line 1091); G-SC4 (line 122).
- **Problem:**
  - The new test checks "every other field of the sample plan has a `fieldLabel`".
  - The sample plan (P1) is a couple with a home and a mortgage. It has no HELOC, reverse mortgage, renewals, care, rental, DB pension bridge or survivor income.
  - These are exactly the items a life-choice comparison is likely to list. The brainstorm already found raw keys showing for DB pension fields.
  - So a missing label can pass the test and show up in "What differs" as a raw path.
- **Fix:** Run the test over the P2 reference plan files, which fill in every optional field (line 433), or over every leaf path of the plan schema. Fail on any path that is in neither `fieldLabel` nor `NOT_COMPARED`.

### style-3-1: G-SC5 and SC9 say typing "never stops" the other runs, but section 4 says a shared edit does stop them
- **Reviewer:** egm-style (M3). **Also raised by:** egm-design (N1).
- **Severity:** Major (the higher of the two ratings)
- **Location:** G-SC5 (line 123); SC9 (line 512); Saved scenarios > 4, "When client #2 stops" (line 1077).
- **Problem:**
  - G-SC5 says: "Typing in the open scenario never stops the other scenarios' runs." SC9 says: "typing in the open scenario never cancels them."
  - Line 1077, added by the fix for round 2's design-2-7, says client #2's run is terminated "when a shared edit makes that scenario stale". Only "typing in the open scenario alone never stops it".
  - Typing a name or a birth year is typing in the open scenario, and it is also a shared edit. So the goal and the decision contradict the mechanism. A tester reading G-SC5 would expect the opposite of what is built.
- **Fix:** In G-SC5 and SC9, write: "Typing in a field of the open scenario that isn't shared never stops the other scenarios' runs; a shared edit stops a run whose reply would be thrown away (section 4)."

### structural-3-1 (re-opened structural-1-5): The id legend gives the wrong range for the SC decisions
- **Reviewer:** egm-structural (M1). **Also raised by:** egm-style (M5).
- **Severity:** Major (re-opened: round 1's structural-1-5 was a Major about this same paragraph)
- **Location:** Open Questions, "Ids in this design" (line 180). Compare the SC15 row (line 518), line 1007 and the stage table at line 2499, which all say SC1 to SC15.
- **Problem:**
  - The legend says "**SC1–SC14** are the saved-scenario decisions", but SC15 (the Safari export reminder) exists.
  - The legend explains review ids of the form "review M7" or "review N11". SC15's source is "review design-2-4", a form it doesn't explain.
  - egm-style also notes that SC15 is a persistence or phone decision. It sits in the SC table only because of its date.
- **Fix:**
  - Change "SC1–SC14" to "SC1–SC15".
  - Add one clause saying that ids such as "design-2-4" are findings of the critic reports in docs/reviews/2026-12-15/.
  - Optionally, move SC15 to the P or PH table.

### structural-3-2: The data contract additions for each stage are spread across different places and heading levels
- **Reviewer:** egm-structural (M2)
- **Severity:** Major
- **Location:** Data contracts (lines 1254-1622), especially "**Stage D additions**" (line 1556); Long-term care (lines 987, 992); What if (line 1002).
- **Problem:**
  - Stage D's contract additions are a bold paragraph, while SC and A each have an H4.
  - Other stages are folded in elsewhere:
    - Stage S's `survivorIncome` and Stage G's GIS fields are in the base `PlanInputs` and `YearRow` blocks.
    - SC14's `payTax*` fields are in the base `PlanSummary`.
    - Stage C's `care` and `careNom` appear only in prose under Long-term care.
    - `ScenarioOutcome` appears only in prose under What if.
  - To rebuild the full `PlanInputs` or `YearRow`, a reader has to merge pieces from about six places, and no one section gives the complete contract.
  - The part of this finding about SC coming before A in three sections repeats round 2's structural-2-3 (declined) and is filtered out.
- **Fix:** Choose one pattern and apply it to every stage:
  1. give each stage its own H4 under Data contracts, in stage order;
  2. or merge everything into the base blocks, with a stage tag in a comment on each field.

  At minimum, make "Stage D additions" an H4 and put the C and WI fields in the contract blocks.

### style-3-2: The problem statement for Stage A says, in the present tense, that the plan can't do what Stage A built
- **Reviewer:** egm-style (M1)
- **Severity:** Major
- **Location:** The Problem > "What the plan leaves out today (Assets, Stage A)" (lines 72-82).
- **Problem:** Stage A is built (line 4), yet this section states as current fact that the plan:
  - "currently ignores" property (line 74);
  - "can't show" downsizing, because selling a home is a non-goal (line 77); selling has been in scope since Stage A;
  - "has no spending need and no cash flow" before the first retirement (line 80), although G14 says it has;
  - gets "both headline results … wrong" (line 82).

  A new reader can't tell whether these limits still apply.
- **Fix:** Retitle the section "What the plan left out before Stage A" and put the verbs in the past tense.

  The superlative "the most common late-life money move" and the word "exactly" at line 82 were raised in round 1 (style-1-10, style-1-11) and declined, so they are not raised again.

### style-3-3 (re-opened style-1-1): Future Improvements still lists features as deferred after later decisions added them
- **Reviewer:** egm-style (M6)
- **Severity:** Major (re-opened: round 1's Major style-1-1 covered this bullet. Note that round 2 raised the same bullet as Nit structural-2-13, and the author declined it. The author may treat this as settled.)
- **Location:** Future Improvements, "Assets (deferred from Stage A)" (line 2435). Compare Risks (line 2371): "until A30 and D6 added them".
- **Problem:**
  - The bullet lists "transaction costs" and "renewals and other borrowing" as deferred.
  - A30 added user-entered selling and buying costs, and D6 added renewals. The Risks row says so.
- **Fix:**
  - Remove "renewals".
  - Narrow "transaction costs" to "transaction costs worked out from rules (land transfer tax, HST)".

---

## Nits

### Saved scenarios design (egm-design)

#### design-3-4: The Results sections are given in two different orders
- **Also raised by:** egm-style (ambiguous wording, line 1851).
- **Location:** RA1 (line 467) and Results tab (line 1851) put "Try a change" right under the goals. Saved scenarios > 7 (line 1101) and CUJ 1 (line 229) put Compare scenarios between them.
- **Fix:** In RA1 and at line 1851, write "after Compare scenarios, when it is shown".

  The missing "replaced by" marker on RA1 is settled (round 2's style-2-7); only the order conflict is raised here.

#### design-3-5: It is unclear when the gate opens while the user keeps typing
- **Location:** Saved scenarios > 4, "When it starts" (line 1078).
- **Problem:** Client #2 waits for "the open scenario's first message for that edit". If a newer edit cancels that edit's run, that message never comes. The text doesn't say whether the gate then opens on the latest edit's first message. G-SC5's limit on waiting depends on this.
- **Fix:** Write "the first message for the latest edit sent to client #1".

  The part about the gate opening at once at app start repeats round 1's design-1-9 (declined) and is filtered out.

#### design-3-6: The open column's "Working out…" state hides figures that are already known
- **Location:** Saved scenarios > 7, column states (line 1101).
- **Problem:** For the open scenario, "Working out…" applies while its stress tests are still to come. It can be read as hiding the whole column, although its spending, legacy and tax figures are already known.
- **Fix:** Say that for the open scenario only the Stress tests cell reads "Working out…".

#### design-3-7: Spending comparison is undefined when scenarios use different spending modes
- **Location:** Saved scenarios > 6 (line 1093).
- **Problem:** The rule covers what is compared when all scenarios use "one total" or all use "by category". It doesn't cover one scenario in each mode.
- **Fix:** List the mode as one difference, and compare each scenario's yearly total for the active years.

#### design-3-8: Two shared fields are alternative ways of giving the same fact
- **Location:** SC3 (line 506); Saved scenarios > 2 (line 1050).
- **Problem:** `arrivedInCanadaYear` and `yearsInCanadaAt65` are two ways of giving the same fact. If one is copied "as it is" and the other isn't cleared, a scenario can end up with both set, for example after a file repair.
- **Fix:** Always copy both together, including when one is absent.

  The point about `survivorIncome` and the SC3 rule repeats round 2's design-2-9 (declined) and is filtered out.

#### design-3-9: Old copies of the plan stay in browser storage after "Start a new plan"
- **Location:** SC7 (line 510); Saved scenarios > 1 (lines 1041-1042); Persistence (line 1627); Risks, the shared github.io origin (line 2352).
- **Problem:** `rp.plan.v1` is never deleted and `rp.plan.v2.backup` is never cleared. After "Start a new plan", a full copy of the old plan stays in storage. On a shared computer that widens the shared-origin exposure the Risks table already records.
- **Fix:** Either clear `rp.plan.v1` and the backup when the user explicitly starts a new plan, or say in that dialog that the old copy stays. Record the choice in Risks.

#### design-3-10: Never reusing ids can push account numbers past 9, which breaks text sorting
- **Location:** SC6 (line 509); Saved scenarios > 5 (line 1083); surplus rule (line 828); reference-file id sort (line 1452).
- **Problem:**
  - Under the old rule (lowest free number, at most 8 accounts per spouse), numbers stayed at 8 or below.
  - Numbering above the highest id used in any scenario can reach `tfsa-0-10`. As text, that sorts before `tfsa-0-2`, so "the first TFSA by id" would be the newest account.
  - The rule changes even when the plan has one scenario.
- **Fix:** State that ids are ordered by their number, not as text.

#### design-3-11: Switching scenarios doesn't say whether the held chart scales carry over
- **Location:** SC10 (line 513); Saved scenarios > 3 (line 1065); held chart scales (line 1881).
- **Fix:** State whether they carry over. Keeping them across a switch makes the charts easier to compare by eye.

  Whether the dollars choice and the open chart tab carry over repeats round 2's design-2-13 (declined) and is filtered out.

### Structure (egm-structural)

#### structural-3-3: The Alternatives intro says every entry was rejected, but several were adopted or reversed
- **Location:** Alternatives Considered, intro (line 1895).
- **Problem:** "Each entry is an option that was rejected." But:
  - M was later adopted (AR-S3);
  - BF, AS, AT and AU were "first chosen", then reversed;
  - C and L were "partly reversed".

  Round 2's structural-2-2 dealt only with AQ.
- **Fix:** Reword the intro, for example "options rejected, or chosen and later reversed".

  Moving Alternative J's external comparison repeats round 2's structural-2-7 (declined) and is filtered out.

#### structural-3-4: The Stage SC diagram's top border is one character short
- **Location:** Saved scenarios (line 1014).
- **Fix:** Add one dash, so the border is 80 characters like the box's other lines.

#### structural-3-5: One link's text names a folder but the link goes to a file
- **Location:** line 500.
- **Problem:** The link text is "docs/reviews/2026-12-15/", but the target is `scenarios-brainstorm.md`.
- **Fix:** Make the link text name the file.

### Wording (egm-style)

#### style-3-4: The two-tab sentence overstates the risk
- **Location:** The Problem > Comparing life choices (line 86); compare Saved scenarios > 1, "Two tabs" (line 1044).
- **Problem:** "the last one edited overwrites the other" leaves out that the app already offers "Reload it, or keep this version" when another tab saves. The brainstorm's M5 flagged the same overstatement. egm-style rated this Major. It is a Nit here because the conclusion holds.
- **Fix:** Write: "the app offers to reload or keep, but keeping one tab's version discards the other's edits."

#### style-3-5: CUJ 2 says twice that the cards show lifetime tax
- **Location:** CUJ 2 (line 235).
- **Fix:** Keep one of "Each card already shows its lifetime tax…" and "Each card shows the strategy's lifetime tax and clawback years".

#### style-3-6: An absolute claim in Performance
- **Location:** Performance (line 1656), "results never lag behind a burst of edits".
- **Fix:** Write "stale runs are cancelled when a newer edit arrives".

  "Easily" at line 1666 repeats round 1's style-1-14 (declined) and is filtered out.

#### style-3-7: Three places with vague wording or an unclear antecedent
- **Location and fix:**
  - Line 1078, "compete for that first second": write "during the open scenario's first run".
  - Line 1182, "(it links to the returns on the Savings tab)": either warning could be "it". Name `optimistic_returns`.
  - G6 (line 97), "11 since the later stages": name the stages.

#### style-3-8: Removed fields are still in the `SpouseInput` contract
- **Location:** Data contracts (line 1303), `workingMarginalRate? … afterTaxPayToday? // both removed in Stage A`.
- **Fix:** Delete them from the contract. Line 1481 already records the removal.

#### style-3-9: Some screen text describes Stage SC as built
- **Location:** Look and feel (line 1769, the scenario button in the header); PH1 (line 443); Glossary "Scenario" (line 2381). The Glossary covers terms "users see in the app".
- **Problem:** Stage SC is proposed, but these passages describe its screens in the present tense, with no "(proposed, Stage SC)" mark.
- **Fix:** Add "(Stage SC, proposed)" at each place, to be removed when the stage is built.

#### style-3-10: The Overview uses the short name for the Compare tax row
- **Location:** Overview (line 27), "compares them on the three goals and lifetime tax".
- **Problem:** The row is "Lifetime tax, pay included" (SC14). Round 2's Major style-2-2 aligned the other places, but not this one.
- **Fix:** Write "lifetime tax, pay included".

#### style-3-11: Two SC decisions repeat other rules almost word for word
- **Location:** SC8 (line 511) repeats G-SC3. SC13 (line 516) repeats SC9 and G-SC5.
- **Fix:** Keep each rule in one place and link to it from the other. This also stops the copies drifting apart, as happened in style-3-1.

#### style-3-12: Small inconsistencies
- **Location and fix:**
  - Line 2156, "80-259 ms": use an en dash, as the rest of the document does for ranges.
  - CUJ 1 (line 229), "whether the plan passes the stress test": elsewhere it is "stress tests passed (x of 3)". Use the plural form.

#### style-3-13: A Glossary entry and two Risks rows are out of date
- **Location:**
  - Glossary "Mix" (line 2401) still says "across all accounts", which AR-S3 changed. This entry was not raised before. "Placement" (line 2405) is settled (round 2's style-2-13).
  - Risks rows at lines 2362-2363 now record only removals and give no remaining risk.
- **Fix:**
  - Update the "Mix" definition to the per-account mix.
  - Delete the two Risks rows, or state the remaining risk.

---

## Filtered out: repeats of Nits declined in rounds 1 and 2

| Round 3 finding | Repeats | Subject |
| --- | --- | --- |
| style M4 | design-1-8, style-2-10 | The claim that the engine doesn't change goes too far |
| style M7 | style-1-12 | `workingYear.ts` cited as current code |
| style M8 (most items: lines 287-288, 616, 701, 818, 822, PH3, PH7, WI7, 1888, Glossary "Placement") | style-2-5, style-2-6, style-2-7, structural-1-11, style-2-13 | Replaced text with no marker. The new items (Glossary "Mix", Risks rows 2362-2363) are in style-3-13. |
| style M9 | design-2-14 | Switching is "instant" or "at once" |
| style M1 (superlative, "exactly") | style-1-10, style-1-11 | Unsourced or emphatic wording |
| style Nits: history asides (lines 19, 92, 96, 235, 241, 1844, 1849) | style-1-9 | History notes in normative text |
| style Nits: four identical yield sentences | structural-2-6 | The repeated yield sentence |
| style Nits: Persistence duplicate, "no rolling backups" | structural-1-8, design-2-8 | Persistence repeats itself; backups |
| style Nits: competitors (line 53), "easily" (line 1666), "Our DC pension" (line 1958) | style-1-11, style-1-14, style-1-16 | Wording |
| style Nits: "step 1 below" (line 947) | structural-1-11 | Stale cross-reference |
| style Nits: out-of-order A12, BF, BE | structural-1-10, structural-1-12 | Ordering in tables and Alternatives |
| style Nits: stray blank lines | structural-1-13 | Blank lines |
| structural M2 (SC before A) | structural-2-3 | Stage order within sections |
| structural N1, N3 | structural-1-12 | Alternative letters; `**Pros:**` style; "in the review" with no link |
| structural N2 (Alternative J) | structural-2-7 | Alternative J holds verification evidence |
| structural N4 | structural-1-11 | "D1 to D17" |
| structural N5 | structural-1-10 | Inconsistent decision tables (SC15's placement is folded into structural-3-1) |
| structural N7 | structural-2-8 | The main diagram shows the design before Stage SC |
| structural N8 | structural-1-7, structural-2-16 | "section"/"part" references not linked |
| structural N10, N11 | structural-1-8, structural-1-13 | Persistence; blank lines |
| structural N12 | structural-2-3 | Screens not in tab order |
| structural N13 | structural-1-6 | The two warning tables disagree |
| structural N14 | structural-1-13 | Glossary order |
| structural N15 | structural-2-5, structural-2-12 | G and GS names; performance targets |
| design N2 (app start) | design-1-9 | The gate on load |
| design N3 | design-2-17 | `openScenario` reruns a current result |
| design N7 (`survivorIncome`) | design-2-9 | The SC3 rule |
| design N8 | design-2-11 | Unique-name rules |
| design N9 | design-2-8 | Unreadable v2, fallback to v1 |
| design N12 (dollars choice, chart tab) | design-2-13 | What carries over on a switch |
| design N13 | design-2-10 | Workbook doesn't name the scenario |
| design N14 | design-2-12 | `ScenarioEntry.inputs` typed as a complete plan |
| design N15 | structural-2-12 | Performance targets in NFR and Success Criteria |
