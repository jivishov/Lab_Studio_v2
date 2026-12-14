# Growth plan: from 4 shipped 3D experiments to a full chemistry lab year

Written 2026-12-14 by the first cloud session, at Emil's request: "I want agents to run on the app and build more of
it. That's why I am running you on cloud. Plan you next work by adding more experiments/techiniques/atomic steps and
make the app grow to the significant product."

Section 11 lists the questions Emil was asked, each with a recommendation. **Answered 2026-12-14:** "Implement the
plan with your best judgement." That is taken as yes to the recommended answer of every question in section 11, and
recorded in `../DECISIONS.md`. Wave 1 was started the same day by the first cloud session (branch
`claude/charming-goldberg-z0j7tc`).

The plan has six waves. Wave 0 makes it safe for several agents to work at once. Wave 1 ships the 18 experiments that
are already built. Wave 2 builds the product around a larger library. Wave 3 closes the last gaps with the 2D labs.
Wave 4, the biggest, adds new experiments made only from parts that already exist. Wave 5 adds new abilities, which
need shared code and Emil's yes for each.

## 1. Where things stand

Students can open 4 experiments in 3D today: Precipitate and Filter Calcium Carbonate, the hard-water demo, Paper
Chromatography and Determine Sulfate in Water. Another 18 were built during S19 and saved as evidence, but not
shipped (`DECISIONS.md`, 2026-11-27, "The S19 experiments stay evidence"). On 2026-12-14 all 18 still composed
against today's parts library with no problem at all, which is the same static check the build makes (run with
`tools/compose-check.mjs`). None of them was played that day.

The parts library has 50 parts in 13 families. The runtime knows 250 physical actions (atoms); 3D parts use 181 of
them. There are 75 3D models: 71 pieces of equipment and 4 pieces of scenery. 14 catalogue items have no model.

Of the 17 2D experiments, 3 ship in 3D. 11 more are among the 18 saved experiments, each with some steps left out.
2 are saved only in part, in four documents: Blue #1 in a sports drink (one) and the crystal violet rate law (three).
1 has no 3D version at all: Purifying a Mixture with Green Chemistry, which has its own player route. The other 3
saved experiments are new short exercises.

| | Today | After wave 1 | After wave 4 (target) |
|---|---|---|---|
| Experiments students can open | 4 | 22 | about 45 |
| Parts in the library | 50 | 50 | about 60 |
| 2D experiments students can open in 3D | 3 | 14 | 16 or 17 |
| Catalogue items without a 3D model | 14 | 14 | 0 to 6 |

## 2. What "a significant product" means here

A teacher of high-school or first-year college chemistry can run most of a year's labs in it. In numbers: about 45
experiments that students can open, across measurement, stoichiometry, solutions, acids and bases, redox,
thermochemistry, kinetics, equilibrium, gases, separation and analysis. A teacher can find an experiment by topic and
length. A teacher can build most standard labs from the parts library without anyone writing code.

Every experiment that ships keeps the bar the first four met. It plays to the end under the automatic player. Its
numbers come from existing content, a named textbook value or Emil ("Do not invent chemistry", `WORKING_RULES.md`).
It fits Emil's screen of 1536 by 864. Its fingerprint is recorded in `golden/labs.json`. It changes no other shipped
file.

## 3. How agents work in parallel

**One package, one session, one pull request.** Each package below has a short name (for example `S21-titration`).
Emil names the package in the start prompt (`START_HERE.md`, "The prompt Emil pastes to start a cloud session"):
`Item: growth package S21-titration`. The session works on its own branch and opens one pull request into
`claude/lab-studio-3d`. It never opens one into `main`.

**Packages own files.** Each package lists the files it writes. Two sessions run at the same time only if their
packages own different files. The packages in one wave are drawn so that they meet only in the shared lists and
generated files below.

**Shared lists take one more line each.** Several packages add lines to the same lists:

- `EXPERIMENTS` and `PRACTICE` in `scripts/practice3d/build.mjs`;
- `DECISIONS.md`;
- the chemistry tables `src/studio3d/chemistry/substances.json` and `reactions.json`;
- the atom family files in `src/domain/registry-src/atoms/`.

