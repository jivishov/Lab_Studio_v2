# S22-examples Examples in the Open dialog, and teacher notes
State: ready to merge
Owner: cloud session (branch claude/c3d-s22-examples), started 2026-12-14 14:00 UTC
Updated: 2026-12-14 19:00 UTC
Seat: cloud  branch claude/c3d-s22-examples
Base commit: bdec07d
Last commit: see git log, "[S22-examples] Teacher notes above the parts; evidence and browser look"
Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on jivishov/Lab_Studio_v2#1 and #4). Later, if wanted: a record of what the four experiments without one leave out; expected results and safety text on the teacher page (the S22 brief's wording).
In flight: nothing
Waiting on: nothing

## Done so far

- The Studio's Open… dialog groups the shipped experiments by topic in the home page library's order (`libraryGroups`), shows each one's parts, minutes and level, and has a search box (`hasEveryWord`) that also looks in the parts' titles (`studio/experiment/exampleGroups.ts`). Opening an example still loads the shipped document into the browser's draft; the shipped file is only read.
- Every shipped experiment has "For the teacher" on its intro page (`player/TeacherNotes.tsx`): what students do, time and level, what the 3D version leaves out compared with the wet lab, and the names of the classroom values. The text is data in `src/studio3d/teacherNotes.json` (22 entries); time, level and values are read from the experiment. Four experiments have no record of what they leave out, and the page says so.
- Why the intro page: it is where the teacher already reads the parts and goes on to set the classroom values; the library's cards are links students browse. The section starts closed.
- Checks: type-check clean; `practice3d:check` exit 0; new `experimentExamples.test.tsx` (6) and `teacherNotes.test.tsx` (9) pass; library, home, lab3d, experimentDocument and share pass (73). One browser look at 1536 × 864 in HUD and Light: fits, no page errors; it moved the notes above the parts. Evidence: `../../evidence/C3D_S22_EXAMPLES_EVIDENCE.md`.

## Questions for Emil

None. The S22 brief (on #2) asks the teacher page for expected results and safety text, generated from the document; this package followed its own instructions instead (what students do, time and level, what is left out, classroom values, as data). The evidence note says so.

## Log

- 2026-12-14 14:00 UTC: started on branch claude/c3d-s22-examples from claude/c3d-s22-library (#4) with claude/charming-goldberg-z0j7tc (#1) merged in. Covers S22-examples and S22-teacher-notes. The S22 brief is on claude/c3d-s21-prep-board (#2), not merged here, so `new-status.mjs` found no brief and this file was written by hand.
- 2026-12-14 18:47 UTC: dialog and teacher notes committed and pushed.
- 2026-12-14 19:00 UTC: browser look in both themes; notes moved above the parts; evidence written; ready to merge.
