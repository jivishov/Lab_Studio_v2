# S21 Prepare parallel work, then ship the 18 saved experiments

- **Needs:** S19 and S20. Its wave 1 packages also need Emil's yes to shipping the saved experiments, given on 2026-12-14 ("Implement the plan with your best judgement.", `GROWTH_PLAN.md`, section 11, question 1). They are easier after the recipes page of S21-prep-recipe, which writes the recipe down once.
- **Seat:** one cloud session per package, each on its own branch, each with one pull request into `claude/lab-studio-3d` (`WORKING_RULES.md`, section 0).
- **Runs beside:** S22-library, S24-designs packages, and the other S21 packages. Two S21 packages may run at once because each owns different experiments; they meet only in the shared lists (below).
- **Stops for Emil:** only if a shipped file would change, if a number students will see has no source, or if an experiment no longer composes or plays. Otherwise each package runs to its pull request.

Written 2026-12-14 by S21-prep-board, from `GROWTH_PLAN.md` sections 3, 4 and 5. Where this brief and the growth plan disagree, the growth plan wins; fix this brief with a dated note.

This stage repeats. It is made of packages, and each package is its own piece of work with its own status file, `status/S21-<package>.md`, made with `node tools/new-status.mjs S21-<package> "<title>"` from the plan folder. `status/S21.md` itself tracks only the stage as a whole: when it opened and when its last package was merged. A package that has a status file or an open pull request is taken; do not start it a second time.

## Why

Students can open 4 experiments in 3D. Another 18 were built during S19, one or more per part pack, and saved as evidence in `../evidence/S19_*.experiment.json`, but not shipped (`DECISIONS.md`, 2026-11-27, "The S19 experiments stay evidence"). On 2026-12-14 all 18 still composed against today's parts library with no problem, checked with `tools/compose-check.mjs`. Emil approved shipping them on 2026-12-14. Shipping them takes the product from 4 experiments to 22, and 11 of the 17 2D experiments become playable in 3D.

Before several sessions can do that at once, the plan needs a brief per stage, a single page of recipes, and two trials in the cloud: models and a browser look. That is wave 0.

## Read first

- `GROWTH_PLAN.md`, sections 3 (how agents work in parallel), 4 and 5.
- `reference/RECIPES.md`, "Add an experiment" (once S21-prep-recipe has landed).
- `stages/S12-milestone-b-new-experiment.md` and `../evidence/C3D_S12_MILESTONE_B_EVIDENCE.md`: the first experiment shipped from a document.
- For your experiments: the S19 pack evidence notes (`../evidence/C3D_S19_<PACK>_EVIDENCE.md`) and `reference/COVERAGE.md`. They say what each saved experiment leaves out on purpose.
- `scripts/practice3d/experiments/README.md` and the four shipped documents beside it.

## Part one: wave 0, the preparation packages

These run first, and can run side by side. None changes a file students see.

| Package | What it does | Owns | Checks |
|---|---|---|---|
| S21-prep-board | Writes a brief for each of S21 to S25 and adds them to `PLAN.md`'s stage list, order and needs list. | `stages/S2[1-5]-*.md`, `PLAN.md`, `BOARD.md`, the stage-level status files `status/S2[1-5].md` | `node tools/board.mjs` reports no problems with the plan folder |
| S21-prep-recipe | Writes `reference/RECIPES.md`: how to add an experiment, a part, an atom, a material or reaction rule, and a 3D model, each taken from what S12, S16, S17 and S19 actually did. | `reference/RECIPES.md` | reading it against the code and `package.json` |
| S21-prep-blender | Tries the model pipeline in the cloud: Blender's Python module (`pip install bpy==5.2.*`) in place of the Blender program, and `gltfpack` from npm. The test is to rebuild one existing model with no change, compare it with the committed GLB, and run the validator for its pack, which must exit 0. | nothing in the product; its evidence note | the model validator for that pack |
| S21-prep-look | Tries one browser look in the cloud: Chrome through Playwright at 1536 by 864, on one shipped experiment and on the Studio. Judges text and layout only, never speed. | nothing in the product; its evidence note, with the exact commands, so content packages can repeat them | the one look |

If S21-prep-blender fails, model packages (S23-models, and any model a later package needs) stay on Emil's laptop, and its evidence note says why.

## Part two: wave 1, the recipe for one saved experiment

For each experiment in your package:

1. Copy `../evidence/S19_<name>.experiment.json` to `scripts/practice3d/experiments/<id>.json`. The file name must equal the document's `id`; the build refuses any other.
2. Add the id to `EXPERIMENTS` in `scripts/practice3d/build.mjs`.
3. Run `npm run practice3d:build`. It writes `public/labs-3d/<id>.json`, `public/labs-3d/documents/<id>.json` and the new line in `public/labs-3d/index.json`. It refuses any problem, warnings included.
4. Run `npm run c3d:check`. It plays every shipped experiment with the automatic player. The new one must play to the end, and the others must keep their verdicts.
5. Add its fingerprint: `UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts`. This must add one entry and change no existing one; check with `git diff`.
6. Give it one browser look at 1536 by 864, by the commands in S21-prep-look's evidence note: the experiment list, the bench at the start, and the end of the run. Write what you saw in the package's evidence note.
7. Commit the experiment on its own: `[S21-<package>] Ship <title>`. Push.

