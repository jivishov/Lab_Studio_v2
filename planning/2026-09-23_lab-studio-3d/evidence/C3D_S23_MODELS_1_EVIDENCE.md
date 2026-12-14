# S23-models-1: models for the catalogue items without one

Written 2026-12-14 by a Claude Opus 5.5 cloud session, package S23-models-1 of `plan/GROWTH_PLAN.md` section 7, on
branch `claude/c3d-s23-models-1` (built on pull request #1 and the S21-prep-blender branch).

## In short

All fourteen items, and two more found missing on the way, now have a 3D model in the registry. Ten landed first.
The last six were held back for a while, because giving them a model widens what the Studio's parts library offers
teachers, which is a shipped file; they landed once the decision came (below), with the part sheets leaving out the
offers that would be wrong.

## What was checked first

All 14 items of the list are in `src/equipment/catalog.ts` and had no entry in `registry.json`. Two more catalogue
items had none either and made pack 5's validation fail before this work: `distilled-water-bottle-1l` and
`distilled-water-bottle-2l`, the stock bottle variants the catalogue makes from `stockBottleVariants.json`. They were
added as the same glass stock bottle at 1 L and 2 L.

Four items are used by no technique the inventory evaluates, so the validator could not check them. They now join
the pack of their family in `tools/blender/inventory_pack.ts`, as the S15 glassware does: the wire gauze pack 2
(the heating parts), the two brass items pack 3 (where `brass-spectrophotometry` falls in the technique catalogue's
order), and the locked syringe pack 9 (the syringe's).

## The models

Sizes are real millimetres. "Drawn" means a common real size chosen by eye from the real object, not a catalogue
figure; every module says which of its sizes are which.

| Model | What it is based on | GLB | Budget | State |
|---|---|---|---|---|
| magnetic-stir-bar | the common 25.4 x 7.9 mm PTFE stir bar with a pivot ring | 15,772 | 250,000 | landed |
| wire-gauze | a 125 mm square school gauze, 75 mm ceramic centre, 0.4 mm wire at 2.5 mm pitch (wires straight, not woven) | 37,212 | 250,000 | landed |
| permanent-marker | a chisel-tip marker, 13 mm barrel, 136 mm uncapped, blank label band | 17,816 | 250,000 | landed |
| stopwatch | a school stopwatch, 68 x 78 x 18 mm, lanyard; blank window, `teacher-prepared-reading` | 36,296 | 600,000 | landed |
| wooden-calorimeter-cover | the foam cup calorimeter's own cover (88 mm disc, 9 mm hole 16 mm off centre) | 21,392 | 250,000 | landed |
| marble-chips | a heap of 22 crushed white marble chips, 9 to 15 mm, from a fixed seed | 19,896 | 250,000 | landed |
| data-collection-interface | a handheld logger, 190 x 125 x 26 mm, 130 x 76 mm screen, four sockets; blank screen, `teacher-prepared-reading` | 39,448 | 600,000 | landed |
| luer-lock-syringe-locked | the existing 60 mL syringe with the existing 8d nail through its plunger rod | 127,064 | 250,000 | landed |
| brass-color-depth-comparison | a white comparator stand: base, backboard, a rack for two 16 mm tubes, a 0 to 150 mm scale | 51,372 | 250,000 | landed |
| brass-fume-hood-digestion | a two-foot benchtop fume hood (610 x 560 x 900 mm) with an empty 250 mL beaker under a watch glass | 170,928 | 250,000 | landed |
| polystyrene-cup-8oz | the foam cup calorimeter's own 8 oz cup | 37,228 | 250,000 | landed (second step) |
| hand-warmer-calorimeter | a support stand with a 380 mm base for the hot plate stirrer and a 70 mm ring for the cup | 42,760 | 250,000 | landed (second step) |
| rubbing-alcohol-bottle | a 250 mL white polyethylene bottle, "RUBBING ALCOHOL" printed | 109,936 | 250,000 | landed (second step) |
| unknown-acid-bottle | the 250 mL reagent bottle, as the 2D lab draws it, "Unknown acid" on the spot | 115,976 | 250,000 | landed (second step) |
| distilled-water-bottle-1l | the 1000 mL sample bottle's size, "Distilled water" on the spot | 134,236 | 250,000 | landed (second step) |
| distilled-water-bottle-2l | a 2000 mL GL 45 bottle, 136 mm across, "Distilled water" on the spot | 146,968 | 250,000 | landed (second step) |

The pack totals are all under 4 MB (the largest, pack 4, 2,608,836 bytes).

Choices worth knowing:

- **No contents.** The cup, stand and bottles carry fill profiles; nothing liquid or solid is drawn in any model. The
  hood's beaker and the comparator are empty: the brass solution and the two compared solutions are runtime state.
  The two colour-depth tubes are their own test tube instances in the lab, so the comparator has none.
- **The marble chips are the sample itself.** The catalogue gives the definition no capacity, so the model is a heap
  of chips. It looks the same however much the runtime says is left; the mass is read only from the balance.
- **Labels.** Only what is always true of the definition: capacities, a millimetre scale, and a reagent name where
  the definition always holds that reagent ("Distilled water", "Rubbing alcohol", "Unknown acid"; no strength or
  identity of the acid). The marker's label band is blank.
- **Displays.** The stopwatch's window and the interface's screen use the existing `teacher-prepared-reading` policy:
  blank unless the step that reads them has a reading the teacher prepared. No new policy was added.
- **One new viewer material**, `Marble calcite` (role `plastic-opaque`), in `labeq/materials.py` and
  `viewerMaterials.json`. Everything else reuses existing materials.
- **The hand-warmer stand's fill profile** is the inner cup's, where the nested cups sit, as the catalogue gives the
  assembly the cups' 237 mL. Liquid would show only once the runtime records water, which the 2D lab adds after the
  cups are in.

## Shared shapes, not copies

Where a new model is an existing model's part, the shape moved into a helper and both use it: `_foam_cups.py`
(foam-cup-calorimeter, the cup, the cover, the stand's places), `_syringes.py` (luer-lock-syringe, locking-nail, the
locked syringe), `_watch_glass.py` (watch-glass, filter-paper's sizes, the hood's cover), `_fits.HOT_PLATE_STIRRER`
(hot-plate-stirrer, the stand), `_stand.py` taking another stand's sizes, and `_bottles.write_name` (distilled water,
propanol and the new bottles). Each of the eight existing models whose module changed (distilled-water-bottle,
filter-paper, foam-cup-calorimeter, hot-plate-stirrer, locking-nail, luer-lock-syringe, propanol-bottle,
watch-glass) was rebuilt and its `meta.json` compared with the committed one: identical but for `sourceHash`. Only
that line is committed for them; their GLBs and thumbnails are untouched. As the S21 note says, every other model's
hash was already stale and is more so now (any helper or `labeq` change moves them all); they were not rebuilt.

## The six that changed the parts library

The Studio's parts library offers, for each job, every kind whose model passes its checks (`specialise.ts`,
`kindsPassing`), so a new model can widen what a teacher may choose with no code change. With the six in the
registry, `public/techniques-3d/catalogue.json` would have offered the rubbing alcohol bottle, the unknown acid bottle
and the 2 L water bottle for about 30 bottle jobs, the 1 L and 2 L water bottles for the qualitative tests' vial of
solid, and the 8 oz cup and the hand-warmer stand as the equilibrium parts' stock beaker; and three dilution parts
would have offered a 250 mL bottle for a 500 mL wash bottle, which the build refuses. So the ten that change nothing
landed first and the six were held back with a question.

