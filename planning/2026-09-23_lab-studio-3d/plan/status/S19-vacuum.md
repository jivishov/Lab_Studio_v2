# S19-vacuum Vacuum filtration and drying
State: done
Owner: work (Opus 5.5), started 2026-11-24 19:52
Updated: 2026-11-24 21:05
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 86836fe
Last commit: 55e03ab  [S19] Record the vacuum pack's decisions taken under Emil's 2026-11-24 instruction
Next step: none; the pack is done. What is left (Tablet Separation in 3D, the second oven C1, the carbonate's dissolved salt in the precipitation step, a look in the browser) is in the evidence note's known limits.
In flight: nothing
Waiting on: nothing; no question from this pack is open.

## Done so far

- 22f62f6 The Büchner funnel, the 250 mL side-arm filter flask and the benchtop vacuum pump, built and validated with the Blender tools (169, 103 and 34 KB), with registry entries and model costs. The filter flask comes from the Erlenmeyer builder with a heavier wall; the Erlenmeyers rebuild unchanged. A funnel holding a flask at one of its seats is drawn upright instead of rim-down (SceneItem.inUse in runtimeToScene.ts and BenchEngine.ts). The Studio lists a technique whose start items the shelf and side station cannot hold as not yet in 3D (techniqueCatalog.ts); only Tablet Separation is affected.
- 21b3fa7 Filter by Suction (vacuum-filtration-3d, 14 steps) and Dry to Constant Mass (constant-mass-drying-3d, 36 steps), generic and composable. filtration.mjs and drying.mjs share step builders across both funnels; the gravity parts' files are byte-identical. The filter flask is kept out of the heating part's solid containers. Five pinned test lists updated. c3d:check --parts: 14 known failures, the 3 new ones Dry to Constant Mass's second copy at the closed oven door (C1).
- 8a65891 What Makes Hard Water Hard? in 3D (evidence/S19_hard_water_analysis.experiment.json): practice, plan and approval, samples C and D (80 and 140 mg/L as CaCO3), the lab's report questions; 240 steps, 4 known warnings; hardWaterAnalysis.test.ts. The automatic player lifts off whatever fills a seat before placing into it (autoPlay.ts). Evidence note C3D_S19_VACUUM_EVIDENCE.md; coverage script's pack note; reference/COVERAGE.md regenerated (22 of 42 techniques are parts).
- C29 to C37 written in DECISIONS_FOR_EMIL.md, each decided under Emil's 2026-11-24 instruction, not asked.
- 55e03ab Five rows in the repository's DECISIONS.md (C29, C30, C33, C34, C36), the choices the earlier packs would have asked about, as the starting session's relay of that instruction asked.

## Questions for Emil

None. The stage brief said to stop for new models, glassware, shipped files and shared code; Emil's 2026-11-24 instruction ("Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without asking.") overrides it, so every such choice is recorded as C29 to C37 for review instead.

## Log

- 2026-11-24 Status file created for this pack.
- 2026-11-24 19:52 (work, Opus 5.5) Claimed in seat A, clean at 86836fe, on the instruction of the session that started the pack (Emil said "Start pack 5" on 2026-11-24). Read START_HERE, WORKING_RULES, the S19 brief and status, the heating and titration packs' status files, this pack in COVERAGE.md, block B and C18 to C28.
- 2026-11-24 21:05 (work, Opus 5.5) Done: three commits (22f62f6, 21b3fa7, 8a65891). Checks run: tsc, practice3d:check, c3d:check, c3d:check --parts (14 known failures), c3d:costs, and 17 narrow Vitest files, all passing. Not run under the repository's policy: the full suite, Playwright, any browser look.
