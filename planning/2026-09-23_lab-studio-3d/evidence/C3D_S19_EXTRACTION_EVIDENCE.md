# Composable 3D, stage S19: the extraction and recovery pack

Built 2026-11-26 on `claude/lab-studio-3d`, starting from `66edcf6`. Nothing was pushed, merged or deployed. The pack
remakes the shipped 2D experiment "Separating the Components of Quick Ache Relief"
(`public/labs/quick-ache-relief-separation.json`) as a 3D experiment put together from catalogue parts. Every choice
the brief would have stopped for was taken on the session's own recommendation under Emil's instruction of
2026-11-24 ("Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best
recommendation without asking."); each is written up as C41 to C45 in the plan's DECISIONS_FOR_EMIL.md for him to
review.

## What now works

- **One new model**, the separatory funnel (commit `f5184c7`): a 250 mL pear-shaped funnel with a white stopper and
  a PTFE stopcock, standing in the iron ring of the shared support stand, with the ring set higher so a 250 mL
  Erlenmeyer flask stands under the stem with the tip 8 mm over its mouth. 155 KB, 23,800 triangles in 13 draws. It
  is one item, as the funnel stand is: the funnel never leaves its ring on the bench. A new pour style, "stopcock",
  drains it where it stands: the receiving flask is carried under the stem's tip, held there while the layer runs
  down, and carried back.
- **Two new parts**, both generic and composable, in the parts library (commit `44f22f5`):
  - **Separate Two Layers in a Separatory Funnel** (`liquid-extraction-3d`, 10 steps): fill the funnel with the
    organic solution, add the wash, read the instructions, mix, vent, let it settle, look at the layers, say which
    layer is which, drain the lower layer and run off the upper. The lower layer takes with it the components the
    teacher says it holds.
    - Since 2026-11-27 (the fidelity review of S00-S20, M13, with your yes to the shared-code change) the student
      chooses either order, the water layer below or the organic layer below, and the shared reducer accepts an order
      only when the two densities agree with it: the denser layer is the lower one. A solvent denser than water, such
      as dichloromethane, now separates too. The lower layer's volume is its own setting, `lowerLayerVolumeMl`: the
      wash's when water is below, the organic solution's when the solvent is denser. Before, only "aqueous below
      organic" was offered, and the wash always drained as the lower layer. 2D is unchanged: its route still confirms
      "aqueous-below-organic-confirmed", with the same hint and notebook text.
  - **Recover a Solid by Evaporating its Solvent** (`solvent-recovery-3d`, 16 steps): dry the solution over a
    drying agent, say whether it is dry, pour it off the agent, evaporate the solvent and say whether any is left,
    look for a residue, then weigh the watch glass, collect the residue on it, weigh again and work out the
    solid's mass by difference.
  - The `property-test-3d` part from the qualitative pack now has its experiment.
- **Quick Ache Relief**, `evidence/S19_quick_ache_relief.experiment.json` (id `quick-ache-relief-3d`), checked by
  `src/studio3d/__tests__/quickAcheRelief.test.ts`:
  - The hypotheses and the choice of tests, then the three pure components (sucrose, acetaminophen, aspirin) each
    tested in sodium hydrogen carbonate solution with the property-test part.
  - The property matrix, the separation flowchart, the safety audit and the teacher's approval of the plan.
  - 0.25 g of ground tablet weighed and dissolved in 25 mL of ethyl acetate (the dissolving part, with the solvent
    word set to ethyl acetate), then washed with 20 mL of sodium hydrogen carbonate solution in the funnel.
  - The water layer is acidified with 9 mL of 6 M hydrochloric acid (the precipitation part); the acidic component
    that comes down is filtered by suction and dried to constant mass: 0.0125 g.
  - The ethyl acetate layer is dried over magnesium sulfate and evaporated; the residue weighs 0.2 g.
  - Changed 2026-11-27 (the fidelity review of S00-S20, M13, on your yes): it was 1.5 g in 20 mL, giving 0.075 g and
    1.2 g. Acetaminophen dissolves to 9.45 g per kg of ethyl acetate at 25 °C (Granberg and Rasmuson, J. Chem. Eng.
    Data 1999, 44, 1391), so 20 mL (18.0 g) holds about 0.17 g, and 1.2 g was about six times too much. 0.25 g of
    tablet holds 0.20 g of acetaminophen, which needs 21.2 g (23.5 mL) of ethyl acetate; the teacher's setting now
    allows 0.1 to 0.25 g of sample and 24 to 25 mL of ethyl acetate. The step count is unchanged (read from the
    source, not run).
  - The analysis: acetaminophen 80% and the acidic component 5% of the sample, worked out by the runtime's
    mass-percent calculation; then the total recovery, the conclusion about the label, the uncertainty and the
    particulate question, with model answers.
  - 10 parts and 34 bench items; plays to the end in 122 steps with no stop.

## Shared code changed

- `src/runtime/reducer.ts` (commit `44f22f5`), two opt-in parameters that no 2D lab uses, so every 2D lab plays as
  before:
  - On a drain, `layerSoluteIds` names the components that leave with the drained layer; the rest stay in the funnel.
    Any solid that stayed suspended in the organic solution goes with the components it names, as it dissolves into
    the wash when the funnel is shaken.
  - On an evaporation, `residueFromSolutes` lets the student's answer "no solvent left" stand for 0 mL, and the
    dissolved solids are left as a wet residue whose mass is their sum.
- `src/studio3d/check/conservation.ts`: the two changes above are declared, so the conservation check does not report
  the drained solid as vanishing or the residue as appearing.
- `scripts/practice3d/parts/dissolving.mjs`: a `solvent` word, default "water", so a solid can be dissolved in
  another liquid. The four shipped 3D experiments' steps read as before.
- `src/studio3d/bench/BenchEngine.ts`, `scene/pour.ts`, `equipment3d/types.ts` and `readiness.ts`: the stopcock pour
  style (commit `f5184c7`). Presentation only: the runtime has moved the volume before the animation starts.
- `tools/blender/equipment/_stand.py`: the stand takes its ring's height, defaulting to the ring stand's, so the
  older stand models are built as before.

## Checks run

- `npx tsc -p tsconfig.app.json --noEmit`: clean.
- `npm run practice3d:check`: clean (every published part file matches its builder).
- `npm run c3d:check`: the four shipped 3D experiments as before (intro filtration 33 steps, hard-water demo 59,
  paper chromatography 81, sulfate 59).
- `npm run c3d:check -- --parts`: exits 1 on purpose with the same 14 known failures as before (the drying parts'
  second oven, and the 10 mL cylinder and volumetric flask stand-ins). Both new parts play in every variant.
- `npm run registries:check` current, and `npm run c3d:costs` regenerated for the funnel.
- The Blender validator on the funnel (`--pack 8`): passes. It notes that the funnel's fill profile holds 330 mL to
  the brim against the catalogue's 250 mL, as real funnels do above their mark.
- Vitest, narrowly, with `--pool=forks`: quickAcheRelief, acceptance, catalogue, experimentEdits, lab3d and
  goldenLabs: all pass.

Not run, under the repository's validation policy: the full Vitest suite, Playwright and any browser look at the
model or the experiment.

## Known limits and follow-ups

- **One wash.** The 2D lab has a step to repeat the extraction as the teacher approves. The 3D experiment washes the
  ethyl acetate once and that wash takes all of the acidic component; a repeated wash would need the part again and
  more beakers on a bench already past its drawing line.
- **A twelfth of the 2D sample.** 0.25 g of tablet, not 3.0 g, so the percentages are the 2D lab's from a smaller
  mass; 0.25 g is what 25 mL of ethyl acetate dissolves (it was 1.5 g until 2026-11-27). The 2D lab leaves the ethyl
  acetate's volume to the teacher, so its 3.0 g is not checked here, and the 2D lab is not changed.
- **Salts and gas are not tracked.** The sodium hydrogen carbonate and the hydrochloric acid leave no salt in the
  ledger, and the fizzing on acidifying is in the observation text only. The acidifying reuses the precipitation part.
- **No pH reading.** The 2D lab adjusts the acidified layer to an approved end point with pH paper; the 3D experiment
  adds a set 9 mL of acid instead.
- **The sucrose is not recovered.** The binder does not dissolve in the ethyl acetate; it goes into the wash, stays in
  the filtrate after the acid, and the filtrate goes to the sink, so the total recovery is 85% of the sample by
  design.
- **No cooling step.** The acidified layer is filtered at once; the 2D lab cools it to a set limit first. The acidic
  solid is dried in the oven, as the drying part does.
- **The drain draws no stream.** The receiving flask is carried under the stem, but no liquid is drawn falling; and
  a receiver other than the 250 mL Erlenmeyer flask is not lined up under the tip as well.
- **The bench is heavy.** It draws 313,643 triangles, past the provisional line of 295,920, so the check warns
  "heavy-bench" (four reagent bottles and two wash bottles). The line is still provisional.
- **Wetting the filter paper.** As in every suction-filter experiment, wetting the paper loses its 5 mL of water and
  the check warns "vanishes".
- **Not looked at in a browser.** The model was checked by the build's validation and thumbnail only.
