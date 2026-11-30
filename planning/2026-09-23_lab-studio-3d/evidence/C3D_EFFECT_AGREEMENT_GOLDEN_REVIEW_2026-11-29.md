# Effect agreement golden: the lists read entry by entry (2026-11-29)

Subject: `src/studio3d/__tests__/golden/effectAgreement.json`, as committed in `1ad84d2`.
This is a report with recommendations. Nothing in the product, the shared code or 2D was changed.
Validation for §1-§6 was source reading and static checks only. §0 records the one bounded run of this test file that the user later approved; no other Vitest or detailed test was run.

**Amended after the orchestrator's review of `e9c9418`.** A pair now belongs in G1 or G2 only if the branch the step takes writes **no** field of that domain, watched or unwatched. §1 maps every unwatched field to its domain, and every G1/G2 row was rechecked against that map. Result:
- 6 titration evidence pairs move from G2 to G3, because the trial record is written.
- 39 equipment pairs move from G2 to G3, because their branches write `location`.
- 1 instrument pair moves from G2 to G3: leaving the oven.
- 1 instrument pair moves from G2 to G4: the pH probe's immersion.

The orchestrator also named `observe.titration-read-final`, but it stays in G2. Its branch only acquires a measurement; it never calls `save(trial)` and writes no note (`titrationProcedure.ts:268-271`).

§5 now orders the decisions: the 3D test's observer is fixed first, then the golden is regenerated, and only then is any shared contract narrowed.

## 0. Regenerated after the observer fix (2026-11-29, evening)

The user approved §5's first step ("Fix and regenerate"), relayed by the orchestrator. That approval covered the observer fix and one bounded run of this test file. It did not cover the numeric-answers change (decision 2) or any shared code, and neither was done.

**What changed in the test.** Only `src/studio3d/__tests__/effectAgreement.test.ts` was edited, following §1's map:
- `changedDomains` now counts these fields:
  - an instance's `location`, `x`, `y`, `zIndex` and `rotation` as equipment;
  - an instance's `instrumentInstanceId` as instrument;
  - `titrationTrials` and `titrationRejectedTrials` as evidence.
- `namedMeasurement` no longer gives an allowance to titration record operations (`record-initial`, `record-final` and `record-point`). Those operations record a reading taken earlier and produce none. `record-point` is included for the same reason: its branch (`titrationProcedure.ts:201-207`) writes no measurement. It had no pair in the golden, and removing an allowance cannot add one.
- The file's header comment no longer says that an item's place is not counted.

**The run.** It was one bounded run, done the way `1ad84d2` wrote the golden, with the file alone:
- Command: `UPDATE_GOLDEN=1 fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts src/studio3d/__tests__/effectAgreement.test.ts`
- Started 21:43 CST; took 39.8 s.
- Result: 1 file and 2 tests passed. No other test file and no full suite was run.
- Static check before the run: `tsc -p tsconfig.app.json --noEmit` was clean.

**No new disagreements.** The first test (KNOWN) still passes. So no step's newly watched `location`, oven hold or trial-record write lands on a domain its contract lacks. KNOWN was not changed.

**The golden's diff, entry by entry.**
- `unusedDomains` went from 288 pairs (168 kinds) to 257 pairs (159 kinds).
- 31 pairs left the list, and none were added.
- `unreachedBranches`, `widerDisagreements` and `widerRuns` are unchanged.

### 0.1 G3 pairs that left `unusedDomains` (31)

| Sub-group | Pairs | Why it left |
|---|---|---|
| G3a, the titration trial record | all 9 evidence pairs: `mix.titration-mix`, `mix.titration-practice-mix`, `observe.titration-decide`, `observe.titration-practice-decide`, `observe.titration-practice-read-initial`, `observe.titration-read-initial`, `observe.titration-read-ph`, `transfer.titration-deliver`, `transfer.titration-practice-deliver` | `save(trial)` writes `titrationTrials`, and the test now sees it |
| G3b, the test's own measurement rule | `record.titration-record-initial`, `record.titration-record-final`, measurement-observation | the allowance is gone, so there is nothing left to be unused |
| G3c, the oven | `place.drying-assembly-into-oven`, `place.hot-assembly-onto-pad`, instrument | the step sets `instrumentInstanceId` (`reducer.ts:2841`) or drops it (`:2940`) |
| G3d, the receiver's `location` | 18 equipment pairs, listed below | the receiver's `location` changed in at least one run |

The 18 G3d pairs:
- `measure.photometric-aliquot` and `measure.variable-volume`;
- 16 `transfer.*` kinds: `add-drying-agent`, `burette-rinsate-to-waste`, `discard-practice-mixture`, `draw-into-transfer-pipette`, `equilibrium-mixture-portion`, `fill-burette`, `fill-cuvette`, `heated-product-to-labeled-recovery`, `load-solid-onto-weighing-support`, `load-spotting-tool`, `measured-liquid`, `microsample-portion`, `solid-portion`, `unheated-mixture-to-labeled-recovery`, `weighed-sample-to-vessel`, `working-portion`.

**What the 18 G3d pairs show, which matters for G6.** Those branches write exactly one field the test now watches: `location: "workbench"` on the receiver.
- The liquid path writes it at `reducer.ts:3872`, the solid path at `:3722`, measureVolume at `:3309`, and the shared solid helper at `solidMaterial.ts:584`, `:727` and `:773`.
- None of them writes `x`, `y`, `zIndex` or `rotation`.

So in at least one run, each of these receivers was somewhere other than `"workbench"` when the liquid or solid arrived. Seated items carry `location: "snapZone"` (`reducer.ts:2942`, `:2947`). The kind names suggest seated receivers: a burette on its stand, a cuvette, a weighing support on a balance, a loaded transfer pipette or spotting tool.

The most likely reading is therefore G6's observation: a pour into a **seated** vessel overwrites its `location` with `"workbench"` and leaves `snapZoneId` and `interactionStatus: "snapped"` in place. The alternative is a receiver still on the shelf. This run cannot tell the two apart, because the test records which domain changed, not the field's old value. Nothing was run to separate them.

Consequence: these 18 equipment pairs left the list on a write that may itself be the runtime inconsistency. If decision 7 confirms it and fixes it so a seated receiver keeps `location: "snapZone"`, the receivers that were seated will return to `unusedDomains`.

### 0.2 G3 pairs that stayed in `unusedDomains` (22)

None returned as a *new* entry; these 22 never left. The test now sees every field their branches write, so each is either a write that changed nothing in any run, or a real over-promise.

