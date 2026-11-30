# Effect agreement golden: the lists read entry by entry (2026-11-29)

Subject: `src/studio3d/__tests__/golden/effectAgreement.json`, as committed in `1ad84d2`.
This is a report with recommendations. Nothing in the product, the shared code or 2D was changed.
Validation was source reading and static checks only. Under the repository's validation policy, no Vitest or other detailed test was run.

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

It does **not** see `titrationTrials`, `titrationRejectedTrials`, `mixInversions`, `dropDispenses`, `markDispenses`, `rinsePortions`, `precipitationPortions`, `filterPortions`, `repeatProgress`, `location`, `instrumentInstanceId` or `photometerCalibrationEpoch`.

`allowedFor` (`:125-132`) adds two allowances of the test's own:
- `namedMeasurement` (`:109-117`): measurement-observation whenever a step names `measurementId` or `outputMeasurementId`;
- `analysis` is mapped to `calculation`.

`unusedDomains` pools the 3D runs with the WIDER 2D runs (`:325-335`), and counts only steps that completed.

## 2. `unusedDomains`: 168 kinds, 288 (kind, domain) pairs, in five groups

The brief asked for three causes. A close reading needs five, because two further causes are about the test, not the contract (G3), or about where the runtime files the state (G4):

| Group | Cause | Pairs | Kinds | File that would change | 2D affected? |
|---|---|---|---|---|---|
| G1 | Contract over-promises; **only the atom** adds the domain | 122 | 99 | `src/domain/registry-src/atoms/*.json` (+ rebuilt `atomRegistry.json`, `docs/atomic-steps.md`) | Contracts narrow in 2D too; no 2D content breaks |
| G2 | Contract over-promises; **the handler adds it too** (often the atom as well) | 146 | 129 | `src/domain/atomRegistry.ts` (and the atom JSON where the atom also declares it) | Contracts narrow in 2D; content breaks only if an interaction default with atomless legacy effects changes (none of the affected types have any) |
| G3 | The change is real, but **the 3D test cannot see it** | 7 | 6 | `src/studio3d/__tests__/effectAgreement.test.ts` only | No |
| G4 | The runtime makes the change, but **keeps it in a different domain** from the contract | 9 | 9 | Either the atom JSON (align the contract) or `src/runtime/reducer.ts` (move the state; shared, needs your yes) | Yes, either way |
| G5 | The change is real, but **no shipped step exercises it** | 4 | 4 | None. Keep the domain | No |
| G6 | The runtime never makes a change it should (a shared-code gap) | 0 | 0 | none found | — |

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
  - Recommendation: **narrow.**
- **Instrument on `observe.configure-photometer`, `observe.read-immersed-probe`, `measure.variable-volume` and `record.modelled-gas-volume-series`.**
  - None of these writes `thermalControls` or `photometerCalibration`.
  - `configure-photometer` is the plain configuration form. Only the brass `photometerConfigurationMode` form touches calibration, as the unreached branch shows (§3).
  - Recommendation: **narrow**, but keep `configure-photometer` if 3D is to adopt scan calibration (§5, decision 5).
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

### G2. Over-promised; the handler adds the domain (146 pairs)

Narrowing the atom alone does nothing here, because the union at `atomRegistry.ts:578-585` puts the domain back. The causes, with evidence:

- **Equipment on pours, drops, spots and rinses (≈55 pairs).**
  - The handler default is `[equipment, material]` (`:164-167`).
  - The generic transfer path (`reducer.ts:3377-3903`) writes contents and `dataSeries` only: no `snapZoneId`, `interactionStatus` or attachments.
  - Only the drain path (`:3353-3375`) changes equipment. The drain kinds (`transfer.filtrate-to-drain`, …) are therefore *not* in this group.
- **Instrument and evidence on `readInstrument` steps (`weigh.*` ×4, `observe.read-photometer`, `observe.read-ph-indicator`, `observe.read-aqueous-conductivity`, `observe.read-melting-behavior`, `observe.test-magnetic-response`, `observe.measure-chromatography-distance`).**
  - The default is `[instrument, measurement-observation, evidence]` (`:169`).
  - `weigh` (`:2980-3138`) writes a measurement and no notebook line.
  - No read path writes instrument state.
  - Reading a meter does not change the meter.
