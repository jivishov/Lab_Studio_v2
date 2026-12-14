# S19-qualitative Qualitative tests
State: done
Owner: work (Opus 5.5), started 2026-11-25 12:45
Updated: 2026-11-25 23:36
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 55e03ab
Last commit: 66edcf6  [S19] Record the qualitative pack's decisions taken under Emil's 2026-11-24 instruction
Next step: none; the pack is done. What is left (the waste beakers losing each later sample's solid, the cobalt portions carrying the whole solid, the heavy rainbow bench, the two copper systems, the "pour with a mass" step kind, a look in the browser) is in the evidence note's known limits.
In flight: nothing
Waiting on: nothing; no question from this pack is open.

## Done so far

- 70c1ecd Twelve models built and validated with the Blender tools: naoh-bottle, reagent-bottle-1l and dropper-bottle (the shared bottle builder, which now takes another material, no thread and no print), conductivity-tester, magnet, melting-point-apparatus, thermometer, reagent-tray, luer-lock-syringe, locking-nail, sample-rack (sharing the four-place rack's builder, which rebuilds byte for byte) and ph-paper; registry entries and model costs. The display policy "teacher-prepared-reading" shows the reading the teacher set on the read step once the step before it is done; the automatic player picks the option an instrument shows (answers.ts).
- 970daea Eleven generic parts: water-test, solvent-test, dry-test, property-test (sharing qualitativeSteps.mjs) and equilibrium-mixture, solid-equilibrium-mixture, equilibrium-addition, equilibrium-trial, heat-trial, syringe-pressure, colour-display (sharing equilibriumSteps.mjs). Older jobs leave out the new bottles where they are too small (tooSmall in common.mjs); nine older jobs gain a choice; label exclusions share printedLabel with the catalogue unchanged. Four pinned test lists updated.
- 9ade810 Bonding in Unknown Solids in 3D (evidence/S19_bonding_unknown_solids.experiment.json, 24 parts, 117 steps, 14 known warnings) and the Equilibrium Rainbow (evidence/S19_equilibrium_rainbow.experiment.json, 15 parts, 86 steps, 4 known warnings), each with its test; evidence note C3D_S19_QUALITATIVE_EVIDENCE.md; coverage script notes; COVERAGE.md regenerated (25 of 42 techniques are parts, 7 experiments unlocked).
- C38 to C40 written in DECISIONS_FOR_EMIL.md, each decided under Emil's 2026-11-24 instruction, not asked.
- 66edcf6 Four rows in the repository's DECISIONS.md (the models, C38, C39, C40).

## Questions for Emil

None. Emil's 2026-11-24 instruction ("Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without asking.") overrides the brief's stops, so every such choice is recorded as C38 to C40 for review instead.

## Log

- 2026-11-25 Status file created for this pack.
- 2026-11-25 12:45 (work, Opus 5.5) Claimed in seat A, clean at 55e03ab, on the instruction of the session that started the pack (Emil said "Start pack 6" on 2026-11-25). Read the brief, the vacuum pack's status and evidence, this pack in COVERAGE.md and the three source techniques.
- 2026-11-25 23:36 (work, Opus 5.5) Done: four commits (70c1ecd, 970daea, 9ade810, 66edcf6). Checks run: tsc, practice3d:check, c3d:check, c3d:check --parts (the same 14 known failures), registries:check, c3d:costs, the Blender validator, and 17 narrow Vitest files, all passing. Not run under the repository's policy: the full suite, Playwright, any browser look.
