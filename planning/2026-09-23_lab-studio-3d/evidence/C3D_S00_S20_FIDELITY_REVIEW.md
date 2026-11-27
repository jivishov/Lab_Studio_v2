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
| `capabilities:check` | **fails** (see H1) |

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
| S02 Automatic player | Full, with gaps | Auto-play sends keyboard intents and does not use `stepFlow` (the reducer still enforces the rules, so this is a low risk). |
| S03 Acceptance checks | Full | Conservation is only a warning. The validator relaxation applies to every caller. |
| S04 Generic parts design | Partly | Only three abilities can be declared. The catalogue's `canShow` still uses S04's table, not S14's. The kind counts are out of date. |
| S05 Generic parts rollout | Partly | About 16 equipment choices the catalogue offers fail `checkPart`. The made-up-wording proof covers only 2 of 6 parts. |
| S06 Formula calculations | Full | Formula inputs are limited to the part's existing needs. |
| S07 Experiment document | Full | — |
| S08 Result connections | Full | Whether to export `scopedReference` is unanswered. |
| S09 Editor experiment mode | Full | The 2D `usePlayerRuntime.ts` change (approved 2026-11-11) has no `DECISIONS.md` row. |
| S10 Editor choices and connections | Full | Its docs are stale, and items 1 and 3 are unanswered. |
| S11 Milestone A (hard water) | Full | The "hand-built" pass was done by a script. |
| S12 Milestone B (new experiment) | Brief met | It was not "no code change": six code changes, one of them in shared code. |
| S13 Share and results | Full, with a bug | Every new experiment is `untitled-experiment`. Share links do not work in default builds. |
| S14 Model capabilities | Partly | `stepNeeds` has no rows for the S19 operation kinds. |
| S15 Glassware families | Full | Its claim that the manifest is current is now false (H1). |
| S16 Registries by family | Full | The predicted `extensionScope` collision has happened. Questions 2 and 3 are unanswered. |
| S17 Chemistry rules | Full | The sulfate experiment still uses the teacher's value, not the worked-out mass. |
| S18 Performance budget | Full | The weight lines are unmeasured. |
| S19 Part packs | See below | — |
| S20 Tidy-up | Partly | The agreement test checks only one direction. The duplicated helpers remain. |
| C1/C62, C2/C63/C65, C64/C65, C61 | Full | — |

**S19 packs.** These experiments are evidence JSON only; none is shipped in `public/labs-3d` **(checked)**.

| Pack | Verdict | Main reason |
|---|---|---|
| heating | Partly | "Constant mass" is the same value twice. The calculation uses the planned mass, not the measured one. |
| weighing | Full | It changed `conservation.ts`, which is shared code. |
| absorbance | Partly | The standards are shown clear (H4). |
| titration | Partly | Burette resolution and conditioning (M11), and C28 (H6). |
| vacuum | Full | It dropped the 2D practice-yield steps without a note. |
| qualitative | Full | — |
| extraction | Full | Fidelity notes in M13. |
| brass | Full in build | Fidelity problems (H7). |
| temperature | Partly | The hand-warmer safety lines were missing (H8, fixed 2026-11-27), and the rainbow answer contradicts C58 (M4). |

---

## 2. Todo: mistakes to correct

### High

- [ ] **H1. The capability manifest has drifted, so `capabilities:check` fails (checked).**
  - In `public/capabilities/v2/manifest.json`, "Foam cup calorimeter" is missing `"pourable"`. The manifest was last rebuilt in `fadde4e` (S15), and the S19 commit `bd432f8` then changed the catalogue entry.
  - Fix: regenerate the manifest, which needs your yes under B4/C13. Then add `capabilities:check` to the per-pack check list so this cannot recur.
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
- [ ] **H6. Weak-acid and weak-base pH curves end before half-equivalence (checked, C28).**
  - The curves can stop at about 7 mL, while equivalence is at 20 mL, so the experiment cannot show pKa at half-equivalence.
  - This was parked with your yes. I recommend reopening it.
- [ ] **H7. The brass experiment's safety story contradicts itself (text conflict checked; the rest reported).**
  - **Concentrated acid.** The text says "in a classroom your teacher does these steps", but the student's parts handle "Nitric acid, 15.8 M - fume hood only", and no part is limited to the teacher. Either give the step to the teacher or start the student from the dissolved solution.
  - **Unmeasurable volumes.** The standards need 0.625, 1.25, 8.75 and 9.375 mL, which a 10 mL cylinder graduated in 0.2 mL cannot measure. Use a pipette or burette, or round the volumes.
  - **Unsourced numbers.** The source cited for the brass numbers is not in the repo.
  - **Wavelength.** 635 nm is on the shoulder of the Cu²⁺ band, whose λmax is about 800 nm. This needs a decision or a note to students.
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
- [ ] **M2. A precipitation message is hard-coded (checked).** `src/runtime/reducer.ts:2091` always says "…the white precipitate grows as you stir." It should come from the part's wording or from the product's colour.
- [ ] **M3. Model abilities do not cover the S19 operation kinds (checked).**
  - `stepNeeds` in `src/studio3d/equipment3d/modelAbilities.ts` covers only `benchOperation` and `chromatography`. Shipped content also uses `titrationOperation` (7 files), `mixOperation` (14), `photometerOperation` (8) and `phProbeOperation` (3).
  - `abilitiesNeeded` in `specialise.ts:299-341` passes `canShow` for only pour, fill and measure-volume, which is S04's table, not S14's single table.