- **Instrument on `snapIntoTarget` placements (≈30 `place.*` pairs).**
  - The default is `[equipment, instrument]` (`:163`).
  - Seating a vessel on a support or a funnel is an equipment change only (`:2939-2960`).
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
- **Equipment on dissolve and stress.**
  - The dissolve branch (`:480-488`) and the stress branch (`:548-556`) add equipment.
  - Neither the dissolve runtime (`:4002ff`) nor the stress runtime (`:5126`) moves anything. For the syringe, the plunger travel is in contents.
- **Equipment and instrument on `developChromatogram.develop-strip`.**
  - The develop branch (`:518-526`) adds equipment, material and instrument.
  - The runtime (`:4268-4472`) writes the paper's chromatogram only.
- **Titration.**
  - The handler targets come from `titrationOperations.ts:3-25`. An apparatus effect gives equipment, material and evidence; an acquisition gives measurement and evidence. The runtime is `src/runtime/titrationProcedure.ts`:
    - deliver (`:145-164`) and mix (`:166-184`) write contents and `titrationTrials`, with **no note** and no equipment field. Their equipment and evidence are unused.
    - read-initial, read-final and read-ph acquire a measurement but write **no note** (`:104-123`, `:268-271`, `:191-199`). Their evidence is unused.
    - observe (`:185-189`) writes a note and the trial, with **no measurement**. Its measurement is unused.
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
  - Titration deliver and mix would get material; the reads would get measurement only.
  - This is the most precise option and the most code.

Recommendation: **(b) plus the G1 atom edits.** Use (c) where one atom's operations differ, as in bench and titration. Option (a) alone would cover only part of the group.

### G3. Real change the 3D test cannot see (7 pairs)

| Kind | Domain | Evidence | Proposal |
|---|---|---|---|
| `observe.titration-decide`, `observe.titration-practice-decide` | evidence | `titrationProcedure.ts:208ff` writes `titrationTrials` (a note only for an incomplete practice) | In `changedDomains`, count `titrationTrials`/`titrationRejectedTrials` as evidence |
| `observe.titration-practice-read-initial` | evidence, measurement-observation | the practice form only saves the trial (`:104-123`) | same; the measurement is a G2-style over-promise for the practice form |
| `record.titration-record-initial`, `record.titration-record-final` | measurement-observation | `:125-131` *records* an existing reading (`measurement("measurementId")`); the allowance comes from the test's `namedMeasurement` (`effectAgreement.test.ts:109-117`), not the contract | Do not apply `namedMeasurement` to titration record operations |
| `place.drying-assembly-into-oven` | instrument | the oven holding is `location: "oven"` + `instrumentInstanceId` (`reducer.ts:2838-2843`), which the test does not watch | Count `instrumentInstanceId` (holding an item) as instrument |

These are 3D test-only edits. No shared file changes. Also consider counting `mixInversions` (the invert kinds): it makes no pair here go away, but it stops the evidence of an invert depending on the notebook line alone.

### G4. The runtime keeps the change in another domain (9 pairs)

These match entries that the test's own KNOWN list (`effectAgreement.test.ts:60-83`) already tolerates in the other direction:

| Kind | Contract says | Runtime writes | Evidence |
|---|---|---|---|
| `observe.open-developing-chamber`, `observe.close-developing-chamber` | equipment | the lid as chamber contents (`developingChamberClosed`) + a note | `reducer.ts:5300-5375`, lid at `:5351-5371` |
| `observe.extraction-layer-state`, `observe.identify-extraction-layers-from-evidence` | measurement-observation | `contents.extractionState` on the funnel | `reducer.ts:2167-2179` |
| `control.light-burner`, `control.set-burner-flame`, `control.turn-off-burner`, `heat.crucible-over-burner`, `observe.set-crucible-lid-askew` | instrument | `apparatusStates` (the burner and crucible are apparatus, not instruments), which the test files as equipment | `reducer.ts:1958-2020`; the oven atoms already declare no instrument for the same storage |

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

