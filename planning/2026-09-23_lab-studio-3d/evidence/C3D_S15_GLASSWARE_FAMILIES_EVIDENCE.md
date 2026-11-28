# Composable 3D, stage S15: glassware families

Built 2026-11-16 on `claude/lab-studio-3d`, starting from `6e18658` (S14's spatula follow-up). Nothing was pushed,
merged or deployed. The first half of this note covers the family builders. The second half, from "Second half:
three new sizes" on, covers the three sizes Emil chose the same day.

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

## Second half: three new sizes

Emil answered the five-part question at the end of the first half (C10 in `DECISIONS.md`) on 2026-11-16 with "Top
three, all yes": the 100 mL beaker, the 10 mL graduated cylinder and the 125 mL Erlenmeyer flask. His yes also
covered letting the 2D picture check skip kinds marked 3D-only, the additions each size needs in shared data, each
size joining its family's validator pack, and the family builders counting towards each model's source hash. One
more question came up while the flask was being added (question 6, below); he answered it the same day.

### The commits

- `fb68edf` Records Emil's choice.
- `7072fbc` Makes room for the sizes. A definition can be marked `threeDOnly`, and the 2D picture check skips such
  kinds; the frozen 2D catalogue counts in `compatibilityBaseline.test.ts` count the 2D catalogue only, and the 3D
  registry test holds every 3D-only kind to a model. `tools/blender/inventory_pack.ts` can name models no shipped
  technique uses yet, so a new size is checked with its family's pack. The source hash in `labeq/export.py` now
  covers the family builders (`equipment/_*.py`), where each size's row lives.
- `6e86eb4` The 100 mL beaker.
- `9d816dd` The 10 mL graduated cylinder.
- `a0a8110` The hot plate's deck takes the 100 mL beaker at runtime too (see question 6).
- `9b83e15` The 125 mL Erlenmeyer flask.
- This second half of the note, its pictures and the two bench scripts.

### Where each size's measurements come from

Each row names the catalogue it was taken from. Where that catalogue does not give a measurement, the row borrows
it from the nearest size already built, and the comment beside the row says which. No row was made by scaling
another.

- **100 mL beaker.** 50 mm across and 70 mm tall, as SCHOTT's DURAN low-form beaker with spout, cat. no.
  21 106 24 (DURAN laboratory glassware catalogue, p. 53; ISO 3819). The wall, floor, spout and print are the
  150 mL beaker's. The two older beaker rows now cite their catalogue numbers too; their models did not change.
  53,384 bytes, 7,371 triangles.
- **10 mL graduated cylinder.** A 14 mm tube with its rim 137 mm up and 0.2 mL divisions, as DURAN's 10 mL
  measuring cylinder, tall form, hexagonal base, class B, cat. no. 21 396 08 (p. 110). The catalogue gives neither
  wall nor foot, so the 1.3 mm wall, the foot, rim, floor and spout are the 25 mL cylinder's. Its numbers are
  printed narrower so they stay on the front of the thin tube, and every 1 mL line is long and numbered, since a
  0.2 mL scale has no 0.5 mL line. 49,984 bytes, 5,740 triangles.
- **125 mL Erlenmeyer flask.** 67 mm across the base and 114 mm tall, as Corning's PYREX 125 mL narrow-mouth
  flask with heavy-duty rim, cat. no. 4980-125, which takes a No. 5 stopper. DURAN makes no 125 mL flask, and
  neither catalogue gives this neck: its 28 mm outside is DURAN's 150 mL narrow-neck flask's (cat. no. 21 990 27,
  p. 56), the nearest size listed there, and the 2 mm neck wall, the neck's length, the wall and the floor are the
  250 mL flask's. 80,360 bytes, 12,867 triangles.

The beaker's and the flask's printed scales are rough and for looks only, as on their siblings, and stop a step
below the capacity. The cylinder's scale is a measuring scale and follows its 0.2 mL catalogue precision. None of
the three owns an attachment point of its own: no filling funnel seats in the 10 mL cylinder, and the stopper and
pH probe seats stay the 250 mL flask's.

`renders/S15_new_sizes_review.jpg` shows each new model's review render above its sibling's. Each render is framed
to fill its picture, so a pair is not to the same scale; the bench pictures below show them at true size.

### What each size was added to

All three are marked 3D-only, so none has a 2D picture. Otherwise each is known wherever its nearest sibling is.
Every change to shared data adds the new size to a list; no existing entry was altered.

- A definition in `src/equipment/catalog.ts`, as its sibling's but with its own capacity: the cylinder with
  0.2 mL precision, and the flask without the 250 mL flask's two seats.
- The sibling's roles in `src/domain/equipmentRoleRegistry.json`. The beaker is in the 150 mL beaker's 15 roles
  (16 lists, counting the beakers a titration may use for a pH probe). The cylinder is in 10 lists: the 8 that
  allow the 25 mL cylinder, and the 2 that rule it out (fixed-volume delivery and rinse water), so it is held to
  the same limits. The flask is in the 250 mL flask's 12.
- The attachment spots that take the sibling: the hot plate's deck for the beaker; the funnel stand's receiving
  spot and the ring stand's burette receiver for the flask; none for the cylinder, as no spot takes the 25 mL one.
  Each spot is changed in both of its lists (question 6).
- Its family's validator pack in `tools/blender/inventory_pack.ts`: the beaker and flask in pack 2, the cylinder
  in pack 1.
- The generated parts catalogue, `public/techniques-3d/catalogue.json`, rebuilt with `npm run practice3d:build`.

The question also named the capability manifest (`public/capabilities/v2/manifest.json`) as a generated list that
would change. It was not rebuilt: it was already six kinds behind before this stage, and rebuilding it would have
brought those unrelated kinds in too. It is listed under "Problems found" below, and was rebuilt after the stage
with Emil's yes (see "Follow-up: the capability manifest rebuilt").

### Question 6: each attachment spot is listed twice

Adding the flask turned up a gap in the plan. The parts check refused the flask under the funnel ("The selected
snap zone does not accept that equipment.") and in Dry and Weigh's starting state ("snapZoneId does not accept this
equipment definition"), although `src/domain/interactionZones.ts` already listed it there.

An attachment spot's list of what it accepts is kept in two places. `src/domain/interactionZones.ts` is read by the
3D bench and by the Studio's list of choices for a job. The owning item's own entry in `src/equipment/catalog.ts`
(its `snapZones`) is read by the runtime when a student sets something down, and by the technique validator. The
brief and question 3 named only the first.

Emil was asked, and answered "Add to both lists" (2026-11-16). The beaker's commit had the same gap: the hot plate's
deck took the 100 mL beaker on the bench but would have refused it at runtime. No part uses the deck yet, so nothing
failed; `a0a8110` fixed it. After the fix every attachment spot that names a new size names it in both lists.

### The parts library

The rebuilt parts catalogue offers each size in the jobs where its sibling is already a choice:

- 100 mL beaker: the 250 mL beaker in Transfer Liquid and in Filter a Precipitate, the reagent beaker in Hard-Water
  Calcium Carbonate Precipitation, and the sample portion in Measure Liquid Volume.
- 10 mL cylinder: the cylinder in Transfer Liquid and in Measure Liquid Volume.
- 125 mL flask: the 250 mL beaker in Transfer Liquid, the 250 mL beaker and the filtrate flask in Filter a
  Precipitate, and the filtrate flask in Dry and Weigh a Precipitate.

The Studio's count of jobs that offer a real choice went from 12 to 14 (the cylinder's and the flask's first
alternatives); the tests that list each job's kinds were updated to match.

`npm run c3d:check -- --parts` plays every part once as authored and once with each alternative swapped in. Every
line with a new size ends the same way as the part's own line:

- The beaker and the flask complete wherever their siblings do. Filter a Precipitate keeps its existing warning (at
  "Wet the paper", 5 mL of wash water leaves the bottle and nothing receives it), with or without them. Dry and
  Weigh stops at the oven door, as it does as authored (the drying oven door bug, C1); that is why the parts check
  exits 1 on purpose, as before.
- The 10 mL cylinder fails at the parts' own amounts, as it should. Both parts measure 20 mL, which it cannot hold:
  Transfer Liquid reports it overfull, and Measure Liquid Volume's first pour is refused. With 8 mL instead (a
  scratch script; nothing in the repository was changed), both parts complete with it, as one copy and as two. The
  acceptance test lists these two failure lines as expected.

