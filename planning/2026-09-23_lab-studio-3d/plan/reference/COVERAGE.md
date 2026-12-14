# Coverage of the 2D techniques in 3D

Written by `scripts/practice3d/coverage.mts` on 2026-11-27. It reads the 2D techniques and experiments, the 3D catalogue, the shipped 3D experiments and the 3D model registry, and changes nothing.

## How to read it

- A **step type** is one of the eleven interaction types a step can have. The 3D player can perform a type when its step card offers a control for it. A type is **shown in 3D** when some step of a 3D technique, a 3D practice, a shipped 3D experiment or Pack 1 has it.
- A **step kind** is finer: the type, the verb, the operation the step names (`benchOperation=stir`, `titrationOperation=deliver`) and any extra key it carries (`+volume`, `+fractionHandling`). Written `type verb operation +key`. A step kind no 3D content has is one the 3D bench has never shown, even where the player could press through it.
- **Experiments** are the shipped 2D experiments in `public/labs/`. One is **unlocked** when every technique it uses is a Studio part and its own steps are ones the player can perform.
- A unit of **work** is one model to make, one model ability to add, one step kind to add, or one technique to make into a part. A technique that already plays in 3D needs only the last.

## What 3D covers now

- 42 techniques are listed in the 2D catalogue. 29 of them are Studio parts: Weigh a Solid, Measure Liquid Volume, Make a Solution, Dilute a Stock Solution, Transfer Liquid, Hard-Water Calcium Carbonate Precipitation, Filter a Precipitate, Dry and Weigh a Precipitate, Heat and Reweigh a Carbonate Mixture, Sticky Question: Paper Chromatography, Calculate Hardness, Brass Spectrophotometry, Acid-Base Titration to an Indicator Endpoint, Bonding Solids Tests, Redox Titration, Crystal Violet Kinetics, Designing an Effective Hand Warmer, Blue #1 Percent-Transmittance Measurement, Hard-Water Practice Preparation, Gravimetric Vacuum Filtration, Two-Stage Precipitate Drying, Beverage pH-Volume Titration, Micromolar Crystal Violet Dilution Series, Crystal Violet Spectrophotometer Calibration, Quick Ache Component Property Evidence, Quick Ache Extraction, Recovery, and Gravimetry, Gas-Syringe Kinetics with Marble Chips, Equilibrium Rainbow Inquiry and Indicator-free formal pH-volume titration trial.
- 1 more play in 3D but are not parts: Analyze Transmittance of a Dilution (as the 2D technique itself on the 3D bench (Pack 1), not a Studio part).
- The other 12 do not play in 3D.
- `public/techniques/` also holds ph-volume-titration-trial (`ph-volume-titration-trial`), which the catalogue does not list; 0 experiments use it. It is left out below.
- 17 experiments are shipped in 2D and 4 in 3D; 3 of the 3D ones are a 2D one remade (Precipitate and Filter Calcium Carbonate, Hard-Water Reference Demo and Sticky Question: Paper Chromatography), so 14 experiments remain.

## The eleven step types

- `dragToZone` (put an item in a place): 244 steps in 26 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `snapIntoTarget` (seat an item in or on another): 194 steps in 26 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `pourInto` (pour or transfer into a vessel): 554 steps in 34 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `dispenseDrops` (add drops): 4 steps in 3 techniques. The player performs it with the move on the bench; shown in 3D.
- `spotOnto` (spot onto a surface): 17 steps in 1 technique. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `rinseTarget` (rinse): 89 steps in 12 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `placeInInstrument` (put an item in an instrument): 74 steps in 8 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `readInstrument` (read an instrument or a scale): 241 steps in 22 techniques. The player performs it with Confirm, or the move on the bench; shown in 3D.
- `recordTimeSeries` (record readings over time): 1 step in 1 technique. The player performs it with the step card's Record the readings button; shown in 3D.
- `recordNotebook` (record, or work the bench from the step card): 1151 steps in 39 techniques. The player performs it with the step card's Record button; shown in 3D.
- `submitCalculation` (submit a calculation): 159 steps in 23 techniques. The player performs it with the step card's Submit button; shown in 3D.

## Weighing played alone

Weighing set up alone does not complete. Solid mass (g) (`solidMassG`).

## Each technique played alone

Set up as the 3D technique page sets it up (authored defaults, and any `--entry` value), then played by the automatic player the checks use.

- Plays to the end: none.
- Needs a teacher value that has no default:
   - Weigh a Solid (`weighing`): Solid mass (g) (`solidMassG`).
   - Make a Solution (`making-solution`): Solute mass (g) (`soluteMassG`) and Solution observation (`solutionObservation`).
   - Dilute a Stock Solution (`dilution`): Aliquot volume (mL) (`aliquotVolumeMl`) and Stock concentration (M) (`stockConcentrationM`).
   - Analyze Transmittance of a Dilution (`transmittance-dilution`): Final volume (mL) (`finalVolumeMl`), Sample percent transmittance (%T) (`samplePercentTransmittance`), Stock aliquot volume (mL) (`stockAliquotVolumeMl`), Stock concentration (M) (`stockConcentrationM`), Water volume (mL) (`waterVolumeMl`) and Wavelength (nm) (`wavelengthNm`).
   - Beer's Law Calibration (`beers-law-calibration`): Wavelength (nm) (`wavelengthNm`).
   - Hard Water Gravimetry (`hard-water-gravimetry`): Cooling temperature (°C) (`coolingTemperatureC`), First duration (minutes) (`firstDurationMinutes`) and Oven temperature (°C) (`ovenTemperatureC`).
- Stops:
   - Tablet Separation (`tablet-separation`), 0 of 18 steps, then needs-answer at `weigh-tablet-sample-node`: "Read starting sample mass from the configured simulated balance (g) is required.".
   - Titration Curve Analysis (`titration-curve-analysis`), 5 of 12 steps, then needs-answer at `record-initial-ph-node`: "Initial pH read from the meter (pH) is required.".
- Refused by the core: none.
- Played only inside its experiment, as the 2D core requires: 34 techniques.

## Candidate packs, ranked

