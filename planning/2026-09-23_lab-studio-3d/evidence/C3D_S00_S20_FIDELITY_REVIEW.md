# Composable 3D build plan: fidelity review of S00–S20

Date: 2026-11-26. Branch `claude/lab-studio-3d`, at `3abb18f`. This is a review only: no code was changed and nothing was committed.

**Method.** I read each stage brief and status file in the plan folder. I then compared the evidence notes in this folder with the code, the shipped content and the S19 experiment documents. Eight review agents each covered a group of stages. I checked the main claims myself; items I re-checked are marked **(checked)**, and the rest are **(reported)**.

**Static checks run** (allowed by the validation policy):

| Check | Result |
|---|---|
| `tsc -p tsconfig.app.json` | passes |
| `registries:check` | passes |
| `practice3d:check` | passes |
| `c3d:costs:check` | passes |
| `content:check` | 22 violations, the same as the baseline |
| `validate_equipment3d.py` on the glassware packs | passes |
| `capabilities:check` | **fails** (see H1; passes since H1 was fixed, 2026-11-27) |

**Not run, by policy:**
- vitest, including the acceptance, registry and agreement tests;
- `c3d:check` (it plays experiments);
- the browser and Playwright;
- Blender builds and review renders;
- any look at the screen at 1536×864.

---

## 1. Per-stage verdicts

"Full" means the stage's brief was delivered. "Partly" means part of the brief is missing or wrong.

| Stage | Verdict | Main reason |
|---|---|---|
| S00 Open the work | Partly | A2 was never confirmed or recorded. C65 rewrote the golden fingerprints without a specific yes. |
| S01 One build function | Full | Its docs are stale (`CODE_MAP.md`). |
| S02 Automatic player | Full, with gaps | Auto-play sent keyboard intents and did not use `stepFlow` (the reducer still enforces the rules, so this is a low risk). Fixed 2026-11-27 (Low, auto-play). |
| S03 Acceptance checks | Full | Conservation is only a warning. The validator relaxation applies to every caller. |
| S04 Generic parts design | Partly | Only three abilities can be declared. The catalogue's `canShow` still uses S04's table, not S14's (fixed 2026-11-27, M3). The kind counts are out of date. |
| S05 Generic parts rollout | Partly | About 16 equipment choices the catalogue offers fail `checkPart` (fixed 2026-11-27, H3). The made-up-wording proof covers only 2 of 6 parts (all six since 2026-11-27, M6). |
| S06 Formula calculations | Full | Formula inputs are limited to the part's existing needs. |
| S07 Experiment document | Full | — |
| S08 Result connections | Full | Whether to export `scopedReference` is unanswered. |
| S09 Editor experiment mode | Full | The 2D `usePlayerRuntime.ts` change (approved 2026-11-11) has no `DECISIONS.md` row. |
| S10 Editor choices and connections | Full | Its docs are stale, and items 1 and 3 are unanswered. |
| S11 Milestone A (hard water) | Full | The "hand-built" pass was done by a script. |
| S12 Milestone B (new experiment) | Brief met | It was not "no code change": six code changes, one of them in shared code. |
| S13 Share and results | Full, with a bug | Every new experiment is `untitled-experiment`. Share links do not work in default builds. |
| S14 Model capabilities | Partly | `stepNeeds` has no rows for the S19 operation kinds (fixed 2026-11-27, M3). |
| S15 Glassware families | Full | Its claim that the manifest is current is now false (H1). |
| S16 Registries by family | Full | The predicted `extensionScope` collision has happened. Questions 2 and 3 are unanswered. |
| S17 Chemistry rules | Full | The sulfate experiment used the teacher's value, not the worked-out mass (fixed 2026-11-27, M12). |
| S18 Performance budget | Full | The weight lines are unmeasured. |
| S19 Part packs | See below | — |
| S20 Tidy-up | Partly | The agreement test checked only one direction, and the duplicated helpers remained (both fixed 2026-11-27, M8). |
| C1/C62, C2/C63/C65, C64/C65, C61 | Full | — |

**S19 packs.** These experiments are evidence JSON only; none is shipped in `public/labs-3d` **(checked)**.

| Pack | Verdict | Main reason |
|---|---|---|
| heating | Partly | "Constant mass" is the same value twice (fixed 2026-11-27, M11). The calculation used the planned mass, not the measured one (fixed 2026-11-27 with your yes, M11). |
| weighing | Full | It changed `conservation.ts`, which is shared code. |
| absorbance | Partly | The standards are shown clear (H4). |
| titration | Partly | Burette resolution and conditioning (M11, fixed 2026-11-27), and C28 (H6, fixed 2026-11-27). The pipette pump starts fitted and gates every draw (M11, fixed 2026-11-28). |
| vacuum | Full | It dropped the 2D practice-yield steps without a note (the note is in its evidence since 2026-11-27). |
| qualitative | Full | — |
| extraction | Full | Fidelity notes in M13 (all fixed 2026-11-27: the solubility, the vent timing, and with your yes the denser solvents, the cobalt stress and the S19 amount). |
| brass | Full in build | Fidelity problems (H7). |
| temperature | Partly | The hand-warmer safety lines were missing (H8, fixed 2026-11-27), and the rainbow answer contradicts C58 (M4). |

---

## 2. Todo: mistakes to correct

### High

- [x] **H1. The capability manifest has drifted, so `capabilities:check` fails (checked). Fixed 2026-11-27.**
  - In `public/capabilities/v2/manifest.json`, "Foam cup calorimeter" is missing `"pourable"`. The manifest was last rebuilt in `fadde4e` (S15), and the S19 commit `bd432f8` then changed the catalogue entry.
  - Fix: regenerate the manifest, which needs your yes under B4/C13. Then add `capabilities:check` to the per-pack check list so this cannot recur.
  - Done (decided 2026-11-27 on the recommendation, recorded in `DECISIONS.md`): `npm run capabilities:generate` added the one missing `"pourable"` line, and `capabilities:check` exits 0. The plan folder's `WORKING_RULES.md` and S19 stage brief now list it with the per-pack checks.
- [x] **H2. The Studio editor ignores kinetics models (checked). Fixed 2026-11-27.**
  - In `src/studio3d/studio/experiment/experimentEdits.ts:149-171`, `addPart` skips any part that has neither a chromatography nor a titration model (`if (!model && !titration) continue;`). `removePart` (around lines 278–305) also ignores `kineticsModels`.
  - Result: "Collect a Gas in a Syringe", added in the Studio, does not build.
  - Fix: `addPart` copies a part's reaction-rate model as it copies a titration model, once per experiment, and binds every copy of the part to it. `removePart` drops the model with the last part that uses it, and drops an empty `kineticsModels`. New test in `experimentEdits.test.ts` (written, not run).
