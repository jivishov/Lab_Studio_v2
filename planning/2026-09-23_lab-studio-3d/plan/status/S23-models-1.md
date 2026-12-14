# S23-models-1 Models for the catalogue items without one
State: ready to merge
Owner: cloud session (branch claude/c3d-s23-models-1), started 2026-12-14 12:40 UTC
Updated: 2026-12-14 18:55 UTC
Seat: cloud  branch claude/c3d-s23-models-1
Base commit: fe7e6dd
Last commit: see git log, "[S23-models-1] Land the six held models; the part sheets leave out the offers that are wrong"
Next step: Emil reviews pull request #9
In flight: nothing
Waiting on: nothing

## Done so far

- Confirmed the 14 against `src/equipment/catalog.ts` and `registry.json`; found two more without a model,
  `distilled-water-bottle-1l` and `-2l`, and modelled them too.
- A generator module for each of the 16, on `labeq` and shared helpers; shapes shared with existing models moved into
  helpers (`_foam_cups`, `_syringes`, `_watch_glass`, `_fits.HOT_PLATE_STIRRER`, `_stand` sizes, `_bottles.write_name`),
  the eight existing models so changed rebuilt identical but for `sourceHash`.
- All 16 models built, review-rendered, packed and in the registry. One new viewer material, `Marble calcite`.
- With the last six in the registry the Studio's parts library would offer them for about 30 jobs. The part sheets
  now leave out every offer whose bottle has a name written on it that is not what the job's item holds, and the cup
  and the calorimeter stand as a stock beaker. Eight offers are added, each one physically right (listed in the
  evidence note). `public/techniques-3d/catalogue.json` changes only by those offers, their exclusions and its version.
- Checks: packs 1 to 6, 8 and 9 validate in full; type-check; `practice3d:check`; `c3d:check` (every shipped
  experiment as before); the golden update changes no fingerprint; the tests catalogue, connections, acceptance and
  goldenLabs pass (the acceptance list names the eight new offers, each of which plays to the end).

## Questions for Emil

None open. The question about the six held models was answered as below.

## Decisions

- 2026-12-14: land the six held models and have the part sheets leave out the wrong offers, keeping the physically
  right ones. Taken under Emil's standing instruction of 2026-11-24, "Do not ask questions for new 3d model, go ahead
  with it", as passed on by the session that started this package, which followed this package's own recommendation.
  It was not a fresh answer from Emil; the pull request lists each offer added and left out for his review.

## Log

- 2026-12-14 12:40 UTC: started, under Emil's standing instruction of 2026-11-24 ("Do not ask questions for new 3d
  model, go ahead with it").
- 2026-12-14 13:25 UTC: all 16 modules build, pack and validate; review renders running.
- 2026-12-14 14:20 UTC: reviews done. `practice3d:check` fails with the six; they are held back.
- 2026-12-14 14:45 UTC: ten models committed and pushed; evidence written; question asked in pull request #9.
- 2026-12-14 18:40 UTC: the starting session passed on the answer (the decision above).
- 2026-12-14 18:55 UTC: the six landed with the part sheets' exclusions; all checks pass.
