# Composable 3D, stage S19: the colour and absorbance pack

Built 2026-11-22 on `claude/lab-studio-3d`, starting from `f56e9a5` (C20 built, the end of the weighing pack).
Nothing was pushed, merged or deployed.

The pack lists ten techniques from two shipped experiments: Spectroscopy of Blue #1 Dye in a Sports Drink and
Rate Law of Crystal Violet Fading Using Beer's Law. The crystal violet experiment now plays in 3D almost whole,
as saved experiments built from five new Studio parts:

- the dilution series, through Mix a Dilution from Measured Volumes;
- the calibration, through Blank the Spectrophotometer and Read a Sample's Absorbance;
- the kinetics, through Start a Timed Reaction and Read Absorbance at a Set Time;
- the integrated rate-law comparison, as the experiment's own calculation steps.

The saved experiment `evidence/S19_cv_fading.experiment.json` makes four standards, fits the calibration line,
starts the fading, reads it eight times and finds the order and the rate constant, all with the shipped numbers,
in 108 steps with nothing for the 3D check to report. It leaves out three things:

- the 25 micromolar calibration point, for a reason given below;
- the shipped design and approval steps;
- the waste treatment, which Emil chose to leave out of 3D for now (C21).

The pack stopped twice, as the brief asks. The first time, for figures no shipped file gives: Emil answered C21 (below).
The second time, for Blue #1, which still lacks numbers, and for one small change to shared 3D display code.
Those are C22 in the plan's `DECISIONS_FOR_EMIL.md`. Nothing in the pack has changed shared code or data, no
shipped 3D file has changed, and no new 3D model was made.

## Emil's answers that shaped the pack (C21)

Given 2026-11-22, in the session that started the pack: "1. go with recommended default wavelength values. 2.
leave the waste treatment out of 3d for now 3. teacher types it in before the experiment plays. 4. go with
recommendation of making neither." What they mean here:

- **The wavelengths.** The spectrophotometer defaults to 590 nm for crystal violet, as a teacher setting that can
  be changed. 590 nm, and the 630 nm for Blue #1, are the values commonly quoted, which Emil accepted. They do not
  come from his handouts, and no shipped file gives them. Only 590 nm is used so far, because Blue #1 is not built.
- **The waste treatment** stays out of 3D, so the crystal violet experiment ends after the readings and the
  analysis. Its cleanup and waste safety notes go with it.
- **The Blue #1 stock concentration** has no default; the teacher types it in. See C22 for why that cannot yet be
  built.
- **No new models.** The existing distilled water bottle stands in for the 1 L one; the marker, the stopwatch and
  the pH paper stay off the 3D bench, so the readings play without a clock.

## The parts

**Mix a Dilution from Measured Volumes** (`scripts/practice3d/parts/measuredDilution.mjs`, part `measured-dilution`,
preset `measured-dilution-3d`, commit `004d068`) mixes one standard of a dilution series in a test tube. Nine
steps:

1. put a clean, dry test tube out;
2. put the 10 mL graduated cylinder out;
3. measure the stock in the cylinder;
4. pour it into the tube;
5. measure the water in the cylinder;
6. pour it into the tube, which records the final volume;
7. stopper the tube;
8. turn it over to mix;
9. work out the diluted concentration in micromolar.

The defaults are the crystal violet series' 5 micromolar standard: 2 mL of 25.0 micromolar stock and 8 mL of
water. A teacher can change the volumes, the stock concentration and the stock's name. Allowed swaps:
- the stock: a reagent bottle, a 1 L sample bottle, a volumetric flask or a wash bottle;
- the water: the distilled water bottle or a 1 L sample bottle;
- the cylinder: the 25 mL one or the plain graduated cylinder.

The part plays with every one of those. Its results are the stock volume, the water volume and the concentration.
Placed after Make a Solution, it takes the stopper out of the flask first, as C20 made Dilute do.

C18 expected these standards to be presets of the weighing pack's Make a Solution and Dilute. They are not: the
shipped series pours measured volumes straight into test tubes, with no volumetric flask. So this is a part of its
own, with the steps Analyze Transmittance of a Dilution already plays in 3D. A dated note in the S19 brief records
the correction.

**Blank the Spectrophotometer** (`photometerBlank.mjs`, part `photometer-blank`, preset `photometer-blank-3d`,
commit `9c99f31`) readies the instrument in five steps:

1. place the spectrophotometer;
2. set the wavelength, 590 nm by default;
3. put the blank cuvette in;
4. zero the instrument on it, which notes "photometer-blanked" in the notebook;
5. take the blank out.

