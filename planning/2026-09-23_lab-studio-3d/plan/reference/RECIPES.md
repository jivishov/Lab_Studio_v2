# Recipes: how to add things to Lab Studio 3D

Written 2026-12-14 by S21-prep-recipe, for the growth plan's packages (`../GROWTH_PLAN.md`). Each recipe is what an earlier stage actually did, and points to where that is written down: S12 shipped the first experiment built from a document, S19 added parts and models in nine packs, S16 split the registries into family files, and S17 added the chemistry tables. Every command was checked against `package.json` and the script headers on 2026-12-14. If the code has moved on, the code wins; fix this page with a dated note.

Run everything from the repository folder, with Node 24 first on the path (`export PATH=/opt/node24/bin:$PATH`). `npm install` first in a new clone. Run only the checks your stage brief names (`../WORKING_RULES.md`, section 2).

Commands that **write** files: `practice3d:build`, `registries:build`, `content:docs`, `capabilities:generate`, the fingerprint update, and the three model scripts. Commands that **only check**: `practice3d:check`, `c3d:check`, `registries:check`, `capabilities:check`, `content:check`, the model validator and `compose-check.mjs`. Never use a writing command as a check.

## Add an experiment

An experiment is one JSON document. Its shape is in `src/studio3d/experiment/document.ts`.

1. **Get a document.** Either build it in Studio 3D and use "Save to file" (S12 built Determine Sulfate in Water that way from an empty experiment), or start from a saved one (`../../evidence/S19_*.experiment.json`, the S21 packages), or from a design package's draft (S24). Until it ships, keep it under `../../evidence/` or the design package's folder.
2. **Compose it, read-only**, against the parts library on disk:

   ```
   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
     planning/2026-09-23_lab-studio-3d/plan/tools/compose-check.mjs <file or folder>
   ```

   It prints one line per document (`<file>: id <id>, <n> parts, <n> bench items, <n> problems`) and one line per problem. Exit 0 only with no problem at all, because the build refuses warnings too. It reads `public/techniques-3d/catalogue.json` as it is, so after a part change run `npm run practice3d:build` first. It does not check the file name and does not play the run.
3. **Set the id.** The Studio names every new experiment `untitled-experiment` unless the id is set in its setup page (S12 gap, fixed 2026-12-14). Copy the document to `scripts/practice3d/experiments/<id>.json`; the build refuses a file whose name differs from its `id` (`scripts/practice3d/build.mjs`, the line that says "holds the experiment").
4. **Register it.** Add the id to `EXPERIMENTS` in `scripts/practice3d/build.mjs`. Hand-worked numbers and the reasons for values go in a section of `scripts/practice3d/experiments/README.md`, because JSON has no comments.
5. **Build**: `npm run practice3d:build`. It writes `public/labs-3d/<id>.json`, `public/labs-3d/documents/<id>.json` and the new line in `public/labs-3d/index.json`, and stops on any problem.
6. **Play it**: `npm run c3d:check`. Every shipped experiment must keep or reach "completes".
7. **Fingerprint it**: `UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts`. It writes `src/studio3d/__tests__/golden/labs.json`. Check with `git diff` that it only added an entry; changing an existing entry needs Emil's yes.
8. **Prove nothing else moved**: `npm run practice3d:check` (exit 0) and `git diff --stat <base> -- public/labs-3d public/techniques-3d`.
9. One browser look at 1536 by 864, then commit the experiment on its own and push.

Watch for: a number students see needs a source ("Do not invent chemistry"); S12 found that test files reading the shipped list also need a look when one is added (`catalogue.test.ts` was missed the first time; `../../evidence/C3D_S12_MILESTONE_B_EVIDENCE.md`, "Shipping"). Sources: `../stages/S12-milestone-b-new-experiment.md`, `../status/S12.md`, `scripts/practice3d/experiments/README.md`, `../stages/S21-ship-saved-experiments.md`.

## Add a part

A part is a generic technique: jobs, not equipment names. Follow `../stages/S19-part-packs.md`, part two; the steps below are what the packs did.