- [x] **H3. The catalogue offers equipment that then fails `checkPart` (checked). Fixed 2026-11-27, with a correction below.** There are about 16 such choices:
  - the 10 mL cylinder in Transfer and in Measure Volume;
  - the 25 mL cylinder;
  - the water bottle as a dropper, as a sample and as a volumetric flask;
  - the analyte bottle as a volumetric flask;
  - the hand-warmer parts, which have no exclusions, and `propanol-bottle`.

  Causes and fix:
  - `allowedKinds` ignores capacity.
  - ~~The every-kind test does not run `capacityProblems`.~~ Correction: it does. The shipped judge (`check/shipped.ts`, `judgeGenericPart`) adds the "overfull" findings from `capacityProblems`, which is how those choices fail.
  - The comment at `src/studio3d/__tests__/acceptance.test.ts:585` ("they are not offered") is false; the test expects about 16 failures at lines 94, 155, 344, 355, 419, 431 and 597–626.
  - ~~Fix: filter the choices by capacity and by the part's needs, then turn those expected failures into "not offered".~~
  - What was done instead follows the repo's own rule (the `TEN_ML_CYLINDER` comment). A kind too small for an amount the item **starts with** is left out. A kind too small for an amount the **teacher sets** stays offered, and the Studio warns.
    - Left out with `tooSmall`, each with a reason the teacher reads:
      - the water bottle as a dropper bottle, a sample bottle or a volumetric flask, in the calorimeter and temperature-change parts (it starts with 250 mL);
      - the analyte bottle as a volumetric flask, in the indicator titration (120 mL) and the formal pH curve (125 mL).
    - `propanol-bottle` is left out of the water job with `printedLabel`.
    - `catalogue.ts` now refuses to build a catalogue that offers a kind smaller than its item's fixed starting volume (`offersOnlyWhatFits`). This cannot come back for fixed amounts.
    - Transfer Liquid now declares its cylinder and beaker against `transferVolumeMl`. The Studio warns about the 10 mL cylinder there, as it does in Measure Volume. `capacityProblems` no longer reports a starts-overfull item twice.
    - The 10 mL and 25 mL cylinder failures stay expected in `acceptance.test.ts`: those amounts are teacher-set and warned about. The false comments are corrected. The test changes were written, not run.
  - Related, fixed 2026-11-27: the titration parts offered `distilled-water-bottle` and `propanol-bottle` for the acid bottle. Both models have their contents printed on them.
    - Eight bottle jobs now leave both out with `printedLabel`: the acid, standard or sample bottle in Drop Count, Formal pH Curve, Indicator Titration, pH Curve Titration, Standardize the Permanganate (two) and the Peroxide Sample (two). The parts library was rebuilt.
    - Wash bottles keep `distilled-water-bottle`, because they hold water.
    - The eight lists in `acceptance.test.ts` were updated (written, not run).
- [x] **H4. Diluted absorbance standards appear clear (checked). Fixed 2026-11-27; shared code, approved 2026-11-27.**
  - The crystal violet and Blue #1 standards get `visualState: "clear-solution"`. That is the reducer's default for the dilute path (`src/runtime/reducer.ts:4182`), and `scripts/practice3d/parts/measuredDilution.mjs:143` passes no state for `add-water`.
  - Correction: the absorbance evidence note reported this correctly. It now has a dated line saying it is fixed.
  - Fix: the dilute path takes a new opt-in parameter, `keepVisualState`.
    - A step that sets it keeps the solution's look. Without it the default is clear, as before.
    - No 2D content sets it, so 2D is unchanged.
    - Mix a Dilution's `add-water` sets it, and the parts library was rebuilt.
  - Limit: a standard shows the stock's full colour, not a paler one. No look in the registry scales with concentration. The photometer reads the model, not the look.
  - `src/runtime/reducer.ts` is shared code. You approved it on 2026-11-27 ("Yes, record it"), and it is recorded in `DECISIONS.md`.
  - New assertion in `measuredDilution.test.ts` (written, not run).
- [x] **H5. Notebook rounding makes a correct student fail the sulfate answer (checked). Fixed 2026-11-27, in 3D code only.**
  - `src/player/evidenceFormatting.ts:3` rounds grams to 3 decimals (4 below 0.1 g).
  - A student who works from the notebook gets 246.95 mg/L against the expected 249.01 mg/L, outside the ±0.5 tolerance.
  - ~~Fix one of these: the displayed precision, the rule's tolerance, or the answer's derivation. This is shared code (`src/player`), so it needs your yes.~~
  - Fix: the displayed precision, without touching the shared formatter.
    - The new `src/studio3d/player/readingText.ts` shows a value as the 2D formatter does. It never shows fewer decimal places than the step that took the reading (its `inputStep`, such as 0.0001 g).
    - The notebook's measurements, its measurement entries and the results sheet use it. So 30.5651 g, 30.0000 g and 0.5530 g now read as they were taken, and give 0.0121 g and 249.01 mg/L.
    - The Studio's results reader has the value without its step. It takes the places from the number, to four at most.
  - Side effect, intended: any 3D reading whose step is finer than the 2D formatter now shows those places too. For example, a burette read to 0.01 mL shows "20.35 mL", not "20.4 mL" (see M11).
  - New test `readingText.test.ts` (written, not run).
- [x] **H6. Weak-acid and weak-base pH curves end before half-equivalence (checked, C28). Fixed 2026-11-27; shared code, decided on the recommendation.**
  - The curves can stop at about 7 mL, while equivalence is at 20 mL, so the experiment cannot show pKa at half-equivalence.
  - This was parked with your yes. I recommend reopening it.
  - Fix: C28 is reopened. The formal titration's decide-curve step (`src/runtime/titrationProcedure.ts`) takes an opt-in parameter, `minimumEquivalenceMultiple`. A trial that sets it is finished only once the titrant added is at least that multiple of its equivalence volume. No 2D content sets it.
    - Record an Indicator-Free pH Curve sets it from a new teacher setting, default 1.2 (24 mL for 25 mL of the 0.08 M acetic acid). Its words now say to go well past the steep change. The parts library and `S19_titration_curves.experiment.json` were rebuilt.
    - The model answers' end points (31.1, 26.1 and 24.85 mL) are already past 1.2 times their equivalence, so they are unchanged.
    - New tests in `titrationProcedure.test.ts` (written, not run). Recorded in `DECISIONS.md`.
- [x] **H7. The brass experiment's safety story contradicts itself (text conflict checked; the rest reported). Fixed 2026-11-27, decided on the recommendation.**
  - **Concentrated acid.** The text says "in a classroom your teacher does these steps", but the student's parts handle "Nitric acid, 15.8 M - fume hood only", and no part is limited to the teacher. Either give the step to the teacher or start the student from the dissolved solution.
  - **Unmeasurable volumes.** The standards need 0.625, 1.25, 8.75 and 9.375 mL, which a 10 mL cylinder graduated in 0.2 mL cannot measure. Use a pipette or burette, or round the volumes.
  - **Unsourced numbers.** The source cited for the brass numbers is not in the repo.
  - **Wavelength.** 635 nm is on the shoulder of the Cu²⁺ band, whose λmax is about 800 nm. This needs a decision or a note to students.
  - Fix, in `evidence/S19_brass_colorimetry.experiment.json` (details in `C3D_S19_BRASS_EVIDENCE.md`, "Changed 2026-11-27"):
    - The student starts from the teacher's diluted digest. The teacher dissolves the brass in the fume hood, and no student part handles the 15.8 M acid. The student still weighs the brass.
    - The standards are the 0.400 M stock and dilutions of 8 + 2, 6 + 4, 4 + 6 and 2 + 8 mL (0.320, 0.240, 0.160 and 0.0800 M), which the 10 mL cylinder can measure. No pipette or burette part delivers into a test tube. The readings and answers were worked out again from the same calibration line.
    - The evidence note now says the numbers are unsourced: they come from Emil's copper-in-brass app (C50), which is not in the repo.
    - 635 nm is kept, with a note to students: at about 800 nm the 0.400 M standard would read about 4.8.
    - It composes with no warnings, in 120 steps. `brassColorimetry.test.ts` is updated (written, not run). Recorded in `DECISIONS.md`.