When a merge conflicts in one of them, keep both sides' lines.

**Generated files are never merged by hand.** These files are made by scripts:

- `public/techniques-3d/catalogue.json` and the other files under `public/techniques-3d/`;
- everything under `public/labs-3d/`;
- `src/studio3d/__tests__/golden/labs.json`;
- `src/domain/atomRegistry.json` and `equipmentRoleRegistry.json`;
- `src/studio3d/equipment3d/registry.json`;
- `public/capabilities/v2/manifest.json`.

When one of them conflicts, merge `claude/lab-studio-3d` into your branch and take either side of the conflict. Then
run the scripts again (`npm run practice3d:build`, `npm run registries:build`, `npm run capabilities:generate`, and
the fingerprint update in the recipe) and commit what they write.

**Records do not collide.** A package records its progress in its own status file,
`status/S2x-<package>.md`, made with `node tools/new-status.mjs S2x-<package> "<title>"`. It does not edit a shared
progress table. This file is changed only by a session that changes the plan, and that session says so in its pull
request. `NEXT_SESSION.md` gets one line when a wave starts and one when it ends.

**Checks.** Each package names its checks, all from Emil's list B1 in `DECISIONS_FOR_EMIL.md` (question 2 in
section 9 asks whether B1 holds in the cloud):

- the type-check;
- `npm run practice3d:check`;
- the automatic player (`npm run c3d:check`), for a package that adds or changes an experiment or a part;
- the 3D test files the package touches, and no others;
- `npm run registries:check` and `npm run capabilities:check`, when atoms or the catalogue change;
- the model validator, when models change;
- one browser look per package that changes what students see.

What proves that no shipped file changed is now `git diff --stat <base> -- public/labs-3d public/techniques-3d`. It
may show only the package's new files, plus the new lines in `index.json`, `catalogue.json` and `golden/labs.json`.

**Where a package stops for Emil:**

- a shipped file would change;
- shared code outside the lists above would change (`src/runtime`, `src/domain`, `src/player`, `src/equipment`);
- a new glassware size is needed (B4);
- a number students will see has no source;
- a new material or reaction rule is needed, unless question 3 gives a standing yes.

A package that stops still pushes what it has. It writes the question in its status file and its pull request.

## 4. Wave 0: make parallel work safe (stage S21-prep)

These run first, and can run side by side.

- **S21-prep-board.** Write a brief for each of the stages S21 to S25 in `stages/`, from sections 5 to 8 of this file,
  and add them to `PLAN.md`'s order and needs list, so that `tools/board.mjs` lists them. Owns `stages/S2[1-5]-*.md`
  and `PLAN.md`. Checks: run `board.mjs`, which must report no problems with the plan folder.
- **S21-prep-recipe.** Write one page, `reference/RECIPES.md`, that says how to add an experiment, a part, an atom, a
  material or reaction rule, and a model. Take each from what S12, S19 and S16 actually did, and point to their
  evidence notes. Owns that file. No checks beyond reading it against the code.
- **S21-prep-blender.** Try the model pipeline in the cloud. Blender's Python module `bpy` 5.2 is served by PyPI,
  which the cloud allows, so `pip install bpy==5.2.*` may stand in for the Blender program. `gltfpack` comes from npm.
  The test: rebuild one existing model with no change, and compare the result with the committed GLB. The validator
  must exit 0 for its pack. If this works, model packages can run in the cloud. If not, they stay on the laptop and
  the session says why. Owns nothing in the product. Its evidence note says what worked.
- **S21-prep-look.** Try one browser look in the cloud: Chrome through Playwright, at 1536 by 864, on one shipped
  experiment and on the Studio. Judge text and layout only, never speed (software drawing). Owns nothing in the
  product. Its evidence note records the exact commands, so content packages can repeat them. Needs Emil's word for
  the look (question 2).

## 5. Wave 1: ship the 18 experiments already built (stage S21)