Its result is the wavelength, and it hands on the spectrophotometer. The blank is 3 mL of "Teacher-approved
blank", as the shipped calibration leaves the blank's make-up to the teacher.

**Read a Sample's Absorbance** (`photometerReading.mjs`, part `photometer-reading`, preset `photometer-reading-3d`,
commit `9c99f31`) reads one sample, in five steps in an experiment:

1. pour 3 mL from the sample's test tube into its own cuvette;
2. put the cuvette in;
3. read the absorbance;
4. record it;
5. take the cuvette out.

When the tube is handed on stoppered, as Mix a Dilution leaves it, the Studio adds a first step that takes the
stopper out. The reading only goes ahead if the instrument was zeroed at the wavelength Blank the
Spectrophotometer set: the part reads that result and looks for the zero note. The default reading is 0.19, the
shipped calibration's 5 micromolar value. Played alone, it does the blanking steps first as stand-ins (10 steps).

**Start a Timed Reaction** (`timedReaction.mjs`, part `timed-reaction`, preset `timed-reaction-3d`, commit
`43a729c`) starts the fading in eleven steps in an experiment:

1. put the reaction tube out;
2. put the first cylinder out;
3. measure 5 mL of crystal violet;
4. pour it into the tube;
5. put the second cylinder out;
6. measure 5 mL of sodium hydroxide;
7. pour it into the tube, which starts the reaction;
8. note the mixing time as time zero;
9. draw 3 mL of the mixture into a transfer pipette;
10. fill a cuvette with it;
11. put the cuvette in the spectrophotometer.

The two solutions can come from any liquid source but the two labelled bottles, and each cylinder can be any of
the three. It plays alone with every choice (12 steps, with the spectrophotometer placed first as a stand-in).

**Read Absorbance at a Set Time** (`timedReading.mjs`, part `timed-reading`, preset `timed-reading-3d`, commit
`43a729c`) takes one reading of the cuvette left in the instrument, in three steps:

1. note the time;
2. read the absorbance;
3. record it.

Each copy is set to its time and its reading, 15 s and 0.397 by default. It receives the cuvette and hands it on,
so the next copy reads the same mixture. Played alone, it blanks the instrument and puts a cuvette of mixture in
first, as stand-ins (9 steps).

The words "kinetic", "timer" and "reaction start" are kept out of the two timed parts on purpose. The runtime
turns off its ordinary check that liquid is neither made nor lost for steps named that way. Without those words,
the check runs: the 3D check confirms 5 + 5 mL in the tube, 3 mL in the cuvette, 7 mL left behind.

## The experiments

All three are saved in `planning/2026-09-23_lab-studio-3d/evidence/`; none is shipped.

**Four Crystal Violet Standards** (`S19_cv_standards.experiment.json`, commit `17e2789`). Four copies of Mix a
Dilution share one stock bottle, one cylinder and one water bottle, each with its own tube and stopper, set to
2 + 8, 4 + 6, 6 + 4 and 8 + 2 mL. It plays in 36 steps. Each tube ends up as follows:
- 10 mL, stoppered;
- 5, 10, 15 and 20 micromolar, every calculation passed;
- 5.0 x 10^-8 to 2.0 x 10^-7 mol of dye.

The stock bottle now carries its dye (1.00 x 10^-6 mol in 40 mL), so each pour takes its share; without it the
runtime showed "NaN" in every tube.

**Crystal Violet Calibration** (`S19_cv_calibration.experiment.json`, commit `b875140`). The four standards, then
the spectrophotometer zeroed once, then each standard read in its own cuvette. Last, an experiment calculation
fits absorbance against concentration, with the shipped settings (expected 0.03802 absorbance per micromolar,
tolerance 0.002). It plays in 66 steps with nothing for the 3D check to report:
- the readings are 0.19, 0.381, 0.57 and 0.762;
- each cuvette holds 3 mL and each tube 7 mL;
- the slope is 0.0381, so the fit passes.

**Crystal Violet Fading** (`S19_cv_fading.experiment.json`, commit `0a24b2e`). The calibration, then the fading
started with 5 mL of the stock and 5 mL of 0.200 M sodium hydroxide, read at 15, 45, 75, 105, 135, 165, 195 and
225 s. Then come the shipped Integrated Rate-Law Comparison's steps, as the experiment's own:
1. each absorbance turned into a concentration through the calibration line;
2. the zero-, first- and second-order plots fitted;
3. a notebook comparison of the three;
4. the order chosen;
5. k* worked out.

