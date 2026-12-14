# S19-temperature Temperature and time
State: done
Owner: work (Opus 5.5, the coordinating session), resumed 2026-11-26 12:20
Updated: 2026-11-26
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 19aebb0
Last commit: 55871fe  [S19] Record the temperature and time pack's decisions, C51 to C58
Next step: none; pack 9 is done. S20 is next on the board.
In flight: nothing; seat A is clean at 55871fe.
Waiting on: nothing. Work under Emil's 2026-11-24 instruction: make new models without asking, take the best recommendation, record each choice as C51 onward in DECISIONS_FOR_EMIL.md and a row in the repository's DECISIONS.md.

## Done so far

- 6b3d091 The 3D step card's control for a recordTimeSeries step, "Record the readings": `stepRules.ts` (canRecordTimeSeries), `usePlayer3D.ts` (recordTimeSeries sends `timeSeriesRecordIntent`), `StepCard.tsx` (the button, `data-hand-press="record-time-series"`, so hand control presses it). A unit test in `stepRules.test.ts`. The coverage report now counts the step kind as playable. No runtime or 2D change.

## Hand-over

What the runtime already does, so no reducer change should be needed:

- A `recordTimeSeries` step with verb `record` writes the whole gas-volume series from a kinetics model (`src/runtime/reducer.ts`, around line 6587). It needs `kineticsModelId` and `conditionId` in the step's parameters. With a `mass` contract whose source is a measurement it scales the series by the measured marble mass and needs a positive `rateIntervalS` that is one of the model's time points.
- The runtime finds kinetics models on the lab and on its techniques. A part carries its own, as the titration parts carry `titrationModels`: set `definition.composition.modelSlots = [{ id, kind: "kinetics", sourceModelId: id, required: true }]` and `definition.kineticsModels = [...]` (see `scripts/practice3d/parts/indicatorTitration.mjs`, line 89). `checkPart` already knows the "kinetics" model kind.
- The shipped marble models are in `public/labs/marble-statue-kinetics.json`, `kineticsModels`: `marble-model-practice` and the 2, 4 and 6 M acid models (gas syringe, 0 to 45 s every 5 s, 70 mL maximum, 1.3 g marble, 50 mL acid).
- The 2D technique is `public/techniques/marble-gas-syringe-kinetics.json` (13 steps): connect the syringe to the delivery tube, read the baseline, check the path, measure the acid, pour it into the 250 mL Erlenmeyer flask, weigh the marble on a watch glass, arm the timer, add the marble, seat the stopper, record the series, calculate the initial rate, review.
- autoPlay already sends the main intent for every interaction type, so a part with this step should play in `checkPart` and `autoPlay` once its model is carried.

Models. Already drawn and usable as they are: the 250 mL Erlenmeyer flask, the graduated cylinders, the reagent bottle, the watch glass, the balance, the thermometer (for the hand warmer's probe), the distilled-water bottle (for the 2 L bottle), the 150 mL beaker and the rubber-stopper set. Still to make:

- Marble: a gas syringe (100 mL, glass, held in a clamp on a stand, one item that stays put, as the separatory funnel is) and a one-hole rubber stopper with its delivery tube. The simplest honest drawing is the stopper and tube as their own item, with the tubing drawn to the syringe once the stopper is seated. The marble chips can be contents on the watch glass with a solid look; check `src/equipment/visualStateRegistry.json` for one before adding anything, since that registry is shared data.
- Hand warmer: the cup calorimeter (two nested polystyrene cups with a cover, one item) and a hot plate with stirrer. The stir bar can be a step on the card rather than a model.

Suggested parts, generic: "Collect a Gas in a Syringe" (the 13 steps above, with the kinetics model in a slot) and "Measure a Temperature Change on Dissolving" (water into the calorimeter, start temperature, the weighed solid added, stir, the highest or lowest temperature, the change). The hand warmer's calibration (hot water mixed into cold) could be a third part or the experiment's own steps. The 2D hand-warmer lab is 310 steps (three calibration runs, two trials and a retry, three solids, the analysis); a 3D remake should keep one calibration run, the two magnesium sulfate trials and one trial of each solid, and leave the rest out with the reason in the evidence note.

## Questions for Emil

None.

## Log

- 2026-11-26 Status file created for this pack.
- 2026-11-26 (work, Opus 5.5) In seat A at 19aebb0 after the brass pack. Built the timed-series control (6b3d091): tsc -b clean, stepRules.test.ts passes, coverage regenerated. Stopped here because the account's 5-hour usage window was 88% used; the marble and hand-warmer parts, their four models and the two experiments are not started.
- 2026-11-26 12:20 (work, Opus 5.5, the coordinating session) Resumed at 6b3d091 on Emil's word; starting the marble models.
- 2026-11-26 12:34 (work, Opus 5.5) ee5ef39: gas syringe on its stand and the stopper with delivery tube (C51, C52). Next: the Collect a Gas in a Syringe part.
- 2026-11-26 12:41 (work, Opus 5.5) 368d861: Collect a Gas in a Syringe part (C53). Next: the marble statue experiment.
- 2026-11-26 12:49 (work, Opus 5.5) 1fc4683: marble statue experiment (54 steps, rates 1.70/2.62/3.25 mL/s), experiment documents carry kineticsModels (C54, C55), evidence note C3D_S19_TEMPERATURE_EVIDENCE.md started. Next: the hand warmer models.
- 2026-11-26 13:00 (work, Opus 5.5) bd432f8: hand warmer models (foam cup calorimeter with cover and thermometer hole, hot plate stirrer), validated against pack 5 plus the calorimeter. Next: the two hand warmer parts.
- 2026-11-26 13:26 (work, Opus 5.5) 400b26b: Find a Calorimeter's Heat Capacity and Measure a Temperature Change on Dissolving parts; a probe thermometer model with a reading window (C58), since the glass thermometer has no readable scale; "lowest" temperature evidence and curve-bounded highest/lowest readings (C57). Both defaults complete; 10 new parts-check FAILs, all too-small swaps (24, was 14). Next: the hand warmer experiment.
- 2026-11-26 13:35 (work, Opus 5.5) bcc0be7: the hand warmer experiment (hand-warmer-3d, 128 steps; changes +8.2, +8.2, +7.9, -3.5 and +2.3 °C; heat capacity 22.9 J/°C), its test handWarmer.test.ts and the evidence section. Next: the decisions.
- 2026-11-26 13:37 (work, Opus 5.5) 55871fe: decisions C51 to C58 in DECISIONS.md and DECISIONS_FOR_EMIL.md. Pack 9 done.
