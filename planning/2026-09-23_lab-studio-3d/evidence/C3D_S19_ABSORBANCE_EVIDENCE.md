# Composable 3D, stage S19: the colour and absorbance pack

Built 2026-11-22 and 2026-11-23 on `claude/lab-studio-3d`, starting from `f56e9a5` (C20 built, the end of the
weighing pack). Nothing was pushed, merged or deployed.

The pack lists ten techniques from two shipped experiments: Spectroscopy of Blue #1 Dye in a Sports Drink and
Rate Law of Crystal Violet Fading Using Beer's Law. Both now play in 3D in part, as saved experiments built from six
new Studio parts:

- the dilution series, through Mix a Dilution from Measured Volumes (crystal violet and Blue #1 alike);
- the calibration, through Blank the Spectrophotometer and Read a Sample's Absorbance;
- Blue #1's readings, through Read a Sample's Percent Transmittance;
- the kinetics, through Start a Timed Reaction and Read Absorbance at a Set Time;
- the integrated rate-law comparison and Blue #1's conversions, as the experiments' own calculation steps.

The saved experiment `evidence/S19_cv_fading.experiment.json` makes four standards, fits the calibration line,
starts the fading, reads it eight times and finds the order and the rate constant, all with the shipped numbers,
in 108 steps with nothing for the 3D check to report. `evidence/S19_blue1_calibration.experiment.json` makes six
Blue #1 standards, reads each one's percent transmittance and turns it into decimal transmittance and absorbance,
in 107 steps, also with nothing to report. What they leave out:

- the 25 micromolar crystal violet point and Blue #1's two end standards, for the reasons given below;
- the sports drink, and Blue #1's class pooling, plots and calibration fit;
- the shipped design and approval steps;
- the waste treatment, which Emil chose to leave out of 3D for now (C21).

The pack stopped twice, as the brief asks, and Emil answered both times. C21 settled the figures no shipped file
gave for crystal violet. C22 settled Blue #1's numbers, which come from Emil's own Blue #1 app, and allowed one
change to 3D display code every 3D experiment shares. Nothing in the pack changed shared code or data (the
runtime, `src/domain/`, the registries). No shipped 3D file has changed apart from the regenerated catalogue, and
no new 3D model was made.

## Emil's answers that shaped the pack (C21)

Given 2026-11-22, in the session that started the pack: "1. go with recommended default wavelength values. 2.
leave the waste treatment out of 3d for now 3. teacher types it in before the experiment plays. 4. go with
recommendation of making neither." What they mean here:

- **The wavelengths.** The spectrophotometer defaults to 590 nm for crystal violet, as a teacher setting that can
  be changed. 590 nm, and the 630 nm for Blue #1, are the values commonly quoted, which Emil accepted. They do not
  come from his handouts, and no shipped file gives them. Emil's own Blue #1 app also uses 630 nm (C22).
- **The waste treatment** stays out of 3D, so the crystal violet experiment ends after the readings and the
  analysis. Its cleanup and waste safety notes go with it.
- **The Blue #1 stock concentration** was to have no default, the teacher typing it in. That could not be built
  as it stood (no Studio setting starts empty), and C22 replaced it: the stock is a default the teacher can change.
- **No new models.** The existing distilled water bottle stands in for the 1 L one; the marker, the stopwatch and
  the pH paper stay off the 3D bench, so the readings play without a clock.

## Emil's answers to the second stop (C22)

Given 2026-11-23 and relayed by the session that started the pack: "C:\Users\EmilJivishov\Projects\virtual_lab\experiments\spectrophotometry_3D\v2-studio
For the blue stock concentration and the ratings refer to the app in this path. And for the other ones, for the
items 3 and 4, go with the recommendations." ("Ratings" means the readings.) What that meant here:

- **The Blue #1 stock and readings** are taken from Emil's Blue #1 app, read only: nothing in `virtual_lab` was
  edited, built or run. The app works out each reading from a table, so the readings for the shipped volumes were
  worked out the way the app does; the working is under "Where the numbers come from". They are the defaults of
  teacher settings, like the wavelength, so no shared change was needed. They are Emil's app's numbers, chosen by
  him.
- **The spectrophotometer's display** now shows the reading of the cuvette's next read step not yet done, instead
  of its first read step (`src/studio3d/adapters/instrumentDisplay.ts`, commit `711b8c1`). In every shipped
  definition, 2D or 3D, no cuvette with a prepared reading is read more than once, so nothing they show changes; a
  test reads every one of them to prove it. The timed reading now shows each time's absorbance on the instrument.
- **The sample rack and the data collection interface** stay off the 3D bench; neither model was made.

The answer is recorded in the plan's `DECISIONS_FOR_EMIL.md` (C22) and in the repository's `DECISIONS.md`
(commit `32eb874`).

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

**Read a Sample's Percent Transmittance** (`photometerTransmittance.mjs`, part `photometer-transmittance`, preset
`photometer-transmittance-3d`, commit `5d53df7`) is the same part reading percent transmittance instead, from 0 to
100 %T, as the shipped Blue #1 Percent-Transmittance Measurement reads it. Both parts now come from one builder in
`photometerReading.mjs`; the absorbance part's generated files did not change by a byte. Its defaults are from
Emil's Blue #1 app: 630 nm, the 4 mL stock / 6 mL water standard (0.924 micromolar) and 77 %T. Every one is a
setting. Played alone it takes 10 steps; in an experiment, the same five (six when the tube comes stoppered).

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
so the next copy reads the same mixture. Since C22 the spectrophotometer shows each copy's reading in turn, as its
time comes (commit `711b8c1`); before, the display stayed blank and the reading was only in the notebook. Played
alone, it blanks the instrument and puts a cuvette of mixture in first, as stand-ins (9 steps).

