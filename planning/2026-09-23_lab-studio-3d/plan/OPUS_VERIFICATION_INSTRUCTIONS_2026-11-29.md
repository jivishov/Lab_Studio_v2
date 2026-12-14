# Instructions for an Opus session: verify the 3D work of 2026-11-27 to 2026-11-29

Written 2026-11-29 by a Fable session, at Emil's request: "Write the clear instructions for the Opus model to
perform the intended tests and save them in the local folder." Emil hands you this file; that is his request for the
runs named here, and for no others.

**Corrected 2026-12-14** by the first cloud session (`NEXT_SESSION.md`, "Work a session may take without Emil",
item 2, which is item 7 of the "For Emil" list in `../evidence/C3D_VERIFICATION_2026-11-30.md`). This file was run
once, on 2026-11-30, and that run found two mistakes in it. Both are corrected below:

- The route `#/3d/technique/<id>` does not open the four parts of Part B. It answers "Bundled technique not found
  in public index", because `load3DTechnique` (`src/studio3d/practice.ts`) knows only the practice list and the 2D
  catalogue, and these four are library parts. Section 6 now opens each part the way that run did: in Studio 3D,
  from a saved S19 experiment, with "Preview from here".
- `src/studio3d` holds 88 test files, not 89 (counted on 2026-11-30 and again on 2026-12-14).

Emil's later decisions also changed what three of Part B's checks should find, so looks 1 and 2 now say what to
expect today. The burette drains through its stopcock in its clamp (`ffbd437`). The pH curve part reads the burette,
and picks the equivalence volume, to 0.01 mL (`ec2031e`). The Notebook keeps a burette reading's two decimal places
(F2, `d083de6`). Item 9 of `NEXT_SESSION.md`, which look 2 called an open decision, was decided on 2026-12-13.

The rest of this file still describes the laptop: its paths, `fnm`, Direct3D 11, and committing without pushing. In a
cloud session, section 0 of `WORKING_RULES.md` and `START_HERE.md` say what to use instead. A new run still needs
Emil to hand this file over again.

## 1. What you are asked to do

Two checks, in this order. You report what you find. You fix nothing in the product.

| Part | Check | Why |
|---|---|---|
| A | Run the 3D tests once, on Node 24 | After the fixes of 2026-11-28 only 16 of the 88 3D test files were re-run |
| B | Look at five changed things in a browser | None of the changes of 2026-11-27 and 2026-11-28 has been seen on screen |

Done means: both parts are run or their blocker is named, one evidence note is committed locally, the raw output is
saved in this plan folder, and your closing message tells Emil the result of each part in plain words.

## 2. Where things are

- The repository (the "worktree"): `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`, branch
  `claude/lab-studio-3d`. Work only here. Never use `C:\Users\EmilJivishov\Projects\Lab_studio` itself or any other
  checkout.
- This plan folder: `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan`. It is in no git repository.
  Never copy it into the repository.
- Read before you start, in this order:
  1. The repository's `AGENTS.md` (its validation policy has the highest priority).
  2. `WORKING_RULES.md` in this folder, sections 2 and 4.
  3. `NEXT_SESSION.md` in this folder, "Where things stand" and items 9 to 19.
  4. In the repository, `planning/2026-09-23_lab-studio-3d/evidence/C3D_TEST_TRIAGE_2026-11-28.md`, the sections
     "Summary" and "The runs".

## 3. What you may and may not do

You may:

- run the Vitest command in Part A once, plus one re-run of a single file that failed to start;
- start the dev server on port 5182 and drive one Chromium page at 1536 by 864;
- write one Playwright script, screenshots and one evidence note in the repository's evidence folder, and commit
  those locally.

You may not:

- change any file under `src/`, `public/`, `scripts/`, `server/` or `tools/`, or any test or golden file. If a test
  is stale or the product is wrong, say so with the file and line and propose the fix. Emil decides.
- run the whole suite, any test file outside `src/studio3d`, watch mode, `UPDATE_GOLDEN`, `npm run c3d:check`,
  `npm run smoke:e2e`, a second browser, another screen size, or anything on a phone layout;
