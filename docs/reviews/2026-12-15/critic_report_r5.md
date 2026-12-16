0 Blockers, 5 Majors, 20 Nits (round 5, deduplicated across egm-design, egm-structural and egm-style; 6 reviewer instances, all completed).

# Goldfish Review Report (Critic, round 5)

**Target:** `E:/Documents/Projects/retirement-planner/docs/designs/retirement-planner.md` (lines 1-2441; line 2442 "## Detailed Implementation Plan" onward is out of scope)
**Mode:** REVIEW. Standards: `feature-spec-standard.md` (egm-design, egm-structural); egm-style used its own defaults.
**Settled and not re-raised:** every finding and Nit in `critic_report.md`, `critic_report_r2.md` to `_r4.md` and `goldfish_review_report.md` to `_r4.md` (2026-12-15).

## Reviewer Status

| Reviewer | Instance | Lines covered | Status |
| --- | --- | --- | --- |
| `egm-design` | A | 1-1220 | completed |
| `egm-design` | B | 1221-2441 | completed |
| `egm-structural` | A | 1-1220 | completed |
| `egm-structural` | B | 1221-2441 | completed |
| `egm-style` | A | 1-1220 | completed |
| `egm-style` | B | 1221-2441 | completed |

Every line from 1 to 2441 was covered by one instance of each reviewer. Instances also read outside their half to check for contradictions across the two halves.

## Did round 4's five fixes hold?

| Fix | Verdict | Notes |
| --- | --- | --- |
| 1. Save check: shape, ids, names, equal shared fields only; Export never refused (line 1042) | **Holds at line 1042, but not carried through** | Load and import (lines 1038, 1040), Persistence (1632) and the contract (1472) still say "the plan schema", which has range rules. See M1. |
| 2. Opening a scenario that client #2 is running: its reply is kept (line 1066) | **Holds in substance, with side effects** | The cases overlap, there is no "tips only" request, and line 1078 doesn't stop the now-stale run. See M2 and M3. |
| 3. Mix comparison: stored mix always compared, `mixFromAccount` in `NOT_COMPARED` (lines 1092, 1094) | **Holds** | Lines 1092, 1094 and 1289 agree. One edge case in A22's state (Nit N12). |
| 4. Stage D data contracts block after the end of Stage A's | **Holds** | Stage A is at lines 1479-1585 and Stage D starts at 1587. The link at line 1875 resolves again. |
| 5. `own_mix` in `presetId` and Persisted ids | **Holds** | Line 1284 and line 657 agree with lines 806 and 1329. A comment is missing in the contract (Nit N13). |

Required spec sections and every SC/G-SC id and in-document link in range resolve (both structural instances).

## Prioritized Findings (Blockers -> Major -> Nits)

No Blockers.

### M1. The load and import check still requires "the plan schema", so autosave can write a plan the next start-up refuses - Severity: Major
* **Reviewer Lens:** `egm-design` (A, B), `egm-structural` (A, B), `egm-style` (A). Five of six instances raised it.
* **Affected Scope:** lines 1038, 1040, 1042, 1472, 1632. Related: lines 1184, 1579 and 2950 show that "the plan schema" holds range rules.
* **Discrepancy Description:** Round 4 made the save check shape-only ("each scenario has the version 1 plan shape, without readiness or range rules", line 1042), so that a hidden scenario pushed out of range by a birth-year edit can still be saved. But line 1038 ("checked by the plan schema as built"), line 1040 ("every scenario passes the plan schema. A file that fails any of these is refused") and line 1632 ("checked by the plan schema as today") still use the schema that line 1184 ("outside the input's range in the plan schema"), line 1579 and line 2950 (readiness "checks the inputs against the plan schema") give range rules. Line 1472 types each scenario as `inputs: PlanInputs`, the complete engine type, though a saved scenario can be an incomplete draft. Read as written, this happens:
  1. Autosave writes the plan.
  2. On the next start-up, line 1040 refuses it.
  3. Line 1042 copies it to `rp.plan.v2.backup`.
  4. Every scenario is gone from the running app.

  This is the "one hidden scenario costs the whole plan" failure that design-1-2 and design-4-1 closed, moved from save time to load time. The two checks also list different structural rules. The load check requires 1 to 3 scenarios, names of at most 40 characters and a valid `openScenarioId`; the save check doesn't list these, so a plan autosave accepts could still be refused on reload. The implementation plan (line 3661) says "draft schema", which shows what was meant.
