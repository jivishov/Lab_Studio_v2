# Shared-code review packet: the changes made without your personal yes, and those approved in the review

Date: 2026-11-28. Branch `claude/lab-studio-3d`, at `33aa6c7` (pushed). It was prepared for the fidelity review's section 3 item 2 (`C3D_S00_S20_FIDELITY_REVIEW.md`). No code was changed to write it. Sources: `DECISIONS.md`, the plan's `DECISIONS_FOR_EMIL.md` (C29 to C65), `git log` and `git show`.

**Terms.**
- **Shared with 2D**: a file the 2D app also runs or reads: `src/runtime`, `src/domain` (including `registry-src`), `src/data`, `src/equipment`, `src/player`, `public/techniques`, `public/labs` and `public/capabilities`.
- **Shared 3D**: code every 3D part or experiment goes through, but 2D never runs: the check (`src/studio3d/check`), the adapters, the bench, the experiment code and the parts-library helpers (`scripts/practice3d/common.mjs`).
- **3D only**: one model, one part or one evidence experiment.

"2D output" means what a 2D lab does or shows: its state, its messages and its checks. "Opt-in" means a new parameter that changes nothing unless a step sets it. I searched `public/labs` and `public/techniques` for every opt-in named below: none sets one.

To read a change: `git show <commit> -- <file>`.

## Where to look first

These are ordered by how much each could change 2D, most first.

| # | Change | Commit | Shared with 2D | 2D output changes? |
|---|---|---|---|---|
| 1 | C57: a peak reading that names its curve is taken from that curve alone | `400b26b` | `src/runtime/reducer.ts` | **Can change.** The 2D hand-warmer technique's three peak steps name their curve (see C57). |
| 2 | S03: the validator accepts a kept `measurementPrefix` for every caller | `02d271d` | `src/domain/compositionValidation.ts` | **Validation can change**: a 2D lab that keeps a prefix name is now accepted. Compilation is unchanged. |
| 3 | C61: one attachment per item | `8d323ee` | `src/runtime/attachments.ts` | Not expected. The state can hold fewer duplicate attachment entries. |
| 4 | M11 seat pairing: a starting item goes to the first holder with room | `33aa6c7` | `src/runtime/attachments.ts` | Not expected. A static comparison of 140 starting benches found none that pairs differently. |
| 5 | C64/C65: the syringe atom's effect contract | `f0735a0`, `bd6b65e` | `src/domain/atomRegistry.ts`, `registry-src/atoms/equilibrium.json` | Contract only. The 2D rainbow lab's five syringe steps now have a wider contract; the runtime is unchanged. |
| 6 | C51, C52, C56, C58: catalogue entries and attachment spots | `ee5ef39`, `bd432f8`, `400b26b` | `src/equipment/catalog.ts`, `src/domain/interactionZones.ts` | No. These are additions; no 2D lab places those items. |
| 7 | C60: four new atoms | `13ec01a` | `registry-src/atoms`, `atomRegistry.json` | No (additive). |
| 8 | M2: the precipitation message comes from the step's wording | `131ceea` | `src/runtime/reducer.ts` | No. No 2D content adds a reagent in portions (`portionCount`). |
| 9 | Opt-ins: C42, H4, H6, M11 `sampleMassFrom`, M13 `readingStepMl`, M13 denser solvents, M11 pump role, S06 formula | various | runtime, domain | No. Each is opt-in or additive, and no 2D content sets it. |
| 10 | Shared 3D only: C30, C34, C36, C38, C40, C41, C54, C58, the titration check and auto-play, the weighing conservation change | various | none | No. 2D never runs this code. |

---

## A. Made under your instruction of 2026-11-24 (C29 to C58, C61, C64, C65)

That instruction: "Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without asking." Each choice is written up in the plan's `DECISIONS_FOR_EMIL.md` under its C number, and has a row in `DECISIONS.md`.

### The vacuum filtration and drying pack (S19 pack 5)

**C29. Three new models: Büchner funnel, side-arm filter flask, vacuum pump.** Commit `22f62f6`.
- Files:
  - `tools/blender/equipment/buchner_funnel.py`, `side_arm_filter_flask.py` and `vacuum_source.py`;
  - `_erlenmeyer_flasks.py`, which gains a size override (the Erlenmeyers rebuild unchanged), and `_fits.py`;
  - `registry.json`, `modelCosts.json`, and 9 asset files.