- **No-op writes (21 equipment pairs).** The branch writes an equipment field, but in every run the value was already what it wrote:
  - receiver already `"workbench"`: 15 `transfer.*` pour kinds (`add-indicator`, `add-practice-indicator`, `apply-test-solvent`, `brass-digest-to-volumetric-flask`, `charge-developing-chamber`, `charge-extraction-funnel`, `discard-titrated-mixture`, `dispose-to-waste-stream`, `fill-below-graduation`, `fill-pipette-to-zero-mark`, `initiate-timed-reaction`, `measured-liquid-to-precipitation-vessel`, `route-solvent-waste`, `unmeasured-solvent`, `weighed-solid-through-funnel`);
  - strip already on the bench: `spotSample.apply-baseline-spot` (`:3977`);
  - receiver already seated: `filter.pour-through-medium` (`:1722`, `:4567` write `"snapZone"`);
  - paper re-seated in the same zone, chamber already on the bench: `developChromatogram.develop-strip` (`:4413-4427`);
  - target never on the shelf: `stressEquilibrium.reagent-stress`, `.syringe-manipulation`, `.thermal-stress` (`:1419` is conditional).
- **A real over-promise (1 pair).** `observe.titration-practice-read-initial`, measurement-observation. The practice form only saves the trial (`titrationProcedure.ts:121`), and the titration handler gives every `read-initial`, practice or not, measurement-observation (`titrationOperations.ts:4`, copied to `practice-read-initial` at `:28`). It moves to **G2**.

Recommendation for the 21 no-op writes: **keep equipment** and treat them like G5. Each branch *can* change the field: from the shelf to the bench, or by re-seating. The same generic transfer branch did change it for 16 other kinds in these runs. Narrowing them on the evidence of runs alone would remove a domain the branch writes. Revisit the 15 pour kinds only together with decision 7, because the pour's `location` write is the thing in question there.

### 0.3 Corrected counts, and decisions 3-5 rechecked

| Group | Pairs (was) | Kinds (was) | Change |
|---|---|---|---|
| G1, the atom alone over-promises | 122 (122) | 99 (99) | none: no G1 pair moved |
| G2, the handler over-promises | **100** (99) | **90** (89) | + `observe.titration-practice-read-initial` measurement-observation |
| G3 residual, no-op writes, keep | **21** (53) | **21** (52) | 31 left the list; 1 moved to G2 |
| G4, kept in another domain | 10 (10) | 10 (10) | none |
| G5, unexercised, keep | 4 (4) | 4 (4) | none |
| Total | **257** (288) | 159 distinct kinds (168) | |

Rechecked against the new list:
- **Decision 3 (G1 narrowing) stands unchanged.** All 122 pairs are still listed.
  - The observer now watches `location`, `instrumentInstanceId` and the trial record, so G1's claims are now borne out by a run as well as by source reading.
  - In particular, no drag placement but the oven's two lost an instrument pair, which confirms that the `:2940` drop matters only for an item leaving an oven.
- **Decision 4 (G2) stands, with two refinements to option (c) for titration:**
  - deliver and mix: material and evidence, with no equipment. The trial record counts as evidence, so evidence stays.
  - read-initial and read-ph: measurement and evidence. read-final: measurement only.
  - **`practice-read-initial`: evidence only.** It needs its own entry, not the copy of `read-initial` at `titrationOperations.ts:28`.
  - Equipment on generic pours is **not** a G2 candidate. It is either used (18 kinds) or a no-op write to keep (15 kinds), pending decision 7.
- **Decision 5 (G4) stands unchanged.** The same 10 pairs remain.
  - The instrument pair of `place.immersed-ph-probe` is still listed, as expected: the immersion writes the meter's contents, not `instrumentInstanceId`.
- **Decision 7 (the `location` write on a seated receiver) carries more weight than before.**
  - The 18 G3d pairs that left are the run-level sign of it. They are not proof, because which old value they had was not recorded.
  - Deciding it changes the list. So any narrowing of equipment on transfer kinds waits for it.

## 1. Where the contracts are defined, and who shares them

The contract a step is checked against is **derived**. It is not authored per lab.

- **The atom's declared targets.** These come from `src/domain/registry-src/atoms/<family>.json`. `npm run registries:build` compiles them into `src/domain/atomRegistry.json`, and `npm run registries:check` verifies the compiled file. After a change, `docs/atomic-steps.md` is regenerated with `npm run content:docs`.
- **The handler's targets.** These come from `src/domain/atomRegistry.ts`:
  - `operationEffectTargets` (`:161-173`) holds one default per interaction type:
    - `dragToZone`: equipment
    - `snapIntoTarget`: equipment, instrument
    - pour, drops, spot and rinse: equipment, material
    - `placeInInstrument`: equipment, instrument, material
    - `readInstrument`: instrument, measurement-observation, evidence
  - The typed branches add their own targets:
    - titration: `titrationOperations.ts:3-25`
    - extraction: `:449-465`
    - invert: `:466-472`
    - bench: `:473-479`
    - dissolve: `:480-488`
    - source inventory: `:494-503`
    - material transition: `:504-517`
    - develop: `:518-526`
    - final volume: `:527-547`
    - stress: `:548-556`
    - observe handlers: `:259-357`
- **How the two combine.** `deriveActionEffectContract` (`atomRegistry.ts:377-587`) returns the targets as the **union** of atom and handler (`:578-585`). For classes the atom acts as a ceiling (`:569-576`); for targets it does not.
  - Consequence: narrowing an atom removes a domain only when the handler does not also add that domain.

**There is no 3D-only contract source.** Atoms and handlers are shared with 2D, so every narrowing below also narrows 2D's contracts. Who reads the targets:

| Reader | What it does with targets | Effect of narrowing |
|---|---|---|
| `compositionValidation.ts:442-455` | An atomless action's `legacyActionEffects` must equal the derived targets **exactly**. | Changing an *interaction default* (`operationEffectTargets`) breaks every atomless legacy effect of that type, in 2D or 3D. Atomless legacy effects exist only for recordNotebook (2D 590 / 3D 67), submitCalculation (145 / 27), observe (28 / 18), calculate (14 / 18) and record (3 / 11). None exist for pour, drops, spot, rinse, place, snap or readInstrument. Changing an atom touches no legacy effect, because atom-backed actions must not declare one (`:448-449`). |
| `compositionValidation.ts:88-129` | A lab-local action's declared targets must include the derived ones. | Narrowing only loosens this check. Safe. |
| `scripts/checkContentConsistency.mjs:570` | Checks shape and that the domains are known. | None. |
| `scripts/checkCycle05SharedContractAmendment.mjs:107` | Pins some atoms' targets. | None of the 168 kinds is pinned (checked). |
| `bundledCatalogPolicy.ts:731` | Reads classes only. | None. |
| `src/studio3d/**` | Does not read targets. | None. |

The 3D test's observer (`effectAgreement.test.ts`) needs one more piece of context. `changedDomains` (`:88-106`) sees a domain change only through these fields:

| Domain | Fields it watches |
|---|---|
| equipment | `snapZoneId`, `interactionStatus`, a new instance, `attachments`, `apparatusStates` |
| material | instance contents, `state.contents`, `solidStockInitializations` |
| instrument | only `thermalControls` and `photometerCalibration` |
| measurement-observation | measurements, `dataSeries`, `temperatureEvidence` |
| evidence | notebook entries |
| calculation | calculations |