1. **Check it is new.** Read the shipped 2D technique's steps before assuming it is a preset of an existing part (the colour pack found that the dilution series was not; S19 brief, "Known unknowns").
2. **Write the module** `scripts/practice3d/parts/<name>.mjs`, on the pattern of `weighing.mjs`: build a technique with `technique({...})` from `../common.mjs`, turn it into a part with `partFrom(template, sheet)`, and export `default` (the part), `sheet` and `twins` (one `applyPreset(...)` per preset). The sheet holds the jobs, words, materials, capacity, values, settings, needs, results, what it hands on, and the presets. Student text uses word placeholders such as `{{word.solid}}`, never an equipment name.
3. **Register it** in `scripts/practice3d/build.mjs`: in `TWINS` (`{ module, basedOn }`) for a part only the Studio offers, as every S19 pack did, or in `PRACTICE` (`{ module, basedOn, pack }`) if it also appears in the 3D practice list. The build stops unless the twins' ids are the sheet's presets, in order.
4. **Build**: `npm run practice3d:build` writes `public/techniques-3d/<id>.json`, the preset files and `catalogue.json`.
5. **Update the tests that list parts**: `catalogue.test.ts`, `acceptance.test.ts` (`eachKind`), `experimentEdits.test.ts` and `lab3d.test.ts`, all in `src/studio3d/__tests__/` (`../status/S19-weighing.md`).
6. **Check the part**: `npm run c3d:check -- --parts`. It exits 1 on failures already known before your pack (11 after the titration pack, `../../evidence/C3D_S19_TITRATION_EVIDENCE.md`), so compare its list with the one before, not its exit code.
7. **Compose a small experiment** that uses the new part with existing ones, check it with `compose-check.mjs`, and save it as `../../evidence/S19_<name>.experiment.json` or your package's equivalent. `../../evidence/S19_weighing_check.mts <document>` plays one saved document and writes nothing.
8. **Catalogue manifest**: `npm run capabilities:check`; if it fails because the catalogue changed, run `npm run capabilities:generate` in the same change.
9. **Coverage**: regenerate the report with
   `node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs scripts/practice3d/coverage.mts --out planning/2026-09-23_lab-studio-3d/plan/reference/COVERAGE.md`.

Anything the part needs outside 3D code (an atom, a role, a step kind the player cannot do) is listed for Emil in one message before it is made (S19 brief, step 4). Sources: the nine `../../evidence/C3D_S19_<PACK>_EVIDENCE.md` notes and `../status/S19-*.md`.

## Add an atom or an equipment role

This is shared code. Ask Emil first, with the reason; add, never change an existing entry.

1. **Add the entry at the end of its family file**: an atom in `src/domain/registry-src/atoms/<family>.json`, named by the atom's own `family` field; a role in `src/domain/registry-src/roles/<kind>.json` (`instrument`, `vessel`, `delivery`, `tool`, `support` or `consumable`). Do not add its id to `order.json`, which is a fixed record of 2026-11-20, and do not add a sentence to the `extensionScope` paragraph: say why the atom exists in its own `sourceExamples` and in your evidence note (decided 2026-11-27, `../WORKING_RULES.md`, "The runtime").
2. **Build**: `npm run registries:build` writes `src/domain/atomRegistry.json` and `src/domain/equipmentRoleRegistry.json`. Never edit those two by hand.
3. **Docs**: `npm run content:docs` rewrites `docs/atomic-steps.md`, which went stale once when this was skipped (`../status/S16.md`).
4. If the atom's effect needs code, it goes in `src/domain/atomRegistry.ts`, as the weighing pack's did. A technique's `legacyActionEffects` must equal the effect the runtime derives, or validation fails.
5. **Check**: `npm run registries:check` (exit 0) and `npm run content:check`, compared with the baseline in `BASELINE.md` (it exits 1 at the accepted baseline; only a different count is news).

The build refuses a duplicate id, an entry in the wrong family file and an id in `order.json` that no file holds. An old cycle script under `scripts/` that writes the registries directly makes `registries:check` fail; carry its change into the family files. Sources: `src/domain/registry-src/README.md`, `../stages/S16-registries-by-family.md`, `../../evidence/C3D_S16_REGISTRIES_EVIDENCE.md`.