This needs Emil's yes (question 1), because it reverses the 2026-11-27 decision. That decision was taken on a
session's recommendation, not in Emil's words.

**The recipe, for each experiment.**

1. Copy `../evidence/S19_<name>.experiment.json` to `scripts/practice3d/experiments/<id>.json`. The file name must
   equal the document's `id`; the build refuses any other.
2. Add the id to `EXPERIMENTS` in `scripts/practice3d/build.mjs`.
3. Run `npm run practice3d:build`. It writes `public/labs-3d/<id>.json`, `public/labs-3d/documents/<id>.json` and
   the new line in `public/labs-3d/index.json`. It refuses any problem, warnings included.
4. Run `npm run c3d:check`. It judges every shipped experiment with the automatic player. The new one must play to
   the end, and the others must keep their verdicts.
5. Add its fingerprint:
   `UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts`. This must add
   one entry and change no existing one; check with `git diff`.
6. Give it one browser look at 1536 by 864: the experiment list, the bench at the start, and the end of the run. Write
   what you saw in the package's evidence note.
7. Commit the experiment on its own: `[S21-<package>] Ship <title>`.

Each saved experiment leaves some things out on purpose (`COVERAGE.md` and the S19 evidence notes name them). The
package copies that list into its evidence note. Students see the experiment's own description, which does not claim
the parts that were left out.

**The packages.** They share only `EXPERIMENTS`, `index.json` and `golden/labs.json`; section 3 says how to merge
those.

| Package | Experiments |
|---|---|
| S21-titration | Acid-Base Titration (`acid-base-endpoint-titration`), How Much Acid Is in Fruit Juice and Soft Drinks? (`beverage-acidity-titration`), Determine Hydrogen Peroxide by Redox Titration (`hydrogen-peroxide-titration`), Exploring Acid-Base Titration Curves (`acid-base-titration-curves`) |
| S21-colour | Blue #1 Calibration, Crystal Violet Calibration, Four Crystal Violet Standards, Crystal Violet Fading, Copper in Brass by Colorimetry |
| S21-inquiry | What Makes Hard Water Hard?, What's in That Bottle? Bonding in Unknown Solids, Equilibrium Rainbow Display, Separating the Components of Quick Ache Relief |
| S21-other | Heat a Carbonate Mixture in Replicate, Weigh and Dissolve Sodium Carbonate, Make and Dilute a Sodium Carbonate Solution, How Long Will That Marble Statue Last?, Designing an Effective Hand Warmer |

## 6. Wave 2: the product around a larger library (stage S22)

With 22 experiments, a flat list stops working. These packages can start once wave 1 has begun.

- **S22-library.** The page students and teachers open first lists experiments by topic. Each card shows the time it
  takes and its level, and the list can be searched and filtered. This needs three optional fields on the experiment
  document: `topic`, `minutes` and `level`. The four shipped documents would gain them, which changes shipped files
  (question 6). Owns the 3D home page's list (`src/studio3d/labs3d.ts` and the component that draws it), the document
  type in `src/studio3d/experiment/`, and the build's index writer. Checks: type-check, `practice3d:check`, the 3D test
  files it touches, one look.
- **S22-examples.** The Studio's "Open…" dialog (`ExperimentOpenDialog.tsx`) groups the shipped experiments as
  examples by topic, so a teacher can start from the nearest one. Owns that dialog. Same checks.
- **S22-teacher-notes.** Each shipped experiment gets a short teacher page: what students do, what is left out
  compared with a wet lab, the expected results and the safety text. It is generated from the document, so it cannot
  drift. Owns a new generator under `scripts/practice3d/` and its output. Needs question 6's fields.

## 7. Wave 3: close the last gaps with the 2D labs (stage S23)

These come from `COVERAGE.md` and the S19 evidence notes. Each one says what holds it back today.

- **S23-blue1-drink.** Spectroscopy of Blue #1 Dye in a Sports Drink still lacks its two end standards and the sports
  drink itself. These need a reading taken from a bottle, and a dilution part without its concentration step.
  - Parts: about 2 new ones, in `scripts/practice3d/parts/`.
  - Step kinds the 3D player has not shown yet: `submitCalculation calculate +analysis` and
    `recordNotebook observe +choiceObservation`.
  - Models: the data collection interface and the permanent marker, which need S21-prep-blender or the laptop.