### Checks

- `npm run typecheck`: clean.
- `npm run practice3d:check`: exit 0.
- `npm run c3d:check`: exit 0.
- Content check: 22 findings, the baseline. Compared finding by finding with the baseline's output; none is new.
- Model validator: `--pack 1` PASS (21 definitions), `--pack 2` PASS (24 definitions), 0 failures. Each new model's
  notes are the same kinds as its sibling's.
- Narrow tests, run alone with `npx vitest run --config vite.config.ts --pool=forks <files>`: the 3D registry,
  specialise, experiment edits, parts acceptance, hand warmer equipment and titration receiver tests, 67 passed.
  With the beaker, the visual catalogue test passed too, apart from its existing failure on
  `chromatography-chamber-open.svg`. `compatibilityBaseline.test.ts` does not load in that setup ("The URL must be of
  scheme file", at `src/test/bundledLabHarness.ts:159`) before any of its tests run, so the change to its counts in
  `7072fbc` was checked by reading only.
- 2D untouched: `git diff --stat 6e18658 HEAD -- src/player src/studio src/styles/app.css public/techniques
  public/labs public/labs-3d` prints nothing. No shipped 3D lab changed, so no test reads a changed lab.

Not run, under the repository's validation policy: the full test suites, the browser test matrices and any
performance measurement.

### The bench look

`S15_bench_share.mts` builds a share link: the shipped "Precipitate and Filter Calcium Carbonate" experiment
(`scripts/practice3d/experiments/intro-filtration-demo.json`) with the three new sizes added to its shelf and two
extra parts that give each one a real job, since the player refuses a share with a bench item no part uses. The 10 mL
cylinder measures 8 mL from a small portion in the 100 mL beaker, and the cylinder is then emptied into the 125 mL
flask. The link was opened in the 3D player from the local development server, in headless Chromium at 1536 x 864
in guided mode, and driven by `S15_bench_look.mjs` and two smaller passes for the close-ups. Nothing was written to
the repository, and no pass logged a page or console error.

- `renders/S15_bench_01_shelf.jpg`, with a 2x crop in `renders/S15_bench_shelf_crop.jpg`: the starting shelf. The
  10 mL cylinder stands at the right of the upper shelf, and the 100 mL beaker and 125 mL flask at the right of the
  lower shelf, among their full-size relatives.
- `renders/S15_bench_02_placed.jpg`: six vessels taken from the shelf to the bench through the Bench list (both
  cylinders, two beakers and both flasks), each set down in a clear spot.
- `renders/S15_bench_03_flask_carried.jpg`: the 125 mL flask lifted with the Bench list's Move… and the arrow keys;
  the player says "Release to set down".
- `renders/S15_bench_04_beaker_100ml.jpg`, `S15_bench_05_cylinder_10ml.jpg`, `S15_bench_06_flask_125ml.jpg`: each
  new size up close with Examine, beside a neighbour (the 10 mL cylinder beside a 150 mL beaker and the 125 mL
  flask). The Examine card gives each the right name, capacity and contents, and the cylinder its 0.2 mL precision.

What the pictures show: on the shelf and on the bench each new size reads as the small member of its family, next
to its sibling, and the cylinder's printed scale is legible up close. Two things are not faults of the models. On
the dark bench theme, clear glass seen from above looks dark, because the dark bench shows through it; S12's
light-bench pictures show the same glass clear. And the in-hand picture is the keyboard carry, not a mouse drag: two
scripted mouse presses on the flask landed beside it after the view had been reset. The mouse and the keyboard use
the same carry, so this was not chased further.

### Problems found, not fixed

Each of these is outside what the stage was asked to change, or needs Emil's say.

1. **Withdrawn: Transfer Liquid's cylinder and its 20 mL sample are not a gap.** This item first said that
   Transfer Liquid gives no capacity warning for its cylinder, and suggested adding
   `{ itemId: CYLINDER, slots: ["transferVolumeMl"] }` to its `capacity` in
   `scripts/practice3d/parts/transfer.mjs`. Emil said yes to that fix; reading how the limits are used showed it
   would change nothing anyone sees, so it was not made. The 20 mL sample exists only when the part is played
   alone, and there the parts check already reports the cylinder overfull from what it starts holding ("The
   graduated cylinder holds 10 mL, but it starts with 20 mL", from `capacityProblems` in
   `src/studio3d/experiment/specialise.ts`); the new line would only repeat it. In an experiment the Studio uses the
   `transfer-3d` version, which drops the sample amount: its cylinder holds what Measure Liquid Volume measured, and
   that part's limit is already tied to the cylinder, so the Studio warns there.
2. **Fixed after the stage: each attachment spot was listed twice** (question 6). Since `b11eb8a` the catalogue
   copies each spot's kinds from `interactionZones.ts`; see "Follow-up: one list for attachment spots" below.
3. **The parts check keeps an item's written name after a swap.** With the 10 mL cylinder in Measure Liquid
   Volume it reports "The 25 mL graduated cylinder holds 10 mL", because the part's own text names the 25 mL one.
   The finding is right; only the name is stale.
4. **Fixed after the stage: the capability manifest was six kinds behind**, from before this stage (see "What
   each size was added to"). It lists only items that have a 2D picture (`chemistryEquipmentCapabilitySources`, in
   `src/domain-packs/chemistry/capabilitySources.ts`), so the three 3D-only sizes never enter it. Since `fadde4e` it
   is current; see "Follow-up: the capability manifest rebuilt" below. (Corrected 2026-11-27: it did not stay current.
   See "Since: the manifest drifted again" at the end of that follow-up.)
5. **The 2D Studio would offer the 3D-only kinds.** Its "add equipment" list (`src/studio/TeacherStudio.tsx`)
   lists the whole catalogue, so the three new sizes appear there with no 2D picture. Recorded only, under the rule
   that 2D is not considered.
6. **Fixed after the stage: the older cylinders were shorter than DURAN's.** The 25 mL cylinder was 150 mm tall
   against DURAN's 167 mm, and the 100 mL one 212 mm against 256 mm, with no source for either, so beside the
   10 mL cylinder (DURAN's 137 mm) the three did not look like one set. Since `8261225` both follow DURAN's tall
   form; see "Follow-up: the older cylinders at DURAN's height" below.
7. **On the funnel stand the 125 mL flask's mouth sits about 15 mm below the funnel's stem tip**, where the 250 mL
   flask's neck takes the stem (the 250 mL beaker sits lower still). The filtrate still lands in it; the gap is
   only seen.
8. **The older models' recorded source hashes predate `7072fbc`.** The hash now covers the family builders, so
   each shipped model's hash moves when it is next rebuilt. The validator compares a model's data with the
   registry, not with its source, so nothing fails meanwhile.
9. **Existing test failures seen in passing**: the visual catalogue test on `chromatography-chamber-open.svg`, and
   `compatibilityBaseline.test.ts` not loading (see "Checks"). Neither involves these sizes. The second stops in
   shared test code, `src/test/bundledLabHarness.ts:159`, which turns `new URL("../../public/", import.meta.url)`
   into a file path; in this test setup that URL is not a file URL.

## Follow-up: one list for attachment spots

On 2026-11-18 Emil asked to carry on with the recommendations "while considering sustainable development of
lab_studio". Problem 2 is fixed in `b11eb8a`.

What changed:

- `src/equipment/catalog.ts` declares each of its 46 attachment spots as `spot(id, label, x, y)`. The `spot` helper
  copies the kinds the spot accepts from the zone with the same id in `src/domain/interactionZones.ts`, and stops
  the app loading if there is no such zone. The catalogue no longer writes those lists itself, so a new size that a
  spot should take is added in `interactionZones.ts` only. The comment about weighing a dry filter paper moved
  with its list.
- A comment above the zone list in `interactionZones.ts` says it is the one place.
- A new test, `src/equipment/__tests__/attachmentSpots.test.ts`, checks that every zone is declared on the item
  that owns it, that every catalogue spot (apart from each item's automatic bench zone) has its zone's owner and
  kinds, that no spot id is used twice, and that the catalogue holds a copy of each list, not the same array.
- The content check reads `catalog.ts` as text. Its pattern for catalogue spots now looks for `spot("id"`
  (`scripts/checkContentConsistency.mjs`), so it does not silently match nothing.

Why this direction and not the other: the zone list holds more (the owner, how the item sits, how many fit), the
3D models' anchors are keyed by its ids, and the content check already treats it as the authority. Before the
change the two lists agreed exactly: the same 46 spots, the same owners, the same kinds in the same order.

Nothing the app sees changed. The equipment catalogue and the zone list, loaded in Node and written out as JSON,
are byte-identical before and after (87 definitions, 85,246 characters).

A slip caught on the way: the moved comment first went inside the `zone(...)` call, between the owner and the list.
The content check's text pattern for zones would then have skipped the balance pan, and said nothing, because no
composite uses that spot. The comment now sits above the call, as the file's other comments do, and both text
patterns find all 46 spots.

Checks on 2026-11-18: `npm run typecheck` clean; `npm run practice3d:check` 0; `npm run c3d:check` 0;
`c3d:check -- --parts` output identical to the S15 run (it exits 1 on purpose, for the oven door, C1); the content
check 22, the same findings as the baseline; the model validator exit 0; narrow tests (`attachmentSpots`, the hand
warmer equipment, domain validation) 35 passed. No shipped file changed. Not run, under the repository's
validation policy: the full test suites and the browser test matrices.

## Follow-up: the older cylinders at DURAN's height

On 2026-11-18 Emil answered "Yes, move both" to "Move the older 25 mL and 100 mL cylinders to DURAN's tall-form
heights?" (problem 6). `8261225` does it.

Both now follow the catalogue page the 10 mL cylinder already cites: the SCHOTT DURAN laboratory glassware
catalogue, p. 110, measuring cylinders, tall form, hexagonal base, class B. The 25 mL one is cat. no. 21 396 14,
167 mm high and 21 mm across; the 100 mL one is cat. no. 21 396 24, 256 mm high and 29 mm across. The page gives
no wall thickness and no foot, so the walls, the feet, the scales and the spouts are what the models already had.

What changed:

- The 25 mL cylinder's rim went from 150 mm to 167 mm. Its tube was already DURAN's 21 mm and stays, with its
  18.4 mm bore. The rim height lives in `_fits.CYLINDER_25`, which its row in `_cylinders.py` reads.
- The 100 mL cylinder's tube went from 30 mm to 29 mm (its bore from 26.8 mm to 25.8 mm, the 1.6 mm wall kept)
  and its rim from 212 mm to 256 mm. Its graduations are placed from the bore, so with the narrower bore each mark
  sits slightly higher.
- The height at which the hand holds each one (the registry's grip) rose with it: from 95 to 106 mm, and from 130
  to 157 mm.
- Both rows and both modules' descriptions now cite the catalogue numbers and say what the sizes were before.
- The funnel that sits in the 25 mL cylinder's mouth is placed from the same rim height, so its seat rose 17 mm,
  from 95.1 mm to 112.1 mm above the bench. The funnel model is unchanged. Its stem now ends about 10 mm above the
  25 mL line; before, it reached about 7 mm below it, into the liquid of a full cylinder.
- The builder's list of review renders gains the 25 mL cylinder with its funnel seated (`build_equipment3d.py`).
  That list makes review pictures only.
- Measure Liquid Volume refuses the 100 mL cylinder because the 155 mm dropping pipette cannot reach its liquid
  (Emil, 2026-10-10). The reason it gives said a 20 mL level is 166 mm below the rim; it now says 209 mm. That
  sentence is part of the parts library, so `public/techniques-3d/catalogue.json` changed in that one string and
  in its version, which is a hash of the content.

The 25 mL cylinder stays within the pipette's reach. A 20 mL level is now 84 mm below the rim (it was 67 mm), and
the lowest line the part uses, 5 mL, is 140 mm down (it was 123 mm). At that line about 15 mm of the pipette still
stands above the rim, against 33 mm before.

Shipped files changed: the two models with their data files and thumbnails, the registry, and the parts library.
No experiment document changed (`public/labs-3d/` is untouched), so the four shipped experiments' fingerprints
hold.

Pictures:

- `renders/S15_cylinders_tall_form.jpg`: the cylinders side by side at true scale (the 10 mL one, the 25 mL one
  before and after, the 100 mL one before and after), with faint rules at DURAN's 137, 167 and 256 mm.
- `renders/S15_cylinders_tall_form_review.jpg`: the builder's review renders of both, old and new, and the 25 mL
  cylinder with the funnel seated.
- `renders/S15_cylinders_bench_100ml.jpg`: Paper Chromatography in the 3D player, past its teacher setup page,
  with the 100 mL cylinder and the water chamber brought to the bench through the Bench list. The cylinder stands
  behind the Sink waste beaker, which hides its foot from this camera; the bench keeps 10 mm between any two
  items, so it is behind the beaker, not in it.
- `renders/S15_cylinders_bench_25ml.jpg`: Precipitate and Filter Calcium Carbonate, with the 25 mL cylinder and
  the funnel brought to the bench; the player accepts step 1 ("The cylinder stands on the bench.").

Both labs were opened from the local development server in headless Chromium at 1536 x 864, in guided mode,
driven by a scratch script; nothing was written to the repository. There were no page or console errors.

Checks on 2026-11-18: the model validator, pack 1 and all packs, exit 0; `npm run typecheck` clean;
`npm run practice3d:check` 0; `npm run c3d:check` 0 (with only the sulfate experiment's known warning at "Wet the
paper", C2); `c3d:check -- --parts` output identical to before the move (it exits 1 on purpose, for the oven door,
C1); the content check 22, the same findings as the baseline. Narrow tests: the registry, shelf places, bench
layout, pour animation, model abilities, part specialising and acceptance files, 60 passed; then the parts
library, share links and the four experiments' fingerprints, 34 passed. Seat A's equipment rules say the registry
test runs only when asked; it ran here as one of the narrow files. Not run, under the repository's validation
policy: the full test suites and the browser test matrices.

## Follow-up: the capability manifest rebuilt

On 2026-11-18 Emil answered "Yes, rebuild it" to "Rebuild the capability manifest to add the six older items it is
missing?" (problem 4). `fadde4e` runs `npm run capabilities:generate`.

The rebuilt `public/capabilities/v2/manifest.json` adds six entries, 137 to 143, and nothing else: the 1 L and 2 L
distilled water bottles, the heat-safe pad, the sink, and the 1 L reagent and sample bottles. Earlier work added
them to the equipment catalogue without regenerating this list. Every existing entry is unchanged, and so is
everything else in the file, its generation date included. It is byte-identical to the scratch copy generated
earlier the same day, before the cylinder move, which does not touch it. The three 3D-only sizes are not in it, as
it lists only items with a 2D picture.

Checks on 2026-11-18: `npm run capabilities:check` reported drift before and reports the manifest current after;
`npm run typecheck` clean; the content check 22, the same findings as the baseline. The one test that reads the
shipped manifest, `src/platform/capabilities/__tests__/capabilities.test.ts`, passed. Not run, under the
repository's validation policy: the full test suites and the browser test matrices.

### Since: the manifest drifted again (noted 2026-11-27)

The fidelity review of S00-S20 found the manifest out of date (its H1), and `capabilities:check` failing. The S19
commit `bd432f8` gave the foam cup calorimeter the ability `"pourable"` in the equipment catalogue, and the manifest
was not regenerated. On the review's recommendation, recorded in `DECISIONS.md`, `npm run capabilities:generate`
added that one line (`131ceea`), and `capabilities:check` exits 0 again. The plan folder's `WORKING_RULES.md` and the
S19 brief now list `capabilities:check` among the checks for each pack, so a catalogue change cannot leave it behind
unnoticed.
