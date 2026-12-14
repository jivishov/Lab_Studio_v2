# S24 New experiments from parts that exist

- **Needs:** S17 and S19. Each build package also needs Emil's approval of its batch of designs (`GROWTH_PLAN.md`, section 11, question 4, answered yes on 2026-12-14), and is easier after S21-prep-recipe.
- **Seat:** one cloud session per package, each on its own branch, each with one pull request into `claude/lab-studio-3d` (`WORKING_RULES.md`, section 0).
- **Runs beside:** the S21, S22 and S23 packages, and other S24 packages that own different experiments. Two packages that add to the chemistry tables at once each add their own lines; on a merge conflict keep both sides.
- **Stops for Emil:** once per design batch, for his approval. In a build package: if a number students will see has no source, if a shipped file would change, if a new glassware size is needed (B4), or if the experiment turns out to need shared code (then it moves to S25).

Written 2026-12-14 by S21-prep-board, from `GROWTH_PLAN.md` section 8. Where this brief and the growth plan disagree, the growth plan wins; fix this brief with a dated note.

This stage repeats. Each package has its own status file, `status/S24-<package>.md`, made with `node tools/new-status.mjs S24-<package> "<title>"` from the plan folder. `status/S24.md` tracks only the stage as a whole and the list of approved batches.

## Why

This is where most of the growth comes from: about 25 new experiments, each a new document built from library parts and equipment that already has 3D models. Some need a new material, a reaction rule in `src/studio3d/chemistry/` or a new preset. None needs runtime code; one that turns out to does moves to S25.

## Read first

- `GROWTH_PLAN.md`, sections 2, 3 and 8.
- `DECISIONS_FOR_EMIL.md`, C3: the sulfate experiment's design, the model for every design note. (`GROWTH_PLAN.md` section 8 calls it C4; C4 is the waste beaker.)
- `reference/RECIPES.md`: "Add an experiment" and "Add a material or reaction rule".
- `public/techniques-3d/catalogue.json`: the parts, by id, and their presets.
- `stages/S17-chemistry-rules.md` and `../evidence/C3D_S17_CHEMISTRY_RULES_EVIDENCE.md`: how a substance and a reaction rule are sourced and checked.

## Two kinds of package

**Design packages** (`S24-designs-1`, `S24-designs-2`, and so on, about six experiments each). For each experiment, write `designs/<id>.md` in the plan folder with:

- what students find out;
- the bench, and the parts in order with the item that does each job;
- every number students will see, with its source;
- the expected answer and its tolerance;
- the safety text;
- what is left out compared with the wet lab.

Then compose a draft document with `tools/compose-check.mjs` and list any problem it shows. A candidate whose design shows a gap that needs shared code moves to S25, with the reason. The package ends with one pull request carrying the batch, which Emil approves "as written" or with named changes. Record his answer as a `DECISIONS.md` row and in `status/S24.md`.

**Build packages** (one per family, for example `S24-acids-bases`, once its designs are approved). Each approved experiment is built by the S21 recipe (`stages/S21-ship-saved-experiments.md`, part two), starting at step 1 with the draft document in place of the saved one. New materials and reaction rules come first, each in its own commit, each with its named source; Emil gave a standing yes to these when their numbers come from a named source and the pull request lists each one (question 3).

## The candidates

Picked because their parts and equipment already exist; the design step confirms each.

