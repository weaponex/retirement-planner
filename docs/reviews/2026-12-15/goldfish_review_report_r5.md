# Goldfish review report: Stage 7, round 5 (last round before the cap)

Source: [critic_report_r5.md](critic_report_r5.md). Target: `docs/designs/retirement-planner.md`, lines 1 to 2441.

Summary: 5 Majors, all PROPOSE FIX (checked against the design). 20 Nits: DECLINE (settled). Two out-of-range contradictions in the implementation plan: PROPOSE FIX. Not clean; the loop cap (5 rounds) is reached, so after these fixes the review moves to Stage 8.

### [1] M1 - Load checks more than save does
*   ***Verified:*** line 1038 and 1040 check each scenario against "the plan schema" (with range rules); line 1042's save check is shape only. Autosave could write a file the next start-up refuses.
*   ***Proposed Edit:*** Name one structural check, the draft schema (version 1 shape, no range or readiness rules), and use it for load, import, autosave and Export alike (lines 1038, 1040, 1042, 1472, 1632). `inputs` is typed `PlanDraft`. Add a test: a plan with one scenario out of range saves, reloads and opens, with that scenario showing its readiness problems.

### [2] M2 - Opening a scenario client #2 is running: overlapping cases
*   ***Verified:*** line 1066 gives the stale case and the client #2 case without saying which wins; "runs it only for its tips" is not a request the protocol has (line 1075 only has `tips: false`); line 1076 doesn't route the reply to the open result.
*   ***Proposed Edit:*** Three exclusive cases on open: current result (shown, client #1 reruns for tips); client #2 running it (the screens show "Updating…", client #1 waits for that reply, shows it as the open result, then sends a normal full request for tips); otherwise stale or missing (client #1 runs it). Line 1076 adds: a client #2 reply for the open scenario becomes the open result.

### [3] M3 - Typing in a just-opened scenario that client #2 still runs
*   ***Verified:*** line 1078 never stops client #2 for typing, but that reply is useless once the opened scenario is edited, so other columns wait behind it.
*   ***Proposed Edit:*** Add to the stop list: an edit to the open scenario while client #2 is running that scenario. Add the case to the `othersQueue` test.

### [4] M4 - "The household" is shared, but retirement years and life expectancy are not
*   ***Verified:*** line 27 and G-SC2 (line 120) say the household details are shared; SC3 shares only names, sex, birth dates, arrival year, the number of spouses, start year and Settings.
*   ***Proposed Edit:*** Line 27 and G-SC2 list the shared fields as SC3 does, and say retirement years and life expectancy targets differ per scenario.

### [5] M5 - Glossary "Lifetime tax" omits the pay-tax note
*   ***Verified:*** line 1114 says the glossary entry says tax on pay isn't included; line 2403 doesn't.
*   ***Proposed Edit:*** Add ", not counting tax on pay (see Lifetime tax, pay included)" to the entry.

### Outside the range (implementation plan)
*   Lines 3661 and 3670 still refuse files whose shared fields differ: change to "repaired on load, with a notice" (design-2-1). Spouse-count mismatches stay refused.
*   Line 3653's `SHARED_PATHS` gains the number of spouses, as line 1049 has.
