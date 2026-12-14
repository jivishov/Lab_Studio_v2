# Design: Which Equation Describes Heating Sodium Hydrogen Carbonate?

Candidate 15 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1.

Draft document: `heating-sodium-hydrogen-carbonate.experiment.json`. **It composes with 0 problems, but it is not
right as it stands:** the heating part calls the solid "the mixture", and its calculation assumes the very equation
the students are asked to choose. The note says why and what would fix it.

Verdict: **wave 4, once G6 exists** (the same heat-and-reweigh part for any solid that the hydrate needs). With G6
the percent of the sample left is marked; the choice of equation stays an unmarked answer, as batch 1's predictions
are. No new chemistry: every molar mass is already in the runtime.

## What students find out

Which of three balanced equations describes what happens when sodium hydrogen carbonate (baking soda) is heated:

- A: 2 NaHCO3(s) → Na2CO3(s) + H2O(g) + CO2(g), leaving 63.1 % of the sample;
- B: NaHCO3(s) → NaOH(s) + CO2(g), leaving 47.6 %;
- C: 2 NaHCO3(s) → Na2O(s) + H2O(g) + 2 CO2(g), leaving 36.9 %.

They predict the mass each equation would leave, heat a weighed sample to constant mass, and choose the equation
their mass supports: A.

The shipped heating experiment (`scripts/practice3d/experiments/heat-carbonate-replicates.json`) heats a mixture of
sodium hydrogen carbonate and sodium carbonate and takes equation A as given. This design heats the pure compound and
asks for the equation instead. It reuses that experiment's part, bench and settings.

## The bench, and the parts in order

11 items, the shipped heating bench with one crucible: heat-safe pad, analytical balances A and B, crucible with lid,
a vial of sodium hydrogen carbonate (2.5 g), ring stand, clay triangle, Bunsen burner, crucible tongs, and two 250 mL
beakers labelled "Unused sodium hydrogen carbonate — unheated" and "Product of heating". Every item has a 3D model.

| # | Part (preset) | What the student does | Bench items doing the jobs | Today |
|---|---|---|---|---|
| 1 | Heat and Reweigh (`thermal-decomposition-mass-loss-3d`) | weighs the empty crucible, taps in about 2.000 g and weighs it, returns the rest, builds the stand, heats strongly twice with the lid askew, cools and weighs to constant mass, keeps the product | every item above | composes, but its words and its calculation are wrong for this question (G6) |

Lab steps the document adds: goggles; predict the mass each equation leaves from 2.000 g (free text, with the molar
masses given); choose a predicted equation (a choice). After the part: the percent of the sample left (a number,
unmarked until G6); choose the equation the evidence supports (a choice); explain how far the result is from it (free
text).

## Every number a student sees, and its source

- **2.000 g planned, 2.5 g in the vial, crucible 25 g, warming 2 min, each heating 10 min, strong heating:** the
  shipped heating experiment's settings, unchanged.
- **NaHCO3 84.0066 g/mol:** the runtime's own value (`src/runtime/calculations.ts`,
  `SODIUM_BICARBONATE_MOLAR_MASS_G_MOL`), which the shipped composition calculation uses.
- **Na2CO3 105.9884 g/mol:** `src/studio3d/chemistry/substances.json` and the runtime (IUPAC 2007).
- **NaOH 39.997 g/mol and Na2O 61.979 g/mol:** worked out from IUPAC 2007 atomic masses: sodium and oxygen from
  `atomicMasses.json`; hydrogen 1.00794 cited from memory, and it agrees with the runtime's water, 18.0153.
- **Mass after heating, 1.2617 g (the model's value):** equation A, 2.000 × 105.9884 ÷ (2 × 84.0066) = 1.26166 g.
- **The three percents, 63.1, 47.6 and 36.9 %:** worked out from the molar masses above (63.08, 47.61 and 36.89 %).
  The step text gives them after the heating; before it, students work them out themselves.

## The expected answer and its tolerance

- Mass left 1.2617 g from 2.0000 g: **63.08 %**. Proposed tolerance 0.1 % on the student's own readings, once G6
  works it out.
- **Equation A.** The nearest other prediction, B, is 15 points away, so any careful result chooses A. The choice is
  recorded, not marked: the runtime's record step has no expected answer. A teacher reads it in the results.
- Today the part already marks the mass lost (0.7383 g) within 0.002 g.

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles.
2. Heat with the lid askew: the solid gives off carbon dioxide and steam.
3. Move the hot crucible only with crucible tongs, cool it on the heat-safe pad, and never put it on the balance warm.
4. The white solid left irritates the eyes: keep it in its labelled beaker, as your teacher directs.

Notes 2 and 3 follow the shipped heating experiment's notes. Note 4 is from memory of the sodium carbonate data sheet
(eye irritant); no data sheet was read in this session.

## What is left out compared with the wet lab

- Testing the gases (limewater for carbon dioxide, cobalt chloride paper for water): no gas test on this bench.
- Testing the product (a pH or a reaction with acid) to tell sodium carbonate from sodium hydroxide or oxide: the
  mass alone decides.
- A third heating if the mass is not yet constant.

## Gaps, and where they go

- **G6 (this batch): heat and reweigh any solid.** See `percent-water-in-a-hydrate.md`. Here it matters for a second
  reason: the part's calculation, `carbonateMassLossComposition`, works out the composition with equation A's
  stoichiometry and writes "0.7383 g mass loss; 100% NaHCO3 and 0% Na2CO3" in the notebook. A student who reads it
  is told A is right. G6's plain formula (mass lost, percent left) asks nothing of the equation. The steps would also
  say "the sodium hydrogen carbonate" instead of "the mixture".
- No G1 is needed: the percent left uses only the part's own weighings, and the choice is a record step.

## New materials or rules (described only; not added)

None needed to play. If the build wants the mass after heating worked out from the planned mass: sodium hydrogen
carbonate (NaHCO3, 84.0066 g/mol) in `substances.json`, with hydrogen in `atomicMasses.json`, and the decomposition
rule (equation A) in `reactions.json`. Equations B and C are wrong answers and are never rules.

## Decisions for Emil

1. Build it once G6 exists, with the equation as an unmarked choice? Recommended: yes. It turns the shipped heating
   lab into a reasoning lab at little cost.
2. Keep the three equations A, B and C as written? Recommended: yes; they are the three usually offered.
3. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played. The calculation's notebook line was read in
`src/runtime/reducer.ts`, not run.

## Update (S24-parts-2, 2026-12-14)

G6 is built: **Heat a Solid to Constant Mass** (`heat-to-constant-mass-3d`; see the hydrate's note). The draft now
uses it: the steps say "the sodium hydrogen carbonate", the heated crucible is labelled "White solid left after
heating" (a label that does not name the answer), and nothing in the notebook assumes equation A, since the part has
no calculation of its own.

The percent of the sample left is marked with Calculate from Earlier Results (G1): (final − empty) ÷ (loaded − empty)
× 100, tolerance 0.1 %. The automatic player's answer is 63.08 %. The choice of equation and the explanation follow it
as before, unmarked. The draft's topic and level use the library's words, and it has model answers for its two
free-text steps.

`compose-check.mjs`: 0 problems. The automatic player finishes it in 41 steps with no finding. Here the residue's
hidden contents are right (sodium carbonate), because equation A is what the runtime's heating assumes; that is also
why `gap-heated-residue-contents.md` matters only for other solids.