## 3. `unreachedBranches`: six branches

| Branch | Who uses it | Could a 3D part take it? |
|---|---|---|
| source inventory | Only 2D brass, Blue 1 and thermal decomposition (`sourceInventory`). Brass is refused at that very step (§4). | **Dead for 3D as built.** 3D sets starting inventories through experiment setup. It becomes live only if 3D adopts teacher-entered inventory steps. |
| material transition | No content anywhere uses the learner form. | **Dead.** |
| material transition, confirmed | Only 2D brass, which stops before it. | **Plausible** only if a 3D external-transition step is added; none is planned. |
| observe: timer | `waitSeconds` appears only in 2D hand-warmer; `atom.observe.wait-calorimetry-interval` exists. | **Reasonable for 3D.** A 3D calorimetry part could take it. |
| observe: visual state | No content anywhere uses it; 3D colour changes go through `stressEquilibrium`. | **Dead or redundant** for 3D. |
| observe: photometer configuration | Only 2D brass (`photometerConfigurationMode`); 3D photometer parts use plain configuration. | **Possible** if 3D adopts scan calibration (§5, decision 5). |

## 4. `widerRuns`: where each 2D stop comes from

All three stops come from **the test harness's answers, not from the 2D labs**. `writtenEntries` (`effectAgreement.test.ts:264-269`) answers only required fields whose mode is neither `choice` nor `numeric`, so a numeric entry is left empty. `autoPlay` stops a card-only step with an invalid entry (`src/studio3d/check/autoPlay.ts:204`). It reports `needs-answer` for a `studentResponse` role and `refused` otherwise (`:293`).

| Run | Stop | Step | Why |
|---|---|---|---|
| hand-warmer | needs-answer at `hand-warmer--p1-09-node` | numeric `studentResponse`, `measurementId` `part1-trial-1-initial-temperature` (`public/techniques/hand-warmer-calorimetry.json`) | harness gives no numeric answer |
| brass | refused at `scan-configure-salt-a-inventory-action-node` | `atom.observe.configure-liquid-stock-inventory`, numeric `teacherConfiguration`, no `configuredValue` (`public/techniques/brass-spectrophotometry.json`) | harness gives no numeric answer; the 2D lab leaves the value to the teacher by design |
| blue1 | refused at `i1-record-stock-concentration-node` | `atom.observe.record-teacher-configured-numeric-value`, numeric `teacherConfiguration`, no `configuredValue`, `unresolvedConfirmationPoint` "the teacher supplies the stock concentration"; `public/labs/blue1-spectroscopy.json` gives none | same |

If wanted, the fix is a 3D test-only change: give `writtenEntries` a numeric answer per field. No 2D change is involved.

## 5. Decisions for you

1. **G1, 122 pairs: narrow the atoms?** Recommended. This is shared atom JSON plus rebuilt registries and docs. 2D contracts narrow, and no 2D content breaks.
2. **G2, 146 pairs: how to narrow the handler side?** Recommended: (b) treat the atom as a ceiling for targets, plus (c) per-operation targets for bench and titration. Either is a shared `atomRegistry.ts` change.
3. **G3: may the 3D test see `titrationTrials`/`instrumentInstanceId`, and stop applying `namedMeasurement` to titration record steps?** Recommended yes. This is a 3D test-only change.
4. **G4: align the contract (recommended) or move the runtime state** for the developing chamber's lid, the extraction layer state and the burner/crucible state?
5. **G5 and unreached branches: keep the photometer scan calibration and `instrumentEvidence` domains, and should 3D adopt the timer and photometer-configuration branches?** Recommended: keep the domains. Adopt the timer when a 3D calorimetry part is written; adopting scan calibration is your call.
6. **widerRuns: give the harness numeric answers** so that hand-warmer, brass and Blue 1 run further and feed more 2D evidence into the pooled `unusedDomains`? This is 3D test-only. It may move some pairs out of G5.