The words "kinetic", "timer" and "reaction start" are kept out of the two timed parts on purpose. The runtime
turns off its ordinary check that liquid is neither made nor lost for steps named that way. Without those words,
the check runs: the 3D check confirms 5 + 5 mL in the tube, 3 mL in the cuvette, 7 mL left behind.

## The experiments

All four are saved in `planning/2026-09-23_lab-studio-3d/evidence/`; none is shipped.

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

**Blue #1 Calibration** (`S19_blue1_calibration.experiment.json`, commit `5d53df7`). Six copies of Mix a Dilution
make the standards from one bottle of 2.31 micromolar Blue #1 stock (34 mL, as the shipped Blue #1 bench has it):
8 + 2, 6 + 4, 4 + 6, 3 + 7, 2 + 8 and 1 + 9 mL of stock and water. The spectrophotometer is zeroed once at 630 nm,
and each standard is read in its own cuvette with Read a Sample's Percent Transmittance. Then, as the experiment's
own steps, each reading is turned into decimal transmittance, T = (%T)/100, as the shipped Blue #1 Class
Calibration does, and then into absorbance, A = -log T, as Emil's app does. It plays in 107 steps with nothing
for the 3D check to report:
- the concentrations are 1.848, 1.386, 0.924, 0.693, 0.462 and 0.231 micromolar, every calculation passed;
- the readings, also shown on the instrument, are 58, 65.1, 77, 81, 87 and 95 %T;
- the absorbances are 0.2366, 0.1864, 0.1135, 0.0915, 0.0605 and 0.0223, every conversion passed;
- each cuvette holds 3 mL and each tube 7 mL; the stock has 10 mL left and the water 14 mL.

