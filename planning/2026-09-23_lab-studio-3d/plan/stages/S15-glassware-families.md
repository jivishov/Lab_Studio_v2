# S15 Glassware families

- **Needs:** S00 for the first half (the family builders). The second half (new sizes) needs Emil's choice of sizes and his yes under B3 item 4 and B4.
- **Seat:** B, or A when A is free.
- **Runs beside:** anything that does not touch `tools/blender/`. Not beside S14 step 4. During the second half, not beside S16 or an S19 pack unless both status files agree who adds to the registries first.
- **Stops for Emil:** yes, between the two halves.
- **Needs Blender** on the computer. If it is not there, this stage cannot run; say so in the status file and leave it.

## Why

There are 47 models, and each is its own Blender module. `beaker_150ml.py` and `beaker_250ml.py` are two files; so are the two cylinders and the two sample bottles. A teacher building new experiments will want a 50 mL beaker, a 100 mL cylinder, a 125 mL flask. At one hand-written module per size that does not scale, and generic parts (S04, S05) have little to choose between until more sizes exist.

Bottles already share a builder (`_bottles.py`). This stage does the same for beakers, cylinders and flasks: one builder per family, driven by a table of sizes, so that a new size is a row.

## Read first

- `tools/blender/equipment/`: `_bottles.py` (the pattern to follow), `_scales.py`, `_fits.py`, and the pairs `beaker_150ml.py` / `beaker_250ml.py`, `graduated_cylinder.py` / `graduated_cylinder_25ml.py`, `erlenmeyer_flask_250ml.py`, `volumetric_flask.py`.
- `tools/blender/labeq/` (geometry, markings, materials, export) and `build_equipment3d.py`, `pack_models.py`, `validate_equipment3d.py`.
- `package.json` scripts `equipment3d:build`, `equipment3d:pack`, `equipment3d:validate`, `equipment3d:inventory`.
- The worktree's `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules". These are the binding rules for this stage: one module per catalogue id, sizes in real millimetres, no contents in a model, no label that could be false, the exact `gltfpack` flags, the size budgets, the review render of every new or changed model, and the validator. The section above it, "Simulator Equipment Asset Rules", is about 2D pictures and does not apply.
- `src/domain/interactionZones.ts` and `src/domain/equipmentRoleRegistry.json`, to see what a new kind of equipment needs besides a model.

## What to build

### First half: family builders, nothing visible changes

For each family (beakers, graduated cylinders, conical flasks), one builder module in `tools/blender/equipment/` named like `_beakers.py`, taking a size row: capacity, height, diameters, wall thickness, spout, graduation range and step, label. The existing per-size modules become thin calls to the builder, exactly as the bottle modules call `_bottles.py`.

The existing models must not change. Prove it for each converted model, strongest proof first:

1. the regenerated `.glb` is byte-identical; or, if Blender's export is not repeatable on this computer (check by exporting an untouched model twice first),
2. the registry entry is identical and the validator's inventory for the model is identical (vertex and triangle counts, bounds, anchors, graduations), and a side-by-side render shows no visible difference.

If a model differs, the builder is wrong, not the model. Do not commit a changed `.glb` in this half.

Stop here for Emil with: which families now have builders, the proof, and the list of sizes each builder could produce.

### Second half: new sizes, only the ones Emil picks

Ask Emil which sizes he wants first, in one message, with a suggestion ordered by how many school experiments use them. Then for each chosen size:

1. A row in the family's size table. Dimensions from a named catalogue or standard for laboratory glassware, with the source recorded beside the row. Do not scale an existing model; real glassware does not scale evenly.
2. Build, pack and validate. A new model has to belong to a pack before the validator will look at it: the packs are defined in `tools/blender/inventory_pack.ts`, and which pack a new size joins is part of what you put to Emil. Then `py -3.13 tools/blender/validate_equipment3d.py --pack <n> --only <id>`. Look at the `--review` render of each new model before committing it, as the asset rules require.
3. Everything a new kind needs outside the model: its equipment definition, its attachment points in `interactionZones.ts`, and its place in the role lists in `equipmentRoleRegistry.json`. These are shared data and shared code. Each is an addition, never a change to an existing entry, and each needs Emil's yes (B3 item 4, B4). Put the full list of additions in front of him once, per size.
4. A look at each new model on the 3D bench at 1536 by 864, next to its neighbours in the family, at shelf size and in the hand. Screenshots to `evidence/renders/`.
5. `checkPart` (from S03) for one part that can use the new size, if S05 has landed.

## Steps

1. Export one untouched model twice and compare bytes. This tells you which proof you can use. Record it.
2. Beakers: builder, convert the two modules, prove. Commit.
3. Cylinders: the same. Commit.
4. Conical flasks: builder and the one existing module. Commit.
5. Evidence note, first half. Stop for Emil.
6. After his answer: the second half, one size per commit.
7. Evidence note `C3D_S15_GLASSWARE_FAMILIES_EVIDENCE.md`, complete.

## Files this stage owns

`tools/blender/equipment/` (new builders and the converted modules), `public/assets/equipment-3d/v1/` (new files only), `src/studio3d/equipment3d/registry.json` (generated), and, with Emil's yes, additions to `src/domain/interactionZones.ts`, `src/domain/equipmentRoleRegistry.json` and the equipment definitions.

## Checks

- `py -3.13 tools/blender/validate_equipment3d.py --pack <n>` for each pack that holds a converted or new model. With no `--pack` the validator checks pack 1 only.
- `git diff --stat` after the first half: no `.glb` changed.
- Type-check.
- `goldenLabs.test.ts` and `npm run practice3d:check`: unchanged.
- The content check against its baseline, after any shared data addition.
- One look per new model.

## Done means

- Beakers, cylinders and conical flasks are each built by one builder from a table of sizes.
- Every model that existed before is unchanged, with proof.
- Each size Emil chose exists as a model, is known to the roles and attachment points that its family uses, and can be picked for a job in the Studio.

## Do not

- Do not change an existing model, definition, attachment point or role entry.
- Do not make 2D pictures. If a shared check insists that every kind of equipment has a 2D picture, stop and ask Emil; 2D is not part of this work.
- Do not invent dimensions.
- Do not run `npm run equipment3d:pack` as written: it calls bare `python`, which on this computer is the wrong version. Use `py -3.13 tools/blender/pack_models.py`.

## Known unknowns

- Whether Blender's export is repeatable. Step 1 answers it.
- What exactly a new kind of equipment must register in shared data before the app accepts it, and whether any shared check assumes a 2D picture. Find out by reading how `beaker-150ml` is registered everywhere (search for the name across `src/`), and list every place.
- Whether volumetric flasks, test tubes and pipettes deserve builders. Decide after the first three; say what you recommend.
