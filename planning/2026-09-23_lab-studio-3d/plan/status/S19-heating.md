# S19-heating Heating and mass change
State: done
Owner: work (Opus 5.5), started 2026-11-22 09:14
Updated: 2026-11-22 09:41
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: e3b6722
Last commit: 7ccefb8  [S19] Heating pack evidence: the replicate experiment, its check and the note
Next step: none: the heating pack is done
In flight: nothing
Waiting on: nothing

## Done so far

- Steps 1 and 2: the part module scripts/practice3d/parts/thermalDecomposition.mjs, its sheet and the composable preset thermal-decomposition-mass-loss-3d (c436637). The default is the shipped practice file, byte for byte.
- Step 3: no models; every job's kind has one.
- Step 4: no additions to shared code or data.
- Step 5: `npm run c3d:check -- --parts`: the heating part is ok alone and as two copies, for its default and every other kind (7 subjects), with its two known material warnings. The command exits 1 for the drying and 10 mL cylinder failures already on record.
- Step 6: the replicate experiment (evidence/S19_heating_replicates.experiment.json) checks ok in 74 steps, with the part's own warnings only. It composes the part with itself and the approval and calculation lab steps: no existing part follows or precedes it chemically. Committed in 7ccefb8.
- Step 7: the browser look was intentionally not run, under the repository's AGENTS.md validation policy.
- Step 8: evidence/C3D_S19_HEATING_EVIDENCE.md (7ccefb8). reference/COVERAGE.md regenerated; coverage.mts first needed the heating pack removed and a fix so an experiment unlocked already (Green Chemistry) is credited to no pack (ecdba88). The ranked order is the recorded one, less heating.
- Follow-ups for Emil, not asked and not blocking, in the evidence note: end the part with the crucible off the balance and name the weighing balance through its job (both change the shipped practice), and teach the material ledger that a heating with a residue declares a change.

## Questions for Emil

None yet.

## Log

- 2026-11-22 Status file created for this pack.
- 2026-11-22 09:17 (work, Opus 5.5) Claimed in seat A, clean at e3b6722. Read START_HERE, WORKING_RULES, the S19 brief and status, the heating pack in COVERAGE.md and C18. The pack is one technique, thermal-decomposition-mass-loss, whose 3D practice already plays.
- 2026-11-22 09:36 (work, Opus 5.5) Committed c436637: the generic part, its preset and the two updated tests. tsc, practice3d:check and registries:check exit 0. The replicate experiment checks ok once each replicate weighs on its own balance: replicate 1 leaves its crucible on balance A's pan.
- 2026-11-22 09:40 (work, Opus 5.5) Committed ecdba88: coverage.mts drops the finished heating pack and credits an experiment unlocked already to no pack; COVERAGE.md regenerated.
- 2026-11-22 09:41 (work, Opus 5.5) Committed 7ccefb8: the evidence note, the replicate experiment and its check script. Pack done.