After decisions 1–4, regenerate the golden. Running the test is yours to request, under the validation policy.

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
| `atom.developChromatogram.develop-strip` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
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
| `atom.filter.pour-through-medium` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.filter.pour-through-medium` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.heat.calorimetry-liquid-to-target` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.heat.crucible-over-burner` | instrument | atom | G4 | burner/crucible state kept in apparatusStates, which the test files as equipment |
| `atom.measure.photometric-aliquot` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.measure.photometric-aliquot` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.measure.variable-volume` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.measure.variable-volume` | evidence | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.measure.variable-volume` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.mix.extraction-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.extraction-funnel` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.invert-stoppered-vessel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.invert-stoppered-vessel` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.stir-with-rod` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.stir-with-rod` | material | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-mix` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-mix` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-practice-mix` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.mix.titration-practice-mix` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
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
| `atom.observe.titration-read-final` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.titration-read-initial` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.observe.titration-read-ph` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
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
| `atom.place.hot-assembly-onto-pad` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.hot-assembly-onto-pad` | material | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.place.immersed-ph-probe` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.place.immersed-ph-probe` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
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
| `atom.spotSample.apply-baseline-spot` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.spotSample.apply-baseline-spot` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.stressEquilibrium.reagent-stress` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.stressEquilibrium.reagent-stress` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.stressEquilibrium.syringe-manipulation` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.stressEquilibrium.thermal-stress` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.stressEquilibrium.thermal-stress` | instrument | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.add-drying-agent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.add-drying-agent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.add-indicator` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.add-indicator` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.add-practice-indicator` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.add-practice-indicator` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.apply-test-solvent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.apply-test-solvent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.brass-digest-to-volumetric-flask` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.brass-digest-to-volumetric-flask` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.burette-rinsate-to-waste` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.burette-rinsate-to-waste` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.calorimetry-solution-to-drain` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.charge-developing-chamber` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.charge-developing-chamber` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.charge-extraction-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.charge-extraction-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.deliver-pipette-to-line` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.deliver-pipette-to-line` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.discard-practice-mixture` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.discard-practice-mixture` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.discard-titrated-mixture` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.discard-titrated-mixture` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.dispose-to-waste-stream` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.dispose-to-waste-stream` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.drain-separated-phase` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.drain-separated-phase` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.draw-into-transfer-pipette` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.draw-into-transfer-pipette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.dropwise-to-graduation` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.dropwise-to-graduation` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.equilibrium-mixture-portion` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.equilibrium-mixture-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-below-graduation` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fill-below-graduation` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-burette` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fill-burette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-cuvette` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fill-cuvette` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fill-pipette-to-zero-mark` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fill-pipette-to-zero-mark` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.filtrate-to-drain` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.filtrate-to-waste-container` | equipment | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.fraction-collect-residue` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.fraction-remove-drying-agent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.heated-product-to-labeled-recovery` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.initiate-timed-reaction` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.initiate-timed-reaction` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.load-solid-onto-weighing-support` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.load-spotting-tool` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.load-spotting-tool` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.measured-liquid` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.measured-liquid` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.measured-liquid-to-precipitation-vessel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.measured-liquid-to-precipitation-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.microsample-portion` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.microsample-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.route-solvent-waste` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.route-solvent-waste` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.solid-portion` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.solid-portion` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.titration-deliver` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.titration-deliver` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.titration-practice-deliver` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.titration-practice-deliver` | evidence | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.unheated-mixture-to-labeled-recovery` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.unmeasured-solvent` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.unmeasured-solvent` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.weighed-sample-to-vessel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.weighed-sample-to-vessel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.weighed-solid-through-funnel` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
| `atom.transfer.weighed-solid-through-funnel` | instrument | atom | G1 | atom adds it; the branch taken never writes it |
| `atom.transfer.working-portion` | equipment | atom+handler | G2 | handler adds it (atom may too); the branch taken never writes it |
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
