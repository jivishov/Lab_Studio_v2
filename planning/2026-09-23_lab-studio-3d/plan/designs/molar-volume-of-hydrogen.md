# Design: Molar Volume of Hydrogen

Candidate 14 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`).

Draft document: `molar-volume-of-hydrogen.experiment.json`. **It composes with 0 problems.** The student can weigh
the magnesium and collect and read the gas. The molar volume is asked as free text, because no part can mark it yet.

Verdict: **buildable in wave 4 with parts-library work** (G2, G1), no runtime code expected. Without them it could
ship with the answer unmarked, which I do not recommend for the main result of the experiment.

## Update (S24-parts-1, 2026-12-14)

The molar volume is now marked. G2 is built as a new part, Collect a Gas and Read its Volume (`gas-volume-3d`): the
same run as Collect a Gas in a Syringe, from the same code, but in place of the initial rate the student reads the
last gas volume from the recorded table and records it, and the readings' unit names the gas (here H2, not CO2). G1,
Calculate from Earlier Results (`result-calculation-3d`), then reads the balance's mass and that volume and works out
volume ÷ 1000 ÷ (mass ÷ 24.305), within 0.05 L/mol. The draft composes with 0 problems, and the automatic player
finishes it in 21 steps: the table ends at 40 mL and the answer is 24.3 L/mol, as worked out below.

The final reading is the student's, as Measure Liquid Volume's reading of a cylinder is: nothing checks it against
the table, so a misread value carries into the molar volume, which is marked from the student's own readings.
Checking it would need the runtime to record the table's last value as a measurement (a small addition to the
`record` step in `src/runtime/reducer.ts`); it is not needed to ship and is left for Emil to ask for. The magnesium's
molar mass is a constant in the formula, with its IUPAC 2007 source; Mg is still not in `atomicMasses.json`.

## Update (answers of 2026-12-15): the final reading is checked

Emil approved the small addition above on 2026-12-15 (the fidelity review's F7). The runtime's `record` step now
refuses a typed value farther than its `tolerance` from the last point of the series it names
(`sourceDataSeriesId`). Collect a Gas and Read its Volume sets the tolerance to 0.5 mL, half the syringe's 1 mL
division, so the reading must be the table's last volume, 40 mL here. A misread value is refused with the runtime's
usual feedback and no longer carries into the molar volume. The paragraph above describes the state before this.

## What students find out

The volume one mole of hydrogen takes up at the room's temperature and pressure, from Mg + 2 HCl → MgCl2 + H2: one
mole of hydrogen for each mole of magnesium.

## The bench, and the parts in order

9 items: analytical balance, gas syringe on its stand, 250 mL reaction flask, stopper with delivery tube, bottle of
1.0 M hydrochloric acid, graduated cylinder, weighing boat, jar of cut magnesium ribbon, spatula. It is the saved
marble-statue bench (`evidence/S19_marble_statue.experiment.json`) with one acid and magnesium in place of marble.
Every item has a 3D model.

| # | Part (preset) | What the student does | Bench items |
|---|---|---|---|
| 1 | Weigh a Solid (`weighing-3d`) | weighs about 0.0400 g of magnesium ribbon | balance, boat, magnesium jar, spatula |
| 2 | Collect a Gas in a Syringe (`gas-collection-3d`) | pours 50 mL of acid into the flask, tips the magnesium in, stoppers it at once, records the syringe every 5 s for 60 s | syringe, flask, stopper, acid bottle, cylinder, boat |
| 3 | Molar volume | free text in the draft; needs G2 and G1 to be marked | |

The gas readings come from a kinetics model in the document, `hydrogen-model`, bound to the part's model slot as
the marble experiment binds its own. The runtime scales the final volume with the mass the student weighed
(`generateGasVolumeSeries` in `src/runtime/calculations.ts`).

## Every number a student sees, and its source

- **Magnesium's molar mass, 24.305 g/mol:** IUPAC 2007 atomic weights (24.3050), the source of
  `src/studio3d/chemistry/atomicMasses.json`. Magnesium is not yet in that table; the build would add it.
- **The gas constant, 8.314462618 J/(mol·K):** CODATA 2018, exact since the 2019 SI. At 25 °C (298.15 K) and
  101.325 kPa, an ideal gas takes up 8.314462618 × 298.15 ÷ 101,325 = **24.465 L/mol**. The step text rounds it to
  24.47.
- **0.0400 g of magnesium (planned):** chosen to give about 40 mL, within the 100 mL syringe:
  0.0400 ÷ 24.305 = 1.6457 mmol, × 24.465 L/mol = **40.26 mL** (the model's `baseMaxVolumeMl`).
- 1.0 M hydrochloric acid, 50 mL: a usual amount, far in excess (0.050 mol of HCl for 0.0033 mol needed).
- 25 °C: the marble experiment's model temperature.
- **How fast the gas comes (the shape of the readings):** no source. The draft reuses the marble model's
  rate constant, 0.055 per s (from the shipped 2D marble lab), doubled (`rateFactor` 2) so the reaction is 99.9%
  done by 60 s. Decision 2.
- The syringe is read to 1 mL (`readingStepMl`, as the marble experiment reads it).

## The expected answer and its tolerance

- The last reading: 40.26 × (1 − e^(−0.11 × 60)) = 40.21 mL, read as **40 mL**.
- Molar volume: 40 mL ÷ 1000 ÷ 0.0016457 mol = **24.3 L/mol**, against the ideal 24.47 L/mol. The 1 mL reading step
  limits it to about 2.5%.
- Proposed tolerance once marked (G1): 0.05 L/mol on the student's own arithmetic, from the student's own readings.

## Safety text (the students' words, for Emil to approve)

1. Wear eye protection.
2. Hydrochloric acid irritates skin and eyes: rinse any splash with plenty of water and tell your teacher.
3. The reaction makes hydrogen, which burns: keep flames and sparks away from the bench.
4. Stopper the flask at once after the magnesium goes in, and do not hold the syringe plunger back.
5. Pour the spent acid into the waste container your teacher names.

I did not read a safety data sheet in this session. Note 3 is the reason most schools use a small piece of ribbon.

## What is left out compared with the wet lab

- **Collecting over water.** Many wet labs use a eudiometer over water and correct for water vapour pressure; that
  needs the vapour pressure table and a barometer. The gas syringe collects the gas directly, so no correction is
  asked. The model gives dry hydrogen at 25 °C and 101.325 kPa.
- Correcting to standard temperature and pressure: the answer stays at room conditions.
- The air pushed out by the 50 mL of acid and the stopper: not modelled.
- Cleaning the oxide off the ribbon with sandpaper.

## Gaps, and where they go

- **G2: the gas collection must hand on its last volume.** `gas-collection-3d` records the series and hands on only
  the acid's volume and the initial rate. A molar volume needs the final gas volume as a result. Parts library,
  3D-only. Its rate step ("work out the initial rate") would also be dropped in a preset for this experiment.
- **G1: a calculating part that reads any earlier results** (see `limiting-reactant-calcium-carbonate.md`): here the
  balance's mass (a measurement in g) and the gas volume (a measurement in mL).
- The magnesium's look: the draft gives the jar's contents the look "metal-ribbon", which may not exist. The build
  picks an existing solid look or adds one.

## New materials or rules

- **Magnesium** (Mg, 24.3050 g/mol), **hydrogen** (H2), **magnesium chloride** (MgCl2) and **hydrogen chloride**
  as substances in `src/studio3d/chemistry/substances.json`, with Mg and H added to `atomicMasses.json` from IUPAC
  2007 (Mg 24.3050, H 1.00794; Cl is there).
- **The reaction Mg + 2 HCl → MgCl2 + H2** in `reactions.json`, as "a gas rule". The experiment does not need it to
  play, because the gas comes from the kinetics model; it would let a later version work out the volume from amounts.

None of these is added to product files in this package.

## Decisions for Emil

1. Approve the numbers: 0.0400 g of magnesium, 1.0 M acid, 25 °C and 101.325 kPa, giving 40.3 mL and 24.47 L/mol.
2. **The rate of gas production has no source.** Approve reusing the marble model's rate constant, doubled so the
   reaction finishes within the 60 s of readings, or give another. Recommended: approve; students judge only the last
   reading.
3. Build G2 and G1 in wave 4 and ship only with the molar volume marked? Recommended: yes.
4. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played; whether the readings reach 40 mL by 60 s was worked
out by hand from the runtime's formula, not run.