- **S23-cv-rate-law.** The crystal violet rate law lacks its Integrated Rate-Law Comparison as a part, and its waste
  treatment, which C21 keeps out of 3D. The package asks Emil whether C21 still stands.
- **S23-tablet.** Tablet Separation is held out because its balance and oven do not fit the side station together, and
  its filter paper cannot be lifted off the funnel (`C3D_S19_VACUUM_EVIDENCE.md`). Hard Water Gravimetry is an older
  single-sample technique.
  - Parts: about 2.
  - The bench layout change is 3D-owned. Lifting the paper may need a new atom (question 3 does not cover atoms; that
    is Emil's yes).
- **S23-curve-analysis.** Titration Curve Analysis, left out by C23, needs the unknown-acid model and two new model
  abilities: the 250 mL beaker showing a reading, and the 50 mL burette drawing up and delivering drops.
- **S23-green-chemistry.** A 3D version of Purifying a Mixture with Green Chemistry, which today plays only in its own
  route with its own model (`src/investigations/purifyMixtureGreenChemistry/`). `C3D_S19_HEATING_EVIDENCE.md` lists
  what it needs. This is the largest package here. It starts with a design note for Emil, because it will probably
  need shared code.
- **S23-models.** The 14 catalogue items without a 3D model, one Blender module each, under the 3D equipment asset
  rules in `AGENTS.md`:
  - brass-color-depth-comparison, brass-fume-hood-digestion, data-collection-interface, hand-warmer-calorimeter;
  - luer-lock-syringe-locked, magnetic-stir-bar, marble-chips, permanent-marker, polystyrene-cup-8oz;
  - rubbing-alcohol-bottle, stopwatch, unknown-acid-bottle, wire-gauze, wooden-calorimeter-cover.

  It can be split by pack into two or three sessions. Needs S21-prep-blender to have worked; otherwise it is laptop
  work.

## 8. Wave 4: new experiments from parts that exist (stage S24)

This is where most of the growth comes from. Each experiment is a new document, built from library parts and
equipment that already has models. Some need a new material, a reaction rule in `src/studio3d/chemistry/` or a new
preset. None needs runtime code; if one turns out to, it moves to wave 5.

**Designs first, approved in batches.** Before any building, a design package writes one short design note per
experiment in `designs/<id>.md`. The sulfate experiment's design (C3 in `DECISIONS_FOR_EMIL.md`) is the model. Each
note gives:

- what students find out;
- the bench, and the parts in order with the item that does each job;
- every number students will see, with its source;
- the expected answer and its tolerance;
- the safety text;
- what is left out compared with the wet lab.

The design package also composes a draft document with `tools/compose-check.mjs` and lists any problem it shows.
Emil approves a batch of about six designs in one answer (question 4). Then each approved experiment is built by the
wave 1 recipe, starting at step 1 with the draft document in place of the saved one.

**Design packages:** `S24-designs-1` (the first six below), `S24-designs-2`, and so on. **Build packages:** one per
family, for example `S24-acids-bases`, once its designs are approved.

The candidates below were picked because their parts and equipment already exist. "Parts" names library parts by
their ids in `public/techniques-3d/catalogue.json`. The design step confirms each one. A candidate whose design shows
a gap moves to wave 5.

| # | Experiment | Topic | Parts it would use | New data it would need |
|---|---|---|---|---|
| 1 | Density of a solid and a liquid | Measurement | weighing, measuring-volume, calculation | none expected |
| 2 | Percent water in a hydrate (copper(II) sulfate pentahydrate) | Stoichiometry | weighing, thermal-decomposition, constant-mass-drying, calculation | the hydrate as a material; a dehydration rule |
| 3 | Empirical formula of magnesium oxide | Stoichiometry | weighing, thermal-decomposition (crucible, clay triangle and Bunsen burner are modelled), calculation | magnesium and its oxide; a rule for heating that gains mass |
| 4 | Limiting reactant: calcium chloride and sodium carbonate | Stoichiometry | making-solution, precipitation, filtration, drying, calculation | amounts only |
| 5 | Standardize sodium hydroxide with KHP | Acids and bases | weighing, dissolving, burette-preparation, indicator-titration, standardization-mean | KHP as a material |
| 6 | Acetic acid in vinegar | Acids and bases | measured-portion, burette-preparation, indicator-titration, sample-mean | vinegar as a material |
| 7 | Ka of acetic acid from the half-equivalence point | Acids and bases | formal-ph-curve, ph-curve-titration | acetic acid's pH curve values |
| 8 | Antacid strength by back titration | Acids and bases | weighing, dissolving-in-acid, indicator-titration | the antacid as a material |
| 9 | Ksp of calcium hydroxide | Equilibrium | filtration, burette-preparation, indicator-titration, calculation | saturated limewater |
| 10 | Iron in an iron tablet by permanganate | Redox | permanganate-standardization, burette-preparation, peroxide-sample in a new preset, sample-mean | iron(II) sample; reaction rule |
| 11 | Enthalpy of neutralization | Thermochemistry | measuring-volume, calorimeter-calibration, temperature-change | the rise for each mixture, from a source |
| 12 | Hess's law with sodium hydroxide | Thermochemistry | weighing, temperature-change (three trials), calculation | three enthalpies, from a source |
| 13 | Specific heat of a metal | Thermochemistry | weighing, calorimeter-calibration, temperature-change; heat-trial warms a test tube in a water bath, so the design checks whether it can heat a metal | the metal; moving a hot solid may need an atom |
| 14 | Molar volume of hydrogen | Gases | weighing, gas-collection, calculation | magnesium with hydrochloric acid; a gas rule |
| 15 | Which equation describes heating sodium hydrogen carbonate? | Stoichiometry | weighing, thermal-decomposition, calculation | the decomposition rule, if the chemistry tables lack it |
| 16 | Rate and temperature with marble chips | Kinetics | gas-collection; the design checks whether heat-trial can warm the acid | rates at each temperature, from a source |
| 17 | Iron thiocyanate equilibrium constant by colorimetry | Equilibrium | equilibrium-mixture, photometer-blank, photometer-reading, calculation | absorbances from a source |
| 18 | Le Chatelier's principle with cobalt chloride | Equilibrium | equilibrium-mixture, equilibrium-addition, heat-trial | none expected (the rainbow display has the system) |
| 19 | An unknown dye's concentration by Beer's law | Solutions | measured-dilution, photometer-blank, photometer-reading, calculation | the dye's absorptivity, from a source |
| 20 | Make a standard copper(II) sulfate solution and check it by colour | Solutions | weighing, making-solution, measured-dilution, photometer-reading | copper(II) sulfate's absorptivity |
| 21 | Separate sand, salt and iron filings | Separation | weighing, dissolving, filtration, solvent-recovery (the magnet is modelled) | the mixture as a material |
| 22 | Food-dye chromatography and Rf values | Separation | paper-chromatography | dye Rf values, from a source |
| 23 | Strong, weak and non-electrolytes | Solutions | water-test (the conductivity tester is modelled) | conductivity readings, from a source |
| 24 | Buffers: make one and test its capacity | Acids and bases | making-solution, measured-portion, ph-curve-titration | buffer pH values, from a source |
| 25 | Iodine clock: concentration and rate | Kinetics | timed-reaction, timed-reading | the clock times, from a source |

The first design batch would be numbers 1, 4, 5, 6, 11 and 14. Each needs little new data, and together they cover
four topics.

## 9. Wave 5: new abilities (stage S25)

These need new atoms in `src/domain/registry-src`, handling in `src/runtime` and new catalogue entries in
`src/equipment/catalog.ts`. All of that is shared code, so each needs Emil's yes. Each also needs new models.

Each package starts with a design note. The note lists every shared-code change as an addition, not a rewrite
(`WORKING_RULES.md`, "2D"), and the display policy for any new instrument, following "Measurement-neutral
instruments" in `AGENTS.md`. Emil answers the note before anything is built.

| Package | Experiments it opens | What is new |
|---|---|---|
| S25-flame | Flame tests for metal ions; identifying an unknown salt | a nichrome loop; an atom for holding a sample in the flame; a flame colour drawn from runtime state |
| S25-cells | Galvanic cells and a reduction-potential series; concentration cells | a voltmeter, electrodes, a salt bridge and a well plate; an atom for connecting leads; a voltage display policy |
| S25-electrolysis | Electrolysis of water; copper plating and Faraday's law | a power supply and electrodes; electrolysis rules |
| S25-colligative | Freezing-point depression and molar mass | an ice bath; a temperature-over-time reading while cooling |
| S25-gas-laws | Boyle's law; the ideal gas law | a pressure sensor and its display policy; a sealed syringe with readings (the library's syringe-pressure part is a gas equilibrium, not a pressure measurement) |
| S25-distillation | Simple distillation of a mixture | a condenser, a heating mantle and a receiver; a collect-fractions atom |
| S25-synthesis | Synthesis of alum or aspirin, with recrystallisation and a melting point (the melting-point apparatus is modelled) | crystallisation and melting-point rules |