It does **not** see the fields below. The list is complete against `RuntimeState` (`src/domain/types.ts:1444-1505`) and `EquipmentInstance` (`:331-345`). The table gives the domain each field belongs to, which is the rule used to recheck every G1/G2 row:

| Unwatched field | Written at | Domain | Why |
|---|---|---|---|
| `titrationTrials`, `titrationRejectedTrials` | `titrationProcedure.ts:44` (`save`), `:90` (fresh standardization) | **evidence** | The trial record: readings recorded, the accepted endpoint, and the archive of rejected trials. Results and decisions are read from it, as they are from the notebook. |
| `location`, `x`, `y`, `zIndex`, `rotation` | the place branch (`reducer.ts:2939-2960`), and on receivers in many transfer-family branches (listed under G3) | **equipment** | Where an item stands. Only `snapZoneId` and `interactionStatus` are watched. |
| `instrumentInstanceId` | `reducer.ts:2841` (into the oven); dropped at `:2940` by any ordinary placement, which changes state only for an item leaving an oven | **instrument** | An instrument holding a load. |
| `photometerCalibrationEpoch` | moves only together with `photometerCalibration` (`reducer.ts:2367`) | instrument | Hides nothing, because the watched field moves with it. |
| `mixInversions` | `reducer.ts:1669` | **none** (procedural progress) | A count, keyed by action id, of the inversions made so far. It gates the step's completion. The physical result of mixing is not modelled in contents. |
| `dropDispenses`, `markDispenses` | `reducer.ts:923`, `:1509` | none (procedural progress) | Per-action dispense progress. The liquid itself moves in contents, which are watched. |
| `rinsePortions`, `filterPortions`, `precipitationPortions` | `reducer.ts:4771`, `:1737`/`:1764`, `:2087` | none (procedural progress) | Counts of squirts and portions. The material moves in contents, which are watched. |
| `repeatProgress` | `reducer.ts:8619-8658` | none (procedural progress) | Repeat-group iteration bookkeeping, written outside the step's own branch. |
| `completedNodes`, `currentNodeId`, `validationEvidence`, `attemptHistory`, `feedbackQueue` | `performRuntimeAction` (`reducer.ts:8559-8660`) | none (runtime and assessment bookkeeping) | Written for every step, whatever it does, so they cannot tell domains apart. `validationEvidence` is the grader's verdict on the step, not a record the step makes. |

Under this rule:
- The procedural-progress fields move no pair: every row that has one also has its material change in watched contents, or its unused domain is a different one.
- `titrationTrials`, `location` and `instrumentInstanceId` move 46 pairs into G3.

`allowedFor` (`:125-132`) adds two allowances of the test's own:
- `namedMeasurement` (`:109-117`): measurement-observation whenever a step names `measurementId` or `outputMeasurementId`;
- `analysis` is mapped to `calculation`.

`unusedDomains` pools the 3D runs with the WIDER 2D runs (`:325-335`), and counts only steps that completed.

## 2. `unusedDomains`: 168 kinds, 288 (kind, domain) pairs, in five groups

The brief asked for three causes. A close reading needs five, because two further causes are about the test, not the contract (G3), or about where the runtime files the state (G4):