- 3D only. 2D: no.
- Look at: the review renders, and that the Erlenmeyer GLBs are byte-identical.

**C30. The Büchner funnel stands upright while a flask sits under it.** Commit `22f62f6`.
- Files: `src/studio3d/adapters/runtimeToScene.ts` and `src/studio3d/bench/BenchEngine.ts`.
- Shared 3D. An item that holds a receiving child at one of its seats is drawn in its working pose. 2D: no.
- Look at: whether "holds a receiving child" could catch an item other than the funnel. Today only the Büchner funnel has a resting pose that differs.

**C31 to C33. Filter by Suction, Dry to Constant Mass, and the filter flask kept out of the heating part.** Commit `21b3fa7`.
- Files: `scripts/practice3d/parts/vacuumFiltration.mjs`, `constantMassDrying.mjs`, `drying.mjs`, `filtration.mjs`, `thermalDecomposition.mjs` and `build.mjs`, plus 5 parts-library files.
- Shared 3D. `filtration.mjs` and `drying.mjs` were split into step builders that both funnels use, and the gravity parts' files were claimed byte-identical. 2D: no.
- Look at: the shared rinse step names no receiving vessel for a Büchner funnel.

**C34. The automatic check clears a full seat before placing.** Commit `8a65891`.
- File: `src/studio3d/check/autoPlay.ts`.
- Shared 3D. Before a placement, the player lifts off whatever fills the seat it aims at. 2D: no.
- Look at: this can hide a part that leaves a seat full where a student would not expect it. The parts check's output was the same before and after the change.

**C35 and C37. The hard-water experiment, and three known limits left as they are.** Commit `8a65891` (evidence JSON and `coverage.mts`).
- Content only. 2D: no.

**C36. Tablet Separation is kept out of 3D.** Commit `22f62f6`.
- Files: `src/studio3d/studio/techniqueCatalog.ts` and `StudioDialogs.tsx`.
- Shared 3D (the Studio). A technique whose starting items do not fit the shelf and side station shows "Not yet in 3D". 2D: no.

### The qualitative tests pack (S19 pack 6)

**C38 and C39. The bonding experiment, the equilibrium rainbow, and instruments that show the teacher's readings.** Commits `70c1ecd` (12 models), `970daea` (11 parts) and `9ade810` (the experiments).
- Files:
  - `src/studio3d/adapters/instrumentDisplay.ts`;
  - `src/studio3d/equipment3d/displayPolicies.json`, with the new policy `teacher-prepared-reading`;
  - `src/studio3d/check/answers.ts`, where the check picks the option the instrument shows;
  - `tools/blender/labeq/markings.py`, 15 model modules, and 36 asset files.
- Shared 3D. 2D: no.
- Look at: the instrument shows the teacher's prepared reading, and nothing marks the student's entry against it.

**C40. The new bottles in older parts' jobs.** Commit `970daea`.
- File: `scripts/practice3d/common.mjs` (`tooSmall`, `printedLabel`), plus the jobs of several parts.
- Shared 3D. Nine older jobs gained a choice. The `printedLabel` refactor was claimed byte-identical. 2D: no.

### The extraction and recovery pack (S19 pack 7)

**C41. The separatory funnel, and how it drains.** Commit `f5184c7`.
- Files: `separatory_funnel.py` and `_stand.py`; `src/studio3d/bench/BenchEngine.ts`; `bench/scene/pour.ts` (a new "stopcock" pour style); `equipment3d/readiness.ts` and `equipment3d/types.ts`.
- Shared 3D. 2D: no.

**C42. A drained layer takes its own components, and evaporation leaves a residue.** Commit `44f22f5`.
- Files: **`src/runtime/reducer.ts`** (+23/−4) and `src/studio3d/check/conservation.ts`.
- Shared with 2D. Two opt-ins:
  - `controls.residueFromSolutes` on solvent recovery: the choice "no-solvent-left" reads as 0 mL, and the dissolved solids are left as a wet residue.
  - `parameters.layerSoluteIds` on a layer drain: the named components move with the layer, and a drain that also sets `requireFullTransfer` takes the whole remaining layer.
- 2D: no. No 2D content sets either.
- Look at: with `layerSoluteIds` and `requireFullTransfer`, the drained volume is the funnel's whole volume, not the student's entry. The new branch refuses an occupied receiver before the old allocation logic is reached.

