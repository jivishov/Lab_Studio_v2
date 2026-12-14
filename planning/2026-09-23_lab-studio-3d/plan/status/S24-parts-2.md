# S24-parts-2 Parts library for the second design batch's gaps
State: in progress
Owner: cloud session (branch claude/c3d-s24-parts-2), started 2026-12-14 18:00 UTC
Updated: 2026-12-14 18:20 UTC
Seat: cloud  branch claude/c3d-s24-parts-2
Base commit: 6cf436a
Last commit: see git log, "[S24-parts-2] G6: Heat a Solid to Constant Mass"
Next step: G9, the calorimetry part names its liquid.
In flight: nothing
Waiting on: nothing

## Done so far

- G6: Heat a Solid to Constant Mass (`heat-to-constant-mass-3d`), from the same code as the carbonate heating part,
  whose file is unchanged. The hydrate and sodium hydrogen carbonate drafts use it, with Calculate from Earlier
  Results marking their answers; both compose and the automatic player finishes them.

## Questions for Emil

(see the pull request)

## Log

- 2026-12-14 18:00 UTC: started from the package prompt (G6, G9, G8 in that order), on `claude/c3d-s24-parts-1` with
  `claude/c3d-s24-designs-2` and `claude/charming-goldberg-z0j7tc` merged in (one conflict, `plan/designs/README.md`,
  kept both sides).
- 2026-12-14 18:20 UTC: G6 committed and pushed.
