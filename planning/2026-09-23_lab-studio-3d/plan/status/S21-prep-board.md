# S21-prep-board Plan briefs and recipes
State: done
Owner: cloud session (Opus 5.5), started 2026-12-14 11:40
Updated: 2026-12-14 12:45
Seat: cloud  branch claude/c3d-s21-prep-board, made from claude/charming-goldberg-z0j7tc (the growth plan, pull request #1)
Base commit: 18378a7
Last commit: see the branch; the pull request into claude/lab-studio-3d carries all of it
Next step: none; Emil reviews and merges the pull request
In flight: nothing
Waiting on: nothing

## Done so far

- Briefs for the five growth stages, from GROWTH_PLAN.md sections 3 to 9 and 11: `stages/S21-ship-saved-experiments.md`, `S22-library.md`, `S23-2d-gaps.md`, `S24-new-experiments.md`, `S25-new-abilities.md`. Each follows the form of `S19-part-packs.md`, a stage that repeats per package.
- `PLAN.md`: the five stages in section 3's list, in "What each stage needs", in "One session at a time" (S14 to S20 are now named one by one, because the board checks that a stage never comes before one it needs), a paragraph on cloud sessions under "Two sessions at a time", and lines under "Where sessions stop for Emil".
- Stage-level status files `status/S21.md` to `status/S25.md`, made by `tools/new-status.mjs` because the board reports a brief without one as a problem. Each tracks only its stage as a whole; no package status file was made. S21 and S24 are marked in progress, since packages of both were already under way in other sessions.
- `node tools/board.mjs` reports no problems with the plan folder.
- S21-prep-recipe: `reference/RECIPES.md`, one page on adding an experiment, a part, an atom or role, a material or reaction rule, and a 3D model, each taken from S12, S15, S16, S17 and S19's briefs, status files and evidence notes, with every command checked against `package.json` and the script headers. It names `tools/compose-check.mjs` for draft experiments. Nothing was run to write it.

## Questions for Emil

None.

## Log

- 2026-12-14 Status file created for this pack.
- 2026-12-14 12:25 (cloud, Opus 5.5) Briefs, PLAN.md and the stage-level status files written; board clean. Found that GROWTH_PLAN.md section 8 names the sulfate design as C4 in DECISIONS_FOR_EMIL.md; it is C3 (C4 is the waste beaker). The S24 brief cites C3 and says so; GROWTH_PLAN.md is not mine to edit.
- 2026-12-14 12:45 (cloud, Opus 5.5) RECIPES.md written. Checks: board.mjs only, no problems. No tests or product checks run (none are needed for plan files). Pull request opened into claude/lab-studio-3d.