- [ ] **M4. The rainbow model answer reads an unreadable thermometer (checked).** The answer reads the glass thermometer "at eye level", but C58 says that thermometer cannot be read.
- [x] **M5. The kind noun is lowercased wrongly (checked). Fixed 2026-11-27.** `kindNoun` (`specialise.ts:89-93`) lowercased the last word of the label, so "0.100 M NaOH" became "naoh".
  - Fix: a label that ends in a formula or symbol gives the last plain word of the id instead, so `naoh-bottle` is "bottle".
  - A scan of the catalogue found that this changes only `naoh-bottle`.
  - New expectations in `specialise.test.ts` (written, not run).
- [ ] **M6. Some wording is fixed, and the proof is partial (reported).**
  - Formula inputs can only be the part's existing needs.
  - The calculation part's wording ("Calculate Hardness", "mg/L as CaCO3") is fixed.
  - The made-up-wording proof covers only 2 of the 6 S05 parts.
- [ ] **M7. The document check misses limits (reported).**
  - It does not enforce the catalogue's min/max on values.
  - Capacity is checked per part, never summed across parts that share a vessel.
  - Hand-typed derived constants, such as 32.25, remain in the rules.
- [ ] **M8. The S20 agreement test is half done (helpers checked).**
  - It checks only that step changes are inside the contract, not the reverse, and only the branches the 3D experiments reach.
  - Duplicated test helpers remain, although the evidence note says none do:
    - `stopperHandOn.test.tsx:24` (`readPublic`) and `:46` (`errors`) duplicate `support/publicFiles.ts:13` and `support/experimentLibrary.ts:33`;
    - `clone` is duplicated in `equipment3dRegistry.test.ts:11` and `modelAbilities.test.ts:18`.
- [ ] **M9. The S18 bench-weight warning is unmeasured (reported).** The warning is live, but its weight lines were never measured, and the message does not say they are provisional. C17 said to measure first.
- [ ] **M10. S13 sharing has gaps (reported).**
  - Share links do not work in default builds: `VITE_STUDIO_3D_V1` defaults to false, so `#/3d/open` goes to the 2D home.
  - The file size is checked only after `file.text()` has read the whole file.
  - There is no limit on the number of parts or steps.
- [ ] **M11. Titration and heating technique fidelity (reported).**
  - Burette resolution is inconsistent: 0.01 mL in one place and 0.05 mL in another.
  - Conditioning is a single 1 mL pour straight into the open top, with no funnel and no draining.
  - There is no pipette pump, and no "no mouth pipetting" warning.
  - Heating's "constant mass" is the same value twice.
  - The heating calculation uses the planned sample mass, not the measured one.
- [ ] **M12. Sulfate procedure fidelity (reported).**
  - Simplifications are not disclosed to students: no HCl, no digestion, no ignition.
  - The "Barium waste" safety step does not exist.
  - The help text cites "Investigation 3".
  - The experiment still uses the teacher's value rather than S17's worked-out mass.
- [ ] **M13. Rate and extraction models (reported; two points are inferences).**
  - **Marble rate:**
    - the plateau is 70 mL, against about 310 mL in theory;
    - the syringe shows 0.1 mL resolution on a 1 mL syringe;
    - the "initial rate" is about 58% of the true slope.
  - **Extraction:**
    - acetaminophen's solubility looks questionable (inference);
    - Separate Two Layers works only for solvents lighter than water;
    - cobalt chloride shows no colour change;
    - the vent timing is wrong.
- [ ] **M14. Conservation is warning-only, with known unowned leaks (reported).**
  - chromatography: 1 mg of dye and 0.005 mL;
  - precipitation: 0.8987 g of salt;
  - the waste beakers;
  - the cobalt portions.
- [ ] **M15. The S19 packs are unverified on screen and unshipped (shipping checked).**
  - No S19 pack had its 1536×864 browser look.
  - The experiments live only in `evidence/S19_*.experiment.json`.
  - The hard-water S19 experiment was built by an uncommitted scratchpad generator.

### Low

