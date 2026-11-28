# Composable 3D, stage S19: the qualitative tests pack

Built 2026-11-25 on `claude/lab-studio-3d`, starting from `55e03ab`. Nothing was pushed, merged or deployed. The pack
remakes two shipped 2D experiments as 3D experiments put together from catalogue parts: "What's in That Bottle?
Bonding in Unknown Solids" (`public/labs/bonding-unknown-solids.json`) and "Equilibrium Rainbow Display"
(`public/labs/equilibrium-rainbow-display.json`). Every choice the brief would have stopped for was taken on the
session's own recommendation under Emil's instruction of 2026-11-24 ("Do not ask questions for new 3d model, go ahead
with it. For other changes, go with the best recommendation without asking."); each is written up as C38 to C40 in the
plan's DECISIONS_FOR_EMIL.md for him to review.

## What now works

- **Twelve new models**, made with the Blender tools in `tools/blender/equipment/` and validated as the others are
  (commit `70c1ecd`):
  - Three bottles from the shared bottle builder: `naoh-bottle` (82 KB, the 250 mL laboratory bottle in milky
    polyethylene, since sodium hydroxide etches glass), `reagent-bottle-1l` (114 KB, the wide-necked reagent bottle
    at 1 L) and `dropper-bottle` (98 KB, a 30 mL Boston-round glass bottle under a dropper cap with a rubber bulb).
  - Instruments: `conductivity-tester` (19 KB, a pen-shaped battery tester with a lamp window and two electrodes
    that light the lamp through a sample), `melting-point-apparatus` (44 KB, a heated block with a magnifying
    eyepiece, a temperature window and a heating dial), `thermometer` (75 KB, a 12 inch glass thermometer reading
    -10 to 110 °C), `magnet` (14 KB, a painted bar magnet) and `ph-paper` (25 KB, a box of wide-range indicator
    paper with its colour chart on the lid).
  - For the equilibrium rainbow: `luer-lock-syringe` (116 KB, a 60 mL syringe whose Luer-lock tip is closed by a
    screw cap, its plunger rod drilled for the nail), `locking-nail` (8 KB, the 8d nail that holds the plunger
    out), `sample-rack` (25 KB, a six-place display rack) and `reagent-tray` (5 KB, a moulded tray). The experiment
    does not use the tray (C39); it is drawn for the parts library.
- **Eleven new parts**, all generic and composable, in the parts library (commit `970daea`):
  - From Bonding Solids Tests: **Test a Solid in Water** (`water-test-3d`, 6 steps: take a portion of the solid, add
    the water, look, read the conductivity tester, read the pH paper, empty the tube into the waste), **Test a Solid
    in a Liquid** (`solvent-test-3d`, 4 steps) and **Test a Dry Solid: Magnetism and Melting** (`dry-test-3d`, 3
    steps). They share one step builder, `qualitativeSteps.mjs`.
  - From Quick Ache Component Property Evidence: **Test a Solid with a Reagent** (`property-test-3d`, 3 steps), the
    same builder with a 1 L bottle of reagent. No experiment uses it yet.
  - From Equilibrium Rainbow Inquiry, sharing `equilibriumSteps.mjs`: **Make an Equilibrium Mixture** (5 steps, a
    stock from two liquids), **Dissolve a Solid for an Equilibrium Mixture** (4), **Add a Reagent to an Equilibrium
    Mixture** (1), **Stress an Equilibrium Mixture** (2, a portion of the stock stressed with a reagent), **Heat an
    Equilibrium Mixture** (3, a portion in the hot bath with the thermometer), **Lower the Pressure on a Gas
    Equilibrium** (10, the syringe, its valve and the locking nail) and **Set Out an Equilibrium Colour Display** (7,
    six tubes into the rack in order).
- **Bonding in Unknown Solids**, `evidence/S19_bonding_unknown_solids.experiment.json` (id
  `bonding-unknown-solids-3d`), checked by `src/studio3d/__tests__/bondingUnknownSolids.test.ts`:
  - The lab's safety review, a note of the samples and the six-test panel, the protocol and its approval.
  - Four knowns, one for each bond type (sodium chloride, sucrose, paraffin wax, iron filings), each tested in water,
    in hexanes and dry; then the criteria, the flowchart and its check against the knowns.
  - Four blind unknowns tested the same way; then the classification, the reliability review, the teacher's release
    of the identities, the matching, the instructor check and the postlab questions, with model answers.
  - The conductivity tester, pH paper, magnet and melting point apparatus show the reading the teacher prepared for
    each sample, and the automatic player reads it off them. 24 parts; plays to the end in 117 steps.
- **Equilibrium Rainbow Display**, `evidence/S19_equilibrium_rainbow.experiment.json` (id
  `equilibrium-rainbow-display-3d`), checked by `src/studio3d/__tests__/equilibriumRainbow.test.ts`:
  - Four of the lab's six systems: bromothymol blue (stressed with acid, base and a sodium chloride control),
    iron-thiocyanate (more iron(III), then phosphate), cobalt chloride in ethanol (the hot bath, water, 12 M
    hydrochloric acid, and a portion kept unstressed) and soda water with methyl red (lowering the pressure in the
    syringe). The stocks' quantities and the colours are the 2D technique's; the 3 mL portions are this pack's (C39).
  - Changed 2026-11-27 (the fidelity review of S00-S20, M13, on your yes): the cobalt chloride's chloride trial used
    solid sodium chloride and showed no change, which is honest, since sodium chloride barely dissolves in ethanol, but
    the experiment called the result an intermediate violet. It now uses the 2D lab's 12 M HCl dropper bottle, and
    turns blue: concentrated hydrochloric acid turns the pink complex violet, then blue, mainly [CoCl4]2- (RSC
    Education, "The equilibrium between two coloured cobalt species", Nuffield Foundation and RSC). The violet comes
    from the stock itself, a 3 mL portion kept unstressed by the new part Keep a Portion of an Equilibrium Mixture
    (`equilibrium-portion-3d`). The safety notes add the 2D lab's "12 M HCl requires teacher approval and small,
    dropwise additions while stirring" (without the ammonia this experiment does not use) and RSC's hazard: it causes
    severe skin burns and eye damage and may irritate the airways (CLEAPSS HC047a).
  - The lab's safety and glove steps, a prediction and teacher approval before each system, four evidence records
    after each, the hot bath's temperature, the review, the choice of a tube for each colour, the stress-diversity
    check, the rationale and the teacher's final review, with model answers.
  - The display: red (iron with more iron(III)), orange (the soda sample), yellow (iron with phosphate), green
    (bromothymol blue control), blue (bromothymol blue with base) and violet (the unstressed cobalt stock), in the
    rack's six places. 16 parts; plays to the end in 87 steps (15 parts and 86 steps before 2026-11-27; read from the
    source, not run).