The answer (passed on 2026-12-14 by the session that started this package, under Emil's standing instruction of
2026-11-24, "Do not ask questions for new 3d model, go ahead with it"): land the six, and have the part sheets leave
out the wrong offers and keep the physically right ones. The sheets already had the rule for it: a kind is left out
where its model has a contents name written on it that is not what the job's item holds (`printedLabel`). A helper,
`printedLabels` in `scripts/practice3d/common.mjs`, names what the new bottles have written on them.

**Added (eight offers), each a bottle of the liquid the model's label names:**

- the 2 L distilled water bottle for the water in dilution (wash bottle), measured-dilution (wash bottle),
  measured-dilution-molar (wash bottle), dissolving (water bottle), equilibrium-mixture (first liquid, distilled
  water), calorimeter-calibration and temperature-change (water bottle). Each of those jobs already offered the 500 mL
  distilled water bottle;
- the unknown acid bottle for the indicator titration's bottle of acid, which holds "acetic acid of unknown
  learner-facing concentration": "Unknown acid" is true of it.

**Left out, with the reason the Studio shows:**

- the rubbing alcohol bottle from every job it would have joined (26 jobs in the catalogue): none holds rubbing alcohol;
- the unknown acid bottle from every other job (27), including the pH-curve titration (a teacher-assigned beverage),
  the drop-count practice (0.10 M HCl, a known acid), the equilibrium stress reagents (iron(III) nitrate, 0.10 M HCl)
  and every water, sample, stock and standard bottle;
