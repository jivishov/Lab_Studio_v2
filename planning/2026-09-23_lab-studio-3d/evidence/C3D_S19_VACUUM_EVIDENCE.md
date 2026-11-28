# Composable 3D, stage S19: the vacuum filtration and drying pack

Built 2026-11-24 on `claude/lab-studio-3d`, starting from `86836fe`. Nothing was pushed, merged or deployed. The pack
remakes the shipped 2D experiment "What Makes Hard Water Hard?" (`public/labs/hard-water-analysis.json`) as a 3D
experiment put together from catalogue parts. Every choice the brief would have stopped for was taken on the
session's own recommendation under Emil's instruction of 2026-11-24 ("Do not ask questions for new 3d model, go ahead
with it. For other changes, go with the best recommendation without asking."); each is written up as C29 to C37 in the
plan's DECISIONS_FOR_EMIL.md for him to review.

## What now works

- **Three new models**, made with the Blender tools in `tools/blender/equipment/` and validated as the others are:
  - `buchner-funnel` (169 KB): a glazed porcelain Büchner funnel for 90 mm paper, with its perforated plate and a
    black rubber filter adapter on the stem. The paper lies flat on the plate (seat `buchner-funnel-paper-seat`).
    Off the flask it rests rim-down on the bench, as a funnel is set down; standing in a filter flask it is drawn
    upright (see "Shared code" below).
  - `side-arm-filter-flask` (103 KB): a 250 mL heavy-wall filtering flask with a glass hose olive. It is the 250 mL
    Erlenmeyer's shape with a thicker wall, from the same builder (`_erlenmeyer_flasks.py` now takes a size override;
    the Erlenmeyer models rebuild unchanged).
  - `vacuum-source` (34 KB): a small benchtop diaphragm pump, 200 × 140 × 150 mm, with a switch, a gauge and a length
    of black vacuum hose that drops to the bench. The hose's free end is not drawn on the flask; the step card
    confirms the connection, as the shipped technique does.
- **Two new parts**, both generic and composable, in the parts library:
  - **Filter by Suction** (`scripts/practice3d/parts/vacuumFiltration.mjs`, practice and preset
    `vacuum-filtration-3d`), based on Gravimetric Vacuum Filtration. Fourteen steps: set out the funnel, stand the
    flask under it, weigh and record the paper, lay it in the funnel, set out the pump, connect the hose, wet the
    paper, pour the mixture through, rinse the beaker and rod, wash the solid, release the vacuum.
  - **Dry to Constant Mass** (`scripts/practice3d/parts/constantMassDrying.mjs`, practice and preset
    `constant-mass-drying-3d`), based on Two-Stage Precipitate Drying. Thirty-six steps: Dry and Weigh a
    Precipitate's steps lifted off the Büchner funnel instead of the gravity funnel, then one more heating, cooling
    and weighing, and the precipitate's mass worked out from the last weighing. It reads the paper's mass from the
    filtration part, as Dry and Weigh does.
  - To share steps, `filtration.mjs` and `drying.mjs` were split into step builders that both funnels use. The gravity
    parts' published files rebuild byte for byte (`npm run practice3d:check` passes).
- **The experiment**, `evidence/S19_hard_water_analysis.experiment.json` ("What Makes Hard Water Hard?", id
  `hard-water-analysis-3d`), built by the scratchpad generator and checked with `evidence/S19_heating_check.mts`:
  - The practice: weigh and dissolve sodium carbonate (2.037 g) and calcium chloride (2.006 g) in 20 mL each, mix 19
    mL of the carbonate into the chloride, filter by suction, dry to constant mass (1.71 g of calcium carbonate).
  - The plan, as two written questions and the lab's approval step.
  - For each of samples C and D: measure 20 mL, transfer it, precipitate with 12 mL of 0.50 M sodium carbonate, filter
    by suction, dry to constant mass (0.32 g and 0.56 g), and work out the hardness with Calculate Hardness: 80 and
    140 mg/L as CaCO3. The formula is mass × 1,000,000 ÷ volume ÷ 200, the 200 being the shipped inquiry technique's
    `preconcentrationFactor`.
  - The lab's uncertainty, class-results, ranking, remaining-ions, letter and clean-up questions, with model answers.
    The class results give the four other samples as 35, 70, 160 and 210 mg/L.
  - 19 parts. To fit the shelf, one Büchner funnel and one flask, one weigh boat and one sample pipette serve every
    run, a spatula does the scoopula's job, and the balance, oven, pump, funnel, flask and water bottle start on the
    bench. Everything else then fits the shelf's two tiers.
- **Tablet Separation** (a 2D catalogue technique) now has every model drawn, but stays out of 3D: see the limits.

## Shared code changed

- `src/studio3d/adapters/runtimeToScene.ts` and `src/studio3d/bench/BenchEngine.ts`: an item holding a receiving
  child at one of its model's seats is drawn in its working pose instead of its bench rest (`SceneItem.inUse`). Only
  the Büchner funnel over its flask does this today.
