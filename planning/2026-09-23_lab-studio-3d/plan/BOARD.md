# Board

Generated 2026-12-14 23:11 by tools/board.mjs. Do not edit; edit the status files and run the script again.

## In hand

- **S21 Prepare parallel work, then ship the 18 saved experiments**: in progress. Owner: its packages, one cloud session each; see status/S21-*.md. Updated: 2026-12-14 12:21.
  - Seat: cloud, one branch and pull request per package
  - Last commit: none
  - Next step: This file tracks only the stage as a whole. Take a package by name (the brief's two tables); a package with a status file or an open pull request is taken. Set this file to done when the last S21 package is merged
  - No status update for 10.8 hours. If no file in its seat has changed for 2 hours either, it may be taken over (WORKING_RULES.md, "Taking over").
- **S22-examples Examples in the Open dialog, and teacher notes**: ready to merge. Owner: cloud session (branch claude/c3d-s22-examples), started 2026-12-14 14:00 UTC. Updated: 2026-12-14 19:00 UTC.
  - Seat: cloud  branch claude/c3d-s22-examples
  - Last commit: see git log, "[S22-examples] Teacher notes above the parts; evidence and browser look"
  - Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on jivishov/Lab_Studio_v2#1 and #4). Later, if wanted: a record of what the four experiments without one leave out; expected results and safety text on the teacher page (the S22 brief's wording).
  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, "The two seats").
- **S22-library Library page by topic**: ready to merge. Owner: cloud session (branch claude/c3d-s22-library), started 2026-12-14 12:15 UTC. Updated: 2026-12-14 13:00 UTC.
  - Seat: cloud  branch claude/c3d-s22-library
  - Last commit: see git log, "[S22-library] Minutes, level and search in the top bar's switcher"
  - Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on jivishov/Lab_Studio_v2#1). Later, if wanted: fields for topic, minutes and level in the Studio's "About this experiment".
  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, "The two seats").
- **S23-models-1 Models for the catalogue items without one**: ready to merge. Owner: cloud session (branch claude/c3d-s23-models-1), started 2026-12-14 12:40 UTC. Updated: 2026-12-14 18:55 UTC.
  - Seat: cloud  branch claude/c3d-s23-models-1
  - Last commit: see git log, "[S23-models-1] Land the six held models; the part sheets leave out the offers that are wrong"
  - Next step: Emil reviews pull request #9
  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, "The two seats").
- **S24-designs-1 Designs for the first batch of new experiments**: waiting for emil. Owner: cloud session (Opus 5.5), started 2026-12-14 11:40. Updated: 2026-12-14 13:30.
  - Seat: cloud  branch claude/c3d-s24-designs-1
  - Last commit: 9f3a64c  [S24-designs-1] Six design notes, the index, and the status file
  - Next step: none until Emil answers the pull request (approve the batch, or name the designs to change)
  - Waiting on: Emil's answer to the batch (pull request)
- **S24-designs-2 Designs for the second batch of new experiments**: waiting for emil. Owner: cloud session (Opus 5.5), started 2026-12-14. Updated: 2026-12-14.
  - Seat: cloud  branch claude/c3d-s24-designs-2
  - Last commit: see the pull request
  - Next step: none until Emil answers the pull request (approve the batch, or name the designs to change)
  - Waiting on: Emil's answer to the batch (pull request)
- **S24-parts-1 Parts library for the first design batch's gaps**: ready to merge. Owner: cloud session (branch claude/c3d-s24-parts-1), started 2026-12-14 12:30 UTC. Updated: 2026-12-14 14:40 UTC.
  - Seat: cloud  branch claude/c3d-s24-parts-1
  - Last commit: see git log, "[S24-parts-1] Status and evidence"
  - Next step: Emil reviews the pull request and answers the two questions in `plan/designs/gap-mix-solutions-calorimeter.md`. A build package (S24-acids-bases and the rest) ships the experiments from the updated drafts.
  - Waiting on: Emil, for G4 (a runtime addition)
  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, "The two seats").
