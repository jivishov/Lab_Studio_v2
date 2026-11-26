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
  `src/studio3d/__tests__/marbleStatue.test.ts`: safety, then for 2 M, 4 M and 6 M acid in turn 1.3 g of marble
  weighed, 50 mL of acid measured, the gas collected and the rate over the first 15 s worked out; then the three rates
  compared. 54 steps. The rates are 1.70, 2.62 and 3.25 mL/s, from the shipped lab's three rate models unchanged
  (70 mL at most, V = 70(1 - e^(-0.055 f t)) with f 0.55, 1 and 1.45).

### Left out of the marble statue (C55)

- The practice run: it is the 4 M run again under another name.
- The stopwatch and the "arm the timer" step: the series comes whole from the model, so a timer adds a click and
  nothing the learner reads.
- The 2D "connect the syringe to the delivery tube" and "read the baseline" steps: the tube meets the nozzle when the
  stopper is seated, and the plunger is drawn at zero.
- The mass contract that scales the series by the weighed marble: the shipped models are for 1.3 g, and the learner
  weighs about that much. The readings do not change with the weighed mass.
- The watch glass: the marble comes on the weighing boat it was weighed on.
