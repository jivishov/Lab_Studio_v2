# Composable 3D, stage S19: the temperature and time pack

Built 2026-11-26 on `claude/lab-studio-3d`, starting from `19aebb0`. Nothing was pushed, merged or deployed. The pack
remakes two shipped 2D experiments as 3D experiments put together from catalogue parts: "How Long Will That Marble
Statue Last?" (`public/labs/marble-statue-kinetics.json`) and the hand warmer calorimetry lab. Every choice the brief
would have stopped for was taken on the session's own recommendation under Emil's instruction of 2026-11-24; each is
written up as C51 onward in the plan's DECISIONS_FOR_EMIL.md for him to review.

## The marble statue

- **The step card's "Record the readings" button** (commit `6b3d091`): a timed-series step writes the whole gas-volume
  series from the part's rate model, as the 2D sidebar's "Record timed gas data" does, and hand control can press it.
- **Two new models** (commit `ee5ef39`, C51 and C52):
  - The **gas syringe**: a 100 mL glass syringe clamped level on a support stand, scale every 1 mL numbered every 10,
    the plunger pushed home at zero. It is one item that stays put, as the separatory funnel is. The 28 mm bore
    follows from 100 mL in about 162 mm; the barrel's length, the wall, the nozzle and the clamp are drawn, not from
    a catalogue. The reaction flask stands at a new place beside it (`gas-syringe-flask-seat`, 3D only). It holds
    gas, not liquid, so the model checker no longer asks it for a fill shape (`GAS_ONLY`).
  - The **stopper with delivery tube**: a No. 6 one-hole stopper (26 mm and 32 mm across, 25 mm long, from stopper
    size charts) with a 6 mm glass tube and polyethylene tubing that bends over to the syringe's nozzle when the
    stopper is seated in a flask at the seat. The tube's sizes and bend are drawn.
  - The plunger does not move; the readings come from the run's series and go in the notebook.
- **One new part**, Collect a Gas in a Syringe (`gas-collection-3d`, 11 steps, commit `368d861`, C53): put the flask at
  the syringe, measure the acid in a cylinder and pour it in, check the gas path, tip the weighed solid in from the
  boat, seat the stopper, record the series, work out the initial rate, then take the stopper out and move the flask
  off the seat. The rate model is a slot the experiment fills, so one part serves every acid.
- **Experiment documents can carry rate models** (`kineticsModels`, C54): `document.ts` checks each one, `compose.ts`
  hands them to the lab, and `share.ts` keeps them in a shared file. Before this, a saved experiment had nowhere to
  hold the series a timed step reads.
- **The experiment**, `evidence/S19_marble_statue.experiment.json` (id `marble-statue-3d`), checked by
  `src/studio3d/__tests__/marbleStatue.test.ts`: safety, then for 2 M, 4 M and 6 M acid in turn 0.29 g of marble
  weighed, 50 mL of acid measured, the gas collected and the rate over the first 5 s worked out; then the three rates
  compared. 54 steps. The rates are 2.0, 3.4 and 4.6 mL/s, from the shipped lab's three rate models with the
  plateau and mass changed (70.9 mL at most, V = 70.9(1 - e^(-0.055 f t)) with f 0.55, 1 and 1.45), each volume read
  to the syringe's 1 mL marks.
  - Changed by the fidelity review of S00-S20 (M13, 2026-11-27). The shipped 2D lab weighs 1.3 g against a 70 mL
    plateau, but 1.3 g of calcium carbonate gives about 318 mL of carbon dioxide at 25 °C, three times the 100 mL
    syringe. 0.29 g gives 70.9 mL (24.47 L/mol). Its rate over 15 s was 58% to 81% of the slope at time zero; over
    5 s it is 82% to 93%. The 2D lab is unchanged. It was 1.3 g, 15 s, 70 mL and 1.70, 2.62 and 3.25 mL/s before.
  - The volumes are read to 1 mL, the gas syringe's catalogue precision, not 0.1 mL (M13, 2026-11-27). The rate
    models set the runtime's opt-in `readingStepMl`, approved as a shared-code change; the 2D lab still reads to
    0.1 mL. Before, the rates were 2.00, 3.40 and 4.66 mL/s.

### Left out of the marble statue (C55)

- The practice run: it is the 4 M run again under another name.
- The stopwatch and the "arm the timer" step: the series comes whole from the model, so a timer adds a click and
  nothing the learner reads.
- The 2D "connect the syringe to the delivery tube" and "read the baseline" steps: the tube meets the nozzle when the
  stopper is seated, and the plunger is drawn at zero.