* **Rationale & Recommendation:**
  - Line 1038: "Each `inputs` is a plan draft in the version 1 shape, checked by the draft schema (shape only; range and readiness rules are each scenario's readiness check)."
  - Line 1040: replace "every scenario passes the plan schema" with "every scenario passes the draft schema (the same shape-only check autosave uses)".
  - Line 1632: change it the same way.
  - Line 1472: `inputs: PlanDraft (version 1 shape, schemaVersion 1; may be incomplete)`.
  - Line 1042: say that the check is the one load and import use (section 1, Checks on a version 2 file), with all the same structural rules, and that the only difference is that load and import repair unequal shared fields instead of failing. Add: "So any file autosave writes loads again."
  - Add a Commit 3 test: a plan with a hidden scenario out of range is autosaved, then loads with no backup and no notice.

### M2. Opening a scenario that client #2 is running: the cases overlap, "only for its tips" names a request that doesn't exist, and part 4 doesn't say where the reply goes - Severity: Major
* **Reviewer Lens:** `egm-structural` (A: M3; B: N5), `egm-style` (A: M2), `egm-design` (A: design-5-2; B: N1).
* **Affected Scope:** line 1066 (`openScenario`), lines 1070, 1075 and 1076.
* **Discrepancy Description:** Line 1077 makes a scenario that client #2 is running stale. So line 1066's "If its result is stale or missing … client #1 runs it" applies at the same time as the next sentence, "If client #2 is running that scenario … its reply is kept … and client #1 then runs that scenario only for its tips." A builder can't tell whether client #1 starts at once (both Workers then compute the same scenario, which design-4-2 was meant to stop) or waits. "Only for its tips" suggests a tips-only request, but section 4 (line 1075) and the protocol define only `tips: false`; a full rerun is the only way to get tips, as line 1066's first case says. Design-4-2 asked for the rule to be stated in part 4, but part 4's routing rule (line 1076) says only when a reply is kept, not where it goes. Line 1070 says `others` never holds the open scenario.
* **Rationale & Recommendation:** Make the three cases in line 1066 exclusive:
  - "If its result is current, it is shown at once … client #1 reruns it for its tips."
  - "If client #2 is running it, the screens show 'Updating…' and client #1 sends nothing until client #2's reply arrives. That reply becomes the open scenario's result (not an entry in `others`), and client #1 then reruns it in full for its tips, as for a current result."
  - "Otherwise (stale or missing), the screens show 'Updating…' and client #1 runs it."
  - Add to line 1076: "A reply from client #2 for the scenario that is now open is stored as the open scenario's result (section 3, `openScenario`)."
  - Add an `othersQueue` or `scenarioStore` test for opening a scenario in the middle of a run.

### M3. Line 1078's promise fails when the user types in a scenario that client #2 is still running - Severity: Major
* **Reviewer Lens:** `egm-structural` (A: M2), `egm-design` (B: N1, part).
* **Affected Scope:** line 1078; G-SC5 (line 123); Commit 3 test at line 3667 (out of scope).
* **Discrepancy Description:** Line 1078 stops client #2 only on a plan load, a delete or a shared edit, and says "typing in the open scenario alone never stops it. So no column waits behind a run whose reply would be thrown away (G-SC5)." Since fix 2, the open scenario can be the one client #2 is running. Typing in it moves its `changedAt`, so line 1076 will drop client #2's reply. But nothing stops that run, so the next scenario's column waits behind a reply that will be thrown away, and the two Workers run side by side, against line 1660's assumption. The specified test ("typing in the open scenario sends nothing to the second client") wouldn't catch this.
* **Rationale & Recommendation:** Add a fourth case to line 1078: "and when the scenario it is running is the open one and is edited". Add that case to the `othersQueue` test. If the author accepts the wasted run instead, weaken the claim to "apart from a scenario opened while client #2 runs it".

