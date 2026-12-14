# S19-brass Dissolving a metal for colorimetry
State: done
Owner: work (Opus 5.5), started 2026-11-26
Updated: 2026-11-26
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 08c48ad
Last commit: 19aebb0  [S19] Record the brass pack's decisions taken under Emil's 2026-11-24 instruction
Next step: none; the pack is done. What is left (cylinders instead of pipettes, no wavelength scan or by-eye colour method, no 50 mL dilution or watch glass, the student doing the teacher's hood step, no brown gas drawn, the brass atom in the generic transfer part, a look in the browser) is in the evidence note's known limits.
In flight: nothing
Waiting on: nothing; no question from this pack is open.

## Done so far

- 352ae9d Pack 7 follow-up: the shelf routes test now expects Quick Ache Relief's shelf to be dealt longest first (C26).
- fee0f91 Four generic parts: dissolving-in-acid (9 steps), quantitative-transfer (12), measured-portion (4), measured-dilution-molar (9). Dissolve a Solid, Make a Solution and the micromolar dilution became shared builders; their published files are byte for byte as before. Pinned tests updated.
- 2ea74ad Copper in Brass by Colorimetry in 3D (evidence/S19_brass_colorimetry.experiment.json, 16 parts, 34 bench items, 129 steps, no finding) with its test; evidence note C3D_S19_BRASS_EVIDENCE.md; COVERAGE.md regenerated without the metal-colorimetry pack.
- C46 to C50 written in DECISIONS_FOR_EMIL.md, each decided under Emil's 2026-11-24 instruction, not asked.
- 19aebb0 Five rows in the repository's DECISIONS.md (C46 to C50).

## Questions for Emil

None. Emil's 2026-11-24 instruction overrides the brief's stops, so every such choice is recorded as C46 to C50 for review instead.

## Log

- 2026-11-26 Status file created for this pack.
- 2026-11-26 (work, Opus 5.5) Claimed in seat A at 08c48ad, on the instruction of the session that started packs 7 to 9 and S20.
- 2026-11-26 (work, Opus 5.5) Done: four commits (352ae9d, fee0f91, 2ea74ad, 19aebb0). Checks run: tsc -b, practice3d:check, c3d:check (the four shipped experiments unchanged), c3d:check --parts (the same 14 known failures), and eleven narrow Vitest files (brassColorimetry, acceptance, catalogue, experimentEdits, lab3d, shelfRoutes, connections, measuredDilution, makingSolutionScene, hardWaterAnalysis, quickAcheRelief), 124 tests, all passing. Not run under the repository's validation policy: the full suite, Playwright and a browser look.