- measure performance or frame times, use the webcam or hand control, or publish anything (gates G2, G3 and G4);
- play a whole experiment from start to finish. Play only as far as each look in Part B needs;
- look at, triage or fix 2D (`src/player`, `src/studio`, `public/techniques`, `public/labs`). Emil's ruling of
  2026-11-28: "Do not deal with 2d at all. The 3d is the main focus.";
- push, merge, open a pull request, switch branch, stash, or reset.

## 4. Before you start

1. Run `git -C <worktree> status --short` and `git -C <worktree> log --oneline -5`. Write both in your notes.
2. Another session may be working in this checkout. On 2026-11-29 at 21:00 it had two uncommitted files:
   `src/studio3d/__tests__/effectAgreement.test.ts` and `src/studio3d/__tests__/golden/effectAgreement.json`.
   - Never edit, stage, restore or commit a file you did not create.
   - If those two files are still modified, the result of `effectAgreement.test.ts` in Part A belongs to that
     session's unfinished work. Report it separately and do not count it as a regression.
   - If you find other uncommitted changes that nothing explains, stop and ask Emil.
3. Check Node 24 is there: `fnm list` must show `v24.18.0`. The default `node` is 23.3.0 and cannot start Vitest
   (`jsdom` 31 needs zstd). If 24.18.0 is missing, stop and ask Emil; do not install anything.
4. In the Bash tool do not `cd`; it moves the session's working folder. Use absolute paths and `git -C`.
5. Make the output folder: `<plan>\reference\verification-<today>` with today's date as `YYYY-MM-DD`. Below it is
   called `<out>`.

## 5. Part A: the 3D tests, once

Run from the worktree, in the background if your tool allows it (it should take one to three minutes):

```
fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts --maxWorkers=3 --reporter=default --reporter=json --outputFile.json="<out>/vitest-3d-results.json" src/studio3d > "<out>/vitest-3d-console.txt" 2>&1
```

Then:

1. Write down the HEAD commit, the start time, the duration, and the four counts: test files failed and passed,
   tests failed and passed. `src/studio3d` held 88 test files on 2026-11-30 and on 2026-12-14; if a different
   number ran, say so.
2. A file can fail to start when the machine is busy. Re-run that one file alone, once, before you believe it.
3. For each failing test, read the test and the code it tests, and put it in one of these kinds:
   - **stale test**: the product changed on purpose and the test still expects the old value. Name the commit.
   - **real fault**: the product does something it should not. Say what, with file and line.
   - **environment**: the test cannot run here for a reason outside the code.
   - **another session's work**: see step 2 of section 4.
4. Compare with the last known state. On 2026-11-28 the 16 changed files passed (runs 1 to 3 in the triage note),
   and before the fixes 24 3D tests failed in 12 groups. A failure in one of those 12 groups is a regression of a
   fix; say so first.
5. Fix nothing. Do not run anything again to "confirm" beyond step 2.

If all tests pass, say that in one line and go on.

## 6. Part B: five looks in a browser

### Set-up

1. The dev server port is the lock between sessions. If something already answers on `http://127.0.0.1:5182`,
   another session is looking: wait ten minutes and try once more, then ask Emil.
2. The 3D flag must be on. `.env.development.local` in the worktree must hold the line `VITE_STUDIO_3D_V1=true`.
   Check for that line only; do not print or copy the file.
