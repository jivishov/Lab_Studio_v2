# Design: Density of a Solid and a Liquid

Candidate 1 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`).

Draft document: `density-solid-and-liquid.experiment.json`. **It composes with 0 problems, but only its first two
parts: weighing the metal and filling the cylinder to the starting line.** Everything that makes it a density
experiment is missing. The draft holds a placeholder step where it goes.

Verdict: **moves to wave 5.** The plan expected "none expected" new data, and that holds, but the parts library and
the runtime cannot do the two central acts: putting a solid into a graduated cylinder, and weighing a liquid.

## What students find out

The density of a metal, from its mass and the water it displaces, and the density of water, from the mass of a
measured volume. They compare both with handbook values.

## The bench, and the parts in order

8 items in the draft: analytical balance, weighing boat, jar of aluminium shot, spatula, 25 mL graduated cylinder,
wash bottle of water, a small beaker of water for the dropping pipette, dropping pipette. All have 3D models. The
liquid half would add a 100 mL beaker to weigh the water in.

| # | Part | What the student does | Today |
|---|---|---|---|
| 1 | Weigh a Solid (`weighing-3d`) | weighs about 13.50 g of aluminium shot | composes |
| 2 | Measure Liquid Volume (`measuring-volume-3d`) | fills the 25 mL cylinder to 15.0 mL | composes |
| 3 | Slide the metal into the tilted cylinder and read the new level (about 20.0 mL) | no part; needs a new atom | missing |
| 4 | Calculate the metal's density: mass ÷ (new level − starting level) | needs G1, and a second volume reading | missing |
| 5 | Weigh an empty beaker, measure 20.0 mL of water into it, weigh again | the balance shows no mass for a liquid | missing |
| 6 | Calculate the water's density: mass by difference ÷ volume | needs G1 | missing |

## Every number a student sees, and its source

- **Aluminium's density, 2.70 g/cm³ at 20 °C:** CRC Handbook of Chemistry and Physics, "Physical constants of
  inorganic compounds". Cited from memory, not read in this session.
- **Water's density, 0.9982 g/mL at 20 °C:** CRC Handbook, "Properties of water in the range 0-100 °C". Cited from
  memory, not read in this session.
- 13.50 g of aluminium (planned): chosen to take up 5.00 mL, so the level moves from 15.0 to 20.0 mL in the 25 mL
  cylinder.
- 15.0 mL starting water and 20.0 mL of water to weigh: chosen to fit the 25 mL cylinder.

## The expected answer and its tolerance

- Metal: 13.50 g ÷ (20.0 − 15.0) mL = **2.70 g/mL**. The cylinder's 0.1 mL reading gives about ±0.05 g/mL. Proposed
  tolerance 0.01 g/mL on the student's own arithmetic from their own readings.
- Water: 20.0 mL × 0.9982 = 19.96 g, so **0.998 g/mL**. Proposed tolerance 0.005 g/mL on the arithmetic.

## Safety text (the students' words, for Emil to approve)

1. Wear eye protection.
2. Slide the metal down the tilted cylinder; dropping it can crack the glass.
3. Wipe up spills at once.
4. Dry the aluminium and return it to its jar; the water goes down the sink.

## What is left out compared with the wet lab

- Measuring a regular solid with a ruler: there is no ruler reading part.
- Other liquids (salt water, ethanol): water only, so no new material.
- Temperature dependence of density.

## Gaps, and where they go

- **G5a: a solid into a graduated cylinder.** No part, and as far as I found no atom, slides a weighed solid into a
  cylinder of water and raises its level. The vessel role a weighed solid goes into allows beakers and flasks
  (`weighed-vessel` in `src/domain/equipmentRoleRegistry.json`), not cylinders. New atom: wave 5.
- **G5b: weighing a liquid.** The weighed-vessel role allows a beaker, but the runtime has no density for a liquid, so
  the balance cannot show the mass of 20.0 mL of water (`src/runtime/reducer.ts` has no density model outside the
  calorimetry and extraction steps). Runtime code: wave 5.
- **G1: a calculating part that reads any earlier results** (see `limiting-reactant-calcium-carbonate.md`): the mass is
  a balance reading in g, and the formula part reads only a mass worked out by difference.

## New materials or rules

- **Aluminium** as a solid material (Al, 26.9815 g/mol from IUPAC 2007, with its density 2.70 g/cm³ from the CRC
  Handbook) in `src/studio3d/chemistry/substances.json`, if the runtime's displacement step reads densities from
  there. A design choice for the wave 5 note.
- **Water's density** wherever the runtime's new liquid-mass step would read it.

## Decisions for Emil

1. Move this experiment to wave 5, with a design note for the two runtime additions (a solid into a cylinder, a liquid
   on the balance)? Recommended: yes. It is the most basic lab of the year, so it is worth the shared-code change.
2. Approve the handbook values 2.70 g/cm³ (aluminium) and 0.9982 g/mL (water, 20 °C), to be checked against the
   edition at hand.
3. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems, for the two parts it holds. Nothing was played.
