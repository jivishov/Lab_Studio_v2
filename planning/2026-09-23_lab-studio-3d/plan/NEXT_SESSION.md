# Next session: to-do list

Written 2026-11-26 after S20. Brought up to date 2026-11-29, after the fidelity review of S00 to S20 (2026-11-27 and
2026-11-28) and the whole-suite test triage (2026-11-28). Every stage on the board (S00 to S20) is done. What is left
is below. Items 1 to 8 are the 2026-11-26 list; items 9 to 18 were added on 2026-11-29. Expand each item into a plan
before you build it.

## Where things stand

- **2026-12-13: the work moved to the cloud.** Emil: "I want to continue in another account which will work on the
  repo files and not here anymore, because I don't want to be dependent on the laptop but take advantage of
  Claude's Projects/cloud environments and run 24/7." He chose "Working docs" (this folder's working documents
  moved into the repository, at `planning/2026-09-23_lab-studio-3d/plan/`) and "PR per session" (each cloud session
  pushes its own branch and opens a pull request into `claude/lab-studio-3d`; Emil merges). How to start a cloud
  session: `START_HERE.md`, "In the cloud, from 2026-12-13". The laptop copy of this folder is no longer kept up
  to date. Below, "this computer", "Seat A" and laptop paths describe the laptop as it was.