### M4. G-SC2 and the Overview say "the household" is shared, but retirement years and life expectancy targets (entered on Household) are per scenario - Severity: Major
* **Reviewer Lens:** `egm-style` (A: M3).
* **Affected Scope:** line 120 (G-SC2: "The household, start year and Settings are always the same in every scenario"), line 27 ("apart from the household details, start year and Settings they share").
* **Discrepancy Description:** Under SC3 (line 506) and section 2 (lines 1049-1052), only each person's fixed details, the number of spouses, `planStartYear` and Settings are shared. Retirement years and life expectancy targets are on the Household tab but differ per scenario, and "retiring at 62 or at 65" is one of the comparisons the feature exists for (line 86). A reader of the goal, the testable contract, would conclude that a retirement-age scenario is impossible. The earlier G-SC2 findings (design-2-1, design-4-9) were about repair versus refusal, not this wording.
* **Rationale & Recommendation:**
  - G-SC2: "Each person's fixed details (name, sex at birth, birth year and month, year of arrival in Canada), whether the plan is for one person or a couple, the start year and Settings are always the same in every scenario (SC3); retirement years, life expectancy targets and every other input can differ."
  - Line 27: reword the same way, or say "the people's fixed details".

### M5. The Glossary's "Lifetime tax" entry doesn't say that tax on pay is left out, though line 1114 says it does - Severity: Major
* **Reviewer Lens:** `egm-style` (B: 1).
* **Affected Scope:** line 2403 (Glossary), against line 1114.
* **Discrepancy Description:** Line 1114 says that while anyone is paid the screens note that tax on pay is not included, and that "the glossary entry says the same". Line 2403 reads only "Income tax, the OAS clawback, the final return's tax and probate over the whole plan, in today's dollars". The Glossary feeds the `glossary.ts` tooltips, so the tooltip would never tell the user what separates this figure from the new "Lifetime tax, pay included" row (line 2402).
* **Rationale & Recommendation:** Line 2403: "… probate over the whole plan, in today's dollars; it doesn't count the income tax on pay (see Lifetime tax, pay included)."

### N1. Line 1042's heading and Export warning no longer fit what it says - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N1), `egm-structural` (A: N1), `egm-design` (A: design-5-4, part).
* **Affected Scope:** line 1042.
* **Discrepancy Description:** "Never save a bad plan" now sits over "Export is never refused: a plan that fails the check is exported as it is". The warning doesn't say whether that file can be imported again. Line 1040 refuses it unless the only failure is unequal shared fields.
* **Rationale & Recommendation:** Retitle it "Autosave never writes a plan that fails the check; never overwrite an unreadable save". Have the warning say: "Import refuses this file until that is fixed (shared fields that differ are repaired instead)."

### N2. Autosave stays blocked for the session when shared fields differ in memory, though the load repair could fix them - Severity: Nit
* **Reviewer Lens:** `egm-design` (A: design-5-4, part).
* **Affected Scope:** lines 1040 and 1042.
* **Discrepancy Description:** If shared fields ever differ in memory (for example, a `syncShared` bug), every later autosave is refused until a reload, and the reload goes back to the last good save.
* **Rationale & Recommendation:** Before refusing an autosave for unequal shared fields, run line 1040's repair from the open scenario and show its notice. Refuse only if the plan still fails after the repair.

### N3. Line 1079 says a running scenario is "never stopped", which contradicts line 1078 - Severity: Nit
* **Reviewer Lens:** `egm-design` (A: design-5-3).
* **Affected Scope:** line 1079 against line 1078. Round 3's style-3-1 fixed G-SC5 and SC9 but not this line.
* **Rationale & Recommendation:** Line 1079: "the gate never stops a scenario already running (only the cases in the bullet above do)".

### N4. "Its save problem notice" is a third name for the failed-save alert - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N2).
* **Affected Scope:** line 1042; compare P4 (line 435) and PH8 (line 450).
* **Rationale & Recommendation:** "…the failure is logged and the app shows the failed-save alert (P4), whose Export link (PH8) still works."