| # | Experiment | Topic | Parts it would use | New data it would need |
|---|---|---|---|---|
| 1 | Density of a solid and a liquid | Measurement | weighing, measuring-volume, calculation | none expected |
| 2 | Percent water in a hydrate (copper(II) sulfate pentahydrate) | Stoichiometry | weighing, thermal-decomposition, constant-mass-drying, calculation | the hydrate as a material; a dehydration rule |
| 3 | Empirical formula of magnesium oxide | Stoichiometry | weighing, thermal-decomposition, calculation | magnesium and its oxide; a rule for heating that gains mass |
| 4 | Limiting reactant: calcium chloride and sodium carbonate | Stoichiometry | making-solution, precipitation, filtration, drying, calculation | amounts only |
| 5 | Standardize sodium hydroxide with KHP | Acids and bases | weighing, dissolving, burette-preparation, indicator-titration, standardization-mean | KHP as a material |
| 6 | Acetic acid in vinegar | Acids and bases | measured-portion, burette-preparation, indicator-titration, sample-mean | vinegar as a material |
| 7 | Ka of acetic acid from the half-equivalence point | Acids and bases | formal-ph-curve, ph-curve-titration | acetic acid's pH curve values |
| 8 | Antacid strength by back titration | Acids and bases | weighing, dissolving-in-acid, indicator-titration | the antacid as a material |
| 9 | Ksp of calcium hydroxide | Equilibrium | filtration, burette-preparation, indicator-titration, calculation | saturated limewater |
| 10 | Iron in an iron tablet by permanganate | Redox | permanganate-standardization, burette-preparation, peroxide-sample in a new preset, sample-mean | iron(II) sample; reaction rule |
| 11 | Enthalpy of neutralization | Thermochemistry | measuring-volume, calorimeter-calibration, temperature-change | the rise for each mixture, from a source |
| 12 | Hess's law with sodium hydroxide | Thermochemistry | weighing, temperature-change (three trials), calculation | three enthalpies, from a source |
| 13 | Specific heat of a metal | Thermochemistry | weighing, calorimeter-calibration, temperature-change; the design checks whether heat-trial can heat a metal | the metal; moving a hot solid may need an atom |
| 14 | Molar volume of hydrogen | Gases | weighing, gas-collection, calculation | magnesium with hydrochloric acid; a gas rule |
| 15 | Which equation describes heating sodium hydrogen carbonate? | Stoichiometry | weighing, thermal-decomposition, calculation | the decomposition rule, if the tables lack it |
| 16 | Rate and temperature with marble chips | Kinetics | gas-collection; the design checks whether heat-trial can warm the acid | rates at each temperature, from a source |
| 17 | Iron thiocyanate equilibrium constant by colorimetry | Equilibrium | equilibrium-mixture, photometer-blank, photometer-reading, calculation | absorbances from a source |
| 18 | Le Chatelier's principle with cobalt chloride | Equilibrium | equilibrium-mixture, equilibrium-addition, heat-trial | none expected |
| 19 | An unknown dye's concentration by Beer's law | Solutions | measured-dilution, photometer-blank, photometer-reading, calculation | the dye's absorptivity, from a source |
| 20 | Make a standard copper(II) sulfate solution and check it by colour | Solutions | weighing, making-solution, measured-dilution, photometer-reading | copper(II) sulfate's absorptivity |
| 21 | Separate sand, salt and iron filings | Separation | weighing, dissolving, filtration, solvent-recovery | the mixture as a material |
| 22 | Food-dye chromatography and Rf values | Separation | paper-chromatography | dye Rf values, from a source |
| 23 | Strong, weak and non-electrolytes | Solutions | water-test | conductivity readings, from a source |
| 24 | Buffers: make one and test its capacity | Acids and bases | making-solution, measured-portion, ph-curve-titration | buffer pH values, from a source |
| 25 | Iodine clock: concentration and rate | Kinetics | timed-reaction, timed-reading | the clock times, from a source |

The first design batch is numbers 1, 4, 5, 6, 11 and 14 (`S24-designs-1`). Later batches take the rest in any order Emil prefers.

## Files a package owns

A design package: its notes under `designs/` in the plan folder and its draft documents. A build package: its experiment documents under `scripts/practice3d/experiments/`, the files the build writes for them under `public/labs-3d/`, any new presets in its part sheets, its new lines in `src/studio3d/chemistry/substances.json` and `reactions.json`, its evidence note `../evidence/C3D_S24_<PACKAGE>_EVIDENCE.md`, and its status file. Shared lists and generated files are merged as `GROWTH_PLAN.md` section 3 says.

## Checks, per package

From Emil's list B1, and no others:

- A design package: `tools/compose-check.mjs` on each draft document. Nothing else; it changes no product file.
- A build package: the checks of an S21 package (type-check, `npm run practice3d:check`, `npm run c3d:check`, the fingerprint update with `goldenLabs.test.ts`, the `git diff --stat` of `public/labs-3d` and `public/techniques-3d`, one browser look per experiment), plus the chemistry tests the package touches when it adds a substance or a rule, and `npm run capabilities:check` if the catalogue changes.

## Done means

- A design package: one note per experiment, a composed draft for each, the problems listed, and Emil's answer recorded.
- A build package: each approved experiment ships by the S21 recipe, every new number has its source in the evidence note, and no shipped file changed.

## Do not

- Do not invent chemistry. Every number students see comes from existing content, a named textbook value, or Emil.
- Do not build an experiment whose design Emil has not approved.
- Do not add an atom, a role or runtime code here. That makes it an S25 package.

## Known unknowns

- Whether heat-trial can heat a metal or warm an acid (candidates 13 and 16). The design step checks.
- Whether the reaction-rule table of S17 can describe a mass gain on heating (candidate 3) or a gas rule (candidate 14) without new code.