- The mass contract that scales the series by the weighed marble: the models are for 0.29 g (1.3 g until the
  fidelity review, M13), and the learner weighs about that much. The readings do not change with the weighed mass.
- The watch glass: the marble comes on the weighing boat it was weighed on.

## The hand warmer

- **Two new models** (commit `bd432f8`, C56): the **foam cup calorimeter**, two nested 8 oz polystyrene cups under a
  hardboard cover with a hole for the probe, one item holding 237 mL; and the **hot plate stirrer**, a grey housing
  with a white ceramic top and heat and stir knobs. Their sizes are drawn, not from a catalogue. The knobs do not move;
  whether it heats or stirs is on the step card.
- **A third model, the probe thermometer** (commit `400b26b`, C58): a pocket digital thermometer, a 4 mm steel probe
  under a plastic head with a reading window, sizes drawn. The shipped lab reads its cup to 0.1 °C with a probe
  thermometer; the glass thermometer's model has no scale the viewer can read, so the parts checker refused it at
  every read step. A new display policy, `probe-temperature`, shows on the window the temperature the runtime recorded
  at the last read step done with the probe. The probe also goes through the cup's cover hole.
- **Two new parts** (commit `400b26b`, C57), sharing their steps in `calorimetrySteps.mjs`:
  - Find a Calorimeter's Heat Capacity (`calorimeter-calibration-3d`, 20 steps): 100 mL of cool water in the cup,
    100 mL heated to 50 °C in a 150 mL beaker on the hot plate, poured in, the three temperatures read and recorded,
    then the heat the cool water gained, the heat the hot water lost and the cup's heat capacity worked out.
  - Measure a Temperature Change on Dissolving (`temperature-change-practice`, 17 steps; `temperature-change-3d` for
    experiments): the cup on the stirrer, 100 mL of water measured in and stirred, the probe in, the start read, the
    weighed solid tipped in from its boat, the highest temperature read (the lowest for a solid that cools the water),
    the change and the heat worked out with the calorimeter's heat capacity, which comes from the calibration.
- **A shared runtime change** (C57): a `lowest` temperature reading, and a highest or lowest reading that names its
  temperature curve is taken from that curve alone. Before, it took the extreme of every reading of the cup in the
  scope, so the calibration mixture's 34.6 °C leaked into the first solid's "highest" reading. The foam cup calorimeter can be a
  receiving vessel, and the two calorimetry atoms' evidence text names the lowest reading.
- **The experiment**, `evidence/S19_hand_warmer.experiment.json` (id `hand-warmer-3d`), checked by
  `src/studio3d/__tests__/handWarmer.test.ts`: safety, the calibration, then 5.00 g each of magnesium sulfate (twice),
  calcium chloride, ammonium nitrate and sodium acetate weighed and dissolved, then the solids compared. 128 steps.
- **The numbers.** The cup's true heat capacity is a setup value, 25 J/°C (drawn, not from a source). Hot and cool water
  mix to 34.565 °C, which the probe shows as 34.6; worked from that, the heat capacity comes out 22.9 J/°C, within the
  step's 0.5 J/°C of the student's own numbers. Each solid's highest (lowest) temperature is the one worked out from
  the CRC Handbook's enthalpy of solution at infinite dilution (kJ/mol: MgSO4 −91.2, CaCl2 −81.3, NH4NO3 +25.69,
  NaC2H3O2 −17.32) and molar mass (120.37, 110.98, 80.04, 82.03 g/mol) for 5.00 g in 100 mL from 20 °C, with 105 g of
  solution at 4.184 J/(g·°C) and the cup's 25 J/°C: 28.2, 27.9, 16.5 and 22.3 °C. The changes read are +8.2 (both
  magnesium sulfate trials), +7.9, −3.5 and +2.3 °C.

### Left out of the hand warmer (C57)

- The shipped lab's three calibration runs and its retry: one calibration run is kept, and the two magnesium sulfate
  trials.
- The timed 15 s mixture reading and the stopwatch (C21): the mixture is read once it stops changing; the simulator
  mixes at once.
- The stir bar: stirring is a step on the card; the bar is not drawn.
- The dilution before disposal and the clean-up checklists: a used cup is poured down the bench sink, as the teacher
  directs. The 250 mL waste beaker cannot hold six runs.
- Moving the probe into the hot water's beaker: the hot water reading assumes the probe is dipped in; the bench does not
  draw it.
- Changing the solid's mass, the water's volume or its starting temperature: the dissolving temperatures were worked
  out for 5.00 g in 100 mL from 20 °C, so those stay fixed; only the cup's heat capacity is a setup value.
