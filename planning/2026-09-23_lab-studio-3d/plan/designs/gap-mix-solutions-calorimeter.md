# Gap G4: mix a measured second solution into the calorimeter

Written 2026-12-14 by package S24-parts-1. For Emil to answer. Needed by `enthalpy-of-neutralization.md`.

**Update, answers of 2026-12-15: the runtime addition is built.** Emil approved both recommendations on 2026-12-15
(one value, one helper). `src/runtime/reducer.ts` now reads `thermalResponseMode: "reaction"` on the transfer verb's
liquid pour: after the two liquids' temperatures are averaged as before, the cup gets the same curve a tipped-in solid
gets, from the averaged temperature, and is left at the curve's last temperature. The curve-writing lines are one
helper, `withTemperatureResponse`, that the dissolution branch and the new branch both call; the dissolution branch
writes exactly what it wrote before (no golden fingerprint changed, and `c3d:check` prints the same lines). A pour
without the value is unchanged. The runtime test is `src/runtime/__tests__/reactionPour.test.ts`. The parts-library
work below follows in its own commit.

## What is missing, in plain words

In the enthalpy of neutralization, the student measures 50.0 mL of acid into the foam cup, reads its temperature,
then pours in 50.0 mL of base. The two react and the temperature climbs about 6 °C. The student reads the highest
temperature and works out the heat from the whole 100 g of solution.

The parts library cannot do this, and the reason is in the runtime, not in the parts. In `src/runtime/reducer.ts` a
calorimeter's temperature curve (the rise, the turn and the slow cooling the probe shows) is made only when a weighed
**solid** is tipped in (`thermalResponseMode: "dissolution"`, the branch near line 3742). Pouring a **liquid** into the
cup only averages the two liquids' temperatures (the branch near line 3849), which is right for the calibration's
hot and cool water but gives no reaction heat: acid and base at 20 °C mix to 20 °C. So no part can pour the base in
and see the temperature rise.

The draft shows it. It composes, with the base bottle in the job meant for the weighing boat, but the automatic player
stops at "Tip the solid in": the step tips the whole 250 mL base bottle into the cup, and the runtime refuses it
("That pour would overflow the target container").

## What would change in shared code (each an addition)

1. **`src/runtime/reducer.ts`, the liquid pour.** Add one opt-in value, `thermalResponseMode: "reaction"`, read only
   on a measured-liquid pour into a vessel. When it is set, after the two liquids' temperatures are averaged as
   today, the runtime makes the same temperature curve the dissolution branch makes, with the same function
   (`generateTemperatureResponse` in `src/runtime/calculations.ts`) and the same settings (`idealPeakTemperatureC`,
   `responseSeed`, `lagSeconds`, `peakTimeS`, `coolingTimeConstantS`, `noiseAmplitudeC`, `precisionC`,
   `dataSeriesId`, `dataSeriesLabel`), starting from the averaged temperature, and leaves the cup at the curve's last
   temperature. A pour without the value behaves exactly as now, so no shipped experiment changes.

   The few lines that write the curve as a data series would then be needed in two places. To keep one copy, they
   would move into a small helper that the solid branch and the new liquid branch both call. That move changes no
   behaviour, but it does touch the existing solid branch; say if you would rather have the lines written twice.

2. **No new atom.** `atom.transfer.measured-liquid` already pours a measured liquid into the foam cup (its
   `receiving-vessel` role lists `foam-cup-calorimeter`), as Find a Calorimeter's Heat Capacity pours its hot water.
3. **No change to `src/domain`.** The validation does not check `thermalResponseMode`.
4. **A runtime test** in `src/runtime/__tests__/` for the new value: the curve is made from the averaged temperature,
   and a pour without the value is unchanged.

## The parts-library work that would follow (no shared code)