- **S24-parts-2 Parts library for the second design batch's gaps**: ready to merge. Owner: cloud session (branch claude/c3d-s24-parts-2), started 2026-12-14 18:00 UTC. Updated: 2026-12-14 19:15 UTC.
  - Seat: cloud  branch claude/c3d-s24-parts-2
  - Last commit: see git log, "[S24-parts-2] Status and evidence"
  - Next step: Emil reviews the pull request and answers the questions below and in `plan/designs/gap-blue-solid-look.md` and `plan/designs/gap-heated-residue-contents.md`. A build package ships the hydrate, sodium hydrogen carbonate and (later) Hess's law experiments from the updated drafts, and adds the cold trial to Le Chatelier.
  - Waiting on: Emil, for G11 (shared visual-state data) and the heated residue's contents (a runtime addition)
  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, "The two seats").
- **S24 New experiments from parts that exist**: in progress. Owner: its packages, one cloud session each; see status/S24-*.md. Updated: 2026-12-14 12:21.
  - Seat: cloud, one branch and pull request per package
  - Last commit: none
  - Next step: This file tracks only the stage as a whole and the batches of designs Emil approved. Take a package by name; a package with a status file or an open pull request is taken
  - No status update for 10.8 hours. If no file in its seat has changed for 2 hours either, it may be taken over (WORKING_RULES.md, "Taking over").

## Take this next

**S22 The product around a larger library** (stages/S22-library.md).

A stage is already in progress. A second session must use the other seat and choose a stage that can run beside it (PLAN.md, "Two sessions at a time"; each brief has a "Runs beside" line).

## Free to take now, in the plan's order

- **S22 The product around a larger library** (stages/S22-library.md)
- **S23 Close the last gaps with the 2D labs** (stages/S23-2d-gaps.md)
- **S25 New abilities** (stages/S25-new-abilities.md)

## Free once Emil has answered

None.

## Waiting for other stages

None.

## Done

