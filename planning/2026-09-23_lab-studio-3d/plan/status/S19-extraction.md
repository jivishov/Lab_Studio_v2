# S19-extraction Extraction and recovery
State: done
Owner: work (Opus 5.5), started 2026-11-26 11:23
Updated: 2026-11-26
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 66edcf6
Last commit: 08c48ad  [S19] Record the extraction pack's decisions taken under Emil's 2026-11-24 instruction
Next step: none; the pack is done. What is left (one wash instead of repeated ones, no pH end point or cooling, the sucrose not recovered, the drain drawing no stream, the heavy bench, a look in the browser) is in the evidence note's known limits.
In flight: nothing
Waiting on: nothing; no question from this pack is open.

## Done so far

- f5184c7 The separatory funnel in its support stand (Blender, validated with --pack 8), and the "stopcock" pour style that carries the receiver under the stem while the layer drains.
- 44f22f5 Two generic parts, liquid-extraction (10 steps) and solvent-recovery (16 steps); the runtime's opt-in layerSoluteIds and residueFromSolutes, declared to the conservation check; the dissolving part's solvent word; pinned tests updated.
- ba87f42 Separating the Components of Quick Ache Relief in 3D (evidence/S19_quick_ache_relief.experiment.json, 10 parts, 122 steps, 2 known warnings) with its test; evidence note C3D_S19_EXTRACTION_EVIDENCE.md; COVERAGE.md regenerated.
- C41 to C45 written in DECISIONS_FOR_EMIL.md, each decided under Emil's 2026-11-24 instruction, not asked.
- 08c48ad Four rows in the repository's DECISIONS.md (C41, C42, C43 and C44, C45).

## Questions for Emil

None. Emil's 2026-11-24 instruction overrides the brief's stops, so every such choice is recorded as C41 to C45 for review instead.

## Log

- 2026-11-26 Status file created for this pack.
- 2026-11-26 11:23 (work, Opus 5.5) Claimed in seat A, clean at 66edcf6, on the instruction of the session that started packs 7 to 9 and S20.
- 2026-11-26 (work, Opus 5.5) Done: four commits (f5184c7, 44f22f5, ba87f42, 08c48ad). Checks run: tsc, practice3d:check, c3d:check (the four shipped experiments unchanged), c3d:check --parts (the same 14 known failures), registries:check, c3d:costs, the Blender validator, and six narrow Vitest files (quickAcheRelief, acceptance, catalogue, experimentEdits, lab3d, goldenLabs), all passing. Not run under the repository's validation policy: the full suite, Playwright and a browser look.