### N5. The `mixFromAccount` rule is stated twice - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N3).
* **Affected Scope:** line 1092 (the parenthesis "whose effect on each account's mix is compared") and line 1094.
* **Rationale & Recommendation:** At line 1092, just list `investing.mixFromAccount`, and keep line 1094's sentence as the one statement of the rule.

### N6. `investing.presetId` doesn't fit `NOT_COMPARED`'s stated reason - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N4).
* **Affected Scope:** line 1092.
* **Discrepancy Description:** The stated reason is "no label on screen or no effect on results", but presets do change results.
* **Rationale & Recommendation:** Add "(the screens set only `own_mix`, AR-S3, and `newScenario` copies it, so scenarios differ on it only in a hand-edited file)".

### N7. Line 807 says "one of two named presets", but there are now three `presetId` values - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N5).
* **Affected Scope:** line 807; compare lines 657 and 806.
* **Rationale & Recommendation:** "two named fill-order presets, `bonds_sheltered_first` and `growth_tax_free_first` (the third `presetId`, `own_mix`, places nothing; see above)…"

### N8. "Scenario ids … can then be reused safely" sits near SC6's "never reused" - Severity: Nit
* **Reviewer Lens:** `egm-style` (A: N6).
* **Affected Scope:** line 1062; compare lines 509 and 1084.
* **Rationale & Recommendation:** "Scenario ids (`s1` to `s3`) may be given again after a delete; SC6's rule covers account, asset and pension ids only."

### N9. P4 isn't marked as replaced for version 2 saves - Severity: Nit
* **Reviewer Lens:** `egm-structural` (A: N2).
* **Affected Scope:** line 435 (P4); line 8 (Reading rule); line 1042.
* **Rationale & Recommendation:** Append to P4: "(for version 2 saves, the skip is replaced by SC7's backup, Saved scenarios part 1)".

### N10. The Overview leaves out "pay included" from the comparison's lifetime tax - Severity: Nit
* **Reviewer Lens:** `egm-structural` (A: N3).
* **Affected Scope:** line 27; compare G-SC3, SC8 and SC14.
* **Rationale & Recommendation:** "lifetime tax with tax on pay included (SC14)".

### N11. "Lifetime tax, pay included" is defined before "Lifetime tax" - Severity: Nit
* **Reviewer Lens:** `egm-structural` (A: N4).
* **Affected Scope:** line 1114.
* **Rationale & Recommendation:** Move the SC14 sentence after the Lifetime tax definition, or give it its own bullet.

### N12. In A22's state (the followed account has no mix of its own), the stored-mix comparison can miss a difference, and line 1289's comment doesn't cover it - Severity: Nit
* **Reviewer Lens:** `egm-design` (B: M2, downgraded because it applies only to older or hand-written files), `egm-style` (B: 8).
* **Affected Scope:** lines 1094 and 1289; A22 (line 341); line 1792.
* **Discrepancy Description:** Under A22, turning on "Use this mix for every account" for an account with no mix of its own clears the other accounts' mixes, so every account uses the plan's mix. Line 1289 says only that "the store copies its mix into each account". In that state no account has a stored mix, so line 1094 compares nothing, unless `investing.mix` is labelled in its own right. Line 1289's "screens only" can also be read as "shown only on screens".
* **Rationale & Recommendation:**
  - Line 1094: "Each account's mix in effect (its own, else the plan's mix) is always compared."
  - Line 1289: `// the account every mix follows (AR2-S1); the engine ignores it: the store copies its mix into each account, or, if it has none, clears theirs so every account uses investing.mix (A22)`.
  - Add an A22 case to `scenarioDifferences.test.ts`.

### N13. The `presetId` contract line has no comment marking `own_mix` as the default and the only value the screens set - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 2).
* **Affected Scope:** line 1284; compare line 657.
* **Rationale & Recommendation:** `presetId: 'own_mix' | 'bonds_sheltered_first' | 'growth_tax_free_first',   // own_mix: the default and the only one the screens set (AR-S3)`.