- **Work a session may take without Emil**, in this order (a session he names an item for does that item instead):
  1. **DONE 2026-12-14 by the first cloud session (branch `claude/charming-goldberg-z0j7tc`): both pass on
     Linux.** Once, by the first cloud session, before anything else: run the setup in `START_HERE.md` and confirm
     that `npx tsc -p tsconfig.app.json --noEmit` and `npm run practice3d:check` pass on Linux. As far as the
     records show, the code has only been built and checked on Windows. Write the result here, with the Node and
     npm versions and anything `npm install` changed.
     **Result**, at `70ebb37`, on Linux x86_64 with Node 24.22.3 (`/opt/node24/bin`), npm 11.19.1 and Python
     3.13.18, after the setup steps of `START_HERE.md` exactly as written:
     - `npx tsc -p tsconfig.app.json --noEmit` exits 0 (TypeScript 7.0.2).
     - `npm run practice3d:check` exits 0 and names no stale file. On Node 24 it prints one `ExperimentalWarning`
       (for `--experimental-loader`), not the two that `WORKING_RULES.md` mentions; the other came from type
       stripping on the laptop's Node 23.3.
     - The other quick checks of "How to check work" below were run too: `registries:check`,
       `capabilities:check` and `c3d:costs:check` exit 0; `content:check` exits 1 with `violations: 22` (21
       `action/source-trace-missing`, 1 `alias/label-collision`), the baseline, none from a 3D path. No test was
       run (validation policy).
     - `npm install` added 155 packages in 18 seconds, with no error. Compared with
       `reference/LAPTOP_PACKAGES_2026-12-13.txt` it got no new major version, and newer minor or patch versions
       of eight packages: @mediapipe/tasks-vision 1.4.0 (laptop 1.2.3), @playwright/test 1.66.0 (1.65.1),
       @types/node 26.6.12 (26.6.11), @vitejs/plugin-react 6.3.1 (6.3.0), jsdom 31.3.0 (31.0.1), lucide-react
       1.91.0 (1.83.0), playcanvas 2.24.4 (2.24.3) and vite 8.4.2 (8.4.0). The other sixteen match the laptop.
       It also writes `package-lock.json`, which git does not ignore: leave it uncommitted (the repository keeps
       no lockfile; item 17).
     - After the `* -text` step the checkout stayed clean: `git status` showed only `package-lock.json`.
     - Found while setting up: this session was opened on `claude/charming-goldberg-z0j7tc`, a branch the cloud
       made from `main` and the only branch it may push to. `main`'s head (`1d28429`) is an ancestor of
       `claude/lab-studio-3d`, so a fast-forward made the branch identical to `claude/lab-studio-3d` before any
       change (`START_HERE.md`, note of 2026-12-14 under "Landing work").
     - `VITE_STUDIO_3D_V1` was not set in this session's environment (step 2 of `START_HERE.md` is a setting
       only Emil can add). None of these checks needs it, and `.env.development.local` covers the dev server.
     - Not tried: Blender (not installed) and a browser look. Chrome is at `/usr/bin/google-chrome`, as
       `START_HERE.md` says.
  2. **DONE 2026-12-14 by the first cloud session (same branch and pull request as item 1).** The instructions
     file has a dated note at its top saying what changed and why. Section 6 opens each part from its S19
     experiment with "Preview from here", with a table of the four experiment files and part titles, and says how to
     open the Notebook in the preview (the N key, since the preview hides the Notebook button). The two counts of
     test files say 88. The file was also out of date in three expectations, now corrected in looks 1 and 2: the
     burette drains through its stopcock in its clamp (`ffbd437`), the pH curve part reads the burette and picks the
     equivalence volume to 0.01 mL (`ec2031e`), and the Notebook keeps two decimal places for a burette reading (F2,
     `d083de6`). Every button name and part title in the new steps was checked against the code and the
     experiment files. Nothing was run in a browser. The verification note's item 7 is marked corrected.
     For Emil item 7 of `../evidence/C3D_VERIFICATION_2026-11-30.md`: correct
     `OPUS_VERIFICATION_INSTRUCTIONS_2026-11-29.md` in this folder (its route `#/3d/technique/<id>` does not open
     library parts, and `src/studio3d` has 88 test files, not 89). Open a library part as that note's Part B did:
     Studio 3D, "Open…", "Open a file…", the experiment file from `../evidence/` (`S19_*.experiment.json`), then
     "Preview from here" on the part (`../evidence/C3D_SPOT_CHECK_2026-11-30.mjs`, around line 185).
  3. **DONE 2026-12-14 by the first cloud session (same branch and pull request), apart from two questions for
     Emil.** Item 8 below, the S11 and S12 frictions, one at a time. Each is a 3D change under the standing
     instruction of 2026-11-24 (take the best recommendation and record it as a `DECISIONS.md` row). A fix that needs
     code shared with 2D (`src/runtime`, `src/domain`, `src/player`) waits for Emil.
     Built, one commit each, with no shipped file changed (`tsc` and `practice3d:check` exit 0 after each; tests
     written, not run): S11 9, 11, 12, 13 and 15, and S12 3, 6, 7, 9 and 10. Decided with no change: S12 2. Already
     done before: S12 8 (H5). Waiting for Emil, because each changes shipped files: S12 1 (the library's titles) and
     S12 4 (the unit of the mass by difference); neither needs shared code. Questions and recommendations are under
     item 8. Nothing was looked at in a browser.

  4. **The growth plan, `GROWTH_PLAN.md`** (Emil, 2026-12-14: "Implement the plan with your best judgement.").
     Take its packages in the order of its section 10, one package per session, each named in the session's pull
     request title. Before taking one, check `status/S2*.md` and the open pull requests: a package that has a status
     file or a pull request is taken. Wave 1 (S21, shipping the 18 saved S19 experiments) was started on 2026-12-14
     by the first cloud session, and shipped the same day in four commits: 22 experiments now ship, each complete
     under the automatic player, with its fingerprint and no other shipped file changed (`status/S21-*.md`). The
     browser looks followed (`../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`, `tools/look.cjs`), with two layout fixes.
     Wave 1 is done. Package sessions started by the first cloud session, each with its own branch and pull request:
     - round 1 and 2: S21-prep-board (#2), S21-prep-blender (the model pipeline runs in the cloud with bpy from
       PyPI), S24-designs-1 (#3) and S22-library (#4);
     - round 3, started 2026-12-14 13:00 UTC: S24-build-1 (limiting reactant and vinegar), S24-parts-1 (the general
       calculating part and gaps G2 to G4), S24-designs-2 (candidates 2, 3, 12, 15, 18, 21) and S23-models-1 (the
       14 catalogue items without a 3D model). Design batch 1 was taken as its notes recommend (DECISIONS).
     - pull requests so far: #2 briefs and recipes; #3 design batch 1; #4 library page; #5 limiting reactant and
       vinegar; #6 design batch 2; #7 parts G1 to G3 (G4 needs a runtime addition); #8 Blender in the cloud; #9 ten
       new 3D models (six more being landed); #10 KHP, molar volume of hydrogen and Le Chatelier; #11 parts G6, G8
       and G9 (G11 and the heated residue need shared code). Design batch 2 was taken as recommended (DECISIONS).
     - round 5, started 2026-12-14 18:40 UTC after the usage limit reset: S24-build-3 (hydrate, baking soda, Le
       Chatelier's cold trial) and S22-examples with S22-teacher-notes; S23-models-1 lands its six held models.
       At most three sessions run at once, to spare the usage limit.
     - Emil answered the shared-code questions on 2026-12-15 (`../evidence/C3D_FIDELITY_REVIEW_2026-12-14.md`,
       "Emil's answers of 2026-12-15"). G11's two looks and the heated-residue settings are built, and so is G4's
       runtime addition. Still open: ~~G4's Mix Two Solutions in a Calorimeter part, the next build package's first
       job (runtime built 2026-12-15; `designs/gap-mix-solutions-calorimeter.md`)~~ (built 2026-12-24, below); and
       the wave 5 candidates, each waiting for its design note (`designs/README.md`, Wave 5).
     - Waiting on Emil, question A or B of 2026-12-25 (below): Titration Curve Analysis in 3D
       (`designs/gap-titration-curve-analysis.md`; held from 3D meanwhile). Beer's Law Calibration plays in 3D from its
       own 3D version. *The note's three questions are settled: question 2 answered by Emil on 2026-12-24 (the pH paper
       atom, built), questions 1 and 3 taken as recommended under his standing instruction (titrate in the 250 mL
       Erlenmeyer flask, with no change to `ring-stand-burette-receiver`; build an experiment from parts). What blocks
       it now is the formal trial's model check, question A or B in the next entries.*
     - **DONE 2026-12-24 (Emil's answers of that date, item 1: "Fix the hard-water volume like hard-water analysis").**
       hard-water-demo's sample volume is fixed at its 20 mL default and off the setup page, as F2 did for
       hard-water-analysis-3d (`567f53f`; `../evidence/C3D_FIDELITY_REVIEW_2026-12-14.md`, "Emil's answers of
       2026-12-24"). No longer open.
     - **DONE 2026-12-24 (Emil's answers of that date, item 3: "Also build the calorimeter mixing part").** G4's
       Mix Two Solutions in a Calorimeter is built (`d9e0b19`, `solution-mixing-3d`), and the Enthalpy of
       Neutralization ships on it (`52c300d`; 30 experiments now ship). No longer open. Left from it: the cup is listed
       as holding the acid and the base after mixing (renaming the product is shared code, not approved); the
       design's CODATA values are still cited from memory; the Hess's law draft's reaction 3 can now use the part
       (`../evidence/C3D_FIDELITY_REVIEW_2026-12-14.md`, "Emil's answers of 2026-12-24", item 3).
     - **DONE 2026-12-25 (Emil's answers of 2026-12-24, item 2, first half: "Go ahead with the titration curve
       analysis pH paper atom").** The pH paper atom is built: the bench operation `dip-ph-paper` in shared code
       (`52cf5ea`), the strip's 3D model, its colour on the bench and its dip (`36aaecf`), and the part Screen a
       Solution with pH Paper (`b59c42c`, `ph-paper-screen-3d`; `designs/gap-ph-paper-atom.md`). No golden fingerprint
       changed. Left from the first half: the chart's bands to be checked against the pages themselves (read from
       search summaries; `../evidence/C3D_FIDELITY_REVIEW_2026-12-14.md`, "Emil's answers of 2026-12-24", item 2).
     - **Open, a question for Emil (A or B): the second half of item 2, Titration Curve Analysis in 3D, is not
       built.** Its note's questions 1 and 3 are taken as recommended under Emil's standing instruction: titrate in the
       250 mL Erlenmeyer flask, with no change to `ring-stand-burette-receiver`; build an experiment from parts (the
       acid screened with Screen a Solution with pH Paper, the base with Screen the Titrant with pH Paper, then Record
       an Indicator-Free pH Curve, a step recording the equivalence volume, and Calculate from Earlier Results). What
       blocks it: `formal-ph-curve-3d` checks its model against `formalPhVolumeContexts` (`src/runtime/
       titrationProcedure.ts`), which refuses CH3COOH at 0.099 M with Ka 1.753 × 10⁻⁵ (`curve-unknown-acid`); its only
       weak-acid pairing is 0.08 M with Ka 1.8 × 10⁻⁵. A (recommended): add that one pairing, an addition to shared
       code; B: titrate the trial's own 0.08 M acid, so the 3D numbers differ from the 2D's (equivalence 20.00 mL,
       not 24.75 mL). Details and the runs: `designs/gap-titration-curve-analysis.md`, "Checked 2026-12-25".
     - **DONE 2026-12-25 (the verifiers' findings on the work of 2026-12-24).** S1, S3 and C2: the pH paper part is
       made in two forms, Screen a Solution with pH Paper (the analyte, the unknown acid) and Screen the Titrant with pH
       Paper (`ph-paper-screen-titrant-3d`, 0.100 M sodium hydroxide), so the solution the strip reads and what the
       beaker holds are chosen together and are no teacher's setting (`e1623d7`). C4: the dispenser lid's older chart
       (pH 9 blue) is recorded, and no shipped bench has both the dispenser and a strip (same commit; *the lid remade
       2026-12-25 in `24436f2`, below*). C3: Mix Two
       Solutions in a Calorimeter measures its second solution in a cylinder of its own, and the Enthalpy of
       Neutralization's bench has a second 100 mL cylinder (`195e477`; its fingerprint changed). C1 and C5: these
       records. S2 is a question (next entry). *S2 fixed for the strip 2026-12-25 (`27456d1`; next entry).*
     - **DONE 2026-12-25 for the strip (the verifiers' S2; `27456d1`), with no 2D edit.** The pH paper strip left
       `v1EquipmentCatalog`, the list the 2D Teacher Studio's equipment list and the Studio assistant's search read: it
       is defined in `threeDOnlyEquipmentExtension` (`src/equipment/catalog.ts`, within the pH paper approval), and
       `equipmentById`, which the runtime, its validation and the 3D player read, adds it. `v1EquipmentCatalog` is
       byte-identical to 07191f4's, and a test holds its ids to the base's. The 3D Studio's library and "Add equipment"
       list read `studio3dEquipmentCatalog` (`src/studio3d/equipment3d/catalogue3d.ts`) and still offer it. Fidelity
       review, "The verifiers' S2 of 2026-12-25".
     - Open, a question left from S2: the 10 mL cylinder, the 125 mL Erlenmeyer flask and the 100 mL beaker (S15) are
       still offered by those 2D lists, though they have no 2D picture. Moving them into `threeDOnlyEquipmentExtension`
       would take them out of 2D's list as the strip was, but it changes 2D's list from the base, which no approval
       covers. Should they move?
     - **DONE 2026-12-25 (the verifiers' C4; `24436f2`).** The pH paper dispenser's lid prints the universal
       indicator chart: a swatch for each whole pH from 0 to 14 with its number, each in its band's shade, which the
       generator (`ph_paper.py`, `BANDS`) copies from `UNIVERSAL_INDICATOR_BANDS`. There are seven new print materials,
       `pH chart red` to `pH chart purple`. The model was built with bpy 5.2.2 and its review render inspected; packs
       4, 5, 7 and 8 validate. `phPaperLid.test.ts` holds the copy to the chart and the packed model to the copy. The
       temporary test that kept the dispenser and a strip off the same bench is gone. No fingerprint changed.
       Fidelity review, "The verifiers' C4 of 2026-12-25".
     - **DONE 2026-12-25 (`27e9f7c`; Emil: "Make the bottle offer depend on the liquid").** A bottle with a contents
       name printed on its model is offered for a job only when the job's liquid is that liquid, by substance identity
       (`src/studio3d/chemistry/liquidNames.json`). The printed names come from the models: the registry's
       `printedName`, read from each generator's `write_name`. The rule replaces every static `printedLabel`
       exclusion. The five parts no longer offer the 500 mL distilled water bottle for their default liquids, and offer
       it once the teacher names the liquid distilled or deionised water. The two titrations' "Rinse water" wash
       bottles lost it too. The shipped rainbow's thiocyanate stock states its water and keeps its bottle (its
       fingerprint changed). The Studio refuses to change a liquid that a printed bottle holds. Fidelity review,
       "Emil's request of 2026-12-25".

  When this list is empty, stop and ask Emil for the next item.
- **Open, but waiting on Emil or parked:** 5 (needs a student laptop), 6 (parked), 10 and the Notebook look of 20
  (a browser look needs his word), 11 (a test run needs his request), 12 and 13 (deferred), 14, 15, 17 and 19 (his
  decisions), 16 (the webcam run) and 18 (2D, left by his ruling).
- Seat A: `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`, branch `claude/lab-studio-3d`, clean. On
  2026-11-29 its HEAD was `707944e`, pushed that day with Emil's word and in sync with
  `origin/claude/lab-studio-3d` (a fast-forward, `1ad84d2..707944e`: two commits for the effect golden's review and
  two for the record fixes). The triage note's 2026-11-29 follow-up was written before that push and still calls
  those four commits local. The branch is about 489 commits ahead of `main`, with no pull request. Push and merge
  only when Emil asks (B8).
  2026-12-13: pushed again with Emil's word ("Push them"), a fast-forward `707944e..d083de6` (five commits: the
  effect agreement observer, the seated pour defect and its fix A, the verification note, and F2). HEAD `d083de6`
  is in sync with `origin/claude/lab-studio-3d`; the branch is 494 commits ahead of `main`, still with no pull
  request. The in-repo notes written before this push may still call those commits local.
  2026-12-13, later: F1 and F3 fixed (`d91eea2`) and a study guide for another LLM added
  (`planning/2026-09-23_lab-studio-3d/LLM_STUDY_GUIDE.md`, `c068a87`); both pushed with Emil's word,
  `d083de6..c068a87`. HEAD `c068a87` is in sync with origin, 496 commits ahead of `main`.
  2026-12-13, last: the guide's fidelity review and the F1/F3 spot-check record (`8054731`) pushed with Emil's
  word, `c068a87..8054731`. HEAD `8054731` is in sync with origin, 497 commits ahead of `main`.
  2026-12-13, after that: F4 fixed (`9bb699a`) and pushed with Emil's word ("Push it"), `8054731..9bb699a`. HEAD
  `9bb699a` is in sync with origin, 498 commits ahead of `main`.
  2026-12-13, then: the burette's stopcock pour (`ffbd437`) pushed with Emil's word ("Push it"),
  `9bb699a..ffbd437`. HEAD `ffbd437` is in sync with origin, 499 commits ahead of `main`. The in-repo notes
  written in that commit (`DECISIONS.md`, the verification note) do not say it was pushed.
  2026-12-13, then: For Emil item 2, the pH curve part reads the burette to 0.01 mL (`ec2031e`), pushed with Emil's
  word ("Push it"), `ffbd437..ec2031e`. HEAD `ec2031e` is in sync with origin, 500 commits ahead of `main`, still
  with no pull request.
  2026-12-13, last on the laptop: the plan moved into the repository (`7357e89`) and the handoff's fidelity review
  that followed it, both pushed with Emil's word ("Then push to repo."). From here on, work lands through pull
  requests into `claude/lab-studio-3d` (first bullet).
- More than one session may be working in this checkout at once (two did on 2026-11-29). Run `git log -5` and
  `git status` before you stage, and stage explicit paths only.
- Seat B is gone: its worktree `tmp/lab-studio-3d-b` was removed and the branch `claude/c3d-C1-oven` deleted on
  2026-11-28.
- Read first: `WORKING_RULES.md`, `DECISIONS_FOR_EMIL.md` (C1 to C65), `status/S20.md`, and in the repo's
  `planning/2026-09-23_lab-studio-3d/evidence/`: `C3D_S20_TIDY_UP_EVIDENCE.md`, `C3D_S00_S20_FIDELITY_REVIEW.md`,
  `C3D_SHARED_CODE_REVIEW_PACKET.md`, `C3D_TEST_TRIAGE_2026-11-28.md` and
  `C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md`.
- The decisions of 2026-11-27 and 2026-11-28 have no C numbers. They are rows in the repo's `DECISIONS.md` only;
  `DECISIONS_FOR_EMIL.md` still ends at C65.
- Standing instruction (2026-11-24): make new 3D models without asking and take your best recommendation on
  other changes, then record each as the next C number (C62 onward) in `DECISIONS_FOR_EMIL.md` (LF) and as a row in
  the repo's `DECISIONS.md` (CRLF). Work lean. 2D is out of scope (A1): don't edit `src/player/**`, `src/studio/**`,
  `public/techniques/`, `public/labs/`.
- Scope ruling (Emil, 2026-11-28): "Do not deal with 2d at all. The 3d is the main focus." A change to code shared
  with 2D (`src/runtime`, `src/domain`, `src/player`) needs Emil's yes.
- Until 2026-12-13 this plan folder was in no git repository (the parent ignores `tmp/`) and existed on the laptop
  only. Since then it is in the repository (first bullet).

## To do

1. **DONE 2026-11-26 (5ab9233, recorded as C63 in 7af2d66; the suction filter's step too; review fix d6c521e, C65: the flask now goes under the funnel before the paper is wetted). C2: catch the 5 mL from "Wet the paper"** (approved 2026-11-10 as "Yes, use the flask"; never built).
   - Name `erlenmeyer-flask-250ml-1` as the step's receiver in `scripts/practice3d/parts/filtration.mjs`.
   - Rebuild with `npm run practice3d:build`.
   - Update the two experiments' fingerprints in `golden/labs.json`.
   - Remove `"warning vanishes part--wet-paper-node"` from `src/studio3d/__tests__/acceptance.test.ts`.
2. **DONE 2026-11-26 (9f64993, recorded as C62 in 44b104c, merged 43285e4; `c3d:check --parts` still exits 1 on purpose, not for ovens: for cylinder swaps too small for an amount the teacher sets. Corrected 2026-11-27 by the fidelity review of S00-S20: C57 is not the only cause. The first such lines came with the 10 mL cylinder in S15 (9d816dd, 2026-11-16: Transfer Liquid and Measure Liquid Volume), more with the two titration trials (2026-11-24) and then C57's two calorimetry parts. After the review's H3, which stopped offering the bottles too small for a fixed amount, `acceptance.test.ts` expects 8 FAIL lines, all the 10 mL or 25 mL cylinder). C1: the drying-oven bug** (approved 2026-11-10; C61 left it open). `ovenOf` in `src/runtime/reducer.ts`
   (around line 2794) checks the door of the first oven on the bench, not the step's own.
   - Putting an item in: use the step's target oven.
   - Taking it out: the runtime does not record which oven holds the item. It clears the attachment and sets
     `location: "oven"`. Record the oven somehow, then use it in the reducer and in
     `src/studio3d/adapters/runtimeToScene.ts` (around line 381), which also draws the item in the first oven.
   - Then remove the `DRYING_OVENS` line from `acceptance.test.ts`. `c3d:check -- --parts` should then exit 0.
3. **DONE 2026-11-26 (f0735a0, recorded as C64 in f8bb27c; amended by C65 in bd6b65e: the notebook allowance left shared code, so 18 lines are listed, 12 notebook lines and 6 runtime oddities). The agreement test's leftovers** (`src/studio3d/__tests__/effectAgreement.test.ts`, 26 listed disagreements).
   - One is a real miss: the equilibrium syringe step changes material, and neither the checker
     (`deriveActionEffectContract` in `src/domain/atomRegistry.ts`) nor the atom allows it. Fix the atom's
     contract or the checker.
   - The other 25 are the checker being too narrow: notebook lines from physical steps, recorded values also kept
     as measurements, readings kept in contents. Decide whether to widen the contracts or keep the list. Delete a
     line from the test whenever its disagreement stops happening.
4. **DONE 2026-11-26 (db0d74e): the shelf one comes from C26 re-dealing the old 2D bench longest first (C26's pin missed it), the camera one from C12's taller 100 mL cylinder; snapshot rewritten and bound set to 1.24, reasons in the tests. Two failing Paper Chromatography layout tests** in `src/studio3d/__tests__/home.test.ts` (camera at 1907x897)
   and `labRoom.test.ts` (shelf snapshot). Both fail as far back as `19aebb0`. Find the cause, then fix it or update
   the snapshot with a recorded reason.
5. **S18 bench budget is unmeasured** (the fidelity review's M9, still open). Its lines stay provisional until
   someone runs `evidence/S18_measure.html` on a student laptop. Only do this if Emil gets a device; serve the page
   with `py -3.14 -m http.server`. Gate G2 is authorised for this one measurement only.
6. **Open but parked; only on Emil's word:**
   - ~~C28: weak acid and base titrations still finish at 7 mL until someone finds a source for the jump's steepness.~~
     Reopened and built 2026-11-27 (fidelity review H6): Record an Indicator-Free pH Curve now runs to at least
     1.2 times the equivalence volume (`minimumEquivalenceMultiple`, an opt-in runtime parameter; see `DECISIONS.md`).
   - C58: the glass thermometer can't be read; its scale would need drawing.
   - Waste treatment is left out of 3D (2026-11-22 answer).
   - A table-driven reducer is not recommended (S20 evidence note).
   - ~~Pushing `claude/lab-studio-3d`.~~ Pushed 2026-11-28 with Emil's word. Later commits still need his word.
   - Merging `claude/lab-studio-3d` into `main`, or opening a pull request.
7. **DONE 2026-11-26 (leftovers deleted, S09 State fixed). Housekeeping:**
   - `handoff/S17-2026-11-20-leftover*` may be deleted, since S17 is done.
   - `status/S09.md` has a State line `tools/board.mjs` does not recognise; make it `State: done`.

8. **Frictions carried over from S11 and S12** (fidelity review of S00-S20, section 3 item 9, 2026-11-27). Each slows
   a teacher or a student; none blocks. Details and where each fix belongs are in the repo's
   `evidence/C3D_S11_FRICTION.md` and `evidence/C3D_S12_GAPS.md`.
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S11 9: fields on the "Before you
     start" page keep the order they were ticked in; no move up or down. Each field now has up and down buttons
     (`moveSetupField`).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S11 11: no button puts a shelf
     item on the bench (item inspector, beside "Return to shelf"). A shelf item now shows "Put on the bench", which
     leaves its spot to the bench's plan (`shelfItemToBench`).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S11 12: making two values follow
     one field needs a trick (a part's Values section: "Same as a field"). The Values section now offers "Same as a
     field on the page" (`followField`). S12 3 below is the Materials section's version and is not covered by this.
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S11 13: a part's cards show only
     in the Flow view (cosmetic). The Starting bench view's inspector now lists the run order above the items
     (`RunList`).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S11 15: an unshared item seated
     on a holder lands on another part's holder (the composition, `src/studio3d/experiment/`). The composition now
     orders the holders of a kind so the runtime's guess finds each item's own part's holder (`holders.ts`); no
     shipped file changes, and the check warns when no order can do it.
   - **DONE 2026-12-15 (Emil's answers of that date, item 5: "go with your recommendations").** The two parts are
     renamed as recommended below; the parts library and each shipped experiment's `techniqueTitle` changed, no
     golden fingerprint did. Asked 2026-12-14: S12 1: the parts library's hard-water titles. Renaming them changes shipped files (content, B4), so it needs your yes. **Question:** rename the two
     generic parts? **Recommendation: yes,** in the 3D part modules only: in `scripts/practice3d/parts/precipitation.mjs`
     the default of its `title` word, "Hard-Water Calcium Carbonate Precipitation", becomes "Precipitate in Portions
     and Test for Completeness", and its description says "a reagent" for "sodium carbonate"; in `calculation.mjs`
     "Calculate Hardness" becomes "Calculate from a Precipitate's Mass", and its description names hardness only as
     the example. Then `npm run practice3d:build`. Students see nothing new, since each part in an experiment has its
     own title; the parts library and each shipped experiment's `techniqueTitle` change. The 2D technique and the
     atom registry keep their names.
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date): no change.** S12 2: ids that keep
     the library's names. Nobody sees a part's id, and renaming one would mean rewriting every reference to it.
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S12 3: the sample named three
     times. A material's change now carries to the later parts that hold the same liquid (`sameLiquidLater`).
   - **DONE 2026-12-15 (Emil's answers of that date, item 5: "go with your recommendations").** The drying part's
     step has `unit: "g"` and its comment is corrected; the golden fingerprints of the five experiments that dry a
     precipitate changed (their composed definition and end state). Asked 2026-12-14: S12 4: a mass by difference
     with no unit in the notebook. No shared code is needed: for this calculation the runtime writes the step's own `unit` parameter,
     and the drying part's step has none (`reducer.ts`, the calculation's unit, `String(params.unit ?? "")`). Adding
     it changes shipped files (the drying part, the parts library and the experiments that use it), so it needs your
     yes. **Question:** give the drying part's "by difference" step `unit: "g"`? **Recommendation: yes,** on that
     step in `scripts/practice3d/parts/drying.mjs`, correcting the comment there that says the reducer writes no
     unit, then `npm run practice3d:build`. The notebook should then read "0.0121 g", not "0.0121 ".
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S12 6: no Notebook in the
     Studio's preview. The preview toolbar now has Notebook and the controls help (`PreviewPanels`).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S12 7: guided mode does not point
     to the tongs or the scoop. The Bench list now marks both "needed now", and the beacon leads to the tongs while
     they are on the shelf (`stepToolDefinitionIds`, `handlingToolId`).
   - **DONE before this session (the fidelity review's H5).** S12 8: the notebook showed a balance reading to three
     decimals (addressed by the review's H5, `readingText.ts`: a reading keeps the places it was taken to).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S12 9: the step card names the
     expected item by its kind, not its bench label. It now names the item the step names, or the only one of its
     kind, by its label (`endpoint` in `stepRules.ts`).
   - **DONE 2026-12-14 (first cloud session; `DECISIONS.md` row of that date).** S12 10: a new experiment's id was
     set by hand at shipping (each new experiment now gets its own id, the review's M1; shipping still sets the final
     id). "About this experiment" now has an Id field and "Use the title" (`setExperimentId`).

### Added 2026-11-29: left after the fidelity review and the test triage

The review's todo list has 45 of 47 boxes ticked; the two open ones are item 5 above (M9) and item 12 below (M15).
All 12 groups of the triage are fixed and committed. Most useful first:

9. **DONE 2026-12-13 (`ec2031e`, pushed with Emil's word "Push it"; Emil: "Fix the next item on the For Emil list", then "0.01 mL
   in that part"). In the pH curve part the burette is read, and the equivalence volume picked, to 0.01 mL**
   (`titrationTrial`'s `readingStepMl`; the other titration parts keep 0.05 mL; no shared code). The autoplay now
   picks 9.92 mL and 0.0992 M; `fruitJuiceTitration.test.ts` updated, not run. Spot-checked: step 45 reads "Record
   the initial reading to 0.01 mL." Recorded in the repo's `DECISIONS.md` (row of 2026-12-13).
   **The burette-reading rule and the played run disagree (Emil's decision).** The `DECISIONS.md` row "Titrate an
   Acid and Record its pH Curve delivers in 0.01 mL steps; burette readings stay at 0.05 mL" says the recorded
   readings stay at 0.05 mL. The played run records a final burette reading of 10.12 mL (0.20 mL at the start plus
   9.92 mL delivered; `src/studio3d/__tests__/fruitJuiceTitration.test.ts`, lines 188-196), and the student picks
   the equivalence volume on a 0.05 mL grid (9.90 mL, giving 0.0990 M, inside the tolerance). Either correct the
   row's wording, or let the pH curve's equivalence pick take 0.01 mL (`inputStep` in
   `scripts/practice3d/parts/titrationSteps.mjs`, around line 1038). A 0.02 mL `endpointWindowMl` (around line 309)
   would also stop the autoplay depending on the grid.
10. **None of the 2026-11-27 and 2026-11-28 changes has been seen in a browser.** That covers the burette funnel
    steps, the pipette pump, the notebook's reading precision, the stirrer buttons, the Player3D carry changes and
    the pH curve's 0.01 mL deliveries (its row says "read, not tried in a browser"). Only G1 spot checks are
    authorised; G1 playthroughs stay closed. Ask Emil before opening a browser. Instructions for a session to run
    this and item 11 are in `OPUS_VERIFICATION_INSTRUCTIONS_2026-11-29.md` in this folder (written 2026-11-29, not
    yet run).
    2026-11-30: the five spot checks ran at `5589976` (Chromium, 1536x864, guided mode). Looks 1, 3, 4 and 5 were as
    expected. In look 2 the faint pink can be stopped at (9.92 mL), but the Notebook's burette readings were not as
    expected. Four faults were found (items 20-23). Evidence:
    `evidence/C3D_VERIFICATION_2026-11-30.md`; raw output in `reference/verification-2026-11-30/` in this folder.
11. **The whole 3D suite has not run since the triage's fixes.** Only the 16 changed test files were re-run (148
    tests, then 4 files again after the goldens). The rest of `src/studio3d` last ran at `112b634`. One run of the
    3D tests on Node 24 would close this; it needs Emil's request under the validation policy.
    2026-11-30: the 3D tests ran once on Node 24.18.0 at `5589976`: 88 files and 784 tests passed, none failed, so
    none of the triage's fixes has regressed. Evidence: `evidence/C3D_VERIFICATION_2026-11-30.md`.
12. **The S19 packs are unshipped and unseen (M15).** Their evidence is JSON only; nobody has looked at them on
    screen at 1536x864. The browser look is deferred until they ship.
13. **Hosting for shared experiments is deferred (M10)** until 3D is on by default. `VITE_STUDIO_3D_V1` stays off.
14. **The shared-code review is Emil's.** The packet is `evidence/C3D_SHARED_CODE_REVIEW_PACKET.md`. Two changes
    can move 2D output: C57's peak reading (`400b26b`, `src/runtime/reducer.ts`) and S03's validator relaxation
    (`02d271d`, `src/domain/compositionValidation.ts`). No shared path has changed since the packet was written.
15. **Runtime fixes that need Emil's yes** (all in `src/runtime`, so they also change 2D): the triage's option D
    (the stress step copies a reagent's whole amount, `executeStressEquilibrium`), and M14's three known gaps
    (`copied-whole`, `spot-unrecorded`, `waste-drops-solid`).
16. **The real-webcam run (G3)** was authorised on 2026-09-24 and has not been run. It needs Claude in Chrome
    connected, or Emil's own run.
17. **No Node pin and no lockfile.** `package.json` has no `engines` field, there is no `.nvmrc`, and most
    dependencies are `latest`. The default Node 23.3.0 cannot start Vitest, and a fresh install can pick a breaking
    major version, as `@xyflow/react` 13 did. Adding a pin is a small change; ask first, since it touches the
    repository's dependency rule ("keep dependencies unpinned").
18. **2D is untriaged, by Emil's ruling.** 126 failing tests and 10 test files that fail to load are outside the
    3D paths. The list is `reference/test-triage-2026-11-28/failures.tsv` in this folder. Leave it unless Emil
    asks. Noted, not acted on: eight of them are in shared tests the 3D branch itself changed
    (`src/runtime/__tests__/runtime.test.ts`, 6; `equilibriumStress.test.ts`, which did not load; and
    `src/domain/__tests__/atomRegistry.test.ts`, 1), so some may be this branch's doing. Emil chose on 2026-11-29
    to leave them out of the verification run ("Remove Part B").
19. **The effect golden's review has seven decisions waiting for Emil** (another session's report of 2026-11-29,
    `evidence/C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md`, section 5; not checked by the session that wrote
    this list). In its order: first fix the 3D test's observer (`effectAgreement.test.ts` only), then regenerate the
    golden (a test run, so it needs Emil's OK), and only then narrow any shared contract (2D runs that code). The
    report also finds that the three 2D labs in `widerRuns` (hand-warmer, brass, Blue 1) stop because the test
    harness gives no numeric answers, not because of the labs.

### Added 2026-11-30: faults from the verification run

Found by the spot checks in `evidence/C3D_VERIFICATION_2026-11-30.md`; nothing was changed. That note's "For Emil"
list also asks whether the clamped burette should drain through its stopcock instead of being carried out. Most
useful first:

- **DONE 2026-12-13 (`ffbd437`, pushed with Emil's word "Push it"; Emil: "Fix the burette pour style next"). The burette drains
  through its stopcock in its clamp.** `burette_50ml.py` sets `pour.style` "stopcock" (rebuilt, packed, validated;
  same geometry). `BenchEngine.animateStopcockDrain` no longer carries a receiver that is already under the tip, and
  sets aside whatever stands where the receiver is held (the titration flask, during the rinse and every purge) and
  puts it back (`stopcockOccupants`). Spot-checked in the built-in browser. Recorded in the repo's `DECISIONS.md`
  (row of 2026-12-13) and the verification note.

20. **The Notebook drops a burette reading's decimals (F2).** Its Measurements show 0.2 mL and 10.1 mL for readings
    recorded as 0.20 mL and 10.12 mL. `measurementPlaces` (`src/studio3d/player/readingText.ts`, lines 44-58) takes
    the places only from an input field, and the burette's "Read the ... burette level" steps have none. Proposed
    3D-only fix: fall back to the instrument's catalogue precision. Needs Emil's yes. Bears on item 9 too: no
    authored `inputStep` is drawn or checked (`src/runtime/actionInputs.ts`, lines 147-182), so the equivalence
    field accepts 9.92 mL on its 0.05 mL grid.
    2026-11-30, Emil: "Yes, fix F2". Fixed in the worktree, not yet committed: `measurementPlaces` falls back to the
    catalogue precision of the step's `sourceDefinitionId`, only when it is in the item's capacity unit (U9), so only
    the burette changes (0.05 mL, two places); pipettes and cylinders give one place, as before. Typecheck passes;
    the new case in `src/studio3d/__tests__/readingText.test.ts` is written but not run, and the Notebook has not
    been seen in a browser since.
21. **DONE 2026-12-13 (d91eea2, pushed; Emil: "Fix F1 and F3 per your recommendations"; the rule stops at the
    player with `:not(.s3d-player .s3d-kv)` instead of being scoped to the inspector, because the Studio's Equipment
    dialog uses it outside the inspector; spot-checked in the built-in browser 2026-12-13, screenshots in
    `reference/spot-check-2026-12-13/`). The Examine card in the Studio preview wraps
    values one letter per line (F1).**
    `src/studio3d/styles/studio3d-studio.css:253` (`.s3d-studio .s3d-kv`, and line 255) also reaches the player's
    Examine card. Proposed fix: scope it to `.s3d-studio .s3d-inspector .s3d-kv`. Needs Emil's yes.
22. **DONE 2026-12-13 (d91eea2, pushed; `contentsTextOf` in `runtimeToScene.ts`; the `adapters.test.ts` case is
    written and not run; spot-checked 2026-12-13: the fruit-juice waste receiver's stored name holds "0.10 M NaOH"
    232 times and the player shows it once). A vessel's contents name repeats "+ 0.10 M NaOH" for every
    addition (F3).** Built by
    `src/runtime/reducer.ts:641` (shared with 2D) and shown through `formatContentLabel` in
    `src/studio3d/adapters/runtimeToScene.ts` (lines 431, 466, 500). Proposed fix: collapse repeats for display in
    the 3D adapter only. Needs Emil's yes.
23. **DONE 2026-12-13 (`9bb699a`, pushed; Emil: "Now fix F4, the clipped step card"; spot-checked in the
    built-in browser the same day). The step card is clipped at its left edge in the fruit-juice experiment (F4)**,
    at steps 60 and 72, not in the other parts. Two causes: the progress bar's fixed gaps (215 of 2 px = 430 px)
    made the card body's grid column wider than the card, and in the Studio preview the Studio's
    `white-space: nowrap` button rule kept a long step button on one line. Fixed in `studio3d.css` (column
    `minmax(0, 1fr)`, gap `min(3px, 25% / steps)`), `stepHud.css` (the HUD's 2 px gap likewise), `StepCard.tsx`
    (`--s3d-steps`) and `studio3d-studio.css` (nowrap stops at `.s3d-player`). Recorded in the verification note.

## How to check work

- `npx tsc -p tsconfig.app.json --noEmit`
- `npm run registries:check`, `npm run practice3d:check`, `npm run c3d:costs:check`, `npm run capabilities:check`.
  All five passed on 2026-11-29 at `1ad84d2`. `npm run content:check` exits 1 as its baseline, with no line from a
  3D path.
- Tests run only when Emil asks (the repository's validation policy), and only on Node 24: the default Node 23.3.0
  cannot start Vitest (`jsdom` 31 needs zstd). Use
  `fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts <files>`.
- The whole suite had 150 failing tests and 10 files that failed to load on 2026-11-28 (S20 counted about 142);
  126 of the failures are outside the 3D work, so don't compare counts. Save your change with `git diff > x.patch`,
  reverse it with `git apply -R`, rerun only the failing files, put it back with `git apply`, and compare the two
  lists of failing tests.
- Editing: on 2026-11-29 the Edit tool worked on this checkout and kept each file's line endings. If it is refused
  again, write in the scratchpad and `cp` the file in, or edit it with `py -3.13` and `newline=''`. Check each
  file's line endings first: most are LF, but some are CRLF (e.g. `adapters.test.ts`, `DECISIONS.md`,
  `C3D_TEST_TRIAGE_2026-11-28.md`).
- Commits: stage explicit paths only. Messages start with a stage tag and end with the Co-Authored-By line. Take
  status-file times from `date`.