- `src/studio3d/check/autoPlay.ts`: before a placement, the automatic player lifts off whatever fills the seat it
  aims at, as a student clears the balance pan. The runtime refuses a full seat, so nothing that played before
  reaches this; the parts check's output is identical before and after.
- `src/studio3d/studio/techniqueCatalog.ts` and `StudioDialogs.tsx`: a 2D technique whose start items the shelf and
  side station cannot hold is listed "Not yet in 3D", with the items named. Only Tablet Separation is affected.
- `scripts/practice3d/parts/filtration.mjs`: the rinse step names no receiving vessel for the Büchner funnel, which
  the registry's receiving vessels and the 2D vacuum technique both leave out.
- `scripts/practice3d/parts/thermalDecomposition.mjs`: the filter flask is excluded from the heating part's two
  "keep the solid" containers; once drawn it would otherwise have become a choice there.

## Checks run

- `npx tsc -p tsconfig.app.json --noEmit`: clean.
- `npm run practice3d:check`: clean (every published part file matches its builder).
- `npm run c3d:check`: the four shipped 3D experiments as before (intro filtration 33 steps, 1 warning; hard-water
  demo 59, 1; paper chromatography 81, 8; sulfate 59, 1).
- `npm run c3d:check -- --parts`: exits 1 on purpose, now 14 known failures, 3 of them new: Dry to Constant Mass in
  its three variants, each stopping at the second copy's closed oven door (the known C1, below). Filter by Suction
  plays in all six variants, 14 steps, with the gravity filter's one "wet the paper" warning.
- The experiment: plays to the end in 240 steps with 4 warnings (below); both hardness results pass.
- `npm run c3d:costs`: the cost file regenerated for the three models.
- Vitest, narrowly, with `--pool=forks`: acceptance, catalogue, connections, experimentEdits, lab3d,
  equipment3dRegistry, modelAbilities, benchCost, shelfRoutes, studio3d, adapters, shelfSpots, sceneToIntent,
  carryLift, pourAnimation, makingSolutionScene, and the new `hardWaterAnalysis.test.ts`: all pass.

Not run, under the repository's validation policy: the full Vitest suite, Playwright and any browser look at the
models or the experiment, and render reviews beyond the build's own thumbnails.

## Known limits and follow-ups

- **C1, the second oven.** The oven door check finds the first oven on the bench, so a part's second copy cannot
  open its own oven. Dry to Constant Mass shares this with Dry and Weigh. The experiment has one oven and is not
  affected.
- **The carbonate's dissolved salt.** The precipitation step moves the reagent's volume but not its dissolved
  solutes, so with a real sodium carbonate solution the ledger reports 0.8987 g of it "appearing" at "Fill a dropping
  pipette". The shipped demo hides this with an empty solute list. A fix is in the shared runtime.
  - Explained 2026-11-27 (M14 of the fidelity review of S00-S20): the salt is copied, not left behind. The reducer
    shares a transfer out by volume only when `canConserveOrdinaryContent` allows it. That test refuses any step whose
    id, label or atom matches `usesSpecializedContentMovement`, and this copy's id, "precipitate-practice--…", matches
    /precipitat/. Read from the source, not run, that is the likely reason. So filling the pipette gives it a copy of
    the beaker's salt at the poured volume, and the beaker keeps it. The check names this as the runtime's known gap
    "copied-whole" and keeps it a warning. Any other leak is now an error.
- **The wet paper's water.** Wetting each paper loses 5 mL from the wash bottle with nothing receiving it, as in the
  gravity filter (three warnings in the experiment).
- **Tablet Separation stays out of 3D.** It starts the balance and the oven on the shelf; both stand at the side
  station, and together they are 42 mm deeper than it, so the oven stands past its front. Played anyway, it also
  stops where the paper is lifted off the funnel onto the watch glass ("That equipment is already attached
  elsewhere"): the 2D technique's step does not take the paper out of the funnel first, as the 3D part's
  `moveFromHolder` does. Either a deeper side station or a station that turns the balance, and a runtime place that
  lifts an attached item out of its holder, would open it.
- **The practice's yield steps are not ported** (noted 2026-11-27, from the fidelity review of S00-S20, Low). The 2D
  lab's practice ends with five steps from Two-Stage Precipitate Drying:
  - "Calculate theoretical CaCO3 mass": the runtime template `calciumCarbonateTheoreticalMass`, from the two recorded
    reactant masses, read as anhydrous;
  - "Calculate collected CaCO3 mass";
  - "Compare collected and theoretical mass";
  - "Evaluate optional 1 g carbonate rerun";
  - "Explain wet and unwashed bias".

  Only the collected mass has a counterpart: Dry to Constant Mass works it out from its last weighing. Porting the
  rest needs two things: a lab calculation step that reads the two weighings by reference with the theoretical-mass
  template, and three written questions with model answers. The experiment stays evidence only (M15), so this waits
  until it ships.
- **Not drawn:** the rubbing-alcohol bottle and the permanent marker the 2D bench lists; no step of the experiment
  needs either.
- **Not looked at in a browser.** The models were checked by the build's validation and thumbnails only.