- [x] **H8. The 3D hand warmer has dropped the 2D safety lines (checked). Fixed 2026-11-27.** The 3D `safetyNotes` lacked two lines that `public/labs/hand-warmer-calorimetry.json:12,14` has:
  - protective gloves;
  - "Keep ammonium nitrate away from heat and ignition sources."

  - Fix: `evidence/S19_hand_warmer.experiment.json` now says "Wear splash goggles and protective gloves." and "Keep ammonium nitrate away from heat and ignition sources, including the hot plate." Its PPE step reads "Put on goggles and gloves".
  - The S19 experiments are evidence only, not shipped (open issue 5), so no student sees this yet.
  - New test in `handWarmer.test.ts` (written, not run).

  Separately, C57 rewrote the 2D peak-reading branch (`src/runtime/reducer.ts:5229-5251`), which also affects the 2D hand-warmer lab (reported).

### Medium

- [x] **M1. Every new experiment has the same id (checked). Fixed 2026-11-27.** `experimentEdits.ts:60` set `id: "untitled-experiment"` for every new experiment. `src/studio3d/experiment/results.ts:214-219` then reported a *different* experiment's results as "changed".
  - Fix: `newExperimentId()` gives each new experiment `untitled-experiment-` plus 8 random hex digits.
  - The Studio's "New experiment" check (`Studio3D.tsx`) compares with the id set aside, so an already blank experiment is still left alone.
  - New test in `experimentEdits.test.ts` (written, not run).
- [x] **M2. A precipitation message is hard-coded (checked). Fixed 2026-11-27; shared code, approved in the recommendations.** `src/runtime/reducer.ts:2091` always says "…the white precipitate grows as you stir." It should come from the part's wording or from the product's colour.
  - Fix: each portion says its step's own wording, such as the part's "a {{word.colour}} precipitate forms". A step with none gets the message with no colour named. Only 3D parts add a reagent in portions, so 2D is unchanged. New test in `pack2Practice.test.ts` (written, not run). Recorded in `DECISIONS.md`.
- [x] **M3. Model abilities do not cover the S19 operation kinds (checked). Fixed 2026-11-27.**
  - `stepNeeds` in `src/studio3d/equipment3d/modelAbilities.ts` covers only `benchOperation` and `chromatography`. Shipped content also uses `titrationOperation` (7 files), `mixOperation` (14), `photometerOperation` (8) and `phProbeOperation` (3).
  - `abilitiesNeeded` in `specialise.ts:299-341` passes `canShow` for only pour, fill and measure-volume, which is S04's table, not S14's single table.
  - Fix: `stepNeeds` has a table for each of the four operation kinds (`OPERATION_NEEDS`): what a titration operation asks of the burette and the pH meter, what mixing asks of the vessel, the stoppered vessel and the rod, and what a photometer or a pH probe asks of the instrument and its vessel. Records, decisions and calculations need nothing.
  - `abilitiesNeeded` now adds every need `stepNeeds` gives the item in the part's steps, so the catalogue offers a kind only where the experiment check's "cannot show" finding would pass it.
  - New tests in `modelAbilities.test.ts` (written, not run).
- [x] **M4. The rainbow model answer reads an unreadable thermometer (checked). Fixed 2026-11-27.** The answer read the glass thermometer "at eye level", but C58 says that thermometer cannot be read.
  - Fix: in `evidence/S19_equilibrium_rainbow.experiment.json` the bath check now asks for the temperature the teacher gives, and the model answer records it that way and says the scale cannot be read on screen.
  - New expectations in `equilibriumRainbow.test.ts` (written, not run).
- [x] **M5. The kind noun is lowercased wrongly (checked). Fixed 2026-11-27.** `kindNoun` (`specialise.ts:89-93`) lowercased the last word of the label, so "0.100 M NaOH" became "naoh".
  - Fix: a label that ends in a formula or symbol gives the last plain word of the id instead, so `naoh-bottle` is "bottle".
  - A scan of the catalogue found that this changes only `naoh-bottle`.
  - New expectations in `specialise.test.ts` (written, not run).