A variant of Measure a Temperature Change, made from the same module as Collect a Gas and Read its Volume is made
from Collect a Gas in a Syringe: Mix Two Solutions in a Calorimeter. The student measures the first solution in the
cylinder and pours it into the cup, stirs, reads the starting temperature, measures the second solution in the same
cylinder and pours it in at once (the new reaction pour), finds the highest temperature, and works out the change and
the heat from both volumes: ((first + second) × 1.00 g/mL × 4.184 + the cup's heat capacity) × the change. Both
solutions start at the same temperature, as the design leaves out averaging two starting temperatures. Calculate from
Earlier Results (G1) then works out ΔH per mole from the heat; the enthalpy draft already has that step.

## Questions for Emil

1. Add `thermalResponseMode: "reaction"` to the runtime's liquid pour, as above? **Recommended: yes.** It is the only
   thing that stands between the enthalpy experiment and wave 4, and the same pour would serve Hess's law (candidate
   12) for its solution steps.
2. Move the curve-writing lines into one helper both branches call, or write them twice? **Recommended: one helper.**

## What was checked

`compose-check.mjs` on the updated draft: 0 problems. The automatic player on the draft stops at the mixing step, as
said above. The runtime lines named were read, not changed.

## Update (answers of 2026-12-15, later the same day): the part is not built yet

The runtime addition above is built (commit d43c6dc on `claude/c3d-growth-integration`). The parts-library work, the
variant Mix Two Solutions in a Calorimeter, was not built in the same package after all: it is a new catalogue part,
with its own technique files in `public/techniques-3d`, its own entries in the catalogue, acceptance and experiment-edit
tests, and its own settings, which is more than the answers package set out to do. It is the next build package's
first job, as described above; the enthalpy draft still stops at the mixing step until it exists.

## Update (Emil's answers of 2026-12-24, item 3): the part is built

Emil, 2026-12-24: "Also build the calorimeter mixing part." Mix Two Solutions in a Calorimeter is built as this note
describes, with no further shared code. `scripts/practice3d/parts/temperatureChange.mjs` is now a factory, as
`gasCollection.mjs` became for Collect a Gas and Read its Volume, and `solutionMixing.mjs` makes the variant
(`solution-mixing-practice`, played alone, and its preset `solution-mixing-3d`, which an experiment composes after the
calibration). Measure a Temperature Change on Dissolving's two files are unchanged.

- The steps: the calorimeter on the stirrer; the first solution measured in the cylinder from its own bottle and poured
  into the cup; stirred; the probe in; the starting temperature read and recorded; the second solution measured in a
  second cylinder of its own (*changed 2026-12-25, the verifiers' C3: it was "the same cylinder", unrinsed, whose film
  of acid would neutralise some of the base outside the cup; bench practice uses a separate cylinder*) from its own
  bottle and poured in at once (`atom.transfer.measured-liquid`, with
  `thermalResponseMode` "reaction" and the dissolving's curve settings); the highest (or lowest) temperature read and
  recorded; the stirrer off; the change; the heat, ((first + second) × 1.00 g/mL × 4.184 J/(g·°C) + the cup's heat
  capacity) × the change, within 5 J; the probe out; the solution down the sink. Played alone, the teacher's heat
  capacity stands in for the calibration's, as in the dissolving part.
- Its defaults, played alone, are the enthalpy of neutralization's (`enthalpy-of-neutralization.md`): 50.0 mL of
  1.00 M hydrochloric acid, then 50.0 mL of 1.00 M sodium hydroxide, from 20 °C, heading for 26.3 °C. Wording inputs
  name the two solutions in the steps (`first`, `second`) and which temperature is read (`extreme`).
- Jobs: the two bottles are offered as the dissolving part's water bottle is, less the bottles printed with another
  liquid's name; the 10 and 25 mL cylinders are left out, since 50 mL of each solution is measured.
- `calorimetrySteps.mjs`'s `measureWater` takes an optional source bottle and line; without them it writes what it
  wrote before.
- Not built: the cylinder is not rinsed between the two solutions (the runtime carries none of the first into the
  second), and the second solution's own temperature is not read: both start at the bench's one temperature, as
  this note planned.

Checks: `npm run c3d:check -- --parts` plays the part alone and with each bottle it offers: 7 new ok rows (18 steps
each), and the same 8 known failures as before. The parts catalogue, acceptance, experiment-edits and lab3d tests
follow.