Its two safety notes are the shipped Blue #1 experiment's first and third, word for word; the second is about
disposal, which stays out with the waste treatment (C21).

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
- **The molar absorptivity, checked 2026-11-27** (the fidelity review of S00-S20, "Chemistry text"). No file gives
  one; the readings imply it. A 1 cm cuvette reading 0.19 at 5.0 micromolar, rising 0.038 per micromolar to 0.95 at
  25, means 0.19 / (1 cm x 5.0 x 10^-6 mol/L) = 3.8 x 10^4 L mol^-1 cm^-1. At 590 nm, crystal violet's maximum, the
  literature is higher:
  - 87,000 L mol^-1 cm^-1 at 590 nm, in water: Wikipedia, "Crystal violet"
    (https://en.wikipedia.org/wiki/Crystal_violet), and Chemodex's product data for CAS 548-62-9
    (https://www.chemodex.com/products/crystal-violet/);
  - 112,000 L mol^-1 cm^-1 at 590.2 nm: PhotochemCAD, scaled to Zollinger (1987), as OMLC serves it
    (https://omlc.org/spectra/PhotochemCAD/html/049.html).

  The readings at 590 nm are 44 % of the first value and 34 % of the second, so the review's inference holds. Each
  number is sound where it comes from. The readings are the 2D calibration's "teacher-approved simulator
  calibration profile", and there the wavelength is the student's and the teacher's to choose
  (`cv11-select-wavelength`). 590 nm is the value usually quoted (C21). Put together in 3D, they disagree. With
  87,000 at 590 nm, the 5 micromolar standard would read 0.44 and the 25 micromolar stock 2.2, past what a school
  spectrophotometer reads reliably. The profile keeps every standard at or under 0.95, as a wavelength off the
  peak would. The readings are the 2D calibration's and the rate-law lab's, shared with 2D, and the wavelength is
  C21's, so which one moves was Emil's to decide (the review's "Chemistry text").

  Decided 2026-11-28 (`DECISIONS.md`): neither moves, and the 3D text says what the readings are. The absorbance
  help in `photometerReading.mjs` and `timedReading.mjs`, and the descriptions of `S19_cv_calibration.experiment.json`
  and `S19_cv_fading.experiment.json`, now call them the teacher's simulator calibration profile, read at 590 nm,
  crystal violet's peak, where real crystal violet absorbs two to three times as strongly. `photometer.test.ts`
  checks both descriptions (written, not run).
- The look of crystal violet ("purple-solution"): `src/equipment/visualStateRegistry.json`.
- The fading's safety notes: `public/labs/crystal-violet-rate-law.json`, its first two. The calibration's and the
  standards' two notes are cut down from them, keeping only what applies with no sodium hydroxide on the bench.

Blue #1's numbers are Emil's app's, chosen by him (C22). The app is
`virtual_lab/experiments/spectrophotometry_3D/v2-studio`; the file is `src/model.js` unless said otherwise.

- The stock, 2.31 micromolar: line 5, `STOCK_CONCENTRATION = 2.31`. The README (line 32) says the stock, the
  dilution volumes and the teaching transmittances are kept from the app's first version.
- The wavelength, 630 nm: line 6, `TARGET_WAVELENGTH = 630`, the same as C21's default.
- Each standard's concentration: lines 16 to 20, 2.31 x mL of stock / (mL of stock + mL of water). For the shipped
  volumes that gives 1.848, 1.386, 0.924, 0.693, 0.462 and 0.231 micromolar, and 2.31 and 0 for the two end
  standards.
- The readings: line 11, the table `LOOKUP`, which pairs 0, 0.231, 0.462, 0.693, 0.924, 1.39, 1.85 and 2.31
  micromolar with 100, 95, 87, 81, 77, 65, 58 and 49 %T. Lines 29 to 41 read the table, joining neighbouring rows
  by a straight line between them, and line 310 (`signal`) uses it for every standard. Four shipped standards fall
  on a row: 0.924 is 77, 0.693 is 81, 0.462 is 87 and 0.231 is 95 %T. Two fall between rows:
  - 1.848 micromolar: 65 + (58 - 65) x (1.848 - 1.39) / (1.85 - 1.39) = 58.03 %T;
  - 1.386 micromolar: 77 + (65 - 77) x (1.386 - 0.924) / (1.39 - 0.924) = 65.10 %T.
- One decimal: the app shows every reading to one decimal (line 341, the measure step's message; also
  `src/scene.js` line 194 and `src/notebook.js` line 44), so the student sees 58.0 and 65.1. Those are the
  defaults, since the student types what the display shows.
- The absorbance: A = -log10(%T/100), the app's (lines 43 and 334, and README line 32), shown to four decimals.
  From the shown 58.0 the 3D experiment gets 0.2366, where the app, working from the unrounded 58.03, shows 0.2363;
  the other five agree to four decimals.
- The tolerance on each absorbance, 0.0001: my choice, not a shipped figure. The app shows absorbance to four
  decimals (lines 334 and 341), and no shipped file sets a tolerance for this conversion. See the known limits.
- The decimal transmittance step, T = (%T)/100 with a tolerance of 0: `public/techniques/blue1-class-calibration.json`.
- The percent transmittance part's default sample: the 4 mL stock / 6 mL water standard, 10 mL at 0.924
  micromolar, so 9.24 x 10^-9 mol of dye; the experiment's stock, 34 mL x 2.31 x 10^-6 mol/L = 7.854 x 10^-8 mol.
- Not built, for the record: the end standards read 49 %T (2.31 micromolar) and 100 %T (water); the undiluted
  sports drink reads 39 %T (line 7, `UNDILUTED_PERCENT_T`), and 5 mL of drink with 5 mL of water about 62.45 %T
  (README line 40; T = 0.39 raised to the fraction of drink, README line 34).
- The 34 mL stock bottle, the six ratios and the tube labels: `public/techniques/blue1-standard-dilutions.json`.
  The app makes its own six samples (10/0, 8/2, 6/4, 4/6, 2/8, 0/10); the shipped technique's eight ratios add
  3/7 and 1/9, and all eight fall in the app's table, so the app and the shipped technique agree.
- The read step's range and unit (0 to 100 %T): `public/techniques/blue1-percent-transmittance.json`.
- The safety notes: `public/labs/blue1-spectroscopy.json`, its first and third.
- The look of Blue #1 ("blue-dye-solution"): `src/equipment/visualStateRegistry.json`, which declares the Blue #1
  stock to look the same.

## Checks

All run on 2026-11-23, after the last change:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe. The absorbance part's two
  files were unchanged by the move to one builder, which this check proves.
- `npm run c3d:check`: every shipped experiment as before, no failures.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: every subject of the six new parts is **ok**. The command still exits 1, for the
  seven failures already on record: the 10 mL cylinder in Transfer Liquid and in Measure Liquid Volume is overfull
  (S15), and five Dry and Weigh subjects stop at the closed oven door (S05, C1).
- Vitest, 3D files only, with `--pool=forks`:
  - `measuredDilution.test.ts`: the four standards, and the part swapped into the weighing pack's experiment.
  - `photometer.test.ts`: plays the calibration, runs the 3D check on it, and adds the two spectrophotometer parts
    one by one the way the Studio does.
  - `fading.test.ts`: plays the fading experiment, checks every reading and calculation, runs the 3D check on it,
    and adds the two timed parts the way the Studio does. It also checks what the display shows at every step:
    each time's absorbance once its time is noted (C22).
  - `teacherPreparedReadings.test.ts`: a cuvette read once keeps its reading after it is read; one read at three
    times shows each reading in turn, in the order the steps run; and every shipped definition, 2D and 3D, is read
    to prove that no cuvette with a prepared reading is read twice, so the display change alters nothing shipped.
    Four 2D cuvettes are read twice, none with a prepared reading.
  - `blue1.test.ts`: plays the Blue #1 calibration, checks every concentration, reading, display and conversion,
    runs the 3D check on it, and adds the percent transmittance part the way the Studio does.
  - `catalogue`, `experimentEdits`, `lab3d`, `acceptance` and `connections` list the new parts. The catalogue holds
    36 entries. Jobs with a choice are 35 of 97. Nineteen twins. The acceptance test plays every kind of every new
    part.
  - The whole `src/studio3d` folder in one run: 65 files, 697 tests. All pass but one, the known
    `home.test.ts` camera test ("keeps Home's angle and comes closer on a wide screen"), which predates S17.

**Intentionally not run:**

- the whole Vitest suite, beyond the 3D folder (B1);
- a look in the browser. The new parts are only in the Studio's library, so no route plays them on their own,
  and the saved experiments are not shipped. Seeing one on screen means loading its file into Studio 3D by hand.

## The coverage report

`reference/COVERAGE.md` (in the plan folder) was regenerated on 2026-11-23 with the brief's command
(`--entry weighing.solidMassG=2.037`). Blue #1 Percent-Transmittance Measurement left the pack's list in
`scripts/practice3d/coverage.mts`, and the pack's note says what is left.

What the report now says:

- 16 of the 42 techniques in the 2D catalogue are Studio parts, up from 15. 25 do not play in 3D, down from 26.
- The colour and absorbance pack is still first in the suggested order, now for 12 units of work instead of 17:
  six techniques to make into parts, four models and two step kinds.
- Read this with care: the report counts a technique as done once a part is based on it. Read a Sample's Percent
  Transmittance covers the shipped Blue #1 reading of the standards, not the sports drink's repeat reading and
  dilution, which are not built. That is why two step kinds (a repeated read, and a dilution that records its
  factor) and the 1 L distilled water bottle left the pack's count. One more step kind, a notebook record of what
  is left in a container, moved to the brass pack, which also uses it.
- The four models still counted are the data collection interface, the sample rack, the marker and the pH paper.
  By C21 and C22 none of them is made: each sits on a shipped bench, but no step the 3D experiments play uses it.

## Known limits

For Blue #1:

- **Six standards of eight.** The 10 mL stock / 0 mL water standard is the stock itself, so it would be read
  straight from the bottle, which the reading part cannot do (as the 25 micromolar crystal violet point). The
  0 mL stock / 10 mL water one is water, the blank the spectrophotometer is zeroed on (100 %T by definition). The
  dilution part cannot make either, since it measures both stock and water.
- **No sports drink.** The shipped experiment then reads a blue sports drink, checks it is in range, dilutes it if
  not and works back to the drink's concentration. The app gives the numbers (39 %T undiluted, about 62.45 %T for
  5 mL of drink and 5 mL of water), but the 3D parts cannot yet: a dilution of the drink would end in Mix a
  Dilution's concentration step, and the drink's concentration is what is unknown.
- **No calibration fit.** The shipped class calibration pools the class's rows, has the student compare five plots
  in words, and leaves the final relationship to the teacher, with its confirmation point unresolved. The app
  fits absorbance against concentration through zero (0.13148 absorbance per micromolar, README line 40). In 3D
  the runtime's line fit reads recorded readings only, not worked-out absorbances, so a fit of the converted
  absorbances needs shared runtime code. A fit over readings would work if the standards were read in absorbance
  with Read a Sample's Absorbance, at the app's absorbances; that is a teacher's choice in the Studio, not done here.
- **The concentration step is loose for Blue #1.** Mix a Dilution's concentration step sets no tolerance, so the
  runtime accepts anything within 0.5 micromolar of the answer. For crystal violet's 5 to 20 micromolar that is
  fairly wide; for Blue #1's 0.231 to 1.848 it is wider than the gap between any two neighbouring standards. The
  shipped Blue #1 step uses 0. A tolerance setting on the part is small, but it is a grading number, so it is a
  follow-up rather than a guess.
- **The absorbance step is strict.** The experiment accepts an absorbance within 0.0001, the app's four decimals,
  so a student who answers to three decimals (0.237 for 58.0 %T) is marked wrong. No shipped file gives a figure:
  Analyze Transmittance of a Dilution's absorbance step sets none, and Blue #1 Class Calibration stops at decimal
  transmittance (tolerance 0). The experiment is saved evidence, not shipped, so this is Emil's to choose before
  it is.
- **The stock shows as "0.00000231 M"** in the measuring step, since the part names the stock in mol/L. Correct,
  but hard to read; a micromolar wording would need the part's text to change.
- **58.0 rather than 58.03.** The 8 + 2 standard's default is the reading the app shows, so its absorbance comes
  out 0.2366 where the app shows 0.2363.

For crystal violet:

- **No 25 micromolar point.** The shipped calibration reads its fifth point straight from the stock bottle. The
  reading part pours from a test tube, and a bottle, which stands on the bench, is not handled like a tube, so the
  Studio will not let it do that job. The four-point slope, 0.0381, is inside the shipped tolerance. A reading
  part that pours from a bottle is 3D work, with no question to ask.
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

For both experiments:

- **The standards are recorded as "clear-solution" after mixing**, crystal violet's as well as Blue #1's: the
  runtime's mixing rule sets that look, not the parts. How the 3D bench then draws the tubes and cuvettes was not
  looked at in the browser.
  Fixed 2026-11-27 (C3D_S00_S20_FIDELITY_REVIEW.md, H4): Mix a Dilution's `add-water` now keeps the stock's look
  (`keepVisualState`). The crystal violet standards are "purple-solution", and Blue #1's keep the stock's look. They
  show the stock's colour, not a paler shade.
- From Mix a Dilution: the series asks the student to work out the concentration made, not first how much stock
  to measure. The teacher types the stock concentration, which is not read from Make a Solution. The dye amount
  inside the tube does not follow that setting. The final volume cannot be connected to a later part. After mixing,
  the tube reads "Diluted solution".

## Follow-ups

- **A reading part that pours from a bottle**, for the 25 micromolar crystal violet point and Blue #1's stock
  standard. The role the cuvette-filling step plays already allows a sample bottle; only the part's own job is
  limited to test tubes, so this is a variant of the reading part, 3D work with no shared change.
- **The sports drink**: a dilution part that ends without the concentration step, then the drink read at the
  app's 39 %T (undiluted) or 62.45 %T (5 + 5 mL), then the dilution factor and the back-calculation, which the
  runtime already has templates for.
- **A tolerance setting** on Mix a Dilution's concentration step, with Emil choosing the number (the shipped Blue
  #1 step uses 0).
- **The absorbance tolerance** in the Blue #1 experiment, 0.0001 for now, for Emil to choose.
- **A fit over worked-out absorbances**, if Emil wants Blue #1's calibration line in 3D: a shared runtime change.
- **A pipette version** of the dilution part, with the 10 mL graduated pipette and pump the shipped series use.
- **A "how much stock?" calculation** before the measuring, as the shipped crystal violet series has.
- **Connecting the stock concentration** from Make a Solution's result, so the teacher does not type it.
- **A look in the browser** at the saved experiments, including how the mixed standards are drawn.

## The commits

- `004d068` Mix a Dilution from Measured Volumes, its preset, the regenerated catalogue, and the four list tests.
- `17e2789` The four-standard experiment, the dye amount in the stock, its test, and the check script listing
  test tubes.
- `6dad305` The first version of this note, the coverage script's pack list, and C21.
- `9c99f31` Blank the Spectrophotometer and Read a Sample's Absorbance, their presets, and the list tests.
- `b875140` The calibration experiment and `photometer.test.ts`.
- `43a729c` Start a Timed Reaction and Read Absorbance at a Set Time, their presets, and the list tests.
- `0a24b2e` The fading experiment, `fading.test.ts`, and the 3D check added to the calibration test.
- `06d9773` This note's second version, the coverage script's pack list, C22, and the two reading parts added to
  `connections.test.ts`.
- `32eb874` Emil's answers to C22 recorded in `DECISIONS.md`.
- `711b8c1` The display shows a cuvette's next reading not yet taken; the timed reading's value on the display;
  the tests, including the scan of every shipped definition.
- `5d53df7` Read a Sample's Percent Transmittance, the one builder for both reading parts, the Blue #1 calibration
  experiment, `blue1.test.ts`, and the list tests.
- The last commit: this note and the coverage script's pack list.