Ranked by experiments unlocked per unit of work, each pack counted after the ones above it, so models and step kinds an earlier pack makes are not counted again. Where two packs unlock the same share, the one covering more techniques per unit goes first. A pack that only prepares the way shows no experiment; the pack that completes one names it.

10 experiments are unlocked already, so no pack is credited with them:
- Acid-Base Titration (`acid-base-titration`).
- How Long Will That Marble Statue Last? (`marble-statue-kinetics`). Saved in 3D as `evidence/S19_marble_statue.experiment.json`: the 2 M, 4 M and 6 M acid runs, each weighed, collected in the gas syringe and read from the shipped lab's rate model, with initial rates of 2.0, 3.4 and 4.6 mL/s over the first 5 s, read to the syringe's 1 mL marks; the practice run, the stopwatch and the connect step are left out (C55, `C3D_S19_TEMPERATURE_EVIDENCE.md`).
- Equilibrium Rainbow Display (`equilibrium-rainbow-display`). Saved in 3D as `evidence/S19_equilibrium_rainbow.experiment.json`: four of its six systems (bromothymol blue, iron-thiocyanate, cobalt chloride and soda water) and the six-tube display; the two copper systems are left out (C39, `C3D_S19_QUALITATIVE_EVIDENCE.md`).
- Designing an Effective Hand Warmer (`hand-warmer-calorimetry`). Saved in 3D as `evidence/S19_hand_warmer.experiment.json`: one calibration run, then 5.00 g each of magnesium sulfate (twice), calcium chloride, ammonium nitrate and sodium acetate dissolved, with changes of +8.2, +7.9, -3.5 and +2.3 °C; the other calibration runs, the timed reading, the stir bar and the dilution before disposal are left out (C57, `C3D_S19_TEMPERATURE_EVIDENCE.md`).
- How Can Color Determine the Copper Content of Brass? (`brass-colorimetry`). Saved in 3D as `evidence/S19_brass_colorimetry.experiment.json`: the teacher's diluted digest of the brass made up to 100 mL, the 0.400 M standard and four dilutions a 10 mL cylinder can measure, and all six tubes read at 635 nm into a calibration line that gives 70% copper; the 10 mL cylinder stands in for the pipettes, and the wavelength scan and the visual colour comparison are left out (`C3D_S19_BRASS_EVIDENCE.md`).
- How Much Acid Is in Fruit Juice and Soft Drinks? (`beverage-acidity`).
- What's in That Bottle? Bonding in Unknown Solids (`bonding-unknown-solids`). Saved in 3D as `evidence/S19_bonding_unknown_solids.experiment.json`: four knowns and four blind unknowns, each tested in water, in hexanes and dry, with the lab's protocol, classifier and identity steps between them; the instruments show the readings the teacher prepared (C38, `C3D_S19_QUALITATIVE_EVIDENCE.md`).
- Purifying a Mixture with Green Chemistry (`green-chemistry-mixture-purification`). It plays in its own route (`customPlayerRoutes` in src/App.tsx), with its own model under src/investigations/purifyMixtureGreenChemistry/, so a 3D remake needs more than its part; `C3D_S19_HEATING_EVIDENCE.md` lists what.
- Determining Hydrogen Peroxide Concentration by Redox Titration (`hydrogen-peroxide-redox-titration`).
- Exploring Acid-Base Titration Curves (`acid-base-titration-curves`).

1. **Extraction and recovery** (`extraction`): unlocks 1 experiment (Separating the Components of Quick Ache Relief) for 2 units of work.
   - Techniques: Quick Ache Separation Design and Approval (step card only) and Quick Ache Composition Analysis (step card only).
   - Models to make: none. Model abilities to add: none.
   - Step kinds to add: none.
   - Parts to write: 2.
   - Note: Quick Ache's extraction is two Studio parts, Separate Two Layers in a Separatory Funnel and Recover a Solid by Evaporating its Solvent, and the separatory funnel in its ring stand is drawn. Saved experiment: `evidence/S19_quick_ache_relief.experiment.json`, with the property tests, the design and its approval and the analysis as the experiment's own steps, the acidic component recovered by the precipitation, suction-filtration and constant-mass parts, and the two percentages worked out by the runtime's mass-percent calculation; so the experiment plays in 3D though the design and analysis techniques are not parts. Left: the 2D wash repeated three times, the pH reading of the acidified layer and the sucrose evaporated from the filtrate (`C3D_S19_EXTRACTION_EVIDENCE.md`); and the two step-card techniques.
