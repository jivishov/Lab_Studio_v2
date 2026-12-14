# S24-build-1 Build the limiting reactant and acetic acid in vinegar
State: done, waiting for Emil's review
Owner: cloud session (branch claude/c3d-s24-build-1), started 2026-12-14 12:50 UTC
Updated: 2026-12-14 13:30 UTC
Seat: cloud  branch claude/c3d-s24-build-1
Base commit: 3d31a71 (claude/c3d-s22-library), with claude/c3d-s24-designs-1 and claude/charming-goldberg-z0j7tc merged in
Last commit: see git log, "[S24-build-1] Record the package"
Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on #1, #4 and #3).
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Limiting Reactant: Calcium Chloride and Sodium Carbonate (`limiting-reactant-calcium-carbonate`) and Acetic Acid in Vinegar (`acetic-acid-in-vinegar`), from the drafts in `plan/designs/`, by the wave 1 recipe. Each gained a topic, minutes and level (Stoichiometry and gravimetry, 60, Standard; Acids and bases, 70, Standard).
- Each also gained one model answer (`modelAnswers`) for its free-text step. The drafts had none, so the automatic player stopped there at first. The answers are the design notes' expected answers in words.
- The limiting reactant's setup help for the carbonate mass showed a repository path to the teacher. It now says "The figure from the practice preparation of the hard water lab." The shipped hard water experiments carry the old line and are unchanged.
- The automatic player (`npm run c3d:check`, exit 0): all 24 shipped experiments complete. The limiting reactant completes in 96 steps with one warning, the shared runtime's known transfer gap (M14) at "Fill a dropping pipette", the same warning hard water's practice half shows at the same step. The vinegar completes in 824 steps with 18 warnings, all branches the player did not take (a restarted trial, a refilled tip). The other 22 keep their verdicts.
- Fingerprints: two entries added to `golden/labs.json`, none changed.
- No new material and no reaction rule. Nothing in `src/studio3d/chemistry/` changed.
- Checks (B1): the type-check; `practice3d:check` exit 0; `c3d:check` exit 0; the eleven named test files (161 tests) pass; one browser look per experiment at 1536 by 864, with no console errors and no sideways scrolling.

## Values with no checkable source in the repository

- Acetic acid's molar mass, 60.05 g/mol, in the vinegar's "Compare with the label" step and its model answer. Hydrogen is not in `atomicMasses.json`, and no 2D lab or table gives acetic acid's molar mass. It is unchecked.
- The vinegar's 0.8326 mol/L follows from 5.00 g per 100 mL (Emil's word, from the label) and that 60.05 g/mol, so it carries the same mark.
- The FDA 4 g per 100 mL floor in the design note is not shown to students and was not checked.

## Questions for Emil

None new. The design notes' own questions (safety text, the undiluted 5 mL portion) were taken as recommended in the planning session's DECISIONS row of 2026-12-14.

## Log

- 2026-12-14 12:50 UTC: started; merged the design notes and the newest planning records.
- 2026-12-14 13:10 UTC: both experiments shipped and checked; pushed.
- 2026-12-14 13:25 UTC: browser look done; setup help reworded; records written.
