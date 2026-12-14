# S21-other Ship the last five saved experiments
State: done
Owner: first cloud session (branch claude/charming-goldberg-z0j7tc), started 2026-12-14 09:40 UTC
Updated: 2026-12-14 13:15 UTC
Seat: cloud  branch claude/charming-goldberg-z0j7tc
Base commit: 9d03fbd
Last commit: see git log, "[S21-other] Ship the last five saved experiments"
Next step: none; Emil reviews jivishov/Lab_Studio_v2#1.
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Heat a Carbonate Mixture in Replicate (`heat-carbonate-replicates`), Weigh and Dissolve Sodium Carbonate (`weigh-dissolve-sodium-carbonate`), Make and Dilute a Sodium Carbonate Solution (`weigh-make-dilute-sodium-carbonate`), How Long Will That Marble Statue Last? (`marble-statue-3d`) and Designing an Effective Hand Warmer (`hand-warmer-3d`), copied unchanged from `../evidence/S19_*.experiment.json`.
- The automatic player (`npm run c3d:check`): all 22 shipped experiments complete. The five new ones complete in 74, 15, 33, 54 and 128 steps, with no findings at all.
- Fingerprints: five entries added to `golden/labs.json`, none changed.
- Checks: the type-check; `npm run practice3d:check` exit 0; the test files `acceptance`, `catalogue`, `connections`, `experimentDocument`, `goldenLabs`, `home`, `lab3d`, `milestoneB`, `shelfRoutes` and `share` all pass (147 tests).
- What marble statue and hand warmer leave out compared with their 2D labs is in `COVERAGE.md` (C55, C57) and `../evidence/C3D_S19_TEMPERATURE_EVIDENCE.md`. The other three are new short exercises with no 2D lab.

## Questions for Emil

None.

## Log

- 2026-12-14 09:40 UTC: started.
- 2026-12-14 09:50 UTC: five experiments shipped and checked; browser look not yet done. Wave 1 is now shipped in full, apart from its four browser looks.
- 2026-12-14 13:15 UTC: browser look done (hand-warmer-3d, 1536 by 864, no page errors); see `../../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`. Its two layout fixes (the empty setup page, the squeezed step card) are in the same commit. Package done.