### N14. `changedAt` is listed under Store additions but not placed in a type - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 3), `egm-structural` (B: N1).
* **Affected Scope:** lines 1472-1476; compare lines 1061-1062.
* **Discrepancy Description:** `ScenarioEntry` has no `changedAt`. A builder could add it there and then persist it, but the file format is `{ id, name, inputs }`.
* **Rationale & Recommendation:** Write it as `revision: number` and `changedAt: Record<scenarioId, number>  // not saved` (or `(ScenarioEntry & { changedAt })[]`, noting that it isn't saved).

### N15. Persistence leaves out the save's full metadata, the SC15 reminder and the save check as a cause of failure - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 4), `egm-design` (B: N2), `egm-structural` (B: N4).
* **Affected Scope:** lines 1632 and 1634; compare line 1470 (`meta: { savedAt, appVersion, disclaimer, lastExportedAt? }`) and SC15 (line 518).
* **Rationale & Recommendation:**
  - Line 1632: "metadata (saved time, app version, the disclaimer, and the last export time for the SC15 Safari reminder)".
  - Line 1634: add "or the plan fails the save check (Saved scenarios part 1)" to the causes.
  - Optionally add a one-line Safari reminder bullet that links to part 1.

### N16. The Stage D `mortgage?` line doesn't say which type it extends - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 5).
* **Affected Scope:** line 1599.
* **Rationale & Recommendation:** `OwnedAssetInput.mortgage { ...fields above, renewals?: { year, rate }[] }   // held at the plan start (D6)`.

### N17. The Withdrawals breakdown cites row fields that no contract defines - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 6).
* **Affected Scope:** line 1881 (`propertyLoanInterestNom`, `propertyLoanRepaidNom`); compare lines 1625 and the `YearRow` fields.
* **Rationale & Recommendation:** Add them to the Stage D block (`StrategyResult.rows[] { ...fields above, propertyLoanNom, propertyLoanInterestNom, propertyLoanRepaidNom }`), or rename them at line 1881 to fields that already exist.

### N18. Alternative SC-B doesn't say clearly what was deferred - Severity: Nit
* **Reviewer Lens:** `egm-style` (B: 7).
* **Affected Scope:** line 2254.
* **Rationale & Recommendation:** "Rejected by author in favour of an explicit copy action (Alternative SC-C), which SC4 then deferred."

### N19. The reply contracts have no `scenarioId`, and the request has no `tips` - Severity: Nit
* **Reviewer Lens:** `egm-structural` (B: N2).
* **Affected Scope:** lines 1376, 1407 and 1412 (`Result`, `Tips`, `EngineError`); the SC block (lines 1461-1477); compare lines 1075 and 1076.
* **Rationale & Recommendation:** Add to the SC block: `RunRequest { ...as built, scenarioId, tips?: boolean = true }; Result, Tips, EngineError and the stress-test reply gain scenarioId`.

### N20. `StressTestOutcome` is never defined under that name - Severity: Nit
* **Reviewer Lens:** `egm-structural` (B: N3).
* **Affected Scope:** lines 1063 and 1476; the definition is at line 1003, as `ScenarioOutcome`.
* **Rationale & Recommendation:** At line 1476, write `StressTestOutcome[]  // ScenarioOutcome (What if) after the SC5 rename`.

## Outside the reviewed range (not counted; for whoever reviews the Implementation Plan)

* **Line 3661 and line 3670 contradict line 1040 and G-SC2 (line 120).** `planFileSchema` requires "`sharedOf` equal across scenarios" with a refusal message, and line 3670 tests that mismatched files are refused. The design (settled in round 2, design-2-1) repairs them, and line 3666 tests the repair. If `importPlan` uses `planFileSchema` (line 3660), the repair can never run. Split the check: the save check requires equality; load and import refuse only a difference in the number of spouses, then repair. Raised by all three design and structural instances and by style A.
* **Line 3653's `SHARED_PATHS` leaves out the number of spouses**, which line 1049 includes (`egm-structural` A).
