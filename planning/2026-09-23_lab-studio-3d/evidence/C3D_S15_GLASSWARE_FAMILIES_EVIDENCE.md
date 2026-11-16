# Composable 3D, stage S15: glassware families

Built 2026-11-16 on `claude/lab-studio-3d`, starting from `6e18658` (S14's spatula follow-up). Nothing was pushed,
merged or deployed. This note covers the first half of the stage. The second half (new sizes) waits for Emil's
choice of sizes and his yes; it will be added below when it is built.

## What now works

Beakers, graduated cylinders and Erlenmeyer flasks are each built by one Blender builder from a table of sizes, as
the bottles already were. A size is one row of real millimetres in its family's table, and the module for a
catalogue definition names its row and adds only what that definition claims beyond the glass itself: a place
where a settled solid rests, an approved empty mass, an anchor that another part seats at. So a new size is a new
row and a module of a few lines, and a fix to how beakers are drawn is made once.

- `tools/blender/equipment/_beakers.py`: the table `BEAKERS` (150 mL and 250 mL) and `build_beaker`. Used by
  `beaker_150ml.py`, `beaker_250ml.py` and `waste_beaker.py`.
- `tools/blender/equipment/_cylinders.py`: the table `CYLINDERS` (25 mL and 100 mL) and `build_cylinder`. The
  hexagonal glass foot, which both cylinder modules carried a copy of, is one function. The scale is driven by the
  row's minor, mid and major steps in mL; the minor step is the catalogue precision, as before. Used by
  `graduated_cylinder.py` and `graduated_cylinder_25ml.py`.
- `tools/blender/equipment/_erlenmeyer_flasks.py`: the table `ERLENMEYERS` (250 mL) and `build_erlenmeyer`. Used
  by `erlenmeyer_flask_250ml.py`.
- The bottles' capacity check moved to `_scales.check_capacity`, on the library's own volume function, so every
  family shares one copy. Every builder now refuses a size whose fill profile holds less than its capacity.

The rows keep the dimensions each model already had. Where a dimension is shared with a part that fits it (the
25 mL cylinder's bore and rim, which the funnel seat uses, and the 250 mL flask, which the funnel stand uses) the
row still reads it from `_fits.py`, so the two cannot drift apart.

One fix came out of the work. S14 put the approved 100 g empty mass into the 250 mL beaker's module, and the waste
beaker reused that module, so rebuilding the waste beaker would have given it the working beaker's empty mass. Its
shipped model data has none. The waste beaker now asks for the 250 mL glass and its resting place only, so its
generator again produces the data it ships with.

## The commits

- `5d3027f` The beaker builder; the three beaker modules made thin; the shared capacity check.
- `0b021e9` The graduated-cylinder builder; the two cylinder modules made thin.
- `60406ca` The Erlenmeyer flask builder; the flask module made thin.
- This note.

## Proof that no existing model changed

No model, model data, thumbnail or registry file was rewritten in this half: `git diff --stat 6e18658` lists only
the Python modules under `tools/blender/equipment/`, this note and its render sheet.

The brief's strongest proof, a byte-identical model, cannot be had on this computer. Blender 5.2.2's export is not
repeatable: two builds of the same untouched module give the same file layout and byte-identical vertex data, but
list the glass mesh's triangles in a different order each time (a fixed Python hash seed does not change that), and
a single vertex normal can differ by about 0.00005 between two builds of the same source (seen on the untouched
10 mL pipette). The packer's output follows the triangle order, so the packed models differ from build to build too.

So each converted model was proved the same in content instead. The build tools were copied out of the base commit
and out of the new tree into a scratch folder and built there, so nothing in the working copy was written, and each
pair was compared:

1. The model: the same file layout, every vertex array byte-identical, and every triangle list holding exactly the
   same triangles, each wound the same way, in whatever order. Any other difference fails the comparison, except a
   normal wobble of the size above, which the comparison names.
2. The model data the generator writes (`meta.json`): identical to the committed file, key order included, in
   everything but the recorded source hash. That covers the registry facts (fill profile, capacity, graduations,
   pour lip, grip, anchors, resting place, empty mass) and the build facts (bounds, triangle count, materials).
3. A side-by-side render of each model, old and new (see "Renders").

All 13 models whose modules use a changed helper were compared, not only the six that were converted: the two
beakers, the waste beaker, the two cylinders, the flask, the five bottles, the 10 mL pipette and the ruler. All 13
are the same by (1) and (2).

The recorded source hash is the one field that would move if these models were rebuilt, because it is computed
from the definition's own module, and those modules are now short. Nothing was rebuilt, so the shipped files keep
their old hashes. Five of the six converted models already carried a hash their source no longer produced before
this stage (the shared library changed after they were built; the validator compares a model's data with the
registry, not with the source), so this is not new.

## Renders

The six converted models were rendered from the base commit's code and from the new code, at the 1200 x 1500
review size, and the twelve pictures compared pixel by pixel. They are the same picture: no pixel of any pair
differs by more than 1 in 255 in any colour channel, and between 0.01% and 0.2% of pixels differ at all, which is
render noise from the triangles being listed in another order. `renders/S15_glassware_old_new.jpg` shows each
pair side by side, old on the left.

## Checks

- Model validator: `py -3.13 tools/blender/validate_equipment3d.py --pack 1`, `--pack 2`, `--pack 3`: PASS, 0
  failures, for the 20, 22 and 12 definitions that hold every converted model.
- Type-check (`npm run typecheck`): clean.
- `npm run practice3d:check`: exit 0.
- `npm run c3d:check`: exit 0, as before.
- `npm run content:check`: exit 1 on 22 findings, the baseline.
- `src/studio3d/__tests__/goldenLabs.test.ts` alone: 4 passed.
- 2D untouched: `git diff --stat 6e18658 -- src/player src/studio src/styles/app.css public/techniques public/labs`
  prints nothing.

Not run, under the repository's validation policy: the full 3D test folder, the registry test, any browser look
(nothing visible changed), and any performance measurement.

## Sizes each builder can make

Any size can be a row, but a row must come from a named catalogue or standard, not from scaling another row. The
lists below are the usual catalogue sizes; each would be checked against a named catalogue when its row is
written, and the source recorded beside the row.

- Beakers (low form, ISO 3819): 5, 10, 25, 50, 100, 150, 250, 400, 600, 800 and 1000 mL, and larger. Built today:
  150 and 250 mL. Everything about the glass is in the row except the corner radii, which are those of the two
  built sizes. From about 50 to 1000 mL they should serve; the very small and very large sizes would probably need
  their own radii, which means moving them into the row (a small change to the builder). The printed scale's step
  is in the row too (25 mL today; a 600 or 1000 mL beaker would print 50 or 100 mL steps). The scale sits 16 to
  24 mm beside the capacity print, which suits beakers from 50 mL up; a 5 to 25 mL beaker would need it closer.
- Graduated cylinders (tall form, ISO 4788): 5, 10, 25, 50, 100, 250, 500 and 1000 mL. Built today: 25 and
  100 mL. Every dimension is in the row, including the foot, the corner radii and the scale (its minor, labelled
  and long-tick steps and the tick lengths), so any of these sizes is a row and a module.
- Erlenmeyer flasks (narrow neck, ISO 1773): 25, 50, 100, 200, 250, 300, 500 and 1000 mL, and the 125 mL size that
  US school catalogues sell. Built today: 250 mL. The base, height, neck, wall and print are in the row; the
  corner radii and the heel are the 250 mL flask's. From 100 to 500 mL they should serve; the 25 and 50 mL flasks
  would probably need their own.

No new size was built in this half. Which ones to build is Emil's choice.

## Other glassware

The volumetric flask, the test tube and the 10 mL graduated pipette each exist in one size only. A builder for
them would be a table of one row, so none was made. When a second size of one is wanted, it gets a builder in the
same pattern at that point.
