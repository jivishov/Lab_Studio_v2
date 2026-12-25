# Design: Hess's Law with Sodium Hydroxide

Candidate 12 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1.

Draft document: `hess-law-sodium-hydroxide.experiment.json`. **It composes with 0 problems, but only its first two
reactions, and the second reads wrong:** the dissolving part tells the student to measure "water" when the bottle
holds hydrochloric acid. The third reaction, two solutions mixed, is a placeholder step.

Verdict: **wave 4, with G4 (batch 1) and a small G9**, and G1 for the arithmetic. If G4 turns out to need a new atom,
this design moves to wave 5 with the neutralization design, which shares it.

## What students find out

That the enthalpy change of a reaction does not depend on the route. They measure three reactions of sodium
hydroxide in the foam cup calorimeter:

1. NaOH(s) → Na⁺(aq) + OH⁻(aq), ΔH1
2. NaOH(s) + H⁺(aq) + Cl⁻(aq) → Na⁺(aq) + Cl⁻(aq) + H2O(l), ΔH2
3. Na⁺(aq) + OH⁻(aq) + H⁺(aq) + Cl⁻(aq) → Na⁺(aq) + Cl⁻(aq) + H2O(l), ΔH3

and show that ΔH1 + ΔH3 = ΔH2, within their experimental error.

## The bench, and the parts in order

12 items, the shipped hand warmer's bench (`scripts/practice3d/experiments/hand-warmer-3d.json`) with one water
bottle, its four salts replaced by a jar of sodium hydroxide pellets, and a bottle of 0.500 M hydrochloric acid:
analytical balance, foam cup calorimeter, hot plate stirrer, sink, probe thermometer, graduated cylinder (100 mL),
150 mL beaker, weighing boat, spatula, distilled water, sodium hydroxide pellets, 0.500 M hydrochloric acid. Reaction 3
would add a bottle each of 1.00 M hydrochloric acid and 1.00 M sodium hydroxide. Every item has a 3D model.

| # | Part (preset) | What the student does | Bench items doing the jobs | Today |
|---|---|---|---|---|
| 1 | Find a Calorimeter's Heat Capacity (`calorimeter-calibration-3d`) | mixes hot water into cool water in the cup, reads three temperatures, works out the cup's heat capacity | cup, stirrer, thermometer, cylinder, sink, water, 150 mL beaker | composes, right |
| 2 | Weigh a Solid (`weighing-3d`) | weighs about 2.00 g of sodium hydroxide | balance, boat, pellets, spatula | composes, right |
| 3 | Measure a Temperature Change (`temperature-change-3d`) | reaction 1: 100 mL of water in the cup, the pellets in, the start and highest temperatures, the heat | cup, stirrer, thermometer, cylinder, sink, water, boat | composes, right |
| 4 | Weigh a Solid (`weighing-3d`) | weighs about 2.00 g again | as part 2 | composes, right |
| 5 | Measure a Temperature Change (`temperature-change-3d`) | reaction 2: 100 mL of 0.500 M hydrochloric acid in the cup, the pellets in, the temperatures, the heat | as part 3, with the acid bottle in the water bottle's job | composes, but its words say "water" (G9) |
| 6 | Mix two solutions in the calorimeter | reaction 3: 50.0 mL of 1.00 M HCl and 50.0 mL of 1.00 M NaOH | | available: G4 built 2026-12-24 as Mix Two Solutions in a Calorimeter (`solution-mixing-3d`, `d9e0b19`); this draft is not yet moved onto it |
| 7 | The three ΔH values and the Hess check | free text and a number in the draft | | needs G1 |

## Every number a student sees, and its source

