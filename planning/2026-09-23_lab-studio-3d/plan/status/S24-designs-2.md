# S24-designs-2 Designs for the second batch of new experiments
State: waiting for Emil
Owner: cloud session (Opus 5.5), started 2026-12-14
Updated: 2026-12-14
Seat: cloud  branch claude/c3d-s24-designs-2
Base commit: f5f1298 (claude/c3d-s24-designs-1 with claude/charming-goldberg-z0j7tc merged)
Last commit: see the pull request
Next step: none until Emil answers the pull request (approve the batch, or name the designs to change)
In flight: nothing
Waiting on: Emil's answer to the batch (pull request)

## Done so far

- No S24 brief exists in `stages/` yet, so this file was written by hand, in the form of `S24-designs-1.md`.
- Six design notes and six drafts in `plan/designs/` (candidates 2, 3, 12, 15, 18 and 21 of `GROWTH_PLAN.md`
  section 8), and a "Batch 2" section in `designs/README.md`. All six drafts compose with 0 problems
  (`compose-check.mjs` on each, and on the whole folder with batch 1's). Hess's law and the separation compose only
  their first parts; the hydrate, baking soda and magnesium oxide drafts compose but read wrong (the heating part's
  words and calculation, and for magnesium a runtime refusal the check cannot see). Each note says why.
- Verdicts: cobalt chloride can be built now; baking soda and the hydrate need G6 (parts library); Hess's law needs
  G4 and G9 (parts library); magnesium oxide and the separation move to wave 5 (G7, G10).
- New gap names G6 to G11, continuing from batch 1's G1 to G5.
- Every draft fills in `topic`, `minutes` and `level`.
- Checks: compose-check.mjs only. No .ts touched, so no type-check. No tests run.

## Questions for Emil

Listed in each design note under "Decisions for Emil", and in the pull request. The batch question: approve as
written, or name the designs to change?

## Log

- 2026-12-14: started from `claude/c3d-s24-designs-1` (PR #3) on a branch of its own, `claude/c3d-s24-designs-2`,
  with `claude/charming-goldberg-z0j7tc` (PR #1) merged in, as the parent session asked.
- 2026-12-14: four designs committed (hydrate, magnesium oxide, Hess's law, baking soda), each composing with 0
  problems.
- 2026-12-14: cobalt chloride and the separation written; README section and this file. All six compose with 0
  problems. Pull request opened into `claude/lab-studio-3d`.
