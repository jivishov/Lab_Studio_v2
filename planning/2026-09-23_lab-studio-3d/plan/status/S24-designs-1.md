# S24-designs-1 Designs for the first batch of new experiments
State: waiting for Emil
Owner: cloud session (Opus 5.5), started 2026-12-14 11:40
Updated: 2026-12-14 13:30
Seat: cloud  branch claude/c3d-s24-designs-1
Base commit: 18378a7
Last commit: 9f3a64c  [S24-designs-1] Six design notes, the index, and the status file
Next step: none until Emil answers the pull request (approve the batch, or name the designs to change)
In flight: nothing
Waiting on: Emil's answer to the batch (pull request)

## Done so far

- No S24 brief exists in `stages/` yet, so this file was written by hand, not with `new-status.mjs`.
- Six design notes and six drafts in `plan/designs/`, with `designs/README.md` as the index. All six drafts compose
  with 0 problems (`compose-check.mjs` on the folder). KHP and density compose only their first parts; the
  neutralization draft composes but its mixing step is wrong. Each note says why.
- Verdicts: limiting reactant and vinegar can be built now; molar volume, KHP and neutralization need parts-library
  work (G1 to G4); density moves to wave 5.
- Checks: compose-check.mjs only. No .ts touched, so no type-check. No tests run.

## Questions for Emil

Listed in each design note under "Decisions for Emil", and in the pull request. The batch question: approve as
written, or name the designs to change?

## Log

- 2026-12-14 11:40: started from `claude/charming-goldberg-z0j7tc` (18378a7, the growth plan, PR #1). The parent
  session asked for a branch of its own, `claude/c3d-s24-designs-1`, made from that commit.
- 2026-12-14 12:40: vinegar draft composes with 0 problems.
- 2026-12-14 13:30: all six notes and drafts written; every draft composes with 0 problems. Pull request opened.