2. **Colour and absorbance** (`absorbance`): unlocks 2 experiments (Spectroscopy of Blue #1 Dye in a Sports Drink and Rate Law of Crystal Violet Fading Using Beer's Law) for 10 units of work.
   - Techniques: Analyze Transmittance of a Dilution (plays in 3D), Beer's Law Calibration, Blue #1 Standard Dilutions, Class-Pooled Blue #1 Calibration (step card only), Integrated Rate-Law Comparison (step card only) and Crystal Violet Waste Treatment.
   - Models to make: 2, data collection interface and permanent marker. Model abilities to add: none.
   - Step kinds to add: 2, `submitCalculation calculate +analysis` and `recordNotebook observe +choiceObservation`.
   - Parts to write: 6.
   - Note: The crystal violet calibration and kinetics and Blue #1's percent-transmittance reading are Studio parts. The saved experiment `evidence/S19_cv_fading.experiment.json` runs the Integrated Rate-Law Comparison as its own calculation steps, and `evidence/S19_blue1_calibration.experiment.json` makes six Blue #1 standards with the measured-dilution part and turns their readings into decimal transmittance and absorbance as Blue #1 Class Calibration does, with the stock and readings of Emil's Blue #1 app (C22). Left: the crystal violet waste treatment, out of 3D for now by C21; Blue #1's two end standards and the sports drink, which need a reading from a bottle and a dilution part without its concentration step; and the class calibration's pooling, plots and confirmation, which the shipped technique leaves to the teacher.
3. **Vacuum filtration and drying to constant mass** (`vacuum-gravimetry`): unlocks 1 experiment (What Makes Hard Water Hard?) for 7 units of work (10 if it went first).
   - Techniques: Hard Water Gravimetry, Tablet Separation, Two-Sample Hard-Water Inquiry and Inquiry Plan Approval (step card only).
   - Models to make: none. Model abilities to add: none.
   - Step kinds to add: 3, `placeInInstrument dry`, `placeInInstrument cool` and `recordNotebook rinse +fractionHandling`.
   - Parts to write: 4.
   - Note: Gravimetric Vacuum Filtration and Two-Stage Precipitate Drying are Studio parts (Filter by Suction, Dry to Constant Mass), and the Büchner funnel, its side-arm flask and the pump are drawn. Saved experiment: `evidence/S19_hard_water_analysis.experiment.json`, What Makes Hard Water Hard? in 3D, with the plan, its approval and the two-sample questions as the experiment's own steps and the hardness worked out by Calculate Hardness; so the experiment plays in 3D though the inquiry and approval techniques are not parts. Left: Hard Water Gravimetry, an older single-sample technique no shipped experiment uses; Tablet Separation, held out of 3D because its balance and oven do not fit the side station together and its paper cannot be lifted off the funnel (`C3D_S19_VACUUM_EVIDENCE.md`); and the two step-card techniques.
4. **Titration** (`titration`): unlocks 0 experiments for 6 units of work (7 if it went first).
   - Techniques: Titration Curve Analysis.
   - Models to make: 1, unknown acid. Model abilities to add: 250 mL beaker (show a reading or show a scale to read) and 50 mL burette (draw up and deliver drops).
   - Step kinds to add: 2, `readInstrument measureVolume` and `dispenseDrops transfer`.
   - Parts to write: 1.
   - Note: The four titration trials are Studio parts, with Prepare a Burette, the two averages and the drop-count practice beside them. Saved experiments: `evidence/S19_peroxide_titration.experiment.json`, `evidence/S19_acid_base_titration.experiment.json`, `evidence/S19_titration_curves.experiment.json` and `evidence/S19_fruit_juice_titration.experiment.json` (its bench shares one bottle of base and one practice test tube, by C26). Left: Titration Curve Analysis, an older drop-by-drop technique with a data collection interface that no shipped experiment uses, left out by C23.

With every pack done, 14 experiments of the 14 not yet in 3D would be unlocked.

## How many techniques are distinct

- 6 techniques have only step-card steps (records and calculations, no bench item named): Calculate Hardness, Class-Pooled Blue #1 Calibration, Inquiry Plan Approval, Integrated Rate-Law Comparison, Quick Ache Separation Design and Approval and Quick Ache Composition Analysis.
- Of the other 36, techniques sharing at least 60 per cent of the atoms they use together are taken as named-experiment variants of one technique. 5 groups form:
   - Filter a Precipitate and Gravimetric Vacuum Filtration.
   - Beer's Law Calibration, Blue #1 Percent-Transmittance Measurement and Crystal Violet Spectrophotometer Calibration.
   - Hard Water Gravimetry, Tablet Separation and Two-Sample Hard-Water Inquiry.
   - Acid-Base Titration to an Indicator Endpoint, Redox Titration, Beverage pH-Volume Titration and Indicator-free formal pH-volume titration trial.
   - Blue #1 Standard Dilutions and Micromolar Crystal Violet Dilution Series.
- That leaves 27 distinct bench techniques, by this measure, and the step-card ones.

## The experiments

- **Precipitate and Filter Calcium Carbonate** (`intro-filtration-demo`), already shipped in 3D: uses Measure Liquid Volume (part), Transfer Liquid (part), Hard-Water Calcium Carbonate Precipitation (part) and Filter a Precipitate (part).
- **Hard-Water Reference Demo** (`hard-water-demo`), already shipped in 3D: uses Measure Liquid Volume (part), Transfer Liquid (part), Hard-Water Calcium Carbonate Precipitation (part), Filter a Precipitate (part), Dry and Weigh a Precipitate (part) and Calculate Hardness (part).
- **Acid-Base Titration** (`acid-base-titration`): uses Acid-Base Titration to an Indicator Endpoint (part).
- **How Long Will That Marble Statue Last?** (`marble-statue-kinetics`): uses Gas-Syringe Kinetics with Marble Chips (part); 17 steps of its own, all of kinds 3D has shown.
- **Sticky Question: Paper Chromatography** (`paper-chromatography`), already shipped in 3D: uses Sticky Question: Paper Chromatography (part); 15 steps of its own, all of kinds 3D has shown.
- **Equilibrium Rainbow Display** (`equilibrium-rainbow-display`): uses Equilibrium Rainbow Inquiry (part).
- **Designing an Effective Hand Warmer** (`hand-warmer-calorimetry`): uses Designing an Effective Hand Warmer (part); 3 steps of its own, all of kinds 3D has shown.
- **Spectroscopy of Blue #1 Dye in a Sports Drink** (`blue1-spectroscopy`): uses Blue #1 Standard Dilutions, Class-Pooled Blue #1 Calibration and Blue #1 Percent-Transmittance Measurement (part); 9 steps of its own, all of kinds 3D has shown.
- **How Can Color Determine the Copper Content of Brass?** (`brass-colorimetry`): uses Brass Spectrophotometry (part); 28 steps of its own, with step kinds 3D has not shown: `recordNotebook record +effect` and `submitCalculation calculate +effect`.
- **What Makes Hard Water Hard?** (`hard-water-analysis`): uses Hard-Water Practice Preparation (part), Gravimetric Vacuum Filtration (part), Two-Stage Precipitate Drying (part), Inquiry Plan Approval and Two-Sample Hard-Water Inquiry.
- **How Much Acid Is in Fruit Juice and Soft Drinks?** (`beverage-acidity`): uses Beverage pH-Volume Titration (part).
- **What's in That Bottle? Bonding in Unknown Solids** (`bonding-unknown-solids`): uses Bonding Solids Tests (part); 16 steps of its own, with step kinds 3D has not shown: `recordNotebook record +effect`.
- **Purifying a Mixture with Green Chemistry** (`green-chemistry-mixture-purification`): uses Heat and Reweigh a Carbonate Mixture (part); 3 steps of its own, with step kinds 3D has not shown: `recordNotebook record +effect` and `submitCalculation calculate +effect`.
- **Determining Hydrogen Peroxide Concentration by Redox Titration** (`hydrogen-peroxide-redox-titration`): uses Redox Titration (part).
- **Separating the Components of Quick Ache Relief** (`quick-ache-relief-separation`): uses Quick Ache Component Property Evidence (part), Quick Ache Separation Design and Approval, Quick Ache Extraction, Recovery, and Gravimetry (part) and Quick Ache Composition Analysis.
- **Rate Law of Crystal Violet Fading Using Beer's Law** (`crystal-violet-rate-law`): uses Micromolar Crystal Violet Dilution Series (part), Crystal Violet Spectrophotometer Calibration (part), Crystal Violet Kinetics (part), Integrated Rate-Law Comparison and Crystal Violet Waste Treatment; 6 steps of its own, with step kinds 3D has not shown: `recordNotebook record +effect`.
- **Exploring Acid-Base Titration Curves** (`acid-base-titration-curves`): uses Indicator-free formal pH-volume titration trial (part); 4 steps of its own, with step kinds 3D has not shown: `recordNotebook record +effect`.

## Each technique

### Weigh a Solid (`weighing`)

- In 3D: yes, as the Studio part "Weigh a Solid". Used by no shipped experiment.
- 5 steps: 1 `snapIntoTarget`, 2 `recordNotebook`, 1 `pourInto` and 1 `readInstrument`.
- Step kinds 3D has not shown: none.
- Equipment: 4 kinds. Every kind has a 3D model.
- Atoms: 4, of which 4 a 3D part already uses. Roles: 5, of which 5 a 3D part already uses and 5 have a model for every kind they allow.
- Most like Heat and Reweigh a Carbonate Mixture: they share 3 of the 14 atoms they use together.

### Measure Liquid Volume (`measuring-volume`)

- In 3D: yes, as the Studio part "Measure Liquid Volume". Used by Precipitate and Filter Calcium Carbonate and Hard-Water Reference Demo.
- 3 steps: 1 `dragToZone`, 1 `pourInto` and 1 `recordNotebook`.
- Step kinds 3D has not shown: none.
- Equipment: 2 kinds. Every kind has a 3D model.
- Atoms: 2, of which 2 a 3D part already uses. Roles: 2, of which 2 a 3D part already uses and 2 have a model for every kind they allow.
- Most like Micromolar Crystal Violet Dilution Series: they share 1 of the 4 atoms they use together.

### Make a Solution (`making-solution`)

- In 3D: yes, as the Studio part "Make a Solution". Used by no shipped experiment.
- 14 steps: 2 `dragToZone`, 2 `snapIntoTarget`, 4 `pourInto`, 2 `rinseTarget`, 3 `recordNotebook` and 1 `dispenseDrops`.
- Step kinds 3D has not shown: none.
- Equipment: 7 kinds. Every kind has a 3D model.
- Atoms: 11, of which 11 a 3D part already uses. Roles: 11, of which 11 a 3D part already uses and 11 have a model for every kind they allow.
- Most like Dilute a Stock Solution: they share 6 of the 15 atoms they use together.

### Dilute a Stock Solution (`dilution`)

- In 3D: yes, as the Studio part "Dilute a Stock Solution". Used by no shipped experiment.
- 12 steps: 1 `dragToZone`, 4 `pourInto`, 2 `snapIntoTarget`, 2 `dispenseDrops`, 1 `recordNotebook` and 2 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 8 kinds. Every kind has a 3D model.
- Atoms: 10, of which 10 a 3D part already uses. Roles: 9, of which 9 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Make a Solution: they share 6 of the 15 atoms they use together.

### Analyze Transmittance of a Dilution (`transmittance-dilution`)

- In 3D: yes, as the 2D technique itself on the 3D bench (Pack 1), not a Studio part. Used by no shipped experiment.
- 31 steps: 5 `recordNotebook`, 7 `dragToZone`, 4 `snapIntoTarget`, 9 `pourInto`, 3 `readInstrument` and 3 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 10 kinds. Every kind has a 3D model.
- Atoms: 22, of which 20 a 3D part already uses. Roles: 14, of which 14 a 3D part already uses and 14 have a model for every kind they allow.
- Most like Blue #1 Percent-Transmittance Measurement: they share 12 of the 24 atoms they use together.

### Transfer Liquid (`transfer`)

- In 3D: yes, as the Studio part "Transfer Liquid". Used by Precipitate and Filter Calcium Carbonate and Hard-Water Reference Demo.
- 3 steps: 1 `dragToZone`, 1 `pourInto` and 1 `recordNotebook`.
- Step kinds 3D has not shown: none.
- Equipment: 2 kinds. Every kind has a 3D model.
- Atoms: 2, of which 2 a 3D part already uses. Roles: 2, of which 2 a 3D part already uses and 2 have a model for every kind they allow.

### Hard-Water Calcium Carbonate Precipitation (`hard-water-precipitation`)

- In 3D: yes, as the Studio part "Hard-Water Calcium Carbonate Precipitation". Used by Precipitate and Filter Calcium Carbonate and Hard-Water Reference Demo.
- 1 step: 1 `pourInto`.
- Step kinds 3D has not shown: none.
- Equipment: 2 kinds. Every kind has a 3D model.
- Atoms: 1, of which 0 a 3D part already uses. Roles: 2, of which 2 a 3D part already uses and 2 have a model for every kind they allow.
- Most like Hard-Water Practice Preparation: they share 1 of the 7 atoms they use together.

### Filter a Precipitate (`filtration`)

- In 3D: yes, as the Studio part "Filter a Precipitate". Used by Precipitate and Filter Calcium Carbonate and Hard-Water Reference Demo.
- 6 steps: 3 `snapIntoTarget`, 2 `rinseTarget` and 1 `pourInto`.
- Step kinds 3D has not shown: none.
- Equipment: 7 kinds. Every kind has a 3D model.
- Atoms: 6, of which 6 a 3D part already uses. Roles: 6, of which 6 a 3D part already uses and 6 have a model for every kind they allow.
- Most like Gravimetric Vacuum Filtration: they share 6 of the 9 atoms they use together.

### Dry and Weigh a Precipitate (`drying`)

- In 3D: yes, as the Studio part "Dry and Weigh a Precipitate". Used by Hard-Water Reference Demo.
- 7 steps: 3 `placeInInstrument`, 2 `dragToZone`, 1 `readInstrument` and 1 `recordNotebook`.
- Step kinds 3D has not shown: `placeInInstrument dry` and `placeInInstrument cool`.
- Equipment: 5 kinds. Every kind has a 3D model.
- Atoms: 5, of which 1 a 3D part already uses. Roles: 5, of which 5 a 3D part already uses and 5 have a model for every kind they allow.
- Most like Two-Stage Precipitate Drying: they share 3 of the 9 atoms they use together.

### Heat and Reweigh a Carbonate Mixture (`thermal-decomposition-mass-loss`)

- In 3D: yes, as the Studio part "Heat and Reweigh a Carbonate Mixture". Used by Purifying a Mixture with Green Chemistry.
- 31 steps: 9 `recordNotebook`, 6 `dragToZone`, 4 `readInstrument`, 4 `pourInto`, 2 `snapIntoTarget`, 5 `placeInInstrument` and 1 `submitCalculation`.
- Step kinds 3D has not shown: `recordNotebook observe +sourceInventory`, `placeInInstrument dry`, `dragToZone reset` and `placeInInstrument cool`.
- Equipment: 9 kinds. Every kind has a 3D model.
- Atoms: 13, of which 9 a 3D part already uses. Roles: 9, of which 9 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Weigh a Solid: they share 3 of the 14 atoms they use together.

### Sticky Question: Paper Chromatography (`paper-chromatography`)

- In 3D: yes, as the Studio part "Paper Chromatography". Used by Sticky Question: Paper Chromatography.
- 428 steps: 222 `recordNotebook`, 52 `dragToZone`, 51 `pourInto`, 17 `spotOnto`, 17 `snapIntoTarget`, 17 `submitCalculation` and 52 `readInstrument`.
- Step kinds 3D has not shown: none.
- Equipment: 10 kinds. Every kind has a 3D model.
- Atoms: 17, of which 17 a 3D part already uses. Roles: 7, of which 7 a 3D part already uses and 7 have a model for every kind they allow.

### Calculate Hardness (`hard-water-calculation`)

- In 3D: yes, as the Studio part "Calculate Hardness". Used by Hard-Water Reference Demo.
- 1 step: 1 `submitCalculation`. All are step-card steps.
- Step kinds 3D has not shown: none.
- Equipment: 1 kind. Every kind has a 3D model.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Beer's Law Calibration (`beers-law-calibration`)

- In 3D: not yet. Used by no shipped experiment.
- 18 steps: 3 `dragToZone`, 6 `pourInto`, 3 `readInstrument`, 3 `recordNotebook`, 2 `snapIntoTarget` and 1 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 7 kinds. No 3D model for data collection interface (on the bench but named by no step: data collection interface).
- Atoms: 12, of which 10 a 3D part already uses. Roles: 7, of which 7 a 3D part already uses and 7 have a model for every kind they allow.
- Most like Blue #1 Percent-Transmittance Measurement: they share 12 of the 14 atoms they use together.

### Brass Spectrophotometry (`brass-spectrophotometry`)

- In 3D: yes, as the Studio part "Mix a Dilution from Measured Volumes (mol/L)". Used by How Can Color Determine the Copper Content of Brass?.
- 314 steps: 78 `readInstrument`, 48 `recordNotebook`, 51 `pourInto`, 21 `rinseTarget`, 4 `submitCalculation`, 55 `snapIntoTarget` and 57 `dragToZone`.
- Step kinds 3D has not shown: `recordNotebook observe +sourceInventory`, `recordNotebook observe +materialTransition`, `pourInto transfer +volume +deliveryDevice`, `readInstrument observe photometerOperation=darkZero` and `recordNotebook observe +choiceObservation`.
- Equipment: 16 kinds. No 3D model for paired copper color-depth comparison. Models that cannot yet do what a step needs: watch glass (pour or draw up and deliver drops), cuvette (pour) and cuvette (pour or draw up and deliver drops).
- Atoms: 36, of which 14 a 3D part already uses. Roles: 21, of which 18 a 3D part already uses and 20 have a model for every kind they allow.
- Most like Blue #1 Percent-Transmittance Measurement: they share 11 of the 39 atoms they use together.

### Hard Water Gravimetry (`hard-water-gravimetry`)

- In 3D: not yet. Used by no shipped experiment.
- 25 steps: 5 `pourInto`, 5 `recordNotebook`, 3 `readInstrument`, 2 `dragToZone`, 3 `snapIntoTarget`, 2 `rinseTarget`, 3 `placeInInstrument` and 2 `submitCalculation`.
- Step kinds 3D has not shown: `placeInInstrument dry` and `placeInInstrument cool`.
- Equipment: 15 kinds. No 3D model for permanent marker (on the bench but named by no step: permanent marker).
- Atoms: 17, of which 13 a 3D part already uses. Roles: 18, of which 18 a 3D part already uses and 18 have a model for every kind they allow.
- Most like Two-Sample Hard-Water Inquiry: they share 17 of the 20 atoms they use together.

### Acid-Base Titration to an Indicator Endpoint (`titration-endpoint`)

- In 3D: yes, as the Studio part "Titrate an Acid to an Indicator Endpoint". Used by Acid-Base Titration.
- 38 steps: 16 `recordNotebook`, 3 `dragToZone`, 4 `snapIntoTarget`, 11 `pourInto`, 3 `rinseTarget` and 1 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 11 kinds. No 3D model for unknown acid.
- Atoms: 27, of which 27 a 3D part already uses. Roles: 15, of which 15 a 3D part already uses and 14 have a model for every kind they allow.
- Most like Indicator-free formal pH-volume titration trial: they share 25 of the 28 atoms they use together.

### Bonding Solids Tests (`bonding-solids-tests`)

- In 3D: yes, as the Studio part "Test a Solid in Water: Solubility, Conductivity and pH". Used by What's in That Bottle? Bonding in Unknown Solids.
- 40 steps: 18 `recordNotebook`, 17 `pourInto`, 4 `readInstrument` and 1 `dragToZone`.
- Step kinds 3D has not shown: `recordNotebook observe +choiceObservation` and `pourInto transfer +mass`.
- Equipment: 11 kinds. Every kind has a 3D model.
- Atoms: 8, of which 7 a 3D part already uses. Roles: 9, of which 9 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Quick Ache Component Property Evidence: they share 2 of the 9 atoms they use together.

### Redox Titration (`redox-titration`)

- In 3D: yes, as the Studio part "Prepare a Burette". Used by Determining Hydrogen Peroxide Concentration by Redox Titration.
- 254 steps: 116 `recordNotebook`, 12 `dragToZone`, 13 `snapIntoTarget`, 86 `pourInto`, 16 `rinseTarget` and 11 `submitCalculation`.
- Step kinds 3D has not shown: `recordNotebook observe titrationOperation=review-standardization`.
- Equipment: 12 kinds. Every kind has a 3D model.
- Atoms: 24, of which 23 a 3D part already uses. Roles: 12, of which 12 a 3D part already uses and 12 have a model for every kind they allow.
- Most like Acid-Base Titration to an Indicator Endpoint: they share 23 of the 28 atoms they use together.

### Tablet Separation (`tablet-separation`)

- In 3D: not yet. Used by no shipped experiment.
- 18 steps: 3 `readInstrument`, 4 `recordNotebook`, 2 `dragToZone`, 3 `snapIntoTarget`, 2 `rinseTarget`, 1 `pourInto`, 2 `placeInInstrument` and 1 `submitCalculation`.
- Step kinds 3D has not shown: `placeInInstrument dry` and `placeInInstrument cool`.
- Equipment: 11 kinds. Every kind has a 3D model.
- Atoms: 13, of which 10 a 3D part already uses. Roles: 11, of which 11 a 3D part already uses and 11 have a model for every kind they allow.
- Most like Hard Water Gravimetry: they share 12 of the 18 atoms they use together.

### Crystal Violet Kinetics (`crystal-violet-kinetics`)

- In 3D: yes, as the Studio part "Start a Timed Reaction". Used by Rate Law of Crystal Violet Fading Using Beer's Law.
- 11 steps: 6 `pourInto`, 3 `recordNotebook`, 1 `snapIntoTarget` and 1 `readInstrument`.
- Step kinds 3D has not shown: none.
- Equipment: 8 kinds. No 3D model for stopwatch (on the bench but named by no step: stopwatch).
- Atoms: 8, of which 8 a 3D part already uses. Roles: 10, of which 9 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Beer's Law Calibration: they share 6 of the 14 atoms they use together.

### Designing an Effective Hand Warmer (`hand-warmer-calorimetry`)

- In 3D: yes, as the Studio part "Find a Calorimeter's Heat Capacity". Used by Designing an Effective Hand Warmer.
- 310 steps: 201 `recordNotebook`, 14 `snapIntoTarget`, 7 `dragToZone`, 41 `pourInto`, 9 `readInstrument`, 35 `submitCalculation` and 3 `placeInInstrument`.
- Step kinds 3D has not shown: `pourInto dilute`.
- Equipment: 18 kinds. No 3D model for hand-warmer calorimeter assembly, 8 ounce polystyrene cup, wooden calorimeter cover, magnetic stir bar, distilled water bottle (2 L) and stopwatch.
- Atoms: 20, of which 11 a 3D part already uses. Roles: 17, of which 15 a 3D part already uses and 10 have a model for every kind they allow.
- Most like Hard-Water Practice Preparation: they share 3 of the 24 atoms they use together.

### Titration Curve Analysis (`titration-curve-analysis`)

- In 3D: not yet. Used by no shipped experiment.
- 12 steps: 3 `recordNotebook`, 3 `pourInto`, 1 `dragToZone`, 2 `readInstrument`, 1 `snapIntoTarget`, 1 `dispenseDrops` and 1 `submitCalculation`.
- Step kinds 3D has not shown: `readInstrument measureVolume` and `dispenseDrops transfer`.
- Equipment: 9 kinds. No 3D model for unknown acid and data collection interface (on the bench but named by no step: data collection interface). Models that cannot yet do what a step needs: 250 mL beaker (show a reading or show a scale to read) and 50 mL burette (draw up and deliver drops).
- Atoms: 8, of which 5 a 3D part already uses. Roles: 10, of which 10 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Micromolar Crystal Violet Dilution Series: they share 2 of the 9 atoms they use together.

### Blue #1 Standard Dilutions (`blue1-standard-dilutions`)

- In 3D: not yet. Used by Spectroscopy of Blue #1 Dye in a Sports Drink.
- 48 steps: 12 `recordNotebook`, 28 `pourInto` and 8 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 7 kinds. No 3D model for permanent marker (on the bench but named by no step: permanent marker).
- Atoms: 4, of which 3 a 3D part already uses. Roles: 4, of which 4 a 3D part already uses and 4 have a model for every kind they allow.
- Most like Micromolar Crystal Violet Dilution Series: they share 3 of the 4 atoms they use together.

### Blue #1 Percent-Transmittance Measurement (`blue1-percent-transmittance`)

- In 3D: yes, as the Studio part "Read a Sample's Percent Transmittance". Used by Spectroscopy of Blue #1 Dye in a Sports Drink.
- 86 steps: 28 `recordNotebook`, 12 `dragToZone`, 11 `snapIntoTarget`, 11 `readInstrument`, 16 `pourInto` and 8 `submitCalculation`.
- Step kinds 3D has not shown: `readInstrument observe photometerOperation=read +runtimeRepeat`, `pourInto dilute +volume +dilutionFactorOutputId`, `recordNotebook observe +sourceInventory` and `submitCalculation calculate +analysis`.
- Equipment: 6 kinds. No 3D model for distilled water bottle (1 L).
- Atoms: 14, of which 11 a 3D part already uses. Roles: 7, of which 7 a 3D part already uses and 6 have a model for every kind they allow.
- Most like Beer's Law Calibration: they share 12 of the 14 atoms they use together.

### Class-Pooled Blue #1 Calibration (`blue1-class-calibration`)

- In 3D: not yet. Used by Spectroscopy of Blue #1 Dye in a Sports Drink.
- 31 steps: 14 `recordNotebook` and 17 `submitCalculation`. All are step-card steps.
- Step kinds 3D has not shown: `submitCalculation calculate +analysis` and `recordNotebook observe +choiceObservation`.
- Equipment: 0 kinds.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Hard-Water Practice Preparation (`hard-water-practice-preparation`)

- In 3D: yes, as the Studio part "Dissolve a Solid". Used by What Makes Hard Water Hard?.
- 26 steps: 11 `recordNotebook`, 13 `pourInto` and 2 `readInstrument`.
- Step kinds 3D has not shown: `pourInto dissolve`.
- Equipment: 8 kinds. No 3D model for stopwatch (on the bench but named by no step: stopwatch).
- Atoms: 7, of which 4 a 3D part already uses. Roles: 11, of which 11 a 3D part already uses and 11 have a model for every kind they allow.
- Most like Micromolar Crystal Violet Dilution Series: they share 2 of the 8 atoms they use together.

### Gravimetric Vacuum Filtration (`gravimetric-vacuum-filtration`)

- In 3D: yes, as the Studio part "Filter by Suction". Used by What Makes Hard Water Hard?.
- 21 steps: 1 `readInstrument`, 5 `recordNotebook`, 3 `dragToZone`, 4 `snapIntoTarget`, 6 `rinseTarget` and 2 `pourInto`.
- Step kinds 3D has not shown: `recordNotebook observe +choiceObservation`.
- Equipment: 9 kinds. Every kind has a 3D model.
- Atoms: 9, of which 9 a 3D part already uses. Roles: 8, of which 8 a 3D part already uses and 8 have a model for every kind they allow.
- Most like Filter a Precipitate: they share 6 of the 9 atoms they use together.

### Two-Stage Precipitate Drying (`two-stage-precipitate-drying`)

- In 3D: yes, as the Studio part "Dry to Constant Mass". Used by What Makes Hard Water Hard?.
- 69 steps: 27 `recordNotebook`, 12 `readInstrument`, 1 `snapIntoTarget`, 19 `placeInInstrument` and 10 `submitCalculation`.
- Step kinds 3D has not shown: `placeInInstrument dry`, `placeInInstrument cool`, `recordNotebook rinse +fractionHandling`, `recordNotebook observe +choiceObservation` and `submitCalculation calculate +analysis`.
- Equipment: 11 kinds. No 3D model for permanent marker and rubbing alcohol bottle (on the bench but named by no step: permanent marker and rubbing alcohol bottle).
- Atoms: 7, of which 3 a 3D part already uses. Roles: 8, of which 8 a 3D part already uses and 8 have a model for every kind they allow.
- Most like Two-Sample Hard-Water Inquiry: they share 7 of the 20 atoms they use together.

### Inquiry Plan Approval (`inquiry-plan-approval`)

- In 3D: not yet. Used by What Makes Hard Water Hard?.
- 8 steps: 8 `recordNotebook`. All are step-card steps.
- Step kinds 3D has not shown: none.
- Equipment: 3 kinds. Every kind has a 3D model.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Two-Sample Hard-Water Inquiry (`hard-water-two-sample-inquiry`)

- In 3D: not yet. Used by What Makes Hard Water Hard?.
- 184 steps: 60 `recordNotebook`, 26 `readInstrument`, 12 `pourInto`, 6 `dragToZone`, 10 `snapIntoTarget`, 12 `rinseTarget`, 38 `placeInInstrument` and 20 `submitCalculation`.
- Step kinds 3D has not shown: `placeInInstrument dry`, `placeInInstrument cool`, `recordNotebook rinse +fractionHandling`, `recordNotebook observe +choiceObservation` and `submitCalculation calculate +analysis`.
- Equipment: 20 kinds. No 3D model for permanent marker (on the bench but named by no step: permanent marker).
- Atoms: 20, of which 14 a 3D part already uses. Roles: 21, of which 21 a 3D part already uses and 21 have a model for every kind they allow.
- Most like Hard Water Gravimetry: they share 17 of the 20 atoms they use together.

### Beverage pH-Volume Titration (`beverage-ph-volume-titration`)

- In 3D: yes, as the Studio part "Titrate an Acid and Record its pH Curve". Used by How Much Acid Is in Fruit Juice and Soft Drinks?.
- 234 steps: 132 `recordNotebook`, 58 `pourInto`, 16 `rinseTarget`, 12 `dragToZone` and 16 `snapIntoTarget`.
- Step kinds 3D has not shown: none.
- Equipment: 18 kinds. Every kind has a 3D model.
- Atoms: 40, of which 40 a 3D part already uses. Roles: 16, of which 16 a 3D part already uses and 16 have a model for every kind they allow.
- Most like Acid-Base Titration to an Indicator Endpoint: they share 27 of the 40 atoms they use together.

### Micromolar Crystal Violet Dilution Series (`crystal-violet-micromolar-dilution-series`)

- In 3D: yes, as the Studio part "Mix a Dilution from Measured Volumes". Used by Rate Law of Crystal Violet Fading Using Beer's Law.
- 21 steps: 1 `recordNotebook`, 4 `submitCalculation` and 16 `pourInto`.
- Step kinds 3D has not shown: `pourInto dilute`.
- Equipment: 4 kinds. Every kind has a 3D model.
- Atoms: 3, of which 2 a 3D part already uses. Roles: 4, of which 4 a 3D part already uses and 4 have a model for every kind they allow.
- Most like Blue #1 Standard Dilutions: they share 3 of the 4 atoms they use together.

### Crystal Violet Spectrophotometer Calibration (`crystal-violet-spectrophotometer-calibration`)

- In 3D: yes, as the Studio part "Blank the Spectrophotometer". Used by Rate Law of Crystal Violet Fading Using Beer's Law.
- 40 steps: 15 `recordNotebook`, 7 `dragToZone`, 6 `snapIntoTarget`, 6 `readInstrument`, 5 `pourInto` and 1 `submitCalculation`.
- Step kinds 3D has not shown: none.
- Equipment: 4 kinds. Every kind has a 3D model.
- Atoms: 9, of which 8 a 3D part already uses. Roles: 3, of which 3 a 3D part already uses and 3 have a model for every kind they allow.
- Most like Beer's Law Calibration: they share 9 of the 12 atoms they use together.

### Integrated Rate-Law Comparison (`crystal-violet-integrated-rate-law-comparison`)

- In 3D: not yet. Used by Rate Law of Crystal Violet Fading Using Beer's Law.
- 11 steps: 6 `submitCalculation` and 5 `recordNotebook`. All are step-card steps.
- Step kinds 3D has not shown: none.
- Equipment: 0 kinds.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Crystal Violet Waste Treatment (`crystal-violet-waste-treatment`)

- In 3D: not yet. Used by Rate Law of Crystal Violet Fading Using Beer's Law.
- 6 steps: 1 `dragToZone`, 3 `pourInto` and 2 `recordNotebook`.
- Step kinds 3D has not shown: none.
- Equipment: 6 kinds. Every kind has a 3D model.
- Atoms: 3, of which 1 a 3D part already uses. Roles: 4, of which 4 a 3D part already uses and 4 have a model for every kind they allow.
- Most like Crystal Violet Spectrophotometer Calibration: they share 1 of the 11 atoms they use together.

### Quick Ache Component Property Evidence (`quick-ache-property-evidence`)

- In 3D: yes, as the Studio part "Test a Solid with a Reagent". Used by Separating the Components of Quick Ache Relief.
- 15 steps: 9 `recordNotebook` and 6 `pourInto`.
- Step kinds 3D has not shown: none.
- Equipment: 6 kinds. Every kind has a 3D model.
- Atoms: 3, of which 3 a 3D part already uses. Roles: 3, of which 3 a 3D part already uses and 3 have a model for every kind they allow.
- Most like Bonding Solids Tests: they share 2 of the 9 atoms they use together.

### Quick Ache Separation Design and Approval (`quick-ache-design-approval`)

- In 3D: not yet. Used by Separating the Components of Quick Ache Relief.
- 3 steps: 3 `recordNotebook`. All are step-card steps.
- Step kinds 3D has not shown: none.
- Equipment: 0 kinds.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Quick Ache Extraction, Recovery, and Gravimetry (`quick-ache-extraction-recovery`)

- In 3D: yes, as the Studio part "Separate Two Layers in a Separatory Funnel". Used by Separating the Components of Quick Ache Relief.
- 123 steps: 15 `readInstrument`, 65 `recordNotebook`, 30 `pourInto`, 3 `dragToZone`, 6 `snapIntoTarget` and 4 `rinseTarget`.
- Step kinds 3D has not shown: `pourInto transfer +mass`, `pourInto transfer +extractionDrain +volume` and `recordNotebook cool +fractionHandling`.
- Equipment: 20 kinds. Every kind has a 3D model. Models that cannot yet do what a step needs: watch glass (pour or draw up and deliver drops).
- Atoms: 33, of which 27 a 3D part already uses. Roles: 26, of which 26 a 3D part already uses and 26 have a model for every kind they allow.
- Most like Two-Sample Hard-Water Inquiry: they share 15 of the 38 atoms they use together.

### Quick Ache Composition Analysis (`quick-ache-analysis-report`)

- In 3D: not yet. Used by Separating the Components of Quick Ache Relief.
- 9 steps: 5 `recordNotebook` and 4 `submitCalculation`. All are step-card steps.
- Step kinds 3D has not shown: none.
- Equipment: 0 kinds.
- Atoms: 0, of which 0 a 3D part already uses. Roles: 0, of which 0 a 3D part already uses and 0 have a model for every kind they allow.

### Gas-Syringe Kinetics with Marble Chips (`marble-gas-syringe-kinetics`)

- In 3D: yes, as the Studio part "Collect a Gas in a Syringe". Used by How Long Will That Marble Statue Last?.
- 13 steps: 2 `snapIntoTarget`, 2 `readInstrument`, 4 `recordNotebook`, 3 `pourInto`, 1 `recordTimeSeries` and 1 `submitCalculation`.
- Step kinds 3D has not shown: `pourInto transfer +mass` and `recordTimeSeries record +mass`.
- Equipment: 9 kinds. No 3D model for marble chips and stopwatch (on the bench but named by no step: stopwatch).
- Atoms: 8, of which 3 a 3D part already uses. Roles: 11, of which 9 a 3D part already uses and 9 have a model for every kind they allow.
- Most like Micromolar Crystal Violet Dilution Series: they share 2 of the 9 atoms they use together.

### Equilibrium Rainbow Inquiry (`equilibrium-rainbow-inquiry`)

- In 3D: yes, as the Studio part "Make an Equilibrium Mixture". Used by Equilibrium Rainbow Display.
- 162 steps: 37 `dragToZone`, 67 `recordNotebook`, 48 `pourInto`, 2 `readInstrument`, 1 `placeInInstrument` and 7 `snapIntoTarget`.
- Step kinds 3D has not shown: none.
- Equipment: 14 kinds. Every kind has a 3D model.
- Atoms: 15, of which 10 a 3D part already uses. Roles: 16, of which 15 a 3D part already uses and 16 have a model for every kind they allow.
- Most like Hard-Water Practice Preparation: they share 3 of the 19 atoms they use together.

### Indicator-free formal pH-volume titration trial (`ph-volume-formal-titration-trial`)

- In 3D: yes, as the Studio part "Record an Indicator-Free pH Curve". Used by Exploring Acid-Base Titration Curves.
- 36 steps: 3 `dragToZone`, 4 `snapIntoTarget`, 10 `pourInto`, 3 `rinseTarget` and 16 `recordNotebook`.
- Step kinds 3D has not shown: none.
- Equipment: 10 kinds. Every kind has a 3D model.
- Atoms: 26, of which 26 a 3D part already uses. Roles: 14, of which 14 a 3D part already uses and 14 have a model for every kind they allow.
- Most like Acid-Base Titration to an Indicator Endpoint: they share 25 of the 28 atoms they use together.
