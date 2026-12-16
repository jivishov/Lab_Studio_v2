# S23 Close the last gaps with the 2D labs

- **Needs:** S19. Its model packages also need S21-prep-blender to have worked in the cloud, or they run on Emil's laptop; S23-blue1-drink needs two of those models.
- **Seat:** one cloud session per package, each on its own branch, each with one pull request into `claude/lab-studio-3d` (`WORKING_RULES.md`, section 0). Model packages that cannot run in the cloud run on the laptop.
- **Runs beside:** the S21, S22 and S24 packages, and the other S23 packages, as long as two packages never write the same part module or run model builds at the same time (both would rewrite the generated `src/studio3d/equipment3d/registry.json`).
- **Stops for Emil:** before any addition to shared code (a new atom, a role, a change in `src/runtime`, `src/domain`, `src/player` or `src/equipment`), before a new glassware size (B4), and wherever a package's own line below says so. New models need no question (Emil, 2026-11-24: "Do not ask questions for new 3d model, go ahead with it.").

Written 2026-12-14 by S21-prep-board, from `GROWTH_PLAN.md` section 7. Where this brief and the growth plan disagree, the growth plan wins; fix this brief with a dated note.

This stage repeats. Each package has its own status file, `status/S23-<package>.md`, made with `node tools/new-status.mjs S23-<package> "<title>"` from the plan folder. `status/S23.md` tracks only the stage as a whole.

## Why

After wave 1, 14 of the 17 2D experiments can be opened in 3D, most of them with some steps left out. The gaps are written down in `reference/COVERAGE.md` and the S19 evidence notes. Each package below closes one, and says what holds it back today. Closing them brings the count to 16 or 17, and gives every catalogue item a 3D model.

## Read first

- `GROWTH_PLAN.md`, sections 3 and 7.
- `reference/COVERAGE.md`, and the S19 evidence note named in your package.
- `reference/RECIPES.md`: "Add a part", "Add an atom" and "Add a 3D model".
- `stages/S19-part-packs.md`, part two: the recipe for a pack of parts. A package here that adds parts follows it.
- For models: `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules", and S21-prep-blender's evidence note.

## The packages

- **S23-blue1-drink.** Spectroscopy of Blue #1 Dye in a Sports Drink still lacks its two end standards and the sports drink itself. These need a reading taken from a bottle, and a dilution part without its concentration step.
  - Parts: about 2 new ones, in `scripts/practice3d/parts/`.
  - Step kinds the 3D player has not shown yet: `submitCalculation calculate +analysis` and `recordNotebook observe +choiceObservation`.
  - Models: the data collection interface and the permanent marker (from S23-models, or made here).
- **S23-cv-rate-law.** The crystal violet rate law lacks its Integrated Rate-Law Comparison as a part, and its waste treatment, which C21 keeps out of 3D. Stops for Emil first, to ask whether C21 still stands.
- **S23-tablet.** Tablet Separation is held out because its balance and oven do not fit the side station together, and its filter paper cannot be lifted off the funnel (`../evidence/C3D_S19_VACUUM_EVIDENCE.md`). Hard Water Gravimetry is an older single-sample technique.
  - Parts: about 2.
  - The bench layout change is 3D-owned. Lifting the paper may need a new atom, which is Emil's yes.
- **S23-curve-analysis.** Titration Curve Analysis, left out by C23, needs the unknown-acid model and two new model abilities: the 250 mL beaker showing a reading, and the 50 mL burette drawing up and delivering drops.
- **S23-green-chemistry.** A 3D version of Purifying a Mixture with Green Chemistry, which today plays only in its own route with its own model (`src/investigations/purifyMixtureGreenChemistry/`). `../evidence/C3D_S19_HEATING_EVIDENCE.md` lists what it needs. This is the largest package here. It starts with a design note for Emil, because it will probably need shared code, and builds nothing until he answers.
- **S23-models.** The 14 catalogue items without a 3D model, one Blender module each:
  - brass-color-depth-comparison, brass-fume-hood-digestion, data-collection-interface, hand-warmer-calorimeter;
  - luer-lock-syringe-locked, magnetic-stir-bar, marble-chips, permanent-marker, polystyrene-cup-8oz;
  - rubbing-alcohol-bottle, stopwatch, unknown-acid-bottle, wire-gauze, wooden-calorimeter-cover.

  It can be split by pack into two or three sessions (`S23-models-<n>`), which then run one after another, never at the same time.

## How to work, per package

1. Confirm the gap still exists: read the 2D technique, the S19 evidence note, and compose the 3D document as it stands with `tools/compose-check.mjs`.
2. List every addition the package needs: parts, models, atoms, roles, step kinds, shared code. Anything outside 3D code goes to Emil in one message before it is made, with the recommendation first. Carry on with what does not depend on the answer.
3. Build each part by `stages/S19-part-packs.md`, part two, and each model by `reference/RECIPES.md`, "Add a 3D model".
4. If the package completes a 2D experiment's 3D version, ship it by the S21 recipe (`stages/S21-ship-saved-experiments.md`, part two). Replacing a shipped experiment changes shipped files: ask Emil first.
5. Evidence note `../evidence/C3D_S23_<PACKAGE>_EVIDENCE.md`: what was built, what was checked, what is still left out. Regenerate `reference/COVERAGE.md`.

## Files a package owns

Its part modules and their generated files under `public/techniques-3d/`, its Blender modules under `tools/blender/equipment/` and their outputs under `public/assets/equipment-3d/v1/`, its tests, its evidence note and its status file. Generated files (the catalogue, the model registry, the atom and role registries, the capability manifest) are never merged by hand: merge `claude/lab-studio-3d` into your branch and run their scripts again (`GROWTH_PLAN.md`, section 3).

## Checks, per package

From Emil's list B1, and no others:

- Type-check: `npx tsc -p tsconfig.app.json --noEmit`.
- `npm run practice3d:check`, exit 0.
- `npm run c3d:check` (with `-- --parts` for new parts).
- The 3D test files the package touches, each alone.
- `npm run registries:check` and `npm run capabilities:check`, when atoms, roles or the catalogue change.
- For each new or changed model: `python3 tools/blender/validate_equipment3d.py --pack <n> --only <id>`, exit 0, and a look at its `--review` render before committing.
- One browser look per package that changes what students see.

## Done means

- The package's gap is closed, or written down as still open with the reason.
- Every addition outside 3D code had Emil's yes and is listed in the evidence note.
- `reference/COVERAGE.md` is regenerated.

## Do not

- Do not edit any file under `public/techniques/` or `public/labs/`, or anything in the 2D player or the original Studio.
- Do not hand-edit `src/studio3d/equipment3d/registry.json`, `src/domain/atomRegistry.json` or `src/domain/equipmentRoleRegistry.json`.
- Do not bake contents, labels that could be false, or readings into a model (`AGENTS.md`, "Scientific fidelity").
- Do not start S23-green-chemistry's build before Emil has answered its design note.

## Known unknowns

- Whether the model pipeline runs in the cloud at all. S21-prep-blender finds out.
- Whether lifting filter paper off a funnel needs a new atom or only a new handling of an existing one.
