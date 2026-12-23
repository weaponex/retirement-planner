# Rules for AI coding agents

The design is [docs/designs/retirement-planner.md](docs/designs/retirement-planner.md). Read the
section for the file you are changing before you change it. Where this file and the design
disagree, stop and ask the author.

## Values

- Never supply a rule value (tax rate, threshold, benefit amount, table) from memory. Every
  rule value comes from `config/`. Every engine setting comes from `src/engine/constants.ts`.
- Never invent a config key. The key list is in the design's Config contract,
  `src/engine/config/keys.ts` and `config/SOURCES.md`; all three must match.

## Protected files

- Never modify a config entry whose `validation.status` is `validated`.
- Never modify an existing file under `tests/fixtures/`. Create a fixture file only where the
  current stage's plan calls for one. One exception, in Stage A only: `tests/fixtures/reference-plan/`
  is replaced by the separate session's rebuild (design decision A7), and the author reviews the
  diff before the `stage-assets` tag.
- Stage EV exception (author, 2026-12-22): until the `stage-ev` tag,
  `tests/fixtures/reference-plan-events/` may be rebuilt only by a separate session working from
  the design, and each rebuild needs the author's approval. The author reviews
  `git diff tests/fixtures` before each commit. After the tag it is protected like the other
  reference plans.
- Stage PU exception (author, 2026-12-23): until the `stage-pu` tag,
  `tests/fixtures/reference-plan-assets/` may be rebuilt only by a separate session working from
  the design, and each rebuild needs the author's approval. After the tag it is protected like the
  other reference plans.
- The author reviews `git diff tests/fixtures config` before each stage is tagged.

## Code

- Rewrite whole functions rather than patching them.
- The engine works in future dollars only. Conversion from and to today's dollars happens only
  in `normalizeInputs` and `toDisplay`.
- No screen or store code in `src/engine`.
- Only `src/engine/assets/` changes asset state, and asset kinds are defined only in
  `src/engine/assets/kinds.ts`.
- All user-facing text is conditional ("on these numbers…"), in the plain, spoken tone of UX22. Never "you should".
- Each entry in `src/ui/content/howItWorks.ts` lists the design decisions it describes. A change
  to one of them updates its entry in the same commit, and the author approves the new wording
  (HW9).
- A new input field is classed as shared by every scenario or per scenario (SC3) and, if shared,
  added to `SHARED_PATHS`.

## Personal data

- Never put real household data in the repository. `private/` is ignored by git; keep it that
  way.

## Before finishing

Run `npm run typecheck && npm run lint && npm test`.

## Stages

Follow the stage order and gates in the design's Detailed Implementation Plan, and tag each
green stage (`stage-0` … `stage-8`, `stage-assets` for the Assets stage, between stages 5
and 6, `stage-s` for one-person plans, after stage 6, `stage-d` for borrowing against
property, after `stage-s`, `stage-c` for long-term care, after `stage-d`, `stage-r` for the
range of outcomes, after `stage-c`, `stage-sc` for saved scenarios, after `stage-r`, `stage-ux` for the simpler screens, after
`stage-sc`, `stage-ev` for future plans, after `stage-ux`, `stage-pu` for purchases that
can't be paid, after `stage-ev`, `stage-hw` for the "How this works" page, after
`stage-pu`, and `stage-hc` for changes to the home, after `stage-hw`).

## Git

- Trunk-based: commit directly to `main`. No feature or stage branches, and no pull requests
  unless the author asks for one. Stages are marked by tags only.
- Every green push to `main` deploys to GitHub Pages.
