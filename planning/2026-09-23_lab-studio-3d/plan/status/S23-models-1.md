# S23-models-1 Models for the catalogue items without one
State: waiting for Emil
Owner: cloud session (branch claude/c3d-s23-models-1), started 2026-12-14 12:40 UTC
Updated: 2026-12-14 14:45 UTC
Seat: cloud  branch claude/c3d-s23-models-1
Base commit: fe7e6dd
Last commit: see git log, "[S23-models-1] Evidence note and status"
Next step: Emil's answer to the question below; then build the six held models, add the sheets' `tooSmall` and any exclusions he wants, regenerate with `npm run practice3d:build`, and check
In flight: nothing
Waiting on: Emil, the question below

## Done so far

- Confirmed the 14 against `src/equipment/catalog.ts` and `registry.json`; found two more without a model,
  `distilled-water-bottle-1l` and `-2l`, and modelled them too.
- A generator module for each of the 16, on `labeq` and shared helpers; shapes shared with existing models moved into
  helpers (`_foam_cups`, `_syringes`, `_watch_glass`, `_fits.HOT_PLATE_STIRRER`, `_stand` sizes, `_bottles.write_name`),
  the eight existing models so changed rebuilt identical but for `sourceHash`.
- Ten models landed in the registry: magnetic-stir-bar, wire-gauze, permanent-marker, stopwatch,
  wooden-calorimeter-cover, marble-chips, data-collection-interface, luer-lock-syringe-locked,
  brass-color-depth-comparison, brass-fume-hood-digestion.
- Six built, reviewed and held back: polystyrene-cup-8oz, hand-warmer-calorimeter, rubbing-alcohol-bottle,
  unknown-acid-bottle, distilled-water-bottle-1l, distilled-water-bottle-2l.
- One new viewer material, `Marble calcite`. Validation, type-check and `practice3d:check` as in
  `../../evidence/C3D_S23_MODELS_1_EVIDENCE.md`.

## Questions for Emil

1. With a model, the six held items become kinds the Studio's parts library offers, which changes the shipped
   `public/techniques-3d/catalogue.json`: the two 250 mL bottles and the 2 L water bottle for about 30 bottle jobs,
   the 1 L and 2 L bottles for the qualitative tests' sample vial, and the 8 oz cup and the hand-warmer stand as the
   equilibrium parts' stock beaker. Recommended: land the six, and in the same change have the part sheets leave out
   the offers that are wrong (the stand and the cup as a stock beaker; the 250 mL bottles where 500 mL is needed,
   which the build already demands), accepting the rest as new choices. (Recommended)
   Or: keep the six out of the registry until a package decides each offer.

## Log

- 2026-12-14 12:40 UTC: started, under Emil's standing instruction of 2026-11-24 ("Do not ask questions for new 3d
  model, go ahead with it").
- 2026-12-14 13:25 UTC: all 16 modules build, pack and validate; review renders running.
- 2026-12-14 14:20 UTC: reviews done. `practice3d:check` fails with the six; they are held back.
- 2026-12-14 14:45 UTC: ten models committed and pushed; evidence written; waiting for Emil on the six.