3. Start the server from the worktree, in the background:
   `npx vite --host 127.0.0.1 --port 5182 --strictPort`.
   In the Claude desktop app, use the launch configuration named `studio-3d-seat-a` instead (it is in the
   worktree's `.claude/launch.json` and runs the same command).
4. Drive the page with a Playwright script, not with the app's browser pane: the pane's screenshots time out and
   its animation frames never fire, so it cannot show the 3D bench. Model your script on two that worked here:
   `planning/2026-09-23_lab-studio-3d/evidence/S12_student_playthrough.mjs` and `S15_bench_look.mjs`. From them:
   - `const require = createRequire("<worktree>/package.json"); const { chromium } = require("playwright");`
   - `chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] })`. The software renderer took about
     40 seconds a step.
   - one page, `viewport: { width: 1536, height: 864 }`;
   - collect `pageerror` events and console messages of type `error`, and report every one;
   - play in guided mode with the step card's controls (`.s3d-step`: Source, Target, Confirm, Record and the
     step's own buttons) and the "Bench list" (`.s3d-benchlist`: take an item off the shelf, Examine). Use the
     mouse on the 3D view only for look 5.
5. Save the script as `planning/2026-09-23_lab-studio-3d/evidence/C3D_SPOT_CHECK_<today>.mjs`. Save screenshots as
   JPEG, quality 82, in `planning/2026-09-23_lab-studio-3d/evidence/renders/` with names that start
   `SPOT_<today>_`. Twelve at most.
6. Stop the server when you have finished, so the port is free.

### The looks

The four parts are library parts, played inside an experiment, so no route opens one on its own:
`#/3d/technique/<id>` opens only a practice technique or a 2D catalogue technique (corrected 2026-12-14; see the top
of this file). Open each part as a teacher previews it, the way the run of 2026-11-30 did (`openPart` in
`planning/2026-09-23_lab-studio-3d/evidence/C3D_SPOT_CHECK_2026-11-30.mjs`, around line 185):

1. Go to `http://127.0.0.1:5182/#/3d/studio`. Press "New" and choose "Experiment". If the Studio asks, confirm with
   "Start a new experiment".
2. In the inspector's "Checks" tab, open the "Save and open" section and press "Open…". In the dialog that opens,
   press "Open a file…" and choose the look's experiment file (table below) from
   `planning/2026-09-23_lab-studio-3d/evidence/`. If the Studio asks, confirm with "Open <file name>". Press "Close"
   if a dialog is still open.
3. Wait until the Studio's verdict says "Students can complete this".
4. In the "Selected" tab, choose the look's part by its title in the outline and press "Preview from here". The
   automatic player plays the earlier parts first.
5. Press "Open full player", then "Guided" in the preview's toolbar.

| Look | Part | Experiment file | Part title |
|---|---|---|---|
| 1 | `burette-preparation-3d` | `S19_acid_base_titration.experiment.json` | Prepare the burette |
| 2 | `ph-curve-titration-3d` | `S19_fruit_juice_titration.experiment.json` | Beverage A trial 1 |
| 3 | `weighing-3d` | `S19_weigh_dissolve.experiment.json` | Weigh the sodium carbonate |
| 4 | `temperature-change-3d` | `S19_hand_warmer.experiment.json` | Dissolve the magnesium sulfate, trial 1 |

The preview hides the player's top bar, and its Notebook button with it (S12 friction 6). To open the Notebook,
give the 3D view keyboard focus from the keyboard side (focus its canvas, without clicking on it), then press N.

For each look write: what you did, what you saw, and one of **as expected**, **not as expected** or **could not
check** (with the reason).

1. **Prepare a Burette** (`burette-preparation-3d`). Changed by the fidelity review's M11.
   - Expected steps, in order: "Seat the filling funnel in the burette", "Condition the burette with titrant",
     "Remove the filling funnel", "Transfer rinsate to the instructor-designated waste".
   - Check: each step can be done from the step card; the funnel is drawn in the burette's top after it is seated
     and is gone after it is removed; the conditioning portion leaves through the tip into the waste beaker, not
     back out of the top.
   - Since `ffbd437` (Emil, 2026-12-13: "Fix the burette pour style next") the burette stays in its clamp while it
     drains: the waste beaker is brought under its tip, and anything standing there is set aside and put back
     afterwards. The run of 2026-11-30, before that change, saw the burette carried out of its clamp.
2. **Titrate an Acid and Record its pH Curve** (`ph-curve-titration-3d`). M11's pipette pump, and the 0.01 mL
   deliveries decided on 2026-11-28. Play one trial as far as "Calculate acid concentration from the recorded
   curve".
   - The pipette starts on the bench with its pump seated on it. The Bench list shows the pump as seated.
   - "Measure the acid aliquot" says the student draws "with its pump" and says "Never pipette by mouth."
   - At "Deliver one student-selected titrant increment" the volume field moves in 0.01 mL steps.
   - A student can reach the faint pink: near the endpoint, add in 0.01 mL steps and record whether any addition
     is refused, and at what total volume the faint pink is accepted. Before the fix, 0.05 mL steps jumped over
     it. This is the main question of this look.
   - Write down exactly what the page shows for the initial and the final burette reading (for example "0.20 mL"
     and "10.12 mL") in the step, in Examine and in the Notebook. Expected today: the two record steps say "to
     0.01 mL" (`ec2031e`), and the Notebook's Measurements show both readings with two decimal places, as its
     entries do (F2, `d083de6`). The run of 2026-11-30, before F2, saw 0.2 mL and 10.1 mL there.
   - At "Select an equivalence volume from the recorded curve", write down the step of the field and whether the
     student can enter the volume the Notebook shows. Since `ec2031e` (Emil, 2026-12-13: "0.01 mL in that part")
     its authored step is 0.01 mL, so 9.92 mL is a pick on its grid. The field is a free decimal text box, and
     nothing draws or checks its step (`src/runtime/actionInputs.ts`), as the run of 2026-11-30 found.
3. **Weigh a Solid** (`weighing-3d`). The review's H5 and M11.
   - The analytical balance reads to 0.0001 g in Examine.
   - The Notebook shows the recorded mass with the same four decimal places, not rounded to three.
4. **Measure a Temperature Change on Dissolving** (`temperature-change-3d`). Found by the review's auto-play fix:
   three of its steps could never be done from the step card.
   - The step card's button reads "Switch the stirrer on", and later "Switch the stirrer off", and each press
     completes its step.
   - "Find the highest or lowest temperature" can be done from the step card.
5. **Carrying and Examine** (commit `44d20fb`), in any of the parts above, with the mouse:
   - Take a screenshot, press on a shelf item, drag it over the bench, and take a second screenshot before
     letting go. The bench must not have slid or turned: things that stand still are in the same place in both.
   - Let go over the bench. The item is set down, and nothing is committed before the button is released.
   - Open Examine on an item. Measure the card and its "Eye level" button with `boundingBox()`: the button's right
     edge and the generator path's text must be inside the card's right edge.

If a look cannot be finished after three attempts at the script, stop that look, say what blocked it, and go on to
the next. Do not widen a look into a full playthrough to get round a blocker.

## 7. What to write, and where

1. **Raw output**, in `<out>`: the JSON report, the console file, and your script's log.
2. **One evidence note** in the repository:
   `planning/2026-09-23_lab-studio-3d/evidence/C3D_VERIFICATION_<today>.md`. Unix line endings. Keep it short:
   - the request, quoting Emil's words from the top of this file, and the date;
   - HEAD and the working tree's state when you started;
   - Part A: the command, the counts, and a table of failures (file, test, kind, cause, proposed fix);
   - Part B: one row per look (what was done, what was seen, the verdict), the screenshots' names, and every
     page or console error;
   - "Not run": everything in section 3's second list, in one line, as intentionally not run;
   - "For Emil": each thing that needs his decision, most important first, with your recommendation.
3. **`NEXT_SESSION.md`** in this folder: under items 10 and 11 add one dated line each, saying the check ran and
   naming the evidence note. Add a new numbered item for each real fault you found. Do not delete anything.

## 8. Committing

- Commit locally, once, at the end: the evidence note, the script and the screenshots. Stage those paths by name;
  never `git add -A` or `git add .`.
- Message: first line `[S20 follow-up] Verification: the 3D tests and five browser looks`, then two or three lines
  on the result, then the last line
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (use your own model's name if it differs).
- Run `git -C <worktree> status --short` before and after. The other session's files must be exactly as you found
  them.
- Do not push. Emil pushes by his word only.

## 9. When to stop and ask Emil

- Port 5182 stays busy, or Node 24.18.0 is missing.
- The working tree has changes that neither this file nor a status file explains.
- Vitest cannot start on Node 24, or Chromium cannot draw the bench with the graphics card.
- Anything would need a change to product code, a test, a golden file or shared code.

Ask with your recommended answer first. While you wait, carry on with any part that does not depend on the answer.

## 10. Your closing message to Emil

Lead with the result, in plain words, one short paragraph per part:

- Part A: how many of the 3D tests passed, and whether any fix of 2026-11-28 has regressed.
- Part B: which of the five looks were as expected, and for the pH curve whether a student can stop at the faint
  pink.

Then the decisions you need from him, then where the note and the raw output are. Say plainly what you could not
check.
