# Design: Enthalpy of Neutralization

Candidate 11 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`).

Draft document: `enthalpy-of-neutralization.experiment.json`. **It composes with 0 problems, but it is not right as
it stands:** the base is poured in through the job meant for a weighed solid, and the part's heat step counts only
the acid's 50 g of water. The note says why and what would fix it.

Verdict: **not buildable from today's parts.** It needs a new part, "Mix two solutions in a calorimeter" (G4), and
G1. If G4 needs a new atom (pouring a measured solution into the foam cup while the temperature is logged), it moves
to wave 5. That has to be checked against the atom registry before building.

## Update (S24-parts-1, 2026-12-14)

G1 is built and the draft uses it; G4 is not built, because it needs a runtime addition. The design note for it,
for Emil to answer, is `gap-mix-solutions-calorimeter.md`.

What now composes: a third part, Calculate from Earlier Results (`result-calculation-3d`), works out ΔH per mole of
water from the temperature change and the calorimeter's heat capacity: −((100 g × 4.184 + heat capacity) × change)
÷ 0.0500 mol ÷ 1000, within 0.5 kJ/mol. It counts the full 100 g, so it does not use the part's own heat step, which
counts only the acid's 50 g. The draft composes with 0 problems, and the free-text ΔH step is gone.

What still does not work: the base is still poured through the job meant for a weighed solid, and the automatic
player stops there ("That pour would overflow the target container"). Looking into it found why no part can do the
mixing: in the runtime only a tipped-in solid makes the calorimeter's temperature curve; a poured liquid only
averages the two temperatures, so acid and base at 20 °C mix to 20 °C. No atom is missing:
`atom.transfer.measured-liquid` already pours into the foam cup.

## What students find out

The heat given out when a strong acid neutralizes a strong base, per mole of water formed:
H⁺(aq) + OH⁻(aq) → H2O(l). They calibrate the calorimeter, mix 50.0 mL of 1.00 M hydrochloric acid with 50.0 mL of
1.00 M sodium hydroxide, read the temperature rise, and work out ΔH in kJ/mol.

## The bench, and the parts in order

9 items: foam cup calorimeter, hot plate stirrer, sink, probe thermometer, graduated cylinder, 150 mL beaker, distilled
water bottle, bottle of 1.00 M hydrochloric acid, bottle of 1.00 M sodium hydroxide. It is the saved hand-warmer
bench (`evidence/S19_hand_warmer.experiment.json`) without the balance and the solids, plus the two solutions. Every
item has a 3D model.

| # | Part (preset) | What the student does | Bench items | Today |
|---|---|---|---|---|
| 1 | Find a Calorimeter's Heat Capacity (`calorimeter-calibration-3d`) | mixes 50 mL of hot water into 50 mL of cool water in the cup, reads three temperatures, works out the cup's heat capacity | cup, stirrer, thermometer, cylinder, sink, water bottle, 150 mL beaker | composes, right |
| 2 | Measure a Temperature Change (`temperature-change-3d`) | measures 50 mL of acid into the cup, adds the base, records the start and highest temperatures, works out the heat | cup, stirrer, thermometer, cylinder, sink, acid bottle (as "water"), base bottle (in the job meant for the weighing boat) | composes, but wrong (G4) |
| 3 | ΔH per mole of water | free text in the draft; needs G1 to be marked | | |

## Every number a student sees, and its source

- **ΔH of neutralization, −55.82 kJ/mol** (used to set where the temperature heads): from the CODATA Key Values for
  Thermodynamics (Cox, Wagman and Medvedev, 1989): ΔfH° of H2O(l) −285.830 kJ/mol and of OH⁻(aq) −230.015 kJ/mol, with
  H⁺(aq) 0 by convention, so −285.830 − (−230.015) = −55.815 kJ/mol at 25 °C. Cited from memory, not read in this
  session: the build package checks both values.
- 1.00 M acid and base, 50.0 mL each, 20 °C: the usual general-chemistry amounts; they are the teacher's choice and do
  not need a chemistry source. 0.0500 mol of water forms.
- Water's specific heat 4.184 J/(g·°C) and 1.00 g/mL: the calorimetry parts' own values
  (`scripts/practice3d/parts/calorimetrySteps.mjs`). The design treats the salt solution as water, as most wet labs do.
- **The cup's heat capacity, 25 J/°C:** the hand-warmer experiment's figure, which that document itself says is
  "drawn, not from a source". See decision 2.
- **The rise:** 0.0500 mol × 55,815 J/mol ÷ (100 g × 4.184 + 25) = **6.29 °C**, so the temperature heads to 26.3 °C
  (`idealExtremeC`, the part's setting). Worked out from the numbers above.

## The expected answer and its tolerance

- Heat taken in: (100 g × 4.184 + 25) × 6.3 °C = 2,793 J with the thermometer's 0.1 °C reading.
- **ΔH = −2,793 J ÷ 0.0500 mol = −55.9 kJ/mol.** Proposed tolerance: 0.5 kJ/mol on the student's own arithmetic,
  which G1's formula would mark from the student's own readings, as the sulfate experiment marks its answer.
- With today's part, the heat step would say (50 g × 4.184 + 25) × 6.3 = 1,475 J, about half: it counts only the
  acid's 50 mL. That is why the draft is not right.

## Safety text (the students' words, for Emil to approve)

1. Wear eye protection and gloves.
2. Sodium hydroxide at 1.00 M is corrosive: it can burn skin and damage eyes. Hydrochloric acid at 1.00 M can irritate
   skin and damage eyes. Rinse any splash with plenty of water and tell your teacher. (Corrected by the fidelity review
   of 2026-12-14, F12: at about 4 % sodium hydroxide is Skin Corr. 1B, H314, in its EU CLP Annex VI entry, so
   "irritate" understated it.)
3. The hot plate and the hot water burn: touch only the knobs, and lift the hot beaker with a beaker holder. (The
   hand-warmer experiment's note.)
4. Wipe up spills at once.
5. The mixture is salt water: pour it down the sink with plenty of water, as your teacher directs.

I did not read a safety data sheet in this session; note 2 should be checked against the solutions the school buys.

## What is left out compared with the wet lab

- Measuring the base's starting temperature separately and averaging it with the acid's: both start at 20 °C.
- Extrapolating the cooling curve back to the moment of mixing: the reading is the highest temperature.
- The solution's own density and specific heat: taken as water's.
- A second acid (a weak one) for comparison: one pair only.

## Gaps, and where they go

- **G4: mix a measured second solution into the calorimeter.** `temperature-change-3d` adds a weighed solid from a
  boat (its handsOn receives the boat), and its heat step uses only the water it measured itself. The draft puts the
  base bottle in the boat's job, which composes, but the step's words ("Tap the ... onto") and its heat are wrong. A new
  part should measure the second solution with the cylinder, pour it into the cup at the start of logging, and count
  both volumes in the heat. Parts library, 3D-only, **if** an existing atom pours a liquid into the foam cup during
  logging; if not, a new atom is needed and the design moves to wave 5.
- **G1: a calculating part that reads any earlier results**, here a heat in J, to give kJ/mol (see
  `limiting-reactant-calcium-carbonate.md`).

## New materials or rules

- Hydrochloric acid and sodium hydroxide solutions as materials in the document only.
- A reaction rule HCl + NaOH → NaCl + H2O in `reactions.json`, with ΔH −55.815 kJ/mol from CODATA, only if the build
  wants the rise worked out from amounts instead of typed into `idealExtremeC`. Needs H in `atomicMasses.json`. Not
  needed to play.

## Decisions for Emil

1. Approve ΔH = −55.82 kJ/mol from the CODATA key values as the number behind the rise.
2. Keep the cup's 25 J/°C, which has no source (the hand-warmer experiment's figure), or give one? Recommended: keep it,
   and say so in the teacher's notes; the students measure it anyway.
3. Build the new mixing part (G4) in wave 4 if no atom is needed, otherwise move to wave 5? Recommended: yes.
4. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played. The atom registry was not searched for a pour into
the foam cup during logging; that is the first job of the build package.

## Update (answers of 2026-12-15)

Emil approved the runtime addition G4 asked for, and it is built: a liquid poured in with `thermalResponseMode`
"reaction" makes the calorimeter's temperature curve from the two liquids' averaged temperature
(`gap-mix-solutions-calorimeter.md`). The part that uses it, Mix Two Solutions in a Calorimeter, is not built yet, so
the draft is unchanged: it still composes with 0 problems and still stops at the mixing step. Building the part and
moving the draft onto it is the next build package's job.

## Update (Emil's answers of 2026-12-24, item 3): built on the mixing part, and shipped

Emil, 2026-12-24: "Also build the calorimeter mixing part." Mix Two Solutions in a Calorimeter (`solution-mixing-3d`,
`gap-mix-solutions-calorimeter.md`) is built, and the draft is moved onto it. The four decisions above were taken as
recommended, under Emil's standing instruction ("For other changes, go with the best recommendation without asking"):
ΔH −55.82 kJ/mol behind the rise, the cup's 25 J/°C kept and said to be drawn, the mixing part built in the parts
library, and the safety text as written (with F12's correction).

- Part 2 is now Mix Two Solutions in a Calorimeter: the acid's bottle is its first solution's, the base's its
  second's, 50.0 mL each, the acid in the first cylinder and the base in a second one (*changed 2026-12-25, the
  verifiers' C3: it was the same cylinder, unrinsed; the bench now has a second 100 mL graduated cylinder*), from
  20 °C, heading for 26.3 °C. The base no longer goes through the
  weighing boat's job, and the heat counts both volumes, 100 g.
- Part 3, Calculate from Earlier Results, reads that heat: ΔH = −(the heat) ÷ 0.0500 mol ÷ 1000, within 0.5 kJ/mol.
  The 100 g constant has gone from the formula; the mixing part's heat already holds it.
- F2 and F4 of the fidelity review of 2026-12-14: nothing is on the "Before you start" page. The cup's true heat
  capacity is the calibration's answer, and where the temperature heads gives ΔH away, so both are fixed in the
  parts' values, as in `hand-warmer-3d`.
- The CODATA key values are still not read from the table itself: the NIST WebBook could not be reached from this
  session. The two values, −285.830 and −230.015 kJ/mol, agree with the table as the builder knows it, but a reading of
  the published table (or of the NIST-JANAF or NBS tables that reproduce it) is still owed, as this note asked.
- Not done, and one more thing left out: the runtime's liquid pour does not rename what it makes, so after mixing the
  bench lists the cup as holding the acid and the base ("1.00 M hydrochloric acid + 1.00 M sodium hydroxide"), not
  sodium chloride solution. Naming the product would need the pour to read a label setting, in `src/runtime`, which
  no answer approved. The teacher note says so.

The automatic player finishes the experiment in 39 steps with no findings: the calibration gives 23.6 J/°C from its
rounded readings, the mixture reads 26.3 °C from 20.0 °C, the heat is 2,784 J, and ΔH −55.7 kJ/mol. It ships as
`scripts/practice3d/experiments/enthalpy-of-neutralization.json`, with its teacher note and acceptance entry.