It plays in 108 steps with nothing for the 3D check to report. Its results:
- the readings are the shipped ones, 0.397 down to 0.032;
- the first concentration is 10.4 micromolar;
- R squared is 0.891 for [CV+] against time, 0.99996 for ln[CV+] and 0.896 for 1/[CV+];
- so the order is 1, and k* is 0.0119 per second;
- every calculation passed;
- the tube is left with 7 mL, the cuvette with 3 mL, the sodium hydroxide bottle with 35 mL and the stock with 15 mL.

Its safety notes are the shipped experiment's first two, word for word, the ones that name sodium hydroxide.

## Where the numbers come from

- 25.0 micromolar crystal violet, 40 mL in a sample bottle; 50 mL of distilled water; four standards of 2, 4, 6
  and 8 mL of stock made up to 10 mL: `public/techniques/crystal-violet-micromolar-dilution-series.json`.
- The dye amount, 1.00 x 10^-6 mol: worked out from those two figures (40 mL x 2.50 x 10^-5 mol/L).
- The blanking, reading and recording steps, the 3 mL in the cuvette, the readings 0.19, 0.381, 0.57 and 0.762,
  and the fit's settings: `public/techniques/crystal-violet-spectrophotometer-calibration.json`.
- The fading's steps: `public/techniques/crystal-violet-kinetics.json`, from measuring the two portions to
  recording a scheduled reading.
- The fading's numbers: `public/labs/crystal-violet-rate-law.json`. The kinetics-initiation configuration gives
  5 mL and 5 mL and the 3 mL portion. Kinetics-reading-1 to -8 give the eight times and readings. The bench gives
  the sodium hydroxide bottle (40 mL, 0.200 M).
- The analysis steps, their templates, tolerances and units: `public/techniques/crystal-violet-integrated-rate-law-comparison.json`.
- 590 nm: the commonly quoted value Emil accepted (C21), not a figure from his handouts.
- The look of crystal violet ("purple-solution"): `src/equipment/visualStateRegistry.json`.
- The fading's safety notes: `public/labs/crystal-violet-rate-law.json`, its first two. The calibration's and the
  standards' two notes are cut down from them, keeping only what applies with no sodium hydroxide on the bench.

## Checks

All run on 2026-11-22, after the last change:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe.
- `npm run c3d:check`: every shipped experiment as before, no failures.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: all 25 subjects of the five new parts are **ok**. The command still exits 1, for the
  seven failures already on record: the 10 mL cylinder in Transfer Liquid and in Measure Liquid Volume is overfull
  (S15), and five Dry and Weigh subjects stop at the closed oven door (S05, C1).
- Vitest, 3D files only, with `--pool=forks`:
  - `measuredDilution.test.ts`: the four standards, and the part swapped into the weighing pack's experiment.
  - `photometer.test.ts`: plays the calibration, runs the 3D check on it, and adds the two spectrophotometer parts
    one by one the way the Studio does.
  - `fading.test.ts`: plays the fading experiment, checks every reading and calculation, runs the 3D check on it,
    and adds the two timed parts the way the Studio does.
  - `catalogue`, `experimentEdits`, `lab3d` and `acceptance` list the new parts. The catalogue holds 34 entries.
    Jobs with a choice are 35 of 93. Eighteen twins. The acceptance test plays every kind of every new part.
  - `connections.test.ts` lists every composable part that reads another part's result. It was failing from
    `9c99f31` until the last commit, because the two reading parts were not on its list; they are now.
  - The whole `src/studio3d` folder in one run: 64 files, 691 tests. All pass but one, the known `home.test.ts`
    camera test ("keeps Home's angle and comes closer on a wide screen"), which predates S17.

**Intentionally not run:**

- the whole Vitest suite, beyond the 3D folder (B1);
- a look in the browser. The new parts are only in the Studio's library, so no route plays them on their own,
  and the saved experiments are not shipped. Seeing one on screen means loading its file into Studio 3D by hand.

## The coverage report

`reference/COVERAGE.md` (in the plan folder) was regenerated with the brief's command
(`--entry weighing.solidMassG=2.037`). The crystal violet calibration and kinetics left the pack's list in
`scripts/practice3d/coverage.mts`, and the pack's note now points to C22.

What the report now says:

- 15 of the 42 techniques in the 2D catalogue are Studio parts, up from 13. 26 do not play in 3D, down from 28.
- The colour and absorbance pack has seven techniques left, and the report's suggested order now puts it first.
  Its count of models rose from 2 to 5 for that reason only: the pack that goes first is charged for models it
  shares with later packs. The data collection interface, the sample rack and the pH paper moved over from the
  titration pack, whose count fell from 10 to 7. By C21, the pH paper and the marker stay off the bench and the
  distilled water bottle does the 1 L bottle's job. The data collection interface and the sample rack, like the
  marker, sit on a shipped bench but no step uses them; C22 asks about them.
- Rate Law of Crystal Violet Fading Using Beer's Law shows its dilution series, calibration and kinetics as parts.
  Integrated Rate-Law Comparison still shows as not in 3D, because it is a list of calculations that the saved
  experiment holds as its own steps rather than a part, and the report counts parts only.

## Known limits

- **No 25 micromolar point.** The shipped calibration reads its fifth point straight from the stock bottle. The
  reading part pours from a test tube, and a bottle, which stands on the bench, is not handled like a tube, so the
  Studio will not let it do that job. The four-point slope, 0.0381, is inside the shipped tolerance. A reading
  part that pours from a bottle is 3D work, with no question to ask.
- **The timed readings show no number on the instrument.** The 3D spectrophotometer's display shows the reading
  the teacher prepared for the cuvette in its slot. It takes that from the first read step that names the cuvette
  (`src/studio3d/adapters/instrumentDisplay.ts`). Eight readings of one cuvette would all show the first value, so
  the timed part leaves the display blank and the student reads each value in the notebook. The fix is small but
  is in display code every 3D experiment shares, so it is C22's third question.
- **No clock.** With no stopwatch on the bench (C21), the reading "at 45 s" plays simply as the next reading; the
  time is the set time, as the shipped step records it.
- **Cylinders, not pipettes.** The shipped series and the shipped fading measure with 10 mL graduated pipettes,
  with a separate pipette for each solution. The parts use the cylinder route that already plays in 3D, with a
  separate cylinder for each solution in the fading. The shipped safety note about separate pipettes is left out,
  since no pipette is on the bench.
- **No design or approval steps.** The shipped experiment has the student design the volumes, the timing and the
  stop rule and get the teacher's approval first. The saved experiment uses the shipped approved profile directly.
  The experiment format can hold approval steps, so a teacher can add them in the Studio.
- **The concentrations come from the experiment's own line.** The shipped conversion step also lists a slope of
  0.03802 and an intercept of 0.0003, but the runtime uses the calibration actually fitted, and so does the saved
  experiment (four points: slope 0.0381, intercept -0.0005).
- **Some items are picked by hand in the Studio.** A part is connected automatically only to the item the part
  before it hands on. So after the calibration, the teacher picks the spectrophotometer, the stock bottle and the
  blank cuvette for the timed parts from the bench. The tests do exactly that and the result plays.
- From the first part: the series asks the student to work out the concentration made, not first how much stock
  to measure. The teacher types the stock concentration, which is not read from Make a Solution. The dye amount
  inside the tube does not follow that setting. The final volume cannot be connected to a later part. After mixing,
  the tube reads "Diluted solution".

## Follow-ups

- **C22**, waiting for Emil:
  - the Blue #1 readings and stock concentration;
  - the timed-reading display;
  - the two unused bench models.
- **A reading part that pours from a bottle**, for the 25 micromolar point. 3D work.
- **The Blue #1 end tubes** (all stock, all water) need the dilution part to be able to skip its water or stock
  step. 3D work, worth doing only once Blue #1 has its numbers.
- **A pipette version** of the dilution part, with the 10 mL graduated pipette and pump the shipped series use.
- **A "how much stock?" calculation** before the measuring, as the shipped series has.
- **Connecting the stock concentration** from Make a Solution's result, so the teacher does not type it.

## The commits

- `004d068` Mix a Dilution from Measured Volumes, its preset, the regenerated catalogue, and the four list tests.
- `17e2789` The four-standard experiment, the dye amount in the stock, its test, and the check script listing
  test tubes.
- `6dad305` The first version of this note, the coverage script's pack list, and C21.
- `9c99f31` Blank the Spectrophotometer and Read a Sample's Absorbance, their presets, and the list tests.
- `b875140` The calibration experiment and `photometer.test.ts`.
- `43a729c` Start a Timed Reaction and Read Absorbance at a Set Time, their presets, and the list tests.
- `0a24b2e` The fading experiment, `fading.test.ts`, and the 3D check added to the calibration test.
- The last commit: this note, the coverage script's pack list, and the two reading parts added to
  `connections.test.ts`.