**C43 to C45. Separate Two Layers, Recover a Solid by Evaporating, and the Quick Ache experiment.** Commits `44f22f5` and `ba87f42`.
- Files: `liquidExtraction.mjs`, `solventRecovery.mjs` and `dissolving.mjs` (a new "solvent" word, default water), and the evidence experiment.
- 3D only. 2D: no.

### The brass pack (S19 pack 8)

**C46 to C49. Dissolve a Metal in Acid, Rinse into a Volumetric Flask, a mol/L dilution, and Pour a Measured Portion.** Commit `fee0f91`.
- Files: `dissolvingInAcid.mjs`, `quantitativeTransfer.mjs`, `measuredDilutionMolar.mjs`, `measuredPortion.mjs`, `volumetricSteps.mjs` (a builder now shared with `makingSolution.mjs`), `measuredDilution.mjs` and `dissolving.mjs`.
- Shared 3D (the parts' builders). Make a Solution and the micromolar dilution were claimed byte-identical. 2D: no.
- Look at: C47's pour carries the brass technique's atom, so a teacher who looks at atoms sees "brass".

**C50. The brass experiment.** Commit `2ea74ad` (evidence JSON). Since revised by H7. Content only. 2D: no.

### The temperature and time pack (S19 pack 9)

**C51 and C52. The gas syringe and the stopper with delivery tube.** Commit `ee5ef39`.
- Files: `gas_syringe.py` and `rubber_stopper_delivery_tube.py`; **`src/domain/interactionZones.ts`** (+3) and **`src/equipment/catalog.ts`** (+5/−1); `validate_equipment3d.py`.
- Shared with 2D: a new zone and spot, `gas-syringe-flask-seat`, on the gas syringe. The validator no longer asks a gas holder for a fill shape. 2D: no. The spot is new, and no 2D lab seats a flask there.

**C53. The Collect a Gas in a Syringe part.** Commit `368d861` (`gasCollection.mjs`). 3D only. 2D: no.

**C54 and C55. Experiment documents carry rate models, and the marble statue.** Commit `1fc4683`.
- Files: `src/studio3d/experiment/compose.ts`, `document.ts` and `share.ts`, plus the evidence.
- Shared 3D: documents gain `kineticsModels`, which the document check and sharing handle. 2D: no.

**C56. The foam cup calorimeter and the hot plate stirrer.** Commit `bd432f8`.
- Files:
  - **`src/equipment/catalog.ts`**: the foam cup gains `pourable`, a 237 mL capacity (was 120) and the probe-hole spot. The hot plate's deck now also takes the foam cup.
  - **`src/domain/interactionZones.ts`**: the probe-hole zone.
  - `viewerMaterials.json`, `labeq/materials.py` and two model modules.
- Shared with 2D. 2D: no. The catalogue entry says no shipped 2D lab places the foam cup.
- Look at: this is the change that drifted the capability manifest (H1, regenerated 2026-11-27).

**C57. The hand-warmer parts, with a runtime change to peak readings and a new "lowest" reading.** Commits `400b26b` and `bcc0be7`.
- Files:
  - **`src/runtime/reducer.ts`** (+38/−25 with C58);
  - **`src/domain/types.ts`**: `TemperatureEvidenceKind` gains `"lowest"`;
  - **`registry-src/roles/vessel.json`**: the foam cup can be a receiving vessel;
  - **`registry-src/atoms/calorimetry.json`**, the regenerated registries and `docs/atomic-steps.md`;
  - the parts `calorimeterCalibration.mjs`, `calorimetrySteps.mjs` and `temperatureChange.mjs`.
- What it does:
  - "lowest" is new: the minimum of the candidates.
  - "peak" is rewritten. Before, a peak was the maximum of the reading, every earlier reading of the same vessel in the evidence scope, and the named curve's points. Now, when the step names a curve (`dataSeriesId`) **and that curve exists**, the candidates are the reading and that curve's points only. Without a curve, they are the reading and the vessel's earlier readings, as before.
- **2D output can change.** `public/techniques/hand-warmer-calorimetry.json` has three peak steps, and all three name a `dataSeriesId`. A 2D run where an earlier reading of the same cup in the same scope was higher than the trial's own curve (a calibration mixture, a previous solid) used to report that earlier value. It now reports the trial's own peak. That is the leak C57 meant to close, but it is a 2D behaviour change made without your yes, and no 2D run checked it.
- Look at: the reducer hunk near line 5245, and whether the 2D hand-warmer's scope ever holds two trials on one cup.

**C58. A probe thermometer with a reading window.** Commit `400b26b`.
- Files: `probe_thermometer.py`; `src/studio3d/adapters/instrumentDisplay.ts`; `displayPolicies.json` (new policy `probe-temperature`); **`interactionZones.ts`**, where the probe hole also takes `probe-thermometer`.
- Mostly shared 3D. The zone line is shared with 2D. 2D: no.

### S20 and its follow-ups

**C61. One attachment per item.** Commit `8d323ee`.
- Files: **`src/runtime/attachments.ts`** (+10/−5); the 3D workaround `heldRelations.ts` removed; `instrumentDisplay.ts` and `runtimeToScene.ts`.
- What it does: `resolveAttachments` used to key the run's attachments by attachment id, so a child could have its own relation plus a derived one to the first holder of its kind. It now keys by child, and the child's own relation wins.
- 2D: not expected. 2D labs never have two holders of one kind. A 2D state that held both an own and a derived relation for one child now holds one entry.
- Look at: any code that counts attachments per parent, such as occupancy checks, now sees one per child.

**C64. The agreement test's leftovers: the syringe atom fixed.** Commit `f0735a0`.
- Files: **`src/domain/atomRegistry.ts`** (+25), **`registry-src/atoms/equilibrium.json`** and `atomRegistry.json`.
- What it does:
  - `deriveActionEffectContract` gains a branch: a `stressEquilibrium` step with a `recordNotebook` control may change equipment and material as well as evidence.
  - The syringe atom's declared effect is widened to match.
  - It also added `incidentalEffectDomains`, which C65 removed.
- 2D: the 2D rainbow lab uses the same atom for the same five steps. Their derived contract is now wider. The runtime is unchanged, and the session reported that the 2D lab still passes.
- Look at: whether every `stressEquilibrium` plus `recordNotebook` step in 2D really changes the vessel. The branch applies to all of them.

**C65. The filter order, and the notebook rule moved into the test.** Commits `d6c521e` and `bd6b65e`.
- Files: `filtration.mjs` (the flask goes under the funnel before the paper is wetted), 3 `public/labs-3d` files rebuilt (new fingerprints, re-recorded without a specific yes, now recorded in `DECISIONS.md`), and **`src/domain/atomRegistry.ts`** (`incidentalEffectDomains` removed, −16).
- After C65, shared code is as C64 left it, less `incidentalEffectDomains`. 2D: no.

---

## B. Earlier changes named in the review's item 2

**The titration changes to the check and auto-play (S19 titration pack).**
- `d8390bf`: `src/studio3d/check/answers.ts` (+106) and `autoPlay.ts` (+20).
  - The player answers a titration's steps from the trial the runtime keeps: large portions, then small ones near equivalence.
  - It accepts the endpoint, finishes a pH curve and works out the concentration.
  - It waits an endpoint's persistence time by moving `Date.now` forward for that one synchronous call (`afterWaiting`) and restoring it.
- `3a0924e`: `src/studio3d/check/checkPart.ts`. The part check types `STAND_IN_ANSWER` at every required free-text student-response step that has no answer.
- Shared 3D. 2D: no.
- Look at:
  - The `Date.now` override is global for the length of the call. Only synchronous code inside it is affected, and it always restores.
  - A stand-in answer proves only that the runtime accepts a non-empty entry. An experiment that leaves out its own answer still stops when it is judged.

**The weighing change to `conservation.ts`.**
- `bc3fe94`: `src/studio3d/check/conservation.ts`. The material check treats a dissolve step's lost solid as declared, as it does a precipitation or drying step. Its substance is already counted as dissolved.
- Shared 3D. 2D: no.
- Look at: this exemption is by step kind. M14 (2026-11-27) since made any undeclared appearance or loss an error, so a wrong exemption here would now hide a real leak.

**S06's `action.formula` type.**
- `ed48808`: **`src/domain/types.ts`** (+64, `ActionFormulaContract`, `FORMULA_OPERATIONS`) and **`src/runtime/formula.ts`** (+68, a tree evaluator that never evaluates text).
- `be1c42e`: **`src/runtime/reducer.ts`** (+55) and **`src/domain/validation.ts`** (+102).
  - The reducer: a calculate step with template `"formula"` reads its named inputs, evaluates, rounds, and marks the answer as the named templates do.
  - The validator: `validateFormulaContract`.
- Shared with 2D, approved under B3 item 2 (2026-11-09) as an addition. 2D: no; no 2D content uses the formula template.
- Look at: an input reads an earlier calculation's value even when it was marked wrong, so a student's slip carries into the expected answer. The named templates do the same.

**S03's validator relaxation.**
- `02d271d`: **`src/data/compileLabComposition.ts`** (+15), **`src/data/bundledCatalogPolicyBoundary.ts`** (+7) and **`src/domain/compositionValidation.ts`** (+12).
- The compiler gains an option, `perCopyParameterNames`, empty by default. Only the 3D build passes it (`["measurementPrefix"]`), so 2D compilation is unchanged.
- **The validator change applies to every caller.** `validateInstanceBindings` now counts a `measurementPrefix` value as an owner-local reference for 2D labs too (line 953). A 2D lab that keeps a prefix name as written is now accepted where it might have been refused.
- Look at: whether any 2D lab relies on that refusal. The commit says the 2D paper chromatography lab compiles as before, and the goldens were unchanged when it was made.

---

## C. Approved during this review (2026-11-27 and 2026-11-28)

Each has your words in its `DECISIONS.md` row. All are opt-in or are claimed to change no 2D content.

| Item | Commit | Files | What it does | 2D output | Look at |
|---|---|---|---|---|---|
| H4 `keepVisualState` | `18620ce` | `src/runtime/reducer.ts` (+8/−1) | A dilute step that sets it keeps the solution's look; otherwise the look is clear, as before. | No (opt-in) | An empty vessel still goes clear. |
| H6 `minimumEquivalenceMultiple` | `131ceea` | `src/runtime/titrationProcedure.ts` (+12) | A trial that sets it is finished only once the titrant added reaches that multiple of its equivalence volume. Values under 1 are refused. | No (opt-in) | It runs after C27's per-mL steepness test (`eb9cca4`, approved as C27). |
| M2 precipitation message | `131ceea` | `src/runtime/reducer.ts` (+5/−1) | Each portion shows its step's own success text. Without one: "the precipitate grows as you stir", then "All the reagent is in." | No (`portionCount` is in no 2D content) | Each portion now repeats the step's wording, instead of "Portion i of n". |
| M11 `sampleMassFrom: "weighings"` | `f3213ac` | `src/runtime/reducer.ts` (+21/−4) | The carbonate composition's sample mass is the loaded crucible less the empty one (`emptyMassMeasurementId`). | No (opt-in) | The new refusal when the empty mass is missing. |
| M13 `readingStepMl` | `e4bebd0` | `src/domain/types.ts`, `validation.ts`, `src/runtime/calculations.ts` | A gas-syringe model that names a step is read to it; any other is rounded to 0.1 mL, as before. | No (opt-in) | The `toFixed(6)` rounding. |
| M13 denser solvents | `e4bebd0` | `src/runtime/reducer.ts` (+7/−2) | The layer check also accepts "organic-below-aqueous-confirmed" when the organic density is the greater. | No: the aqueous route's hint and notebook text are unchanged | The notebook line is now built from the order, and reads the same for the aqueous route. |
| M11 pump roles | `33aa6c7` | `registry-src/atoms/measurement.json`, `atomRegistry.json`, `docs/atomic-steps.md` | `pipette-filler` becomes an optional role of `atom.measure.variable-volume` and `atom.transfer.measured-liquid`. | No: 2D Dilute binds the role only in its own fit atom | Optional roles widen what `content:check` accepts for those two atoms. |
| M11 seat pairing | `33aa6c7` | `src/runtime/attachments.ts` (+16/−2) | `deriveLegacyAttachments` gives a seated item to the first holder whose zone still has room, then to the first holder, as before. | Not expected (140 starting benches compared statically) | It runs whenever attachments are resolved, not only at the start. |

---

## D. Scoping notes for the two questions still open at the start of the day

Both were decided on 2026-11-28 on the recommendation: **no change** (see `DECISIONS.md`). These notes are the basis.

### S08: export `scopedReference` from the compiler?

- **What it is:**
  - `src/studio3d/experiment/connections.ts` restates two of the compiler's naming rules. `compiledReferenceName` restates `scopedReference` (`src/data/compileLabComposition.ts:78`). `keepsConfiguredName` restates the key tests inside `rewriteBoundValue` (about lines 197 to 244).
  - It does so because the compiler exports neither.
  - `connections.test.ts` compiles the three shipped experiments and compares every evidence output's name, which guards the copy against drift.
- **What exporting would take:**
  - Export `scopedReference`.
  - Lift the inline key tests into a named, exported function.
  - Export `configurationForWitness` (line 426), because the 3D copy fills slot defaults the way it does.
  - Then rewrite about 40 lines of `connections.ts` to call these.
  - About 25 lines would move in the shared compiler.
- **Risk to 2D:** low but not zero. Every 2D composed lab compiles through `rewriteBoundValue` (contract 1.6). Lifting its inline tests is a refactor of the code that produces 2D's golden fingerprints, and proving it unchanged needs the golden and composition tests, which are run only on request.
- **Gain:** a duplicate that is already guarded by a test goes away. Behaviour does not change.
- **Recommendation: no.** Keep the copy and its guard test. Revisit only if the compiler's naming rules change for another reason, so the export rides along with a change that already needs the 2D tests run.

### S14: move the 29 equipment-name checks out of `src/runtime`?

- **What it is:**
  - The plan's `tools/hardcoded-ids.mjs` finds 29 places in 3 files where the shared runtime names an equipment definition directly: `reducer.ts` (27), `interactionIntents.ts:245` (the drying oven) and `titrationProcedure.ts:111` (the funnel).
  - The count was 22 at S14. It grew with S19's instruments, but by blame **25 of the 29 date from before the branch** (the baseline export `f5ea303`). The other 4 came from 3D Pack 2 (`be59017`, `c17c1d1`, 2026-10-05/06): the oven, heat-safe pad, burner and crucible fallbacks at lines 1866 to 1951.
- **Kinds of site:**
  - **Fallback defaults** used when a step names no definition, about 17 sites (`?? "drying-oven"`, `?? "spectrophotometer"` and the like). A step can already override each one, so these do not block a teacher's choice.
  - **Decisions by name**, 12 sites:
    - the waste receiver must be `waste-beaker` (2239);
    - `funnel-stand` (3819);
    - `chromatography-paper` (3925);
    - `filter-paper` (4492, 4593);
    - the oven check (4808);
    - the spectrophotometer lookup (6326);
    - the instrument table for teacher-prepared readings (6416: conductivity tester, pH paper, pH meter, melting point apparatus, magnet);
    - the oven station (`interactionIntents.ts:245`);
    - the burette's funnel (`titrationProcedure.ts:111`).
- **What moving them would take:** S14 did this for 3D, with model abilities such as `heat-in` and `stir-with`. Here each decision would read a catalogue capability instead of a name. That means about 12 new or reused capabilities in `src/equipment/catalog.ts`, edits at 29 sites in 3 shared files, and a regenerated capability manifest.
- **Risk to 2D:** moderate. Every site runs for 2D labs. Each capability must give exactly today's answer for every 2D item, and that is proven only by the 2D golden and runtime tests (run on request).
- **Gain:** a teacher could swap a stand-in kind for one of these items, such as a different waste container or oven, and the runtime would still treat it correctly. Today the catalogue offers only kinds that work (H3, M3), so no shipped part or experiment needs this.
- **Recommendation: no.** Leave the names in place as a known limit. Move a site only when a part needs a stand-in kind for that item, together with that part's own tests.

---

## E. Not in this packet

- **C59**: a test only (`effectAgreement.test.ts`).
- **C60**: four new atoms (`13ec01a`, `registry-src/atoms/calorimetry.json` and `kinetics.json`). Shared registry data, additive; 2D: no.
- **C62 and C63**: built from your approvals of C1 and C2 (2026-11-10).
- **S09's `usePlayerRuntime.ts` change**: approved 2026-11-11.
- **The H1 manifest rebuild**: decided 2026-11-27.
- **C27's per-millilitre steepness** (`eb9cca4`): approved 2026-11-24. It changes how every pH curve's stability review picks its steepest interval, 2D included; your yes covered that.

**Not run, under the validation policy:** any test, `c3d:check`, the browser. The 2D statements above come from reading the source and searching the content, not from running 2D labs.
