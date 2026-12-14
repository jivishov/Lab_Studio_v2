# S21-colour Ship the five saved colour and absorbance experiments
State: in progress
Owner: first cloud session (branch claude/charming-goldberg-z0j7tc), started 2026-12-14 09:15 UTC
Updated: 2026-12-14 09:25 UTC
Seat: cloud  branch claude/charming-goldberg-z0j7tc
Base commit: 778f883
Last commit: see git log, "[S21-colour] Ship the five saved colour and absorbance experiments"
Next step: one browser look at 1536 by 864, once S21-prep-look has found how to look in the cloud; then the evidence note.
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Blue #1 Calibration (`blue1-calibration`), Crystal Violet Calibration (`crystal-violet-calibration`), Four Crystal Violet Standards (`crystal-violet-standards`), Crystal Violet Fading (`crystal-violet-fading`) and Copper in Brass by Colorimetry (`brass-colorimetry-3d`), copied unchanged from `../evidence/S19_*.experiment.json`.
- The automatic player (`npm run c3d:check`): all 13 shipped experiments complete. The five new ones complete in 107, 66, 36, 108 and 120 steps, with no findings at all.
- Fingerprints: five entries added to `golden/labs.json`, none changed.
- Checks: the type-check; `npm run practice3d:check` exit 0; the test files `acceptance`, `catalogue`, `connections`, `experimentDocument`, `goldenLabs`, `home`, `lab3d`, `milestoneB`, `shelfRoutes` and `share` all pass (138 tests).
- What each leaves out compared with the 2D lab is in `COVERAGE.md` ("Colour and absorbance") and `../evidence/C3D_S19_ABSORBANCE_EVIDENCE.md` and `C3D_S19_BRASS_EVIDENCE.md`: the crystal violet waste treatment (C21), Blue #1's two end standards and the sports drink, the class calibration's pooling, and brass's wavelength scan and visual comparison.

## Questions for Emil

None.

## Log

- 2026-12-14 09:15 UTC: started, under Emil's "Implement the plan with your best judgement." and "Go on".
- 2026-12-14 09:25 UTC: five experiments shipped and checked; browser look not yet done.
