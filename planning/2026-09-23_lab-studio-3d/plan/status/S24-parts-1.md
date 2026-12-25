# S24-parts-1 Parts library for the first design batch's gaps
State: ready to merge
Owner: cloud session (branch claude/c3d-s24-parts-1), started 2026-12-14 12:30 UTC
Updated: 2026-12-14 14:40 UTC
Seat: cloud  branch claude/c3d-s24-parts-1
Base commit: 5d939ac
Last commit: see git log, "[S24-parts-1] Status and evidence"
Next step: Emil reviews the pull request and answers the two questions in `plan/designs/gap-mix-solutions-calorimeter.md`. A build package (S24-acids-bases and the rest) ships the experiments from the updated drafts.
In flight: nothing
Waiting on: Emil, for G4 (a runtime addition)

## Done so far

- G1: Calculate from Earlier Results (`result-calculation`, preset `result-calculation-3d`). Up to three earlier
  measurements and three earlier calculations, in any unit; the experiment's formula reads the ones it needs and the
  rest go. 3D code only: a part's need may leave its unit open and be optional (`partSheet.ts`, `specialise.ts`,
  `compose.ts`, `connections.ts`, two Studio files).
- G3: Standardize a Titrant against a Weighed Solid (`weighed-standard-titration-3d`). It weighs its own standard and
  dissolves it in the titration flask, so a rejected trial starts again with a fresh portion; the trial hands on the
  mass and both burette readings.
- G2: Collect a Gas and Read its Volume (`gas-volume-3d`), from the same code as Collect a Gas in a Syringe.
- G4: not built; it needs a runtime addition. Design note `plan/designs/gap-mix-solutions-calorimeter.md`.
- Drafts updated, each with an "Update (S24-parts-1)" paragraph in its note: vinegar, limiting reactant, KHP and
  molar volume compose and the automatic player finishes them; enthalpy composes but stops at its mixing step (G4).
- Checks (B1): type-check clean; `practice3d:build` then `practice3d:check` exit 0; `c3d:check` exit 0, all 22
  shipped experiments with the same verdicts as the base; golden fingerprints unchanged; `registries:check` and
  `capabilities:check` current; 9 test files, 148 tests pass. No file in `src/runtime`, `src/domain`, `src/equipment`,
  the 2D folders or `public/labs-3d` changed.
- Evidence note: `../evidence/C3D_S24_PARTS_1_EVIDENCE.md`.

## Questions for Emil

1. G4: add `thermalResponseMode: "reaction"` to the runtime's liquid pour (`gap-mix-solutions-calorimeter.md`,
   question 1)? Recommended: yes.
2. G4: one helper for the curve-writing lines both branches use, or write them twice (question 2)? Recommended: one
   helper.
3. Two tolerances in the drafts are proposals with no source: the vinegar's 0.01 g per 100 mL and the limiting
   reactant's 0.5 percentage points. Recommended: accept them; each is a little wider than the reading precision
   allows.

## Log

- 2026-12-14 12:30 UTC: started, from the package prompt (G1, G3, G2, G4 in that order).
- 2026-12-14 13:20 UTC: G1 committed and pushed.
- 2026-12-14 13:45 UTC: G3 committed and pushed. Built as a part that weighs its own standard, not one that receives a
  dissolved one, so a rejected trial can restart (see the KHP note).
- 2026-12-14 14:05 UTC: G2 committed and pushed.
- 2026-12-14 14:20 UTC: G4 found to need a runtime addition; design note written. G1 added to the enthalpy and
  limiting-reactant drafts.
- 2026-12-14 14:40 UTC: all checks run; status and evidence written; pull request opened.