## 10. Order, and how many sessions at once

The waves overlap. Each round starts once Emil has merged the pull requests it needs.

| Round | Packages |
|---|---|
| 1, after Emil's answers | S21-prep-board with S21-prep-recipe (one session), S21-prep-blender, S21-prep-look, S24-designs-1 |
| 2 | the four S21 packages, S22-library |
| 3 | S24 build packages for the approved designs; S23-blue1-drink, S23-cv-rate-law and S23-curve-analysis; S24-designs-2 |
| 4 | S22-examples, S22-teacher-notes, S23-models (if the Blender trial worked), S23-tablet, the first S25 design notes |
| 5 and on | the next design batches and their builds; the approved S25 packages; S23-green-chemistry |

Emil reviews and merges every pull request, so how fast he can review sets the pace, more than the number of
sessions. B7 allowed at most two sessions at once on the laptop. Question 5 asks how many for the cloud.

## 11. Questions for Emil

Answered 2026-12-14 with "Implement the plan with your best judgement.": each question below is taken as answered
with its recommendation. Where Emil later says otherwise, his later words win.

1. **Ship the 18 saved S19 experiments?** This reverses the 2026-11-27 decision that kept them as evidence. They
   would ship as four packages, each with its automatic-player verdict, its fingerprints and one browser look.
   Recommended: yes.