| Group | Cause | Pairs | Kinds | File that would change | 2D affected? |
|---|---|---|---|---|---|
| G1 | Contract over-promises; **only the atom** adds the domain | 122 | 99 | `src/domain/registry-src/atoms/*.json` (+ rebuilt `atomRegistry.json`, `docs/atomic-steps.md`) | Contracts narrow in 2D too; no 2D content breaks |
| G2 | Contract over-promises; **the handler adds it too** (often the atom as well) | 99 | 89 | `src/domain/atomRegistry.ts` (and the atom JSON where the atom also declares it) | Contracts narrow in 2D; content breaks only if an interaction default with atomless legacy effects changes (none of the affected types have any) |
| G3 | The change is real (or a write of the domain's field that may be a no-op), but **the 3D test cannot see it** | 53 | 52 | `src/studio3d/__tests__/effectAgreement.test.ts` only | No |
| G4 | The runtime makes the change, but **keeps it in a different domain** from the contract | 10 | 10 | Either the atom JSON (align the contract) or `src/runtime/reducer.ts` (move the state; shared, needs your yes) | Yes, either way |
| G5 | The change is real, but **no shipped step exercises it** | 4 | 4 | None. Keep the domain | No |
| G6 | The runtime never makes a change it should (a shared-code gap) | 0 | 0 | none found (one adjacent observation, see G6) | — |

Kinds appear in several groups, because a kind can leave different domains unused for different reasons. The full table of 288 rows is in the appendix (§6).

### G1. Over-promised; the atom alone declares the domain (122 pairs)

In each pair, the handler's targets do not include the domain (`atomRegistry.ts:161-173` and the typed branches). The domain therefore comes only from the atom's `effectContract.targets`. The runtime branch the step takes never writes the domain:

- **Material on placements (45 pairs, `place.*`).**
  - `placeInInstrument` would add material, but these steps use `dragToZone` or `snapIntoTarget`, so the material comes from the atom.
  - The place branch, `reducer.ts:2669-2960`, writes only these fields:
    - `location`, `snapZoneId`, `interactionStatus`, `x`/`y`/`zIndex` and attachments (`:2939-2960`);
    - the oven variant at `:2838-2843`.
  - No place path writes contents.
  - Recommendation: **narrow.** Moving a vessel never changes what is in it.
- **Instrument on pours, rinses, spots, drops, dissolves, precipitations and filtrations (≈50 pairs: `transfer.*`, `rinse.*`, `spotSample.*`, `dilute.dropwise-to-mark`, `dissolve.solid-in-solvent`, `filter.pour-through-medium`, `precipitate.add-reagent-in-portions`, `stressEquilibrium.reagent-stress`, `measure.photometric-aliquot`).**
  - The handler for pourInto/dispenseDrops/spotOnto/rinseTarget gives equipment and material only (`:164-167`).
  - None of the runtime paths below writes `thermalControls` or `photometerCalibration`, the only fields the runtime uses for instrument state:
    - the generic transfer path, `reducer.ts:3377-3903`
    - the drain path, `:3353-3375`
    - rinse, `:4581ff`
    - spot, `:3904ff`
    - dissolve/precipitate, `:4002ff`
    - filter, `:4473ff`
  - Recommendation: **narrow.**
- **Instrument on drag-placed atoms (≈20 pairs: `place.balance-instrument`, `place.photometer`, `place.probe-instrument`, `place.remove-*`, `place.developing-chamber`, …).**
  - Setting an instrument on the bench is an equipment change: it gets `snapZoneId` and `interactionStatus` (`:2939-2960`).
  - The same placement drops `instrumentInstanceId` (`:2940`). That changes state only for an item leaving an oven, and none of these kinds does; `place.hot-assembly-onto-pad` is the only shipped exit (G3).
  - Recommendation: **narrow.**
- **Instrument on `observe.configure-photometer`, `observe.read-immersed-probe`, `measure.variable-volume` and `record.modelled-gas-volume-series`.**
  - None of these writes `thermalControls` or `photometerCalibration`.
  - `configure-photometer` is the plain configuration form. Only the brass `photometerConfigurationMode` form touches calibration, as the unreached branch shows (§3).
  - Recommendation: **narrow**, but keep `configure-photometer` if 3D is to adopt scan calibration (§5, decision 6).
- **Material and evidence on `observe.control-calorimetry-stirrer`.**
  - The stirrer handler (`atomRegistry.ts:304-357`) gives equipment and instrument.
  - The runtime (`reducer.ts:5131-5160`) writes `thermalControls` only: no contents and no notebook line.
  - Recommendation: **narrow.**
- **Equipment and material on `observe.measure-chromatography-distance`.**
  - Measuring a distance reads the strip. It does not move or change it.
  - Recommendation: **narrow.**
- **Equipment on `transfer.filtrate-to-waste-container`.**
  - Recommendation: **keep, as G5-like.**
  - The drain path *does* change equipment (`:3353-3375` detaches the source and frees it), but this kind's only shipped use did not take that path.
  - It is listed under G1 only because the atom declares it alone.
- **Evidence on `measure.variable-volume`.**
  - `measureVolume` (`:3139-3352`) writes a measurement and no notebook line.
  - Recommendation: **narrow.**
- **Measurement on `observe.burette-tip-inspection`.**
  - The inspection writes a notebook line only.
  - Recommendation: **narrow.**

2D impact of G1: atom-backed actions carry no legacy effects (`compositionValidation.ts:448-449`), and the lab-local check only loosens (`:88-129`), so no 2D content stops validating. 2D's *contracts* do become stricter about what a 2D step may claim; that is the intent.

### G2. Over-promised; the handler adds the domain (99 pairs)

Narrowing the atom alone does nothing here, because the union at `atomRegistry.ts:578-585` puts the domain back. Every row below was rechecked against the unwatched-field table in §1. The causes, with evidence:

- **Equipment on rinses, drops to a mark and the extraction drain (9 pairs: `rinse.*` ×6, `dilute.dropwise-to-mark`, `transfer.deliver-pipette-to-line`, `transfer.dropwise-to-graduation`, `transfer.drain-separated-phase`).**
  - The handler default is `[equipment, material]` (`:164-167`).
  - These branches write contents, the notebook and progress counters, never an equipment field:
    - rinse: `reducer.ts:4581-4788`
    - mark dispense: `:1483ff`, dispatched at `:2148`
    - extraction drain: `:2252-2288`
  - The generic pour, measure, spot and filtration kinds were here in `e9c9418`. Their branches write the receiver's `location`, so they are now in G3.
- **Instrument and evidence on `readInstrument` steps (`weigh.*` ×4, `observe.read-photometer`, `observe.read-ph-indicator`, `observe.read-aqueous-conductivity`, `observe.read-melting-behavior`, `observe.test-magnetic-response`, `observe.measure-chromatography-distance`).**
  - The default is `[instrument, measurement-observation, evidence]` (`:169`).
  - `weigh` (`:2980-3138`) writes a measurement and no notebook line.
  - No read path writes instrument state.
  - Reading a meter does not change the meter.
- **Instrument on `snapIntoTarget` placements (≈28 `place.*` pairs).**
  - The default is `[equipment, instrument]` (`:163`).
  - Seating a vessel on a support or a funnel is an equipment change only (`:2939-2960`).
  - Two kinds left this group in the amendment:
    - `place.hot-assembly-onto-pad`: it takes the assembly out of the oven, so `instrumentInstanceId` is dropped (`:2940`), now G3.
    - `place.immersed-ph-probe`: the probe's immersion is written into the meter's contents (`:2720-2727`), now G4.
- **Material on bench operations (`control.*burner*`, `observe.*oven*`, `observe.fold-filter-paper`, `observe.set-crucible-lid-askew`).**
  - The bench branch (`:473-479`) gives equipment, material and evidence to every op.
  - In the runtime (`reducer.ts:1785ff`), these ops write `apparatusStates` and a notebook line, never contents:
    - oven: `:1870-1890`
    - fold: `:1853`
    - lid: `:1958`
    - burner: `:1964-1980`, `:2020`
- **Equipment on the other bench operations (`mix.stir-with-rod`, `settle.let-precipitate-settle`, `observe.break-up-precipitate`, `cool.on-heat-safe-pad`, `observe.complete-precipitation-test`, the chromatography marks and drying).**
  - These ops write contents and a notebook line, never `apparatusStates`:
    - stir: `:1805-1810`, notebook only
    - settle: `:1811-1820`
    - drop test: `:1821ff`
    - break-up: `:1921`
    - cool: `:1931`
- **Equipment and evidence on the extraction mix, vent and settle steps.**
  - The extractionOperation branch (`:461-465`) adds them.
  - The runtime (`reducer.ts:2289-2300`) writes only `contents.extractionState`: no equipment field and no notebook line.
- **Equipment and material on `mix.invert-stoppered-vessel`.**
  - The invert branch (`:466-472`) adds both.
  - `executeInversion` (around `reducer.ts:1661-1675`) writes `mixInversions` and a notebook line. Contents are unchanged.
  - Here the equipment pair is a true over-promise. The test's blindness to `mixInversions` affects only evidence-style counting.
- **Equipment on fractions (`dry.fraction-*`, `transfer.fraction-*`, `observe.fraction-observe-residue`).**
  - The fraction branch (`:454-458`) adds it.
  - The runtime (`:2180-2250`) changes contents and the notebook only.
- **Equipment on dissolve.**
  - The dissolve branch (`:480-488`) adds equipment.
  - The dissolve runtime (`reducer.ts:4002ff`) writes contents only.
  - The stress kinds were here in `e9c9418`. `executeStressEquilibrium` moves a target still on the shelf to the workbench (`reducer.ts:1419`), so they are now in G3.
- **Instrument on `developChromatogram.develop-strip`.**
  - The develop branch (`:518-526`) adds equipment, material and instrument.
  - The runtime (`:4268-4472`) writes no instrument field.
  - Its equipment pair is now in G3, because the branch re-seats the paper and may bring the chamber to the bench (`:4413-4427`).
- **Titration.**
  - The handler targets come from `titrationOperations.ts:3-25`. An apparatus effect gives equipment, material and evidence; an acquisition gives measurement and evidence. The runtime is `src/runtime/titrationProcedure.ts`:
    - deliver (`:145-164`) and mix (`:166-184`) write contents and the trial record, with no note and **no equipment field**. Their equipment pairs stay here.
    - Their evidence pairs, like those of read-initial (`:121`) and read-ph (`:197`), are now G3: each calls `save(trial)` (`:44`), which writes `titrationTrials`, and the trial record is evidence (§1).
    - read-final (`:268-271`) only acquires a measurement: no `save`, no note. Its evidence pair stays here, as a true over-promise.
    - observe (`:185-189`) writes a note and the trial, with **no measurement**. Its measurement pair stays here.
- **Evidence and equipment on `dilute.record-resulting-final-volume`.**
  - The final-volume branch (`:527-547`) adds them.
  - The runtime (`reducer.ts:4220-4251`) records the measurement only.
- **Evidence on `observe.identify-temperature-peak` and `observe.read-immersed-probe`.**
  - The temperature-evidence path (`:5209-5299`) writes `temperatureEvidence` and no notebook line.
- **Measurement on `observe.blank-photometer`.**
  - The ordinary zero writes a notebook tag only (`:6030-6041`). The measurement-producing scan modes are G5.

Options for G2. Each is a shared change, so it needs your yes:

- **(a) Narrow a default in `operationEffectTargets`.**
  - Safe for pour, drops, spot, rinse, snap and readInstrument: none has an atomless legacy effect.
  - Would break 2D content for recordNotebook and submitCalculation, which are not proposed.
- **(b) Make the atom a ceiling for targets, as it already is for classes.**
  - Targets would become atom ∩ handler, with the handler's list as the default.
  - This is a one-line change at `atomRegistry.ts:580-582`, combined with G1's atom narrowing.
  - It changes the meaning of every derived contract, so the `legacyActionEffects` exact-match check (`compositionValidation.ts:452-453`) must be rechecked for 2D atomless actions. Those have no atom, so they keep the handler's list and are unaffected.
- **(c) Give the bench and titration branches per-operation targets.**
  - Oven, burner, fold and lid ops would get equipment and evidence. Stir, settle, break-up, cool and drop-test would get material and evidence.
  - Titration deliver and mix would get material and evidence. read-initial and read-ph would get measurement and evidence; read-final would get measurement only.
  - This is the most precise option and the most code.

Recommendation: **(b) plus the G1 atom edits.** Use (c) where one atom's operations differ, as in bench and titration. Option (a) alone would cover only part of the group. Decide this only on the list as it stands after the G3 observer fix and a regenerated golden (§5).

### G3. The test cannot see the change (53 pairs)

**G3a. The titration trial record (9 evidence pairs).** Every titration operation that calls `save(trial)` writes `titrationTrials` (`titrationProcedure.ts:44`), and the trial record is evidence (§1).

| Kind | Evidence |
|---|---|
| `observe.titration-decide`, `observe.titration-practice-decide` | `:208ff` saves the trial (a note only for an incomplete practice) |
| `observe.titration-practice-read-initial` | the practice form only saves (`:121`) |
| `observe.titration-read-initial` | `acquire(save(value), …)` (`:121`) |
| `observe.titration-read-ph` | `save(trial, …)` (`:197`) |
| `transfer.titration-deliver`, `transfer.titration-practice-deliver` | `save(trial, next)` (`:164`) |
| `mix.titration-mix`, `mix.titration-practice-mix` | `save(trial, …)` (`:184`) |

Proposal: in `changedDomains`, count `titrationTrials` and `titrationRejectedTrials` as evidence.

**G3b. The test's own measurement rule (3 pairs).**
- `record.titration-record-initial` and `record.titration-record-final`, measurement-observation. `:125-131` *records* an existing reading (`measurement("measurementId")`). The allowance comes from the test's `namedMeasurement` (`effectAgreement.test.ts:109-117`), not from the contract. Proposal: do not apply `namedMeasurement` to titration record operations.
- `observe.titration-practice-read-initial`, measurement-observation. The practice form acquires nothing (`:121`). This is a contract over-promise for the practice form, listed here because the same row's evidence is G3a.

**G3c. The oven (2 instrument pairs).**
- `place.drying-assembly-into-oven`: the oven holds the item as `location: "oven"` plus `instrumentInstanceId` (`reducer.ts:2838-2843`).
- `place.hot-assembly-onto-pad`: in every shipped drying technique (`drying-3d`, `drying-practice`, `constant-mass-drying-3d`, `constant-mass-drying-practice`), this is the step that takes the assembly out of the oven, and the ordinary placement drops `instrumentInstanceId` (`:2940`).

Proposal: count a change of `instrumentInstanceId` as instrument.

**G3d. An unwatched `location` write on the receiver (39 equipment pairs).** These branches set an equipment field the test does not watch:

| Branch | What it writes | Kinds |
|---|---|---|
| generic liquid and solid transfer, and the shared solid helper | receiver `location: "workbench"` (`reducer.ts:3722`, `:3872`; `solidMaterial.ts:584`, `:727`, `:773`) | 31 `transfer.*` pour kinds (see the appendix) |
| measureVolume | receiver `location: "workbench"` (`reducer.ts:3309`) | `measure.photometric-aliquot`, `measure.variable-volume` |
| spotSample | strip `location: "workbench"` (`:3977`) | `spotSample.apply-baseline-spot` |
| filtration | receiver `location: "snapZone"` (`:1722`, `:4567`) | `filter.pour-through-medium` |
| developChromatogram | paper re-seated (`location`, `snapZoneId`, `interactionStatus`, `:4413-4418`); a shelf chamber brought to the bench (`:4420-4427`) | `developChromatogram.develop-strip` |
| stress equilibrium | a target still on the shelf moved to the workbench (`:1419`, conditional) | `stressEquilibrium.reagent-stress`, `.syringe-manipulation`, `.thermal-stress` |

Many of these writes are probably no-ops in the runs, because the receiver is already on the bench and the watched `snapZoneId`/`interactionStatus` did not change. The test cannot tell, because it does not watch `location`. Under the rule, these pairs are not over-promises until the observer sees `location` and the regenerated golden still lists them.

Proposal: in `changedDomains`, compare `location` (and `x`/`y`/`zIndex`/`rotation`) for equipment.

All G3 proposals are edits to `src/studio3d/__tests__/effectAgreement.test.ts` alone. No shared file changes, and 2D is unaffected. The procedural-progress fields (`mixInversions` and the others in §1) need no observer change.

### G4. The runtime keeps the change in another domain (10 pairs)

These match entries that the test's own KNOWN list (`effectAgreement.test.ts:60-83`) already tolerates in the other direction:

| Kind | Contract says | Runtime writes | Evidence |
|---|---|---|---|
| `observe.open-developing-chamber`, `observe.close-developing-chamber` | equipment | the lid as chamber contents (`developingChamberClosed`) + a note | `reducer.ts:5300-5375`, lid at `:5351-5371` |
| `observe.extraction-layer-state`, `observe.identify-extraction-layers-from-evidence` | measurement-observation | `contents.extractionState` on the funnel | `reducer.ts:2167-2179` |
| `control.light-burner`, `control.set-burner-flame`, `control.turn-off-burner`, `heat.crucible-over-burner`, `observe.set-crucible-lid-askew` | instrument | `apparatusStates` (the burner and crucible are apparatus, not instruments), which the test files as equipment | `reducer.ts:1958-2020`; the oven atoms already declare no instrument for the same storage |
| `place.immersed-ph-probe` | instrument | the meter's contents (`probeImmersedInInstanceId`, readout cleared), which the test files as material | `reducer.ts:2720-2727`; titration read-ph keeps its readout in the same contents (KNOWN) |

Choices:
- **align the contract**: shared atom JSON, which changes 2D contracts but breaks no 2D content;
- **move the state**: a shared runtime change, which affects 2D behaviour and saved state shapes.

Recommendation: **align the contract**, and drop the matching KNOWN entries once it is aligned.

### G5. Real, but no shipped step exercises it (4 pairs): keep

- `observe.blank-photometer` instrument.
  - The generic-scan and selected-wavelength modes write `photometerCalibration` (`reducer.ts:5822-5994`, `:6062-6072`, `:6370-6391`).
  - Only 2D brass and Blue 1 reach them, and both stop before they get there (§4).
  - The shipped 3D blanks are the ordinary zero (`:6030-6041`).
- `observe.read-aqueous-conductivity`, `observe.read-melting-behavior` and `observe.test-magnetic-response` measurement.
  - The `instrumentEvidence` branch (`reducer.ts:6414-6434`) records a measurement.
  - The shipped 3D water test answers conductivity by choice, without `instrumentEvidence`.

Recommendation: **keep**. Mark them in the golden as exercised-by-branch-only if you want the list to stop flagging them.

### G6. Runtime gaps: none found

Every "the runtime never makes it" case reads as a modelling choice, not a missing write. The closest candidate is `mix.stir-with-rod`, which records a note and changes nothing physical (`reducer.ts:1805-1810`). That is an over-promise (G2), not a gap. No shared runtime change is proposed.

**An adjacent observation, not established and not part of the golden.** The generic liquid transfer sets `location: "workbench"` on the receiver unconditionally, after spreading the instance (`reducer.ts:3870-3873`). It keeps `snapZoneId` and `interactionStatus`. So a pour into a seated vessel, such as a cuvette in a photometer or a flask under a burette, could leave it with `location: "workbench"` while it is still `snapped` in its zone.

Whether anything reads that inconsistency is not checked here. It is shared runtime code, so a fix would need your yes; it is listed only as a follow-up to verify.

## 3. `unreachedBranches`: six branches

| Branch | Who uses it | Could a 3D part take it? |
|---|---|---|
| source inventory | Only 2D brass, Blue 1 and thermal decomposition (`sourceInventory`). Brass is refused at that very step (§4). | **Dead for 3D as built.** 3D sets starting inventories through experiment setup. It becomes live only if 3D adopts teacher-entered inventory steps. |
| material transition | No content anywhere uses the learner form. | **Dead.** |
| material transition, confirmed | Only 2D brass, which stops before it. | **Plausible** only if a 3D external-transition step is added; none is planned. |
| observe: timer | `waitSeconds` appears only in 2D hand-warmer; `atom.observe.wait-calorimetry-interval` exists. | **Reasonable for 3D.** A 3D calorimetry part could take it. |
| observe: visual state | No content anywhere uses it; 3D colour changes go through `stressEquilibrium`. | **Dead or redundant** for 3D. |
| observe: photometer configuration | Only 2D brass (`photometerConfigurationMode`); 3D photometer parts use plain configuration. | **Possible** if 3D adopts scan calibration (§5, decision 6). |

## 4. `widerRuns`: where each 2D stop comes from

All three stops come from **the test harness's answers, not from the 2D labs**. `writtenEntries` (`effectAgreement.test.ts:264-269`) answers only required fields whose mode is neither `choice` nor `numeric`, so a numeric entry is left empty. `autoPlay` stops a card-only step with an invalid entry (`src/studio3d/check/autoPlay.ts:204`). It reports `needs-answer` for a `studentResponse` role and `refused` otherwise (`:293`).

| Run | Stop | Step | Why |
|---|---|---|---|
| hand-warmer | needs-answer at `hand-warmer--p1-09-node` | numeric `studentResponse`, `measurementId` `part1-trial-1-initial-temperature` (`public/techniques/hand-warmer-calorimetry.json`) | harness gives no numeric answer |
| brass | refused at `scan-configure-salt-a-inventory-action-node` | `atom.observe.configure-liquid-stock-inventory`, numeric `teacherConfiguration`, no `configuredValue` (`public/techniques/brass-spectrophotometry.json`) | harness gives no numeric answer; the 2D lab leaves the value to the teacher by design |
| blue1 | refused at `i1-record-stock-concentration-node` | `atom.observe.record-teacher-configured-numeric-value`, numeric `teacherConfiguration`, no `configuredValue`, `unresolvedConfirmationPoint` "the teacher supplies the stock concentration"; `public/labs/blue1-spectroscopy.json` gives none | same |

If wanted, the fix is a 3D test-only change: give `writtenEntries` a numeric answer per field. No 2D change is involved.

## 5. Decisions for you, in order

**Update, 2026-11-29 evening:** decision 1 (the observer fix) and the regeneration are done, as §0 records. Decisions 3-5 now act on §0.3's counts, not on §2's.

**Decisions 1, 2 and 4 change shared code that 2D runs:**
- the atom JSON in `src/domain/registry-src/atoms/`, with the generated `atomRegistry.json`;
- `src/domain/atomRegistry.ts`;
- for decision 4's alternative, `src/runtime/reducer.ts`.

You have said to keep the focus on 3D and not to deal with 2D. These three decisions are therefore yours to take or to leave. None of them is needed to make the 3D test's lists accurate.

**First: fix the 3D test's observer. Only `src/studio3d/__tests__/effectAgreement.test.ts` changes; 2D is unaffected.**

1. **(was 3) G3: should the observer watch everything §1 assigns a domain?**
   - `titrationTrials`/`titrationRejectedTrials` as evidence;
   - `location` (with `x`/`y`/`zIndex`/`rotation`) as equipment;
   - `instrumentInstanceId` as instrument;
   - and `namedMeasurement` no longer applied to titration record steps.

   Recommended yes.
2. **(was 6, optional) widerRuns: should the harness give numeric answers** so that hand-warmer, brass and Blue 1 run further and add 2D evidence to the pooled list? This is a 3D test-only change. It may move pairs out of G5 and out of the unreached branches.

**Then: regenerate the golden.** This is a test run, so it needs your OK under the validation policy. The regenerated list replaces G1, G2 and G4 as the basis for what follows. Narrowing now, before the observer is fixed, would remove contract domains that the runtime does produce: most visibly the 39 equipment pairs on pours, measurements and spots, and the 6 titration evidence pairs.

**Only on the corrected list: the shared contract (2D runs this code).**

3. **(was 1) G1: narrow the atoms** whose pairs survive regeneration? Recommended. This is the shared atom JSON plus rebuilt registries and docs. 2D contracts narrow, and no 2D content breaks.
4. **(was 2) G2: how should the handler side be narrowed** for the surviving pairs? Recommended: (b) treat the atom as a ceiling for targets, plus (c) per-operation targets for bench and titration. Either is a shared `atomRegistry.ts` change.
5. **(was 4) G4: align the contract (recommended) or move the runtime state** for the developing chamber's lid, the extraction layer state, the burner and crucible state, and the pH probe's immersion?

**Independent of the order:**

6. **(was 5) G5 and the unreached branches: keep the photometer scan calibration and `instrumentEvidence` domains, and should 3D adopt the timer and photometer-configuration branches?** Recommended: keep the domains. Adopt the timer when a 3D calorimetry part is written. Adopting scan calibration is your call.
7. **(new, follow-up only) Should the `location: "workbench"` write on a seated receiver be checked** (§2, G6 observation)? That is shared runtime code.

## 6. Appendix: all 288 (kind, domain) pairs

"Who adds it" gives where the domain enters the derived contract:
- atom, handler or both: per `atomRegistry.ts:578-585`; titration handler targets per `titrationOperations.ts:3-25`;
- test rule: the domain comes from the test's `namedMeasurement`, not from the contract.

| Step kind | Unused domain | Who adds it | Group | Why |
|---|---|---|---|---|
| `atom.control.light-burner` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.control.light-burner` | material | handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.control.set-burner-flame` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.control.set-burner-flame` | material | handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.control.turn-off-burner` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.control.turn-off-burner` | material | handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.cool.on-heat-safe-pad` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.developChromatogram.develop-strip` | equipment | atom+handler | G3 | re-seats the paper (location, snapZoneId, interactionStatus, reducer.ts:4413-4418) and brings a shelf chamber to the bench (:4420-4427); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.developChromatogram.develop-strip` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dilute.dropwise-to-mark` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dilute.dropwise-to-mark` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.dilute.record-resulting-final-volume` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dilute.record-resulting-final-volume` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dissolve.solid-in-solvent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dissolve.solid-in-solvent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.dissolve.swirl-to-dissolve` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dry.fraction-observe-dryness` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.dry.fraction-remove-solvent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.filter.pour-through-medium` | equipment | atom+handler | G3 | filtration sets the receiver's location to snapZone (reducer.ts:1722, :4567); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.filter.pour-through-medium` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.heat.calorimetry-liquid-to-target` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.heat.crucible-over-burner` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.measure.photometric-aliquot` | equipment | atom+handler | G3 | measureVolume sets the receiver's location (reducer.ts:3309); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.measure.photometric-aliquot` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.measure.variable-volume` | equipment | atom+handler | G3 | measureVolume sets the receiver's location (reducer.ts:3309); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.measure.variable-volume` | evidence | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.measure.variable-volume` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.mix.extraction-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.extraction-funnel` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.invert-stoppered-vessel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.invert-stoppered-vessel` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.stir-with-rod` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.stir-with-rod` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-mix` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-mix` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.mix.titration-practice-mix` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-practice-mix` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.observe.blank-photometer` | instrument | atom+handler | G5 | calibrated blank modes write photometerCalibration; shipped blanks are the ordinary 'zero' (notebook tag) |
| `atom.observe.blank-photometer` | measurement-observation | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.break-up-precipitate` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.burette-tip-inspection` | measurement-observation | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.close-developing-chamber` | equipment | atom+handler | G4 | lid kept in chamber contents (KNOWN -> material) |
| `atom.observe.close-oven-door` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.complete-precipitation-test` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.configure-photometer` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.control-calorimetry-stirrer` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.control-calorimetry-stirrer` | evidence | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.control-calorimetry-stirrer` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.dry-chromatography-spot` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.dry-developed-chromatography-paper` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.extraction-layer-state` | measurement-observation | atom+handler | G4 | layer state kept in funnel contents.extractionState (KNOWN -> material) |
| `atom.observe.fold-filter-paper` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.fraction-observe-residue` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.identify-extraction-layers-from-evidence` | measurement-observation | atom+handler | G4 | layer state kept in funnel contents.extractionState (KNOWN -> material) |
| `atom.observe.identify-temperature-peak` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.mark-chromatography-baseline` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.mark-chromatography-solvent-front` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.measure-chromatography-distance` | equipment | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.measure-chromatography-distance` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.measure-chromatography-distance` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.open-developing-chamber` | equipment | atom+handler | G4 | lid kept in chamber contents (KNOWN -> material) |
| `atom.observe.open-oven-door` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.read-aqueous-conductivity` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.read-aqueous-conductivity` | measurement-observation | atom+handler | G5 | instrumentEvidence branch records a measurement; shipped steps answer by choice/notebook |
| `atom.observe.read-immersed-probe` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.read-immersed-probe` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.observe.read-melting-behavior` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.read-melting-behavior` | measurement-observation | atom+handler | G5 | instrumentEvidence branch records a measurement; shipped steps answer by choice/notebook |
| `atom.observe.read-ph-indicator` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.read-photometer` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.set-crucible-lid-askew` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.observe.set-crucible-lid-askew` | material | handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.set-drying-oven` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.test-magnetic-response` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.test-magnetic-response` | measurement-observation | atom+handler | G5 | instrumentEvidence branch records a measurement; shipped steps answer by choice/notebook |
| `atom.observe.titration-decide` | evidence | atom+handler | G3 | decide writes titrationTrials only (not observed) |
| `atom.observe.titration-observe` | measurement-observation | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.titration-practice-decide` | evidence | atom+handler | G3 | decide writes titrationTrials only (not observed) |
| `atom.observe.titration-practice-observe` | measurement-observation | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.titration-practice-read-initial` | evidence | atom+handler | G3 | practice read-initial writes titrationTrials only (not observed) |
| `atom.observe.titration-practice-read-initial` | measurement-observation | atom+handler | G3 | practice read-initial writes titrationTrials only (not observed) |
| `atom.observe.titration-read-final` | evidence | atom+handler | G2 | read-final only acquires a measurement; no save, no note (titrationProcedure.ts:268-271) |
| `atom.observe.titration-read-initial` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.observe.titration-read-ph` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.place.assemble-calorimeter` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.balance-instrument` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.burette-filling-funnel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.burette-filling-funnel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.burette-support` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.burette-support` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.calorimetry-heating-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.calorimetry-heating-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.calorimetry-volume-device` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.calorimetry-volume-device` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.developing-chamber` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.developing-chamber` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.drying-assembly-into-oven` | instrument | atom+handler | G3 | oven holding kept as location 'oven' + instrumentInstanceId (not observed) |
| `atom.place.drying-assembly-into-oven` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.equilibrium-bath-thermometer` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.equilibrium-bath-thermometer` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.equilibrium-display-tube` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.equilibrium-display-tube` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filling-funnel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.filling-funnel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filter-medium` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.filter-medium` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filter-medium-on-balance` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.filter-medium-on-balance` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-funnel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.filtration-funnel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-receiver` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.filtration-receiver` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-support` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-support` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-vacuum-source` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.filtration-vacuum-source` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.gas-collection-apparatus` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.gas-collection-apparatus` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.hot-assembly-onto-pad` | instrument | atom+handler | G3 | leaving the oven strips instrumentInstanceId (reducer.ts:2940), unwatched |
| `atom.place.hot-assembly-onto-pad` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.immersed-ph-probe` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.immersed-ph-probe` | instrument | atom+handler | G4 | probe immersion kept in the meter's contents (reducer.ts:2720-2727), which the test files as material |
| `atom.place.insert-cuvette` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.insert-cuvette` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.insert-strip-into-chamber` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.insert-strip-into-chamber` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.lock-syringe-plunger` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.lock-syringe-plunger` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.measuring-ruler` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.measuring-ruler` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.mount-burette` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.mount-burette` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.photometer` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.photometer` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.pipette-filler` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.pipette-filler` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.precipitation-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.precipitation-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.probe-instrument` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-burette-filling-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-burette-filling-funnel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-calorimeter-probe` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-calorimeter-probe` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-calorimetry-heating-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-calorimetry-heating-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-cuvette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-cuvette` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-developed-strip` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-developed-strip` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-filling-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-filling-funnel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-stirring-rod` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-stirring-rod` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-stopper` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.remove-stopper` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.select-clean-dry-receiving-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.select-clean-dry-receiving-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.stationary-phase` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.stationary-phase` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.stirring-rod-in-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.stirring-rod-in-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.stopper-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.stopper-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.take-down-gas-collection-apparatus` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.take-down-gas-collection-apparatus` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.thermal-crucible-assembly` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.thermal-crucible-assembly` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.thermal-heating-instrument` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.thermal-support` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.titration-receiver` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.titration-receiver` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.transfer-medium-to-drying-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.transfer-medium-to-drying-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.variable-volume-device` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.variable-volume-device` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.weighed-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.weighed-vessel` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.precipitate.add-reagent-in-portions` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.precipitate.add-reagent-in-portions` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.record.modelled-gas-volume-series` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.record.titration-record-final` | measurement-observation | test rule | G3 | test's namedMeasurement rule: measurementId names the reading recorded, not produced |
| `atom.record.titration-record-initial` | measurement-observation | test rule | G3 | test's namedMeasurement rule: measurementId names the reading recorded, not produced |
| `atom.rinse.clean-titration-receiver` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.clean-titration-receiver` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.rinse.condition-burette` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.condition-burette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.rinse.quantitative-transfer` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.quantitative-transfer` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.rinse.stirring-rod-into-vessel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.stirring-rod-into-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.rinse.wash-precipitate` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.wash-precipitate` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.rinse.wet-filter-medium` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.rinse.wet-filter-medium` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.settle.extraction-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.settle.extraction-funnel` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.settle.let-precipitate-settle` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.spotSample.apply-baseline-spot` | equipment | atom+handler | G3 | spotSample sets the strip's location (reducer.ts:3977); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.spotSample.apply-baseline-spot` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.stressEquilibrium.reagent-stress` | equipment | atom+handler | G3 | moves a target still on the shelf to the workbench (reducer.ts:1419, conditional); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.stressEquilibrium.reagent-stress` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.stressEquilibrium.syringe-manipulation` | equipment | atom+handler | G3 | moves a target still on the shelf to the workbench (reducer.ts:1419, conditional); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.stressEquilibrium.thermal-stress` | equipment | atom+handler | G3 | moves a target still on the shelf to the workbench (reducer.ts:1419, conditional); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.stressEquilibrium.thermal-stress` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.add-drying-agent` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.add-drying-agent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.add-indicator` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.add-indicator` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.add-practice-indicator` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.add-practice-indicator` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.apply-test-solvent` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.apply-test-solvent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.brass-digest-to-volumetric-flask` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.brass-digest-to-volumetric-flask` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.burette-rinsate-to-waste` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.burette-rinsate-to-waste` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.calorimetry-solution-to-drain` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.charge-developing-chamber` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.charge-developing-chamber` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.charge-extraction-funnel` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.charge-extraction-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.deliver-pipette-to-line` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.deliver-pipette-to-line` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.discard-practice-mixture` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.discard-practice-mixture` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.discard-titrated-mixture` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.discard-titrated-mixture` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.dispose-to-waste-stream` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.dispose-to-waste-stream` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.drain-separated-phase` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.drain-separated-phase` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.draw-into-transfer-pipette` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.draw-into-transfer-pipette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.dropwise-to-graduation` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.dropwise-to-graduation` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.equilibrium-mixture-portion` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.equilibrium-mixture-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-below-graduation` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.fill-below-graduation` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-burette` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.fill-burette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-cuvette` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.fill-cuvette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-pipette-to-zero-mark` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.fill-pipette-to-zero-mark` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.filtrate-to-drain` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.filtrate-to-waste-container` | equipment | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fraction-collect-residue` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fraction-remove-drying-agent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.heated-product-to-labeled-recovery` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.initiate-timed-reaction` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.initiate-timed-reaction` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.load-solid-onto-weighing-support` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.load-spotting-tool` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.load-spotting-tool` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.measured-liquid` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.measured-liquid` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.measured-liquid-to-precipitation-vessel` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.measured-liquid-to-precipitation-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.microsample-portion` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.microsample-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.route-solvent-waste` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.route-solvent-waste` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.solid-portion` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.solid-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.titration-deliver` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.titration-deliver` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.transfer.titration-practice-deliver` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.titration-practice-deliver` | evidence | atom+handler | G3 | writes titrationTrials via save(trial) (titrationProcedure.ts:44), unwatched; the trial record is evidence |
| `atom.transfer.unheated-mixture-to-labeled-recovery` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.unmeasured-solvent` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.unmeasured-solvent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.weighed-sample-to-vessel` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.weighed-sample-to-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.weighed-solid-through-funnel` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.weighed-solid-through-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.working-portion` | equipment | atom+handler | G3 | generic transfer sets the receiver's location to workbench (reducer.ts:3722, :3872; solid helper solidMaterial.ts:584/727/773); location is unwatched (only snapZoneId/interactionStatus are) |
| `atom.transfer.working-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.vent.extraction-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.vent.extraction-funnel` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.dry-assembly` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.dry-assembly` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.filter-medium-tare` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.filter-medium-tare` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.tare-vessel` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.tare-vessel` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.vessel-supported-balance-display` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.weigh.vessel-supported-balance-display` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
