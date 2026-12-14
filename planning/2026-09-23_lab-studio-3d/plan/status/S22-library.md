# S22-library Library page by topic
State: ready to merge
Owner: cloud session (branch claude/c3d-s22-library), started 2026-12-14 12:15 UTC
Updated: 2026-12-14 13:00 UTC
Seat: cloud  branch claude/c3d-s22-library
Base commit: ce1c5eb
Last commit: see git log, "[S22-library] Minutes, level and search in the top bar's switcher"
Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on jivishov/Lab_Studio_v2#1). Later, if wanted: fields for topic, minutes and level in the Studio's "About this experiment".
In flight: nothing
Waiting on: nothing

## Done so far

- The experiment document has three optional fields, `topic` (a fixed list of ten), `minutes` (whole, 1 to 480) and `level` (Introductory, Standard, Advanced). The shape check refuses other values. The build copies them into `public/labs-3d/index.json`, never into a compiled lab. A share keeps them, and its fingerprint leaves them out.
- All 22 shipped documents gained the three lines after `audience` and nothing else (checked byte for byte by script). Values and how they were chosen: `../../evidence/C3D_S22_LIBRARY_EVIDENCE.md`.
- The 3D home page (`#/3d`) now lists the experiments by topic, with minutes and level on each card, a search box and a topic filter (`player/ExperimentLibrary.tsx`, `library.ts`, `styles/library.css`). The top bar's switcher groups its experiments by topic too, shows each one's minutes and level, and has a search box.
- Checks: type-check clean; `practice3d:check` exit 0; `c3d:check` exit 0 (22 complete); `golden/labs.json` unchanged after `UPDATE_GOLDEN=1`; `library.test.tsx` (new, 11 tests) and acceptance, catalogue, connections, experimentDocument, goldenLabs, home, lab3d, milestoneB, shelfRoutes and share all pass (milestoneB's list of known differences in the sulfate document now names the three fields). One browser look at 1536 × 864 (both themes) and 1024 × 768: fits, no console errors; one clipped-description fault found and fixed.

## Questions for Emil

None. The topics, minutes and levels are the session's judgement under "Implement the plan with your best judgement."; each is three lines in a document if Emil wants another.

## Log

- 2026-12-14 12:15 UTC: started on branch claude/c3d-s22-library from claude/charming-goldberg-z0j7tc (ce1c5eb). No S22 brief in `stages/`, so this file was written by hand.
- 2026-12-14 12:30 UTC: fields and documents committed and pushed; no fingerprint changed.
- 2026-12-14 12:40 UTC: home-page library committed and pushed; browser look done.
- 2026-12-14 12:45 UTC: evidence note written; ready to merge.
- 2026-12-14 13:00 UTC: on the parent session's pointer that the switcher is the list students use, added minutes, level and a search box to it; second browser look done.