- S00 Open the work (last commit 9db3c61  [S00] Evidence note for opening the composable 3D work)
- S01 One build function (last commit 9398b28  [S01] Evidence note for the one build function)
- S02 Automatic player (last commit 988c4f5  [S02] Fidelity review: the player sends only what the step card sends)
- S03 Acceptance checks (last commit 02d271d  [S03] Give each copy of a part its own measurementPrefix in 3D builds)
- S04 Generic parts: design and the first two (last commit 78aa6dd [S04] Fidelity review: read setting ids with hyphens, tidy the notes)
- S05 Generic parts: the rest of the chain, presets and the catalogue (last commit cdf2e97)
- S06 Formula calculations (last commit 10126e0)
- S07 Experiment document (last commit 807444a [S07] Fidelity review: report a refused part beside every other problem)
- S08 Result connections (last commit ce967ea)
- S09 Editor: experiment mode (last commit 596d2a8)
- S10 Editor: equipment choices and result connections (last commit 3f4372e (steps 7 and 8))
- S11 Milestone A: rebuild hard water in the Studio (last commit a8ee9a4)
- S12 Milestone B: an experiment nobody wrote code for (last commit e226ad5)
- S13 Share with students, and their results (last commit 3c67905 [S13] Record Emil's "Yes, all three" to the S13 questions)
- S14 What each 3D model can do (last commit 6e18658)
- S15 Glassware families (last commit 9f7e077  [S15] Record the capability manifest rebuild)
- S16 Registries split into family files (last commit c78affe  [S16] Record Emil's yes to regenerating docs/atomic-steps.md)
- S17 Chemistry rules, first step (last commit 82449b7 [S17] Evidence note for the chemistry rules)
- S18 A budget for how heavy a bench may be (last commit d619b01 [S18] No student laptop: close with the lines provisional and unmeasured)
- S19-absorbance Colour and absorbance (last commit fe1b0c4  [S19] Absorbance pack: evidence note and coverage for Blue #1 (C22))
- S19-brass Dissolving a metal for colorimetry (last commit 19aebb0  [S19] Record the brass pack's decisions taken under Emil's 2026-11-24 instruction)
- S19-extraction Extraction and recovery (last commit 08c48ad  [S19] Record the extraction pack's decisions taken under Emil's 2026-11-24 instruction)
- S19-heating Heating and mass change (last commit 7ccefb8  [S19] Heating pack evidence: the replicate experiment, its check and the note)
- S19-qualitative Qualitative tests (last commit 66edcf6  [S19] Record the qualitative pack's decisions taken under Emil's 2026-11-24 instruction)
- S19-temperature Temperature and time (last commit 55871fe  [S19] Record the temperature and time pack's decisions, C51 to C58)
- S19-titration Titration (last commit 86836fe  [S19] Record Emil's C28 answer: keep the per-millilitre review, change nothing more)
- S19-vacuum Vacuum filtration and drying (last commit 55e03ab  [S19] Record the vacuum pack's decisions taken under Emil's 2026-11-24 instruction)
- S19-weighing Weighing and making solutions (last commit f56e9a5  [S19] C20 built: Dilute takes the stopper out of a stock handed on stoppered)
- S19 More parts, one pack at a time (last commit e3b6722)
- S20-agreement Agreement test leftovers (last commit f8bb27c)
- S20 Tidy-up: one table for what each action does, and the last duplicated test code (last commit 4bdad9c  [S20] Record C61: one attachment per item; the first-oven bug stays)
- S21-colour Ship the five saved colour and absorbance experiments (last commit see git log, "[S21-colour] Ship the five saved colour and absorbance experiments")
- S21-inquiry Ship the four saved inquiry experiments (last commit see git log, "[S21-inquiry] Ship the four saved inquiry experiments")
- S21-other Ship the last five saved experiments (last commit see git log, "[S21-other] Ship the last five saved experiments")
- S21-prep-blender The 3D model pipeline in the cloud (last commit see the pull request (this file's commit))
- S21-prep-board Plan briefs and recipes (last commit see the branch; the pull request into claude/lab-studio-3d carries all of it)
- S21-titration Ship the four saved titration experiments (last commit see git log, "[S21-titration] Ship the four saved titration experiments")

## Emil's answers

- A1: decided 2026-11-09, "3D is the main goal, and 2D never should be considered."
- A2: taken as decided by the 2026-11-09 request. Emil read this file on 2026-11-09 and answered block B with "yes to all." without objecting to this item. He was not asked about it separately, so if he says otherwise later, his later words win.
- B1: 2026-11-09, "yes to all." (He was asked whether he accepts the recommended answers in block B, after reading this file. So: yes.)
- B2: 2026-11-09, "yes to all." (So: yes, sessions stop only in the places listed above.)
- B3: 2026-11-09, "yes to all." (He accepted the recommendation as written. So: yes to items 1, 2 and 3. Items 4, 5 and 6 are NOT approved in advance; ask him each time, with the reason.)
- B4: 2026-11-09, "yes to all." (So: yes to the new 3D content listed above. New glassware sizes, new materials and any change to a shipped file are still asked about one by one.)
- B5: 2026-11-09, "yes to all." (So: the recommended one, sulfate in a water sample, weighed as barium sulfate.)
- B6: 2026-11-09, "yes to all." (So: the recommended form, both a file and a link that carries the experiment inside it. Hosting is not decided.)
- B7: 2026-11-09, "yes to all." (So: yes, at most two sessions at once.)
- B8: 2026-11-09, "yes to all." (So: the rule stays. Commit locally; push only when he asks.) Changed 2026-12-13, when the work moved to cloud sessions: "PR per session" (each cloud session pushes its own branch and opens a pull request into `claude/lab-studio-3d`; Emil merges). The rule above still holds on the laptop.

## Problems with the plan folder itself

- status/S24-build-1.md has an unknown State: "done, waiting for emil's review".
- status/S24-build-2.md has an unknown State: "done, waiting for emil's review".
- status/S24-build-3.md has an unknown State: "done, waiting for emil's review".
