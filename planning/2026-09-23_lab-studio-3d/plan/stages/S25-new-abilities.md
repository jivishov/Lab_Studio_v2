# S25 New abilities

- **Needs:** S16, S17 and S19. Every package also needs Emil's yes to its design note before anything is built, because each one adds to shared code.
- **Seat:** one cloud session per package, each on its own branch, each with one pull request into `claude/lab-studio-3d` (`WORKING_RULES.md`, section 0). Model work runs in the cloud only if S21-prep-blender worked; otherwise on Emil's laptop.
- **Runs beside:** the S21, S22, S23 and S24 packages. Two S25 packages may run at once only if they add to different atom family files and never run model builds at the same time.
- **Stops for Emil:** yes, at the design note, before anything is built. Again if the build finds a shared-code change the note did not list.

Written 2026-12-14 by S21-prep-board, from `GROWTH_PLAN.md` section 9. Where this brief and the growth plan disagree, the growth plan wins; fix this brief with a dated note.

This stage repeats. Each package has its own status file, `status/S25-<package>.md`, made with `node tools/new-status.mjs S25-<package> "<title>"` from the plan folder. `status/S25.md` tracks only the stage as a whole and which design notes Emil has answered.

## Why

Some standard high-school labs cannot be built from the parts that exist, whatever the materials: flame tests, cells, electrolysis, colligative properties, gas laws, distillation, synthesis. Each needs a physical action the runtime does not know, an instrument it does not have, and models. That is shared code (`src/domain/registry-src`, `src/runtime`, `src/equipment/catalog.ts`), so each package needs Emil's yes.

## Read first

- `GROWTH_PLAN.md`, sections 3 and 9.
- `WORKING_RULES.md`, "2D": shared code is added to, never rewritten.
- `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules", especially "Measurement-neutral instruments" and "No contents in models".
- `reference/RECIPES.md`: "Add an atom", "Add a part" and "Add a 3D model".
- `src/domain/registry-src/README.md` and `stages/S16-registries-by-family.md`.
- `stages/S19-part-packs.md`, part two, which each package's parts follow.

## The packages

| Package | Experiments it opens | What is new |
|---|---|---|
| S25-flame | Flame tests for metal ions; identifying an unknown salt | a nichrome loop; an atom for holding a sample in the flame; a flame colour drawn from runtime state |
| S25-cells | Galvanic cells and a reduction-potential series; concentration cells | a voltmeter, electrodes, a salt bridge and a well plate; an atom for connecting leads; a voltage display policy |
| S25-electrolysis | Electrolysis of water; copper plating and Faraday's law | a power supply and electrodes; electrolysis rules |
| S25-colligative | Freezing-point depression and molar mass | an ice bath; a temperature-over-time reading while cooling |
| S25-gas-laws | Boyle's law; the ideal gas law | a pressure sensor and its display policy; a sealed syringe with readings (the library's syringe-pressure part is a gas equilibrium, not a pressure measurement) |
| S25-distillation | Simple distillation of a mixture | a condenser, a heating mantle and a receiver; a collect-fractions atom |
| S25-synthesis | Synthesis of alum or aspirin, with recrystallisation and a melting point (the melting-point apparatus is modelled) | crystallisation and melting-point rules |

## How to work, per package

1. **Design note**, `designs/S25-<package>.md` in the plan folder. It lists every shared-code change as an addition, not a rewrite: each atom with its family file, each role, each catalogue entry in `src/equipment/catalog.ts`, each runtime handler. It gives the display policy for any new instrument, from `src/studio3d/equipment3d/displayPolicies.json` or a new one, and says what the viewer may draw. It names the source of every number. It lists the models. Push it, open the pull request with the note only, and stop for Emil.
2. After his yes (recorded as a `DECISIONS.md` row), make the shared-code additions, each in its own commit: atoms and roles through `src/domain/registry-src` and `npm run registries:build`, catalogue entries with `npm run capabilities:generate` when the manifest changes.
3. Make the models by `reference/RECIPES.md`, "Add a 3D model".
4. Make the parts by `stages/S19-part-packs.md`, part two.
5. Design the experiments it opens as S24 does, and ship them by the S21 recipe once Emil approves the designs.
6. Evidence note `../evidence/C3D_S25_<PACKAGE>_EVIDENCE.md`: every shared-code addition, every model, every part, what was checked and what was not.

## Files a package owns

Its design note; its new atom and role entries in the family files under `src/domain/registry-src/` (additions only); its additions to `src/runtime` and `src/equipment/catalog.ts` as the approved note lists them; its Blender modules and model outputs; its part modules; its experiments; its tests; its evidence note and status file. Generated files are never merged by hand (`GROWTH_PLAN.md`, section 3).

## Checks, per package

From Emil's list B1, and no others:

- Type-check: `npx tsc -p tsconfig.app.json --noEmit`.
- `npm run practice3d:check`, exit 0.
- `npm run registries:check` and `npm run capabilities:check`, exit 0.
- `npm run content:check`, compared with its baseline in `reference/BASELINE.md`, after any shared data addition.
- `npm run c3d:check`, with `-- --parts` for new parts.
- The 3D test files the package touches, each alone, and the new tests for its runtime additions.
- For each new model: `python3 tools/blender/validate_equipment3d.py --pack <n> --only <id>`, exit 0, and a look at its `--review` render.
- `git diff --stat <base> -- src/player src/studio src/styles/app.css public/techniques public/labs` prints nothing.
- One browser look per package that changes what students see.

## Done means

- The design note was answered by Emil, and the build matches it.
- Every shared-code change is an addition listed in the evidence note.
- At least one experiment the package opens has an approved design; shipping it is done by the S21 recipe.

## Do not

- Do not build anything before Emil has answered the design note.
- Do not change an existing atom, role, catalogue entry or runtime branch. Add beside it.
- Do not let an instrument show an invented reading. The viewer draws only what its display policy allows.
- Do not edit `src/player/**`, `src/studio/**`, `public/techniques/` or `public/labs/`.

## Known unknowns

- How much runtime code each ability needs. The design note finds out, from reading the reducer, before anything is promised.
- Whether a flame colour or a voltage can be drawn from runtime state with today's viewer, or needs a new viewer ability.