- **ΔH of solution of NaOH, −44.51 kJ/mol** (sets where reaction 1's temperature heads): the CRC Handbook of
  Chemistry and Physics, "Enthalpy of solution of electrolytes" (infinite dilution, 25 °C), the same table the hand
  warmer cites for its four salts (`temperature-change-3d`'s `idealExtremeC` help). **Cited from memory, not read in
  this session.** It agrees with the NBS tables' ΔfH° of NaOH(s), −425.61, and of NaOH(aq), −470.11 kJ/mol, also from
  memory.
- **ΔH of neutralization, −55.82 kJ/mol** (reaction 3, and with ΔH1 reaction 2): the CODATA key values, as
  `enthalpy-of-neutralization.md` gives them and the 2026-12-14 decisions row takes them (batch 1, checked against
  the source before a student sees it).
- **NaOH 39.997 g/mol:** worked out from IUPAC 2007 atomic masses: sodium and oxygen from `atomicMasses.json`,
  hydrogen 1.00794 cited from memory (it agrees with the runtime's water, 18.0153). The step text rounds it to 40.00.
- **2.00 g of NaOH (0.0500 mol), 100 mL portions, 0.500 M acid in reaction 2, 50.0 mL of 1.00 M acid and base in
  reaction 3, 20 °C:** the teacher's amounts, chosen so each reaction uses 0.0500 mol of sodium hydroxide and ends as
  the same 0.5 M salt solution (needed for Hess's law to hold exactly). No chemistry source is needed.
- **Water's specific heat 4.184 J/(g·°C) and 1.00 g/mL:** the calorimetry parts' own values
  (`scripts/practice3d/parts/calorimetrySteps.mjs`). The solutions are treated as water, as the hand warmer does.
- **The cup's heat capacity, 25 J/°C:** the hand warmer's figure, "drawn, not from a source"; batch 1 decision 2,
  taken 2026-12-14 as recommended (keep it, and say so in the teacher's notes).
- **Where each temperature heads** (the part's `idealExtremeC`), worked out from the numbers above with
  100 g × 4.184 + 25 = 443.4 J/°C:
  - reaction 1: 0.0500 mol × 44,510 J/mol ÷ 443.4 = 5.02 °C, so **25.0 °C**;
  - reaction 2: 0.0500 mol × 100,330 J/mol ÷ 443.4 = 11.31 °C, so **31.3 °C**;
  - reaction 3: 0.0500 mol × 55,815 J/mol ÷ 443.4 = 6.29 °C, so **26.3 °C** (as in the neutralization design).

## The expected answer and its tolerance

With the thermometer's 0.1 °C reading at the ideal rises (the part's curve stops a little short of them, so a
student's own values will be slightly smaller in size):

- Reaction 1: 443.4 × 5.0 = 2,217 J; **ΔH1 = −2,217 J ÷ 0.0500 mol = −44.3 kJ/mol.**
- Reaction 2: 443.4 × 11.3 = 5,010 J; **ΔH2 = −100.2 kJ/mol.**
- Reaction 3: 443.4 × 6.3 = 2,793 J; **ΔH3 = −55.9 kJ/mol.**
- **ΔH1 + ΔH3 = −100.2 kJ/mol, against ΔH2 = −100.2 kJ/mol**: a percent difference near 0 %. A real class gets a few
  percent.
- Proposed tolerances: 0.5 kJ/mol on each ΔH, and 0.5 % on the percent difference, on the student's own arithmetic
  from their own readings, once G1 marks them. The moles come from the student's own weighing (the mass the balance
  showed ÷ 39.997).

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles and gloves.
2. Solid sodium hydroxide burns skin and eyes and soaks up water from the air: handle the pellets only with the
   spatula, keep the jar closed, and rinse any spill on skin with plenty of water.
3. Sodium hydroxide solution at 1.00 M is corrosive: it can burn skin and damage eyes. The hydrochloric acid solutions
   can irritate skin and damage eyes. Rinse any splash with plenty of water and tell your teacher. (Corrected by the
   fidelity review of 2026-12-14, F12: at about 4 % sodium hydroxide is Skin Corr. 1B, H314, in its EU CLP Annex VI
   entry, so "irritate" understated it.)
4. The hot plate and the hot water burn: touch only the knobs, and lift the hot beaker with a beaker holder.
5. The mixtures are salt water: pour them down the sink with plenty of water, as your teacher directs.

Notes 3 to 5 follow the neutralization design and the hand warmer. Note 2 is the usual warning for solid sodium
hydroxide, from memory; no data sheet was read in this session.

## What is left out compared with the wet lab

- Each solution's own density and specific heat: taken as water's.
- The heat of dilution between 0.5 M and infinite dilution, and the slight difference in final concentration in
  reaction 1 (sodium hydroxide, not salt): ignored, as the tables' values are at infinite dilution.
- Sodium hydroxide's uptake of water and carbon dioxide from the air, which makes a real weighing slightly high.
- Extrapolating the cooling curve back to the moment of mixing: the reading is the highest temperature.
- The mass of the dissolved solid in the heat: only the 100 g of liquid and the cup are counted, as the hand warmer
  does.

## Gaps, and where they go

- **G4 (batch 1): mix a measured second solution into the calorimeter**, for reaction 3. See
  `enthalpy-of-neutralization.md`. This design is a second user of G4, which raises its value.
- **G9: the dissolving part names its liquid.** `temperature-change-3d` has no word for the liquid in the cup: its
  steps and the water job say "water" (`calorimetrySteps.mjs`), and its catalogue entry offers no materials. The
  acid bottle can stand in the job, so reaction 2 composes, but the student reads "Measure 100 mL of distilled
  water". A word for the liquid (and the bottle's material on the part's sheet) is parts-library work, 3D only. It
  could be built with G4, which needs the same word for its first solution.
- **G1 (batch 1): a calculating part that reads any earlier results**, for ΔH in kJ/mol from each heat and the
  student's weighing, and for the Hess check.

## New materials or rules (described only; not added)

- Sodium hydroxide pellets, 0.500 M and 1.00 M hydrochloric acid and 1.00 M sodium hydroxide as materials in the
  document only. `src/studio3d/chemistry/` is not needed: the rises are setup values worked out above.
- If the build wants the rises worked out from amounts instead: sodium hydroxide (NaOH, 39.997 g/mol) in
  `substances.json`, hydrogen in `atomicMasses.json`, and two enthalpies (−44.51 kJ/mol of solution, CRC; −55.815
  kJ/mol of neutralization, CODATA) with their sources. Not needed to play.

## Decisions for Emil

1. Build it in wave 4 with G4 and G9, sharing G4 with the neutralization design? Recommended: yes; build the two
   together, neutralization first, since Hess's law repeats it as reaction 3.
2. Approve ΔH of solution of NaOH, −44.51 kJ/mol, from the CRC Handbook (cited from memory, to be checked against the
   edition at hand).
3. Approve the amounts: 2.00 g of NaOH, 100 mL of 0.500 M HCl, and 50.0 mL each of 1.00 M HCl and NaOH, so every
   reaction uses 0.0500 mol and ends in the same salt solution. Recommended: yes.
4. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems, for the five parts it holds. Nothing was played. The atom registry was
not searched for a pour into the foam cup during logging; that stays the first job of the G4 build, as batch 1 said.

## Update (S24-parts-2, 2026-12-14)

G9 is built. Measure a Temperature Change on Dissolving (`temperature-change-3d`) now has a wording input for the
liquid in the cup, `liquid`, "water" by default, and names the bottle the cylinder is filled from by its own label.
With the default the part's files and the shipped hand warmer are byte for byte as they were; only its entry in the
parts library gains the input.

The draft's reaction 2 sets the word to "hydrochloric acid". The student now reads "Measure the hydrochloric acid",
"Pour 0.500 M hydrochloric acid into the cylinder up to the 100 mL line", "Drop the stir bar into the hydrochloric
acid", and "Heat the hydrochloric acid and cup took in". The heat is still worked out as for water (1.00 g/mL,
4.184 J/(g·°C)), as this note already says; the step says so in the formula's words ("the hydrochloric acid's mass,
1.00 g per mL").

Not done: a material input for the bottle. The experiment's bench already sets what the bottle holds, so the part
does not need one; the job's teacher-facing label still says "the bottle of distilled water". G4 is unchanged (it
waits for Emil's answer on the runtime addition), so reaction 3 is still a placeholder, and ΔH and the Hess check
are still unmarked; G1 can mark ΔH1 and ΔH2 now, from each heat and each weighing, when the build package builds
this design. The draft's level now uses the library's word ("Standard" for "general chemistry").

`compose-check.mjs`: 0 problems. The automatic player plays the calibration and reactions 1 and 2 (66 steps) and
stops at the Hess check, a numeric placeholder for reaction 3, as expected.