- [ ] **Auto-play (checked).** It sends `origin: "keyboard"` intents and does not call `stepRules.stepFlow`. The reducer still enforces prerequisites and the configuration lock (`reducer.ts:8314`, `:8420`).
- [ ] **Checking and resolution:**
  - `lostResults` in `checkPart` uses `nodeId ""`;
  - the c3d resolver skips `checkedTechnique` validation;
  - `check.mts` imports a `__tests__` support file;
  - conservation is checked per step, not per action.
- [ ] **Editor:**
  - the "older kind" notice shows on imported labs;
  - "Preview from here" is offered for parts only;
  - `instrumentInstanceId` is cleared only on the generic placement path.
- [ ] **Models:**
  - the 10 mL cylinder's foot is oversized;
  - the 125 mL flask's scale stops at 100;
  - the 250 mL flask cites no catalogue entry;
  - the analytical balance reads 0.001 g.
- [ ] **Chemistry text:**
  - "0.1 M" is shown where 0.100 M is meant;
  - Ka is inconsistent (1.8e-5 vs 1.753e-5);
  - the crystal violet ε may be half the literature value (inference);
  - the cited atomic-weight sources disagree (CIAAW vs IUPAC 2007).
- [ ] **Content.** The vacuum pack dropped the 2D practice-yield steps without a note.
- [ ] **Scripts.** Four orphan compatibility modules remain in `scripts/practice3d`: `dryingPractice.mjs`, `filtrationPractice.mjs`, `hardWaterCalculationPractice.mjs` and `measuringVolumeTwin.mjs`.

---

## 3. Open issues and decisions that need your answer

1. **Regenerate the capability manifest** (B4/C13), as in H1.
2. **Review the shared-code changes made without a personal yes.** These are:
   - C29–C58 and C61/C64, made under the 2026-11-24 standing instruction;
   - the titration changes to `checkPart` and auto-play;
   - the weighing change to `conservation.ts`;
   - S06's `action.formula` type;
   - S03's validator relaxation, which applies to every caller.

   I recommend an explicit review of C29–C65.
3. **Record the missing decisions in `DECISIONS.md`.**
   - A2: confirm it and record it.
   - C65's fingerprint rewrite, which was made without a specific yes.
   - The 2026-11-11 approval of the `usePlayerRuntime.ts` `startState` change (S09, commit `596d2a8`).
4. **Reopen C28** (H6)?
5. **The S19 experiments:** ship them to `public/labs-3d`, or keep them as evidence only? Also commit or retire the scratchpad hard-water generator.
6. **S13 sharing:** decide where shared experiments are hosted, and whether `VITE_STUDIO_3D_V1` should default on.
7. **S18:** measure the bench-weight lines before the warning stays live (C17).
8. **Conservation:** keep it as a warning, or make it blocking once the leaks in M14 are owned?
9. **Unanswered stage questions:**
   - S08: should `scopedReference` be exported?
   - S10: items 1 and 3.
   - S14: runtime equipment names.
   - S15: evidence problems 3, 5, 7 and 8.
   - S16: questions 2 and 3. The `extensionScope` collision has happened, and there is no test for `buildRegistries`.
   - The 29 equipment-name tests still in `src/runtime`: moving them out was never put to you.
   - S12 friction items 1–4 and 6–10, and S11 friction items 9, 11, 12, 13 and 15, were never carried to `NEXT_SESSION.md`.
10. **About 142 failing tests across the whole suite are untriaged.** S20 ran the whole suite, against the validation rules. Triaging them needs your explicit request under the validation policy.
11. **There are 296 unpushed commits**, which is a single-machine risk. Pushing needs your word (B8).
12. **The stale seat-B branch `claude/c3d-C1-oven`:** delete it?

---

## 4. Stale documents

- `reference/CODE_MAP.md` predates S07. It is missing the 245 atoms, the three experiments and the 47 models.
- `reference/COVERAGE.md` is stale for the temperature pack and has misleading lines.
- These status files are stale:
  - `status/S20.md` says C1 is open;
  - `status/S20-agreement.md` gives the wrong count (it is 18 now);
  - `status/C1.md` still says "merge";
  - `status/S09.md` says the next step is S10;
  - `status/S06.md` keeps a closed question.
- These evidence notes contain wrong claims:
  - the S11 and S12 notes still promise a wet-paper warning;
  - the S04 and S05 kind counts are out of date;
  - the titration note says no runtime change was made, but `eb9cca4` changed `titrationProcedure.ts`;
  - ~~the absorbance note's claim about the standards' colour is wrong (H4);~~ correction: the note reported it correctly, and now says it is fixed (H4);
  - the S15 note says the manifest is current (H1);
  - the S20 note says no helpers are duplicated (M8).
- `NEXT_SESSION.md` item 2 blames C57 alone for the `--parts` exit 1, but older failures also cause it.
- The comment at `src/studio3d/runtimeToScene.ts:24` is stale.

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