## Shared code changed

- `src/studio3d/adapters/instrumentDisplay.ts` and `src/studio3d/equipment3d/displayPolicies.json`: a new display
  policy, "teacher-prepared-reading". An instrument under it shows the reading the teacher set on the step that reads
  it (a number or words, with a unit where it has one), once the step before that read is done, as the photometer
  does since C22. Nothing compares it with what the learner enters. The four new instruments use it.
- `src/studio3d/check/answers.ts`: for a choice question, the automatic player picks the option the instrument
  shows, if it shows one of the options. No earlier experiment has such an instrument, so their answers are unchanged.
- `scripts/practice3d/common.mjs`: two helpers for the job sheets' exclusions, `tooSmall` ("it holds 30 mL, and the
  bottle of acid starts with 120 mL") and `printedLabel` ("its model has "2-Propanol" written on it..."). Every
  existing written-out exclusion of the label kind now uses `printedLabel`; the catalogue came out byte for byte the
  same after that change.
- **Older parts' job sheets** (`dilution`, `measuredDilution`, `measuringVolume`, `dissolving`, `timedReaction` and
  six titration parts): the new 30 mL dropper bottle and 250 mL NaOH bottle became possible stand-ins for bottles in
  older jobs. Where they hold less than the job's item starts with, the job now leaves them out, with the reason
  written. Where they fit, they are a new choice: nine older jobs gained one (the titrant's bottle in six titration
  parts may be the NaOH bottle, and the indicator's bottle in three may be the dropper bottle). The acceptance test
  pins every new choice.
- `tools/blender/equipment/_bottles.py`: the bottle builder takes another body material, no thread and no print, for
  the NaOH and dropper bottles. Rebuilt with it, the 250 mL reagent bottle and the graduated cylinder differ from
  the old build only in the order of their glass's triangles, as two builds of the same tree also do; their shipped
  files were not touched.
- `tools/blender/equipment/_racks.py` (new) and `test_tube_rack.py`: the four-place rack's builder is shared with the
  six-place sample rack. The four-place rack rebuilds byte for byte.
- `tools/blender/labeq/markings.py`: the print is laid out by `print_mesh`, which a flat face can use as it is
  (`markings` wraps it onto a curved one as before).

## Checks run

- `npx tsc -p tsconfig.app.json --noEmit`: clean.
- `npm run practice3d:check`: clean (every published part file matches its builder).
- `npm run c3d:check`: the four shipped 3D experiments as before (intro filtration 33 steps, 1 warning; hard-water
  demo 59, 1; paper chromatography 81, 8; sulfate 59, 1).
- `npm run c3d:check -- --parts`: exits 1 on purpose with the same 14 known failures as after the vacuum pack (the
  drying parts' second oven, and the 10 mL cylinder and volumetric flask stand-ins). All eleven new parts play in
  every variant.
- `npm run registries:check` and `npm run c3d:costs`: current, the cost file regenerated for the twelve models.
- The Blender validator on each new model; the build's thumbnails looked at.
- Vitest, narrowly, with `--pool=forks`: the two new experiment tests, acceptance, catalogue, experimentEdits, lab3d,
  connections, equipment3dRegistry, benchCost, modelAbilities, shelfSpots, shelfRoutes, adapters, blue1, fading and
  teacherPreparedReadings: all pass.

Not run, under the repository's validation policy: the full Vitest suite, Playwright and any browser look at the
models or the experiments, and render reviews beyond the build's own thumbnails.

## Known limits and follow-ups

- **The waste beakers lose the solid.** Each sample's water and hexanes tube is emptied into one aqueous and one
  organic waste beaker. Once a waste beaker holds one sample's mixture, the next pour adds its liquid but not its
  0.1 g of solid, so the bonding experiment reports 14 "vanishes" warnings, one for each later pour. The fix belongs
  in the shared runtime's merge of mixtures.
- **The cobalt portions carry the whole solid.** The cobalt stock holds 2 g of cobalt chloride as a solid in the
  ledger, and the runtime moves a vessel's solid whole, so each 3 mL portion takes all of it: 3 "appears" warnings in
  the rainbow, 4 since the unstressed portion was added (2026-11-27). Also a shared-runtime fix.
- **The rainbow bench is heavy.** With seven dropper bottles, the bench draws 339,197 triangles, past the line of
  295,920, so the check warns "heavy-bench". Since 2026-11-27 it has eight, the 12 M HCl in place of the sodium
  chloride vial, and one more test tube; the count was not measured again. The line is still provisional (S18 was never measured on a student
  laptop).
- **Two of the six rainbow systems are left out.** The copper systems need ammonia and more bottles on a bench that is
  already past the line, and the four other systems already give all six colours (C39).
- **The "pour with a mass" step kind is still not shown.** The parts' "take a portion of the solid" step carries its
  mass as a fixed setting, not as a mass the learner enters, so `pourInto transfer +mass` stays on the list of step
  kinds 3D has not shown (COVERAGE.md now counts it against the temperature-time and extraction packs).
- **Quick Ache's property part has no experiment yet.** The Quick Ache lab waits for the extraction pack, which
  covers its other three techniques.
- **Not looked at in a browser.** The models were checked by the build's validation and thumbnails only.