2. **Does B1 hold in the cloud?** B1 lets sessions run the type-check, the 3D test files a change touches (never the
   whole suite), the content checks, the automatic player and one browser look per visible change. The first cloud
   session ran only the static checks, because `AGENTS.md`'s rule is stricter. Shipping an experiment needs the
   automatic player and the fingerprint update. Recommended: yes, as B1 says.
3. **A standing yes for new materials and reaction rules?** The condition: their numbers come from a named source,
   and the pull request lists each one. B4 asks one by one today. Glassware sizes, atoms and shipped-file changes
   would still be asked one by one. Recommended: yes.
4. **Approve experiment designs in batches?** One pull request would carry about six design notes. You answer
   "approve as written", or name the ones to change. Recommended: yes.
5. **How many cloud sessions at once?** Recommended: up to four, on packages that own different files.
6. **May the experiment document gain three optional fields (topic, minutes, level) for the library page?** The four
   shipped documents would change by those fields only. Their fingerprints should not change, and the package
   checks that. Recommended: yes, in S22-library.
7. **Who starts the sessions?** Either you paste the start prompt with a package name, or a planning session starts
   them itself and watches their pull requests. Recommended: a planning session starts them, at most the number in
   question 5, and reports to you when each pull request is ready to review.

Still open from earlier, and unchanged by this plan: S12 1 (the library's titles) and S12 4 (the unit of the mass by
difference), both in `NEXT_SESSION.md` under item 8.
