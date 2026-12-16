# S21-colour Ship the five saved colour and absorbance experiments
State: done
Owner: first cloud session (branch claude/charming-goldberg-z0j7tc), started 2026-12-14 09:15 UTC
Updated: 2026-12-14 13:15 UTC
Seat: cloud  branch claude/charming-goldberg-z0j7tc
Base commit: 778f883
Last commit: see git log, "[S21-colour] Ship the five saved colour and absorbance experiments"
Next step: none; Emil reviews jivishov/Lab_Studio_v2#1.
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
- 2026-12-14 13:15 UTC: browser look done (crystal-violet-fading, 1536 by 864, no page errors); see `../../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`. Its two layout fixes (the empty setup page, the squeezed step card) are in the same commit. Package done.