- [x] **M6. Some wording is fixed, and the proof is partial (reported). The proof is fixed 2026-11-27; the two limits stay as reported.**
  - Formula inputs can only be the part's existing needs.
  - The calculation part's wording ("Calculate Hardness", "mg/L as CaCO3") is fixed.
  - The made-up-wording proof covers only 2 of the 6 S05 parts.
  - Fix: `specialise.test.ts` gives the other four parts (filtering, drying, heating and reweighing, and the calculation) made-up labels, kinds, wording and materials. It checks that none of the defaults is left in what a student reads, and that each made-up part still completes the part check, as the parts check plays it (its stand-ins' names its own). Written, not run; a narrow scratch run of the same checks passed.
  - The proof found one real gap. The heating part's two recovery steps quoted the default labels (the beaker labelled "Unused Sample"), so after a teacher relabelled the containers the step and the bench named them differently.
    - A new placeholder, `{{label.x}}`, gives a bench item's label as written (`specialise.ts`), and the steps quote it.
    - "Return the rest to Unused Sample" is now "Return the rest to its labelled beaker", like the product's step.
    - With the defaults, the steps now quote the full label, "Unused Sample — unheated".
  - These four parts name their items by kind ("the ring stand"), so a teacher's label renames only the bench item, and a kind's noun replaces the old kind's. Both are correct.
  - Left as reported:
    - formula inputs remain the part's needs;
    - the calculation part's own title and learning goal still name hardness in mg/L as CaCO3, and the test records this. A teacher's formula and wording change the step itself.
- [x] **M7. The document check misses limits (reported). Fixed 2026-11-27.**
  - It does not enforce the catalogue's min/max on values.
  - Capacity is checked per part, never summed across parts that share a vessel.
  - Hand-typed derived constants, such as 32.25, remain in the rules.
  - Fix, limits: compose refuses a part's value outside its setting's limits, and a setup field that would let the teacher set one outside them (`limitProblems` in `compose.ts`). The parts library hands each part its settings with their limits (`connections.ts`).
    - The S19 weighing experiment's aliquot field was wider than the part allows, and is now held to it.
  - Fix, shared vessels: a rule may name the vessel it guards (`vessel`).
    - Compose refuses a rule whose limit passes what that vessel holds.
    - The experiment check works out what the parts' steps put into the vessel besides the rule's fields. It reports a rule that adds less than that (`rule-short`).
    - The Studio's rule editor offers the vessel.
  - The hand-typed constant was wrong. The three shipped experiments' receiving-flask rule added 32.25 mL; the run puts 37.25 mL in besides the fields, so it now adds 37.25. The check now catches a wrong constant like this one.
  - New test `ruleLimits.test.ts`; `milestoneA`, `milestoneB`, `experimentSetup` and `acceptance` updated (written, not run).
- [x] **M8. The S20 agreement test is half done (helpers checked). Fixed 2026-11-27.**
  - It checked only that step changes are inside the contract, not the reverse, and only the branches the 3D experiments reach.
    - Fixed (`effectAgreement.test.ts`): the other direction is checked too. A part of the state a step kind's contract allows, which no step of that kind changes in any run, is listed (`unusedDomains`).
    - Fixed: each step is named by the branch of `deriveActionEffectContract`'s chain it takes (`branchOf`). The 2D labs that hold the branches no 3D experiment takes are played too (`WIDER`), by the same rules. The branches no shipped step takes (`unreachedBranches`) and the disagreements only the 2D labs show (`widerDisagreements`) are listed.
    - The lists live in `golden/effectAgreement.json`, and the test fails both ways against them, as against `KNOWN`. The file is not written yet: its first run needs `UPDATE_GOLDEN=1`, and tests are run only when you ask. Read the lists it writes before keeping them.
  - Duplicated test helpers remain, although the evidence note says none do:
    - `stopperHandOn.test.tsx:24` (`readPublic`) and `:46` (`errors`) duplicate `support/publicFiles.ts:13` and `support/experimentLibrary.ts:33`;
    - `clone` is duplicated in `equipment3dRegistry.test.ts:11` and `modelAbilities.test.ts:18`.
  - Fixed 2026-11-27: `stopperHandOn.test.tsx` imports `readPublic`, `errors`, `evidence` and `labOf` from the support files, and `clone` is in `support/clone.ts` only.
- [ ] **M9. The S18 bench-weight warning is unmeasured (reported). The wording is fixed (2026-11-27); measuring is still decision 7 in section 3.** The warning is live, but its weight lines were never measured, and the message does not say they are provisional. C17 said to measure first.
  - Fix: the heavy-bench message now ends "These lines are provisional: how fast a bench draws has not yet been measured on a student's device." (`PROVISIONAL_LINES` in `checkExperiment.ts`); `benchCost.test.ts` expects it (not run).
  - Decided 2026-11-27 (recorded in `DECISIONS.md`): the warning stays live with this wording. Measuring stays open; it needs a browser run on a student laptop.
  - Decided 2026-11-28 (recorded in `DECISIONS.md`): measuring is deferred until you have a student laptop to run `S18_measure.html` on. It stays open.
- [x] **M10. S13 sharing has gaps (reported). The size checks are fixed (2026-11-27); the flag decided 2026-11-27 and hosting deferred 2026-11-28 (decision 6 in section 3).**
  - Open: share links do not work in default builds: `VITE_STUDIO_3D_V1` defaults to false, so `#/3d/open` goes to the 2D home.
  - Fixed: the file size is checked only after `file.text()` has read the whole file. Now every file the 3D app reads (a shared experiment, results, an experiment, a Studio import) is refused by its `file.size` before it is read (`experiment/fileLimits.ts`).
  - Fixed: there is no limit on the number of parts or steps. `documentShapeProblems` now refuses more than 100 parts, 100 groups of lab steps or 400 lab steps (the largest experiment so far has 24, 7 and 32), before it looks at them, and the Studio's add-part and add-steps edits refuse to go past the same limits. New test in `experimentDocument.test.ts` (written, not run).
  - Decided 2026-11-27 (recorded in `DECISIONS.md`): the flag stays off by default, and the share dialog now says the link needs a copy of Lab Studio with 3D turned on. Where shared experiments are hosted is still open.
  - Decided 2026-11-28 (recorded in `DECISIONS.md`): hosting is deferred until 3D is on by default, and it comes back with that decision.
- [x] **M11. Titration and heating technique fidelity (reported). Four of five fixed 2026-11-27; the pump fixed 2026-11-28 with your yes.**
  - Burette resolution is inconsistent: 0.01 mL in one place and 0.05 mL in another.
    - Fixed: every burette reading is recorded to 0.05 mL, the catalogue's precision (C24), in the steps' text and in the entry's step (`titrationSteps.mjs`).
  - Conditioning is a single 1 mL pour straight into the open top, with no funnel and no draining.
    - Fixed: the titrant goes in through the filling funnel, the funnel comes out, and the portion drains through the stopcock and tip into the waste beaker (`burettePreparation.mjs`).
  - There is no pipette pump, and no "no mouth pipetting" warning.
    - Fixed: every step that draws into a glass pipette says "Never pipette by mouth." This covers the titration, peroxide, pH-curve and drop-count parts; Beral and dropping pipettes have their own bulbs.
    - Was open: the pump needs a new 3D model, so it waits for the model work.
    - Correction 2026-11-27: the model already exists. `pipette-pump` is in the catalogue (decided 2026-10-02), with `tools/blender/equipment/pipette_pump.py` and `pipette-pump.glb` (since `f3fd8af`). The 10 mL graduated pipette's model has the `graduated-pipette-pump-seat` anchor. Dilute a Stock Solution (`dilution.mjs`) already has the student fit the pump and gates its fill on it. The four parts use the same pipette: the measured acid in Standardize the Permanganate, the sample and acid in Titrate a Hydrogen Peroxide Sample, and the aliquot in the pH curve and the drop count. No new model is needed. What is left is a content choice, waiting for you:
      - Dilute's pattern, a "Fit the pipette pump" step with the draws gated on it, does not survive repeated trials. Every experiment runs these parts several times on one shared pipette, so in trial 2 the pump is already seated. The 3D bench keeps seated a part that a later step needs seated (`seatNeededLater`, `stepRules.ts`), so the second fit step could never be done.
      - What works for any number of trials: the pump starts seated on the pipette on each part's bench, as the burette starts in its clamp, and every draw into the pipette and delivery from it requires it seated (`requiredAttachmentState`). For the compiler to bind the pump, a step must name it in a role. `content:check` refuses a role the step's atom does not list, and only the fit atom lists `pipette-filler`. So this needs `pipette-filler` added as an optional role of `atom.measure.variable-volume` and `atom.transfer.measured-liquid` in `src/domain/registry-src`. That is shared data, not runtime code, but it needs your yes.
      - Without a shared change: each trial gets a fit step and the draws stay ungated. From trial 2 on, the student lifts the pump off the pipette and seats it again.
    - Fixed 2026-11-28, with your answer "Pre-seated, gated (atoms)" (recorded in `DECISIONS.md`):
      - `atom.measure.variable-volume` and `atom.transfer.measured-liquid` list `pipette-filler` as an optional role (`src/domain/registry-src/atoms/measurement.json`); `atomRegistry.json` and `docs/atomic-steps.md` are regenerated. No 2D content binds the role.
      - The four parts start the pipette on the bench with the pump seated in its `graduated-pipette-pump-seat` (`pipetteWithPump` in `titrationSteps.mjs`). The pipette is on the bench, not the tray, because the 3D bench draws a seated part only on a holder that is on the bench.
      - Every step that draws into the pipette or runs it out names the pump as `pipette-filler` and requires it seated (`requiredAttachmentState: "attached"`, with both instance ids): the sample and acid in the peroxide part, the acid in the standardization, and the aliquot in the pH curve and the drop count. Each part gains a job for the pump (`catalogue.json`: 50 parts, 288 jobs).
      - The steps' text says the student draws "with its pump", and still says never to pipette by mouth.
      - The S19 experiments put the pump on their benches, fitted on the pipette, and map it in every trial that uses the pipette (7 in the peroxide experiment, 6 in the fruit juice one).
    - Found while building it, and fixed with your yes ("Yes, fix the pairing", 2026-11-28, recorded in `DECISIONS.md`): with two pipettes on one bench, the shared runtime seated both starting pumps on the first (`deriveLegacyAttachments`), so a part added twice could never draw in its second copy. A starting item now goes to the first holder whose fitting is still free. A static comparison of all 140 shipped starting benches found none paired differently.
    - Tests in `peroxideTitration.test.ts`, `fruitJuiceTitration.test.ts` and `studio3d.test.ts` (written, not run). The pump was not checked in the browser, under the validation policy.
  - Heating's "constant mass" is the same value twice.
    - Fixed: the second heating sets no mass. The second cooled weighing reads the bench as the first heating left it, so the mass is constant because nothing more was lost (`thermalDecomposition.mjs`).
  - The heating calculation uses the planned sample mass, not the measured one.
    - Fixed with your yes (2026-11-27, recorded in `DECISIONS.md`): the shared reducer's `carbonateMassLossComposition` takes an opt-in `sampleMassFrom: "weighings"`. With it, the sample mass is the loaded crucible less the empty one (`emptyMassMeasurementId`), and Heat and Reweigh sets it. Without it, the template reads the planned `sampleMassG` as before, so 2D is unchanged. Tests in `runtime.test.ts` and `pack2Practice.test.ts` (written, not run).
    - The analytical balance now reads 0.0001 g in Heat and Reweigh and in Weigh a Solid, as the Models item below asks.
  - The titration experiments' played step totals change, so their tests' expected totals were updated (written, not run).
- [x] **M12. Sulfate procedure fidelity (reported). Fixed 2026-11-27.**
  - Fixed: simplifications are not disclosed to students: no HCl, no digestion, no ignition. The experiment's description now says the sample is not acidified, the precipitate is not digested and the solid is dried in an oven, not ignited, and that a laboratory analysis does all three.
  - Fixed: the "Barium waste" safety step does not exist. The experiment now ends with a "Clean up" group with one step, "Put the barium waste away":
    - the leftover barium chloride and the filter paper with its solid go into the container labelled "Barium waste";
    - nothing that held barium chloride goes down the sink;
    - the student then washes their hands.

    It is a record step, so it changes no amounts. The experiment plays 60 steps.
  - Fixed: the help text cites "Investigation 3". The drying part's default help and the sulfate experiment's help now read "Dry for 10 to 15 minutes; the second stage is 5 minutes." The 2D hard-water demo, which is Investigation 3, keeps its wording.
  - The experiment used the teacher's value rather than S17's worked-out mass, because no source gave the barium chloride solution's strength.
    - Fixed, on your instruction to find the closest strength for a high-school AP Chemistry experiment (2026-11-27): 0.10 mol/L. Santa Monica College's general-chemistry gravimetric sulfate experiment (LibreTexts) adds 25 mL of 0.1 M barium chloride, and a second gravimetric-sulfate handout uses 50.0 mL of 0.10 M. A general chemistry course is the level of AP Chemistry.
    - The source is `general-chemistry-barium-chloride` in `chemistry/reactions.json`, which is now the barium chloride's default.
    - The teacher now sets the sulfate in the sample, 250 mg/L by default. The barium sulfate's mass is worked out from it, the sample volume and the 0.10 mol/L reagent.
    - Tests in `milestoneB.test.ts`, `workedOutMass.test.ts` and `chemistry.test.ts` (written, not run).
  - The text changes alter the sulfate experiment's compiled `sha256` in `src/studio3d/__tests__/golden/labs.json` (its end state should not change). Re-recording it needs `UPDATE_GOLDEN=1` and a test run, so it was not done under the validation policy.
- [x] **M13. Rate and extraction models (reported; two points are inferences). Fixed 2026-11-27, the last four with your yes.**
  - **Marble rate:**
    - the plateau is 70 mL, against about 310 mL in theory;
      - Fixed: the marble is 0.29 g, not 1.3 g, so the plateau matches the theory. 0.29 g of calcium carbonate is 0.002897 mol at 100.0869 g/mol. That gives 70.9 mL of carbon dioxide at 25 °C and 1 atm (RT/p = 24.47 L/mol, CODATA 2022), with the acid in excess. The gas part and the S19 marble experiment both use 0.29 g and 70.9 mL.
    - the syringe shows 0.1 mL resolution on a 1 mL syringe;
      - The gas series was rounded to 0.1 mL in the shared `src/runtime/calculations.ts`.
      - Fixed with your yes (2026-11-27, recorded in `DECISIONS.md`): gas-syringe kinetics models take an opt-in `readingStepMl` (`src/domain/types.ts`, validated in `src/domain/validation.ts`). A model that names it is read to that step; any other is rounded to 0.1 mL as before, so 2D is unchanged. The gas-collection part and the S19 marble experiment set 1 mL, the gas syringe's catalogue precision and its model's minor graduation (`gas_syringe.py`), and the record step says to read to the nearest 1 mL mark. Test in `kineticsModels.test.ts` (written, not run).
    - the "initial rate" is about 58% of the true slope.
      - Fixed: the rate is read over the first 5 s, the first reading time, not 15 s. Over 15 s the 6 M run's average is about 58% of the slope at time zero. The S19 experiment's model answers are now 2.0, 3.4 and 4.6 mL/s, with the volumes read to 1 mL (4.7 with 0.1 mL readings; `marbleStatue.test.ts`, written, not run).
  - **Extraction:**
    - acetaminophen's solubility looks questionable (inference);
      - Checked against a source: 9.45 g per kg of ethyl acetate at 25 °C (Granberg and Rasmuson, J. Chem. Eng. Data 1999, 44, 1391). 25 mL of ethyl acetate holds about 0.21 g.
      - Fixed: the extraction and solvent-recovery parts, played alone, now hold 0.16 g of acetaminophen instead of 1.2 g.
      - The S19 Quick Ache Relief experiment dissolved 1.2 g of acetaminophen in 20 mL, about six times too much.
      - Fixed on your decision (2026-11-27): 0.25 g of the powder, 0.20 g of acetaminophen, in 25 mL of ethyl acetate. 0.20 g needs 21.2 g (23.5 mL) of ethyl acetate, so the teacher's settings now allow 0.1 to 0.25 g of sample and 24 to 25 mL of solvent. The acidic component's model value is 0.0125 g, 5% of 0.25 g, and the model answer and evidence follow. `quickAcheRelief.test.ts` expects 0.2 g and 0.0125 g, still 80% and 5% (written, not run).
      - An inference, not checked: acetaminophen dissolves better in water (14.9 g per kg) than in ethyl acetate, so the hydrogen carbonate wash would also take much of it.
    - Separate Two Layers works only for solvents lighter than water;
      - The shared reducer accepted only "aqueous below organic" (`reducer.ts` `extractionIdentity`).
      - Fixed with your yes (2026-11-27, recorded in `DECISIONS.md`): it also accepts "organic-below-aqueous-confirmed" when the organic density is the greater, and either order only when the densities agree. The notebook names the order confirmed. The 2D route's note, hint and notebook text are unchanged.
      - The part offers both orders, and the lower layer's volume is a new setting, `lowerLayerVolumeMl` (the wash's when water is below, the organic solution's when the solvent is denser), which the drain and the lower receiver's capacity use. The organic density may now be up to 1.6 g/mL. The S19 Quick Ache experiment sets the lower layer to its wash.
      - Test in `quickAcheRelief.test.ts`: the part played with a denser organic layer completes with "organic below aqueous" and stops with the other order, and the shipped lighter solvent refuses "organic below aqueous" (written, not run).
    - cobalt chloride shows no colour change;
      - The tube stressed with solid sodium chloride showed no change, and that is physically honest, since sodium chloride barely dissolves in ethanol.
      - Fixed on your decision (2026-11-27): the chloride trial uses the 2D lab's 12 M HCl dropper bottle and turns blue. Concentrated hydrochloric acid turns the pink complex violet, then blue, mainly [CoCl4]2- (RSC Education, "The equilibrium between two coloured cobalt species", Nuffield Foundation and RSC).
      - The rainbow's violet is now the unstressed stock's own: a 3 mL portion kept by a new part, Keep a Portion of an Equilibrium Mixture (`equilibrium-portion-3d`, `scripts/practice3d/parts/equilibriumPortion.mjs`), in the display's sixth place.
      - Safety: the 2D lab's "12 M HCl requires teacher approval and small, dropwise additions while stirring" (without the ammonia the 3D experiment does not use), and RSC's hazard, that it causes severe skin burns and eye damage and may irritate the airways (CLEAPSS HC047a). The cobalt approval step covers the acid.
      - The model answers that named sodium chloride and its violet now name the acid's blue and the stock's violet. Tests in `equilibriumRainbow.test.ts` (87 steps, a fourth known copied-whole warning, the stock tube violet and the acid tube blue), `acceptance.test.ts`, `catalogue.test.ts`, `experimentEdits.test.ts` and `lab3d.test.ts` (written, not run).
    - the vent timing is wrong.
      - Fixed: the funnel is vented at once after the first inversion, with the funnel still inverted, and then now and then while mixing. A last vent follows until no more gas escapes. The source is Nichols, Organic Chemistry Laboratory Techniques, 4.6 "Step-by-Step Procedures for Extractions", steps 8 and 9 and its safety note. Before, the funnel was vented only once mixing was done (`liquidExtraction.mjs`).
- [x] **M14. Conservation is warning-only, with known unowned leaks (reported). Fixed 2026-11-27.**
  - chromatography: 1 mg of dye and 0.005 mL;
  - precipitation: 0.8987 g of salt;
  - the waste beakers;
  - the cobalt portions.
  - Decided 2026-11-27 (recorded in `DECISIONS.md`): it stays a warning until each leak is owned, then becomes blocking for 3D. The leaks are in the long-work group.
  - Fixed: each leak is traced to the shared runtime and named in `KNOWN_GAPS` (`check/conservation.ts`):
    - "copied-whole". Where the reducer cannot share a transfer out by volume (`canConserveOrdinaryContent`), it gives the receiver a copy of the source's contents at the poured volume and takes only the volume from the source. This explains the dye, the cobalt portions and the carbonate salt. The salt's step is likely refused because its id names a precipitation; that was read from the source, not run.
    - "spot-unrecorded". The spot takes its volume from the capillary and records none on the paper.
    - "waste-drops-solid". `mergeContents` keeps a non-empty receiver's own solid mass and drops the pour's.
  - `knownGap` matches each gap by its action, line, direction and the items that lost and gained. A match stays a warning, and its message says it is the runtime's known gap. Any other material that appears or vanishes is now an error, which fails the check and stops sharing. 2D is not affected. The gaps' fixes belong in `src/runtime`, which needs your yes.
  - Also found: Heat and Reweigh's two warnings were not a leak. The heat step had never declared its change. `isDeclaredChange` now declares a "heat-crucible" step with a `residueMassG`: the solid lost as gas, and the residue named as sodium carbonate. The part now plays with no warning.
  - Tests in `acceptance.test.ts`, `bondingUnknownSolids.test.ts`, `equilibriumRainbow.test.ts` and `hardWaterAnalysis.test.ts` (written, not run).
- [ ] **M15. The S19 packs are unverified on screen and unshipped (shipping checked).**
  - No S19 pack had its 1536×864 browser look.
  - The experiments live only in `evidence/S19_*.experiment.json`.
  - The hard-water S19 experiment was built by an uncommitted scratchpad generator.
  - Decided 2026-11-27 (recorded in `DECISIONS.md`): the S19 experiments stay as evidence only. The generator is now `scripts/practice3d/makeHardWaterAnalysisEvidence.py`, and it writes the evidence file byte for byte. The browser look is still unchecked.
  - Decided 2026-11-28 (recorded in `DECISIONS.md`): the browser look is deferred until the S19 packs ship. It stays open.

### Low

- [x] **Auto-play (checked). Fixed 2026-11-27.** It sends `origin: "keyboard"` intents and does not call `stepRules.stepFlow`. The reducer still enforces prerequisites and the configuration lock (`reducer.ts:8314`, `:8420`).
  - Fix: it sends `origin: "programmatic"`, as the step card's buttons do; nothing in the runtime reads the origin.
  - At a record, calculation or timed-series step it now asks `stepFlow`, as the card does. Where the runtime would take the step but the card's button stays off, it undoes the try and stops with "cannot perform", saying why.
  - This found a real fault: three steps of the temperature-change part could never be done from the step card:
    - switch the stirrer on;
    - switch it off;
    - read the highest or lowest temperature.

    The part is `temperature-change-3d` and its practice, used by the S19 hand warmer. Fixed in `stepRules.ts`, and the card's button says "Switch the stirrer on" or "Switch the stirrer off".
  - New tests in `stepRules.test.ts` and `handWarmer.test.ts` (written, not run).
- [x] **Checking and resolution (all four fixed 2026-11-27):**
  - [x] `lostResults` in `checkPart` uses `nodeId ""`. Fixed: it reports the steps that recorded the lost result.
  - [x] the c3d resolver skips `checkedTechnique` validation. Fixed: `checkedTechnique` is its own module (`experiment/checkedTechnique.ts`). The checker's resolver (`check/shipped.ts`) uses it as the app's does, for catalogue techniques, specialised ones and 2D fallbacks. New test `checkedTechnique.test.ts` (written, not run).
  - [x] `check.mts` imports a `__tests__` support file. Fixed: it uses `shippedModelAnswers` in `src/studio3d/check/shipped.ts`.
  - [x] conservation is checked per step, not per action. Fixed: auto-play reports each runtime action it keeps (`afterAction`), and the experiment check compares the ledger after each one.
    - It still reports each step's totals as before.
    - It then reports a change inside a step, or while the items were set out, that the step's totals do not show.
    - The shipped experiments' findings are unchanged. New test `autoPlayActions.test.ts` (written, not run).
- [x] **Editor (two of three fixed and one decided 2026-11-27):**
  - [x] the "older kind" notice shows on imported labs. Fixed: the notice and the "Flattened" badge show only for a draft with steps copied from a technique (`isFlattenedDraft` in `flowModel.ts`). New test in `studio3d.test.ts` (written, not run).
  - [x] "Preview from here" is offered for parts only. Fixed: a group of lab steps has it too, and the preview starts at the group's first step (`previewStart` in `ExperimentPreview.tsx`). New test in `experimentEdits.test.ts` (written, not run).
  - [x] `instrumentInstanceId` is cleared only on the generic placement path. Decided: no change.
    - Several reducer paths move an item out of the oven and keep the id.
    - Every reader ignores it unless the item is in an oven (`runtimeToScene.ts:381`, `reducer.ts:1896` and `:2806`), so nothing reads a stale one.
    - Clearing it everywhere would change the shared reducer for no visible effect. Recorded in `DECISIONS.md`.
- [x] **Models. Fixed 2026-11-27.**
  - the 10 mL cylinder's foot is oversized;
    - Fixed: 48 mm across its corners, was 52 mm. Eisco Labs lists its 10 mL class B hexagonal-base cylinder (CH0345A10) with a 1.9 in (48 mm) base, the one 10 mL foot size found in a catalogue. The registry footprint radius is now 24 mm.
  - the 125 mL flask's scale stops at 100;
    - Fixed: the scale runs 50 to 125 mL in 25 mL steps, as Corning gives for cat. no. 4980-125. The 125 line is short and unnumbered, like the shared approximate scale's other odd steps; the "125 mL" print names it.
  - the 250 mL flask cites no catalogue entry;
    - Fixed: it cites DURAN 21 216 36 for its 85 x 85 x 145 mm body, as a distributor lists it,, and Corning 4980-250 for its 50 to 200 mL scale. Its 34 mm neck is still the model's own. The geometry is unchanged.
  - the analytical balance reads 0.001 g.
    - Fixed: every 3D weighing on it reads to 0.0001 g. Heat and Reweigh's and Weigh a Solid's `inputStep` is now 0.0001, which is also the default in `common.mjs`. The model's display was already blank, so only its docstring changed, and it is no longer called a milligram balance.
    - This overrides the earlier instruction to leave Heat and Reweigh's crucible weighings at 0.001 g, because this review asks for the change (recorded in `DECISIONS.md`).
  - All four went through the Blender pipeline: built with `--review`, packed, and validated against every pack that holds them (exit 0). I looked at each review render: the 10 mL foot is in proportion, and the 125 mL scale reaches 125.
- [x] **Chemistry text (two of four fixed and one decided 2026-11-27; the fourth decided and fixed in the 3D text 2026-11-28):**
  - [x] "0.1 M" is shown where 0.100 M is meant. Fixed: a setup value written before " M" in a step's text is shown to three significant figures (`stepTextValue` in `repairs.ts`), so Dilute's stock reads "0.100 M". New test `stepTextValue.test.ts` (written, not run). The bonding safety note's "0.1 M", copied from 2D for qualitative reagents, is left as it is.
  - [x] Ka is inconsistent (1.8e-5 vs 1.753e-5). Needs a decision: the shared `src/runtime/titrationProcedure.ts:19,23` pins 1.8e-5 for the formal weak-acid and weak-base contexts and refuses any other value, so 1.753e-5 everywhere needs a shared-code yes. The other way is to use 1.8e-5 in `indicatorTitration.mjs` and `phCurveTitration.mjs`. Decided 2026-11-27: no change. Each 3D titration keeps its 2D source lab's value, which the equality tests require, and the difference is 0.01 in pKa. Recorded in `DECISIONS.md`.
  - [x] the crystal violet ε may be half the literature value (inference);
    - Checked 2026-11-27, confirmed. No file states an ε. The readings the 3D parts use, 0.19 at 5 µM up to 0.95 at 25 µM, are 2D's "teacher-approved simulator calibration profile" (`public/techniques/crystal-violet-spectrophotometer-calibration.json`, copied into the rate-law lab). In a 1 cm cuvette they imply ε = 3.8 × 10⁴ L mol⁻¹ cm⁻¹. The 3D parts set 590 nm (C21, `photometerSteps.mjs`).
    - The literature at 590 nm is 87,000 in water (Wikipedia; Chemodex) and 112,000 at 590.2 nm (PhotochemCAD, after Zollinger 1987). So the readings are 44 % and 34 % of those values. The sources are recorded in `C3D_S19_ABSORBANCE_EVIDENCE.md`, "Where the numbers come from".
    - Not changed: the readings are shared with 2D. There are three ways to make the pair agree:
      - keep both values, and say on the 3D reading that it is the teacher's simulator profile, read off the peak (3D text only);
      - move the 3D default wavelength off the peak, which needs a cited spectrum and reopens C21;
      - raise the 3D readings to 590 nm's (0.44 at 5 µM, 2.2 at 25 µM), which leaves 2D's profile and puts the upper standards out of a reliable range.
    - Decided 2026-11-28 (recorded in `DECISIONS.md`): the first way. The readings are unchanged. The absorbance help in `photometerReading.mjs` and `timedReading.mjs`, and the descriptions of `S19_cv_calibration.experiment.json` and `S19_cv_fading.experiment.json`, now say the readings are the teacher's simulator calibration profile, read at 590 nm, crystal violet's peak, where real crystal violet absorbs more strongly. The parts library was rebuilt (only `catalogue.json` changed). New test in `photometer.test.ts` (written, not run).
  - [x] the cited atomic-weight sources disagree (CIAAW vs IUPAC 2007). Fixed: the sulfate experiment's constants cite the IUPAC 2007 table, as `chemistry/substances.json` does, with the same sums (96.0626 and 233.3896 g/mol, rounded to 96.06 and 233.39).
- [x] **Content. Fixed 2026-11-27.** The vacuum pack dropped the 2D practice-yield steps without a note.
  - Fix: `C3D_S19_VACUUM_EVIDENCE.md` lists the five 2D steps under its known limits. It says what porting them needs and that it waits until the experiment ships (M15).
- [x] **Scripts. Fixed 2026-11-27.** Four orphan compatibility modules remain in `scripts/practice3d`: `dryingPractice.mjs`, `filtrationPractice.mjs`, `hardWaterCalculationPractice.mjs` and `measuringVolumeTwin.mjs`.
  - Fix: deleted. Each only re-exported a `parts/*.mjs` module, and nothing imported them.

---

## 3. Open issues and decisions that need your answer

1. **Regenerate the capability manifest** (B4/C13), as in H1. Done 2026-11-27 (H1).
2. **Review the shared-code changes made without a personal yes.** These are:
   - C29–C58 and C61/C64, made under the 2026-11-24 standing instruction;
   - the titration changes to `checkPart` and auto-play;
   - the weighing change to `conservation.ts`;
   - S06's `action.formula` type;
   - S03's validator relaxation, which applies to every caller.

   I recommend an explicit review of C29–C65.

   Prepared 2026-11-28 for that review: `C3D_SHARED_CODE_REVIEW_PACKET.md`. For each change, and for the shared changes approved during this review, it gives the commit, the files, what the change does, whether 2D output changes and what to look at, ordered by risk to 2D. Two changes can move 2D: C57's peak reading (the 2D hand-warmer technique names its curves) and S03's validator relaxation. The review itself is still yours.
3. **Record the missing decisions in `DECISIONS.md`.**
   - A2: confirm it and record it.
   - C65's fingerprint rewrite, which was made without a specific yes.
   - The 2026-11-11 approval of the `usePlayerRuntime.ts` `startState` change (S09, commit `596d2a8`).
   - Done 2026-11-27: all three are rows in `DECISIONS.md`, as facts, beside the rows for the decisions taken on the recommendations.
4. **Reopen C28** (H6)? Done 2026-11-27: reopened and built (H6).
5. **The S19 experiments:** ship them to `public/labs-3d`, or keep them as evidence only? Also commit or retire the scratchpad hard-water generator. Decided 2026-11-27: evidence only; the generator is kept as `scripts/practice3d/makeHardWaterAnalysisEvidence.py` (M15). Decided 2026-11-28: their browser look is deferred until they ship.
6. **S13 sharing:** decide where shared experiments are hosted, and whether `VITE_STUDIO_3D_V1` should default on. Decided 2026-11-27: the flag stays off and the share dialog says so; hosting is still open (M10). Decided 2026-11-28: hosting is deferred until 3D is on by default.
7. **S18:** measure the bench-weight lines before the warning stays live (C17). Decided 2026-11-27: the warning stays live with its provisional wording; measuring is still to do (M9). Decided 2026-11-28: deferred until a student laptop is available.
8. **Conservation:** keep it as a warning, or make it blocking once the leaks in M14 are owned? Decided 2026-11-27: blocking for 3D once the leaks are owned (M14). Done 2026-11-27: the leaks are named as the runtime's known gaps, and any other material that appears or vanishes is an error (M14).
9. **Unanswered stage questions:**
   - S08: should `scopedReference` be exported?
   - S10: items 1 and 3.
   - S14: runtime equipment names.
   - S15: evidence problems 3, 5, 7 and 8.
   - S16: questions 2 and 3. The `extensionScope` collision has happened, and there is no test for `buildRegistries`.
   - The 29 equipment-name tests still in `src/runtime`: moving them out was never put to you.
   - S12 friction items 1–4 and 6–10, and S11 friction items 9, 11, 12, 13 and 15, were never carried to `NEXT_SESSION.md`.
   - Decided 2026-11-27 (rows in `DECISIONS.md`): S10 items 1 and 3; S15 problems 3, 5, 7 and 8, kept as known limits; S16 question 2 (yes; the rule is in the plan's `WORKING_RULES.md`) and question 3 (no test for now). The S11 and S12 frictions are now item 8 of the plan's `NEXT_SESSION.md`. Still yours, because each moves shared code: S08's `scopedReference` and S14's runtime equipment names (the 29 in `src/runtime`).
   - Decided 2026-11-28 (rows in `DECISIONS.md`): S08 and S14, no change. The scoping notes are in `C3D_SHARED_CODE_REVIEW_PACKET.md`, section D. Each would move code that every 2D lab runs, and proving 2D unchanged would need tests that run only on your request. Neither changes behaviour.
10. **About 142 failing tests across the whole suite are untriaged.** S20 ran the whole suite, against the validation rules. Triaging them needs your explicit request under the validation policy. Decided 2026-11-28: triaged in a session of its own, which runs the suite once, writes a report and changes no code. It is proposed as a session for you to start. Done 2026-11-28 at your request, for 3D only: the suite ran once on Node 24.18.0 (the default Node 23.3.0 cannot start it). 150 of 2264 tests failed and 10 test files failed to load. 24 of the failures were 3D, all new since S20, in 11 groups, with a twelfth found in a later narrow run. All twelve are fixed and committed (`322d5b3` to `1ad84d2`), each fix with your decision where one was needed. The other 126 failures and the 10 load failures are outside the 3D paths and stay untriaged on your instruction ("Do not deal with 2d at all. The 3d is the main focus."). After the fixes only the 16 changed 3D test files were re-run, not the whole 3D suite. The record is `C3D_TEST_TRIAGE_2026-11-28.md`.
11. **There are 296 unpushed commits**, which is a single-machine risk. Pushing needs your word (B8). Done 2026-11-28 with your word: 303 commits pushed as a fast-forward, `d77938a..33aa6c7`.
12. **The stale seat-B branch `claude/c3d-C1-oven`:** delete it? Checked 2026-11-27: it is merged (`43285e4`), and it is still checked out in seat B's worktree, `tmp/lab-studio-3d-b`. That worktree would have to be removed before the branch can be deleted. Done 2026-11-28 with your word: the worktree was removed (not forced) and the branch deleted with `git branch -d`. Removing it also emptied this checkout's `node_modules`, which seat B's linked to. It was reinstalled the same day with your yes, without a lockfile. `@xyflow/react` 13, a new major version that `latest` now picks, breaks `tsc`, so 12.12.1 is held in `node_modules` only (`package.json` unchanged). Since `b0a2bcc` (2026-11-28) `package.json` gives `@xyflow/react` a `^12` range, with a row in `DECISIONS.md`. There is still no lockfile and no Node version pin.

---

## 4. Stale documents

**Done 2026-11-27.** Each document below was checked against the current files and brought up to date. The `reference/` and `status/` files and `NEXT_SESSION.md` are in the plan folder (`tmp/lab-studio-3d-plan`), which git ignores, so those edits are on this computer only. The evidence notes keep what they said; each correction is a dated note beside it.

- [x] `reference/CODE_MAP.md` predates S07. It is missing the 245 atoms, the three experiments and the 47 models.
  - Fixed: dated as brought up to date at `e4bebd0`. Old counts are kept, marked "at S00", beside today's: 250 atoms, the four shipped experiments (the sulfate one plays 60 steps since M12), 75 models (4 of them scenery), 74 of 86 roles with a model for every kind. It now has how an experiment is made since S07, the Studio's experiment mode, today's parts library, the routes since S13, and a "Later stages" section that points to each later stage's files and evidence.
- [x] `reference/COVERAGE.md` is stale for the temperature pack and has misleading lines.
  - Fixed: regenerated by `scripts/practice3d/coverage.mts`. The script had stopped, because its pack list still named the hand warmer and marble kinetics, which are now parts. The "temperature-time" pack is gone from the list, and the marble note gives the rates the parts give (2.0, 3.4 and 4.6 mL/s over the first 5 s).
- [x] These status files are stale:
  - `status/S20.md` says C1 is open;
  - `status/S20-agreement.md` gives the wrong count (it is 18 now);
  - `status/C1.md` still says "merge";
  - `status/S09.md` says the next step is S10;
  - `status/S06.md` keeps a closed question.
  - Fixed: each has a dated log line. C1 is merged (`43285e4`). The agreement list has 18 lines since C65. S10 is done (`3f4372e`). S06's question was closed by S12 gap 5 (`11795b6`). `status/C1.md` says the branch is still checked out in seat B's worktree (item 12 in section 3).
- [x] These evidence notes contain wrong claims:
  - the S11 and S12 notes still promise a wet-paper warning;
  - the S04 and S05 kind counts are out of date;
  - the titration note says no runtime change was made, but `eb9cca4` changed `titrationProcedure.ts`;
  - ~~the absorbance note's claim about the standards' colour is wrong (H4);~~ correction: the note reported it correctly, and now says it is fixed (H4);
  - the S15 note says the manifest is current (H1);
  - the S20 note says no helpers are duplicated (M8).
  - Fixed: dated corrections in `C3D_S11_FRICTION.md`, `C3D_S11_MILESTONE_A_EVIDENCE.md`, `C3D_S12_GAPS.md` and `C3D_S12_MILESTONE_B_EVIDENCE.md`: the fix was built as C63 and the warning is gone. `C3D_S04_GENERIC_PARTS_EVIDENCE.md` and `C3D_S05_PARTS_CATALOGUE_EVIDENCE.md` give today's kinds and counts (50 parts, 284 jobs, 114 with a choice, 64 kinds; 288 jobs after M11's pump, 2026-11-28). `C3D_S19_TITRATION_EVIDENCE.md` names `eb9cca4` and H6's opt-in. `C3D_S15_GLASSWARE_FAMILIES_EVIDENCE.md` says how the manifest drifted again and that `capabilities:check` passes now. `C3D_S20_TIDY_UP_EVIDENCE.md` names the helpers that were duplicated and their move in M8.
- [x] `NEXT_SESSION.md` item 2 blames C57 alone for the `--parts` exit 1, but older failures also cause it.
  - Fixed: it names all three causes: S15's 10 mL cylinder (`9d816dd`), the titration trials and C57's calorimetry parts. These are the eight FAIL lines `acceptance.test.ts` expects.
- [x] The comment at `src/studio3d/adapters/runtimeToScene.ts:24` is stale.
  - Fixed: an item in an oven is seated at the anchor of the oven holding it (C62). The comment no longer says ovens arrive with Pack 2.

---

## 5. Checked and correct

- The static checks listed at the top, except `capabilities:check`.
- S17's atomic and molar masses (IUPAC 2007).
- The sulfate arithmetic: 249.01 mg/L.
- The hand-warmer temperatures: 28.2, 27.9, 16.5 and 22.3 °C.
- The brass arithmetic: 0.1653 M, 1.050 g of copper, 70.0%.
- Hard-water hardness: 80 and 140 mg/L.
- The vacuum order.
- The extraction layer order.
- The titration values: peroxide, and acid–base.
- The phenolphthalein range.
- The glassware models pass the validator.

---

## Note on this review

While I was reviewing, `node scripts/generateCapabilityManifest.mjs --help` rewrote the manifest by accident. I saved the diff to my scratchpad and restored the file with `git restore`, so the tree is clean.