Each saved experiment leaves some things out on purpose. Copy that list into the package's evidence note. Students see the experiment's own description, which must not claim the parts that were left out; if it does, stop and ask Emil before changing its wording.

## The packages

| Package | Experiments (document id, saved file in `../evidence/`) |
|---|---|
| S21-titration | Acid-Base Titration (`acid-base-endpoint-titration`, `S19_acid_base_titration`); How Much Acid Is in Fruit Juice and Soft Drinks? (`beverage-acidity-titration`, `S19_fruit_juice_titration`); Determine Hydrogen Peroxide by Redox Titration (`hydrogen-peroxide-titration`, `S19_peroxide_titration`); Exploring Acid-Base Titration Curves (`acid-base-titration-curves`, `S19_titration_curves`) |
| S21-colour | Blue #1 Calibration (`blue1-calibration`, `S19_blue1_calibration`); Crystal Violet Calibration (`crystal-violet-calibration`, `S19_cv_calibration`); Four Crystal Violet Standards (`crystal-violet-standards`, `S19_cv_standards`); Crystal Violet Fading (`crystal-violet-fading`, `S19_cv_fading`); Copper in Brass by Colorimetry (`brass-colorimetry-3d`, `S19_brass_colorimetry`) |
| S21-inquiry | What Makes Hard Water Hard? (`hard-water-analysis-3d`, `S19_hard_water_analysis`); What's in That Bottle? Bonding in Unknown Solids (`bonding-unknown-solids-3d`, `S19_bonding_unknown_solids`); Equilibrium Rainbow Display (`equilibrium-rainbow-display-3d`, `S19_equilibrium_rainbow`); Separating the Components of Quick Ache Relief (`quick-ache-relief-3d`, `S19_quick_ache_relief`) |
| S21-other | Heat a Carbonate Mixture in Replicate (`heat-carbonate-replicates`, `S19_heating_replicates`); Weigh and Dissolve Sodium Carbonate (`weigh-dissolve-sodium-carbonate`, `S19_weigh_dissolve`); Make and Dilute a Sodium Carbonate Solution (`weigh-make-dilute-sodium-carbonate`, `S19_weighing_solutions`); How Long Will That Marble Statue Last? (`marble-statue-3d`, `S19_marble_statue`); Designing an Effective Hand Warmer (`hand-warmer-3d`, `S19_hand_warmer`) |

## Files a package owns

Its experiment documents under `scripts/practice3d/experiments/`, the files the build writes for them under `public/labs-3d/`, its evidence note `../evidence/C3D_S21_<PACKAGE>_EVIDENCE.md`, and its own status file.

It shares, and adds one line each to: `EXPERIMENTS` in `scripts/practice3d/build.mjs`, `public/labs-3d/index.json` and `src/studio3d/__tests__/golden/labs.json`. When a merge conflicts in `EXPERIMENTS`, keep both sides' lines. The other two are generated: merge `claude/lab-studio-3d` into your branch, take either side, run `npm run practice3d:build` and the fingerprint update again, and commit what they write (`GROWTH_PLAN.md`, section 3).

## Checks, per package

From Emil's list B1, and no others:

- Type-check: `npx tsc -p tsconfig.app.json --noEmit`.
- `npm run practice3d:check`, exit 0.
- `npm run c3d:check`: every shipped experiment, the new ones included, keeps or reaches "completes".
- `goldenLabs.test.ts`, once, after the fingerprint update.
- `git diff --stat <base> -- public/labs-3d public/techniques-3d` shows only the package's new files, plus the new lines in `index.json`; `golden/labs.json` gains entries and changes none.
- One browser look per experiment (step 6).

## Done means, per package

- Every experiment in the package is in `EXPERIMENTS`, builds, completes under the automatic player and has a fingerprint.
- No shipped file changed apart from the new lines in the shared lists.
- The evidence note lists, per experiment, what was left out and what the look showed.
- One pull request into `claude/lab-studio-3d`, never `main`.

## Do not

- Do not change a saved document's chemistry, numbers or wording while shipping it. If something must change, stop and ask Emil.
- Do not edit `src/runtime`, `src/domain`, `src/player` or `src/equipment`. A gap that needs them moves to S25.
- Do not run `npm run practice3d:build` as a check; it writes files. The check is `practice3d:check`.
- Do not take an experiment that belongs to another package.

## Known unknowns

- None of the 18 was played on 2026-12-14; only composed. The automatic player may stop on one. If so, the package records why, ships the others, and asks Emil about the one that stops.
- Whether the cloud's software drawing is good enough to judge layout. S21-prep-look finds out.
