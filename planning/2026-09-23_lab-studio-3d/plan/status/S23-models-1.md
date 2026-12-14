# S23-models-1 Models for the catalogue items without one
State: in progress
Owner: cloud session (branch claude/c3d-s23-models-1), started 2026-12-14 12:40 UTC
Updated: 2026-12-14 13:25 UTC
Seat: cloud  branch claude/c3d-s23-models-1
Base commit: fe7e6dd
Last commit: none yet
Next step: look at each model's full review render as the background queue finishes it, then commit the models in small groups
In flight: the full-quality review renders of the 14 models, one at a time in the background (about 10 minutes each)
Waiting on: nothing

## Done so far

- Confirmed the 14 against `src/equipment/catalog.ts` and `registry.json`: all 14 are catalogue items with no
  registry entry. Two more catalogue items have none, `distilled-water-bottle-1l` and `-2l` (the stock bottle
  variants), and fail pack 5's validation for it; they are added too, as the same glass stock bottle at 1 L and 2 L.
- Wrote a generator module for each of the 14 and the two bottles. The wire gauze, the locked syringe and the two
  brass items are used by no technique the inventory evaluates, so `inventory_pack.ts` names them with the pack of
  their family (2, 9 and 3), as it already does for the S15 glassware.
- Moved shapes that a new model shares with an existing one into helpers instead of copying them: the foam cup and
  cover (`_foam_cups.py`), the syringe and nail (`_syringes.py`), the watch glass (`_watch_glass.py`), the hot plate
  stirrer's sizes (`_fits.py`), and the bottles' name writing (`_bottles.write_name`). Each existing model so changed
  was rebuilt and its `meta.json` compared: only the `sourceHash` line differs.
- One new viewer material, `Marble calcite` (role `plastic-opaque`), for the marble chips.

## Questions for Emil

None.

## Log

- 2026-12-14 12:40 UTC: started, under Emil's standing instruction of 2026-11-24 ("Do not ask questions for new 3d
  model, go ahead with it").
- 2026-12-14 13:25 UTC: all 16 modules build, pack and validate; full review renders running.