- the 2 L water bottle from every job whose item is not water (23: samples, stocks, standards, acids, the indicator,
  95 % ethanol, the titration analytes, and the four qualitative tests' vial of solid sample), and the 1 L water
  bottle from those four vials;
- the 8 oz cup as the equilibrium mixtures' stock beaker ("a foam cup is a calorimeter's, not a vessel to make up and
  keep a stock in") and the hand-warmer stand ("the calorimeter stand is fixed apparatus, not a beaker").

The catalogue changes only by those offers, the new exclusions and its version stamp (`catalogue-fnv1a-bc5ee6a5` to
`-070b2b43`). The 1 L water bottle is offered nowhere: the jobs that offer the 500 mL bottle do not pass it.

## Commands

From the repository, with `$S` a scratch folder outside it:

```
export PATH=/opt/node24/bin:$PATH
python3 -m venv $S/bpyenv && $S/bpyenv/bin/pip install "bpy==5.2.2"
npm install                                   # gives node_modules/gltfpack (1.3)
$S/bpyenv/bin/python tools/blender/build_equipment3d.py -- --only <ids> [--review --preview]
python3 tools/blender/pack_models.py --only <ids>
npm run c3d:costs
python3 tools/blender/validate_equipment3d.py --pack <n> [--only <ids>]
```

## Review renders

Every model's `--review` render was looked at, at the pipeline's `--preview` sample count (64 samples, the same scene
and 1200 x 1500 frame). A full 384-sample review of the stir bar ran over 13 minutes on the 4 CPUs without finishing,
so sixteen would have taken four hours or more. The committed thumbnails are full quality (160 samples). Changes made
from the reviews: the marble heap was packed tighter, its chips made less regular and its material duller, and the
stopwatch's case made black with a dark grey face (it read as a pale tag).

## Checks

- `validate_equipment3d.py`: packs 1, 2, 3, 4, 5, 6, 8 and 9 pass in full (pack 5 failed before this work, on the two
  water bottles).
- `npx tsc -p tsconfig.app.json --noEmit`: clean.
- `npm run practice3d:build`, then `npm run practice3d:check`: exit 0.
- `npm run c3d:check`: exit 0, every shipped experiment completing as before.
- The golden update (`UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts`): `golden/labs.json` unchanged, so no
  shipped experiment's fingerprint moved.
- Tests run at the starting session's request: catalogue, connections, acceptance and goldenLabs, 42 passed. The
  acceptance test pins every part-and-kind pairing it judges; it now names the eight new offers, each of which plays to
  the end.
- `npm run c3d:costs:check`: current.
- `git diff --stat fe7e6dd -- src/player src/studio src/styles/app.css public/techniques public/labs src/runtime
  src/domain src/equipment`: empty.
- Not run: the registry test (`equipment3dRegistry.test.ts`, updated to name the sixteen) and every other test.
- No browser look: no shipped 3D lab uses any of these items, so no bench shows them, and the brief forbids wiring
  them into an experiment.