## Add a material or a reaction rule

Emil gave a standing yes on 2026-12-14 to new materials and reaction rules whose numbers come from a named source, as long as the pull request lists each one (`../GROWTH_PLAN.md`, section 11, question 3). Each goes in its own commit.

- **A material in one experiment** (its name, kind and look) is a choice in the document, made in the Studio's Materials section. No code. Its look comes from `resolveLiquidStyle` and `resolveSolidStyle`; a look those do not have is shared 2D code and needs Emil.
- **A substance**: add it to `src/studio3d/chemistry/substances.json` with `id`, `name`, `formula`, `elements`, `molarMassGPerMol` (four decimal places) and `source`. Every element must be in `atomicMasses.json`, which holds the IUPAC 2007 values Emil chose (C15, `../status/S17.md`).
- **A reaction rule**: add it to `src/studio3d/chemistry/reactions.json` with its reactants, products, spectators, `modelNote`, and the sources of its equation and states; `analysis` is optional, for a worked-out mass. A part that offers the worked-out mass declares `workedOut` in its sheet (`scripts/practice3d/parts/precipitation.mjs`), then `npm run practice3d:build`.
- **Test**: `src/studio3d/__tests__/chemistry.test.ts` works every molar mass out again and checks that each rule balances in elements and charge. Its test "has the two precipitations, each once" lists the rules by id, so a new rule means updating that list. Run it only where your brief names it: `npx vitest run --config vite.config.ts src/studio3d/__tests__/chemistry.test.ts`.

Watch for rounding: the runtime shows masses with four decimals, so check how a worked-out number rounds (`../status/S17.md`, step 5). Sources: `../stages/S17-chemistry-rules.md`, `../../evidence/C3D_S17_CHEMISTRY_RULES_EVIDENCE.md`.

## Add a 3D model

Follow `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules": real millimetres, no contents in the model, no labels that could be false, blank displays. New models need no question to Emil (2026-11-24: "Do not ask questions for new 3d model, go ahead with it."), but the catalogue and registry entries they bring are shared code and do.

1. **A new size of a modelled family** is a row in the family's table (`BEAKERS` in `tools/blender/equipment/_beakers.py`, and the same in `_cylinders.py` and `_erlenmeyer_flasks.py`), plus a thin module that calls the family builder, like `beaker_100ml.py` (S15). A new glassware size is Emil's yes (B4).
2. **Anything else** is a new module `tools/blender/equipment/<id with underscores>.py` that sets `DEFINITION_ID` to the catalogue id exactly and builds with the shared library `tools/blender/labeq/`.
3. If no shipped technique uses it yet, add its id to `EXTRA_DEFINITIONS_BY_PACK` in `tools/blender/inventory_pack.ts`.
4. **Build, pack, validate:**

   ```
   blender -b --factory-startup -P tools/blender/build_equipment3d.py -- --only <id> --review
   python3 tools/blender/pack_models.py --only <id>
   python3 tools/blender/validate_equipment3d.py --pack <n> --only <id>
   ```

   The first writes the raw model, its `meta.json`, thumbnail and review render; the second writes the packed GLB under `public/assets/equipment-3d/v1/` and regenerates `src/studio3d/equipment3d/registry.json` (never edit it by hand); the third only checks and must exit 0. `--pack` defaults to 1, so always give it. Look at the review render before committing.
5. **A new catalogue item** also needs its definition in `src/equipment/catalog.ts` (including the owner's attachment lists), its zones in `src/domain/interactionZones.ts`, its roles through the registry recipe above, and its 3D-only exemption in `src/equipment/visualCatalog.ts`; then `npm run practice3d:build` and `npm run capabilities:generate` (S15).

Never run two model builds at once: both rewrite `registry.json`. Blender is not in the cloud image; until S21-prep-blender reports it works, model work runs on Emil's laptop (`../START_HERE.md`, "Tools in the cloud"). A graduation that the catalogue's precision forces against a real instrument's marks is Emil's call (C24, `../status/S19-titration.md`). Sources: `../stages/S15-glassware-families.md`, `../../evidence/C3D_S15_GLASSWARE_FAMILIES_EVIDENCE.md`.
