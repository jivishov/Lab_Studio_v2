# Design: Limiting Reactant: Calcium Chloride and Sodium Carbonate

Candidate 4 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`; `evidence/C3D_S12_MILESTONE_B_EVIDENCE.md`).

Draft document: `limiting-reactant-calcium-carbonate.experiment.json`. **It composes with 0 problems.**

Verdict: **can be built now**, from parts that exist. The percent yield is asked but not marked (see "Gaps").

## Update (S24-parts-1, 2026-12-14)

The percent yield is now marked. The draft adds an eighth part after the drying, Calculate from Earlier Results
(`result-calculation-3d`, G1), which reads the calcium chloride's weighed mass and the dry solid's mass by difference
and works out dry mass ÷ (calcium chloride's mass ÷ 110.984 × 100.0869) × 100, within 0.5 percentage points (a
proposal for Emil). The theoretical yield stays the lab step it was. A part cannot yet read a lab step's result, so the
formula works the theoretical yield out again from the calcium chloride's mass; that is right only because calcium
chloride is always the limiting reactant here ("left out", below). The draft composes with 0 problems, and the
automatic player finishes it in 97 steps with the percent yield at 94.5%. Its one warning is the runtime's known
accounting gap at the dropping pipette (M14), which the saved hard-water analysis also has. The reason the yield is
below 100% stays free text.

## What students find out

Which of two reactants runs out first, how much calcium carbonate the limiting one should give (the theoretical
yield), and how much they actually got (the percent yield). The reaction is
Na2CO3 + CaCl2 → CaCO3 + 2 NaCl, one to one in the two reactants and the product.

This is the practice half of the shipped 2D lab "What Makes Hard Water Hard?" (Investigation 3's practice
preparation), which the saved S19 document `evidence/S19_hard_water_analysis.experiment.json` already composes. The
design takes those seven parts as they are, drops the two water samples, and adds the limiting-reactant questions.

## The bench, and the parts in order

The bench has 21 items, all from the saved S19 document: analytical balance, wash bottle, stirring rod, 25 mL
graduated cylinder, dropping pipette, vacuum pump, drying oven, heat-safe pad, sink, crucible tongs, sodium carbonate
jar, calcium chloride jar, spatula, weighing boat, distilled water bottle, sodium carbonate beaker (250 mL), calcium
chloride beaker (250 mL), Buchner funnel, side-arm filter flask, filter paper, watch glass. Every item has a 3D model.

| # | Part (preset) | What the student does | Bench items doing the jobs |
|---|---|---|---|
| 1 | Weigh a Solid (`weighing-3d`) | weighs about 2.037 g of sodium carbonate | balance, boat, sodium carbonate jar, spatula |
| 2 | Dissolve a Solid (`dissolving-3d`) | dissolves it in 20 mL of water | sodium carbonate beaker, boat, water bottle, 25 mL cylinder, rod, wash bottle |
| 3 | Weigh a Solid (`weighing-3d`) | weighs about 2.006 g of calcium chloride | balance, boat, calcium chloride jar, spatula |
| 4 | Dissolve a Solid (`dissolving-3d`) | dissolves it in 20 mL of water | calcium chloride beaker and the same tools |
| 5 | Precipitation (`hard-water-precipitation-3d`) | pours 19 mL of the carbonate into the chloride in portions, stirring; the drop test shows no new cloudiness | calcium chloride beaker, sodium carbonate beaker as the working portion, rod, dropping pipette, wash bottle |
| 6 | Filter by Suction (`vacuum-filtration-3d`) | weighs the paper, filters the solid | Buchner funnel, filter flask, pump, paper, balance |
| 7 | Dry to Constant Mass (`constant-mass-drying-3d`) | dries and weighs the solid, by difference | oven, watch glass, tongs, pad, balance, sink |

Lab steps the document adds (no new part):

- before the parts: put on goggles; predict the limiting reactant (a choice);
- after part 7: **calculate the theoretical yield**, a calculation step with the runtime's existing template
  `calciumCarbonateTheoreticalMass`, reading the two weighings through connections, marked within 0.001 g; check the
  prediction (a choice); write the percent yield and one reason it is below 100% (free text); clean up.

## Every number a student sees, and its source

- 2.037 g of sodium carbonate and 2.006 g of calcium chloride (planned masses): Investigation 3's practice
  preparation, `public/techniques/hard-water-practice-preparation.json`, as the S19 document gives them.
- 20 mL of water for each, and 19 mL of carbonate solution poured: the same S19 document.
- 1.71 g of calcium carbonate formed (the model's value, shown only through the balance): the same practice
  preparation (`precipitateMassG: 1.71`) and `public/techniques/two-stage-precipitate-drying.json`.
- Filter paper 0.553 g and watch glass 30.214 g: the S19 document's setup.
- Molar masses in the step text, 105.99, 110.98 and 100.09 g/mol: `src/studio3d/chemistry/substances.json` (IUPAC 2007
  atomic weights), which gives 105.9884, 110.984 and 100.0869, the numbers the runtime marks against. The text rounds
  them to two places.
- The 0.001 g tolerance on the theoretical yield: the shipped 2D lab's own step.

## The expected answer and its tolerance

- Calcium chloride: 2.006 ÷ 110.984 = 0.018075 mol. Sodium carbonate: 2.037 ÷ 105.9884 = 0.019219 mol. **Calcium
  chloride is limiting.**
- **Theoretical yield: 0.018075 × 100.0869 = 1.8090 g**, marked within 0.001 g. The template works it out from the
  masses the student actually read, so a slip at the balance carries through fairly.
- The dry solid by difference: 1.71 g (the drying part marks it).
- **Percent yield: 1.71 ÷ 1.8090 × 100 = 94.5 %.** Asked as free text, not marked.
- The drop test agrees with the answer: extra carbonate makes no new cloudiness, so no calcium is left.

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles; the solutions can irritate the eyes and are harmful if swallowed.
2. Check the filter flask is held under the funnel before you pour, and pull the hose off before you switch the pump
   off.
3. The oven runs at 110 to 120 °C: handle the watch glass with crucible tongs, and never weigh it warm.
4. Pour the filtrate down the sink with plenty of water, and put the paper and solid in the solid waste.

Notes 1 to 3 are the saved S19 document's, unchanged. Note 4 drops "filtrates" to the singular. No new hazard is
added: the two solids are the same as in the S19 experiment.

## What is left out compared with the wet lab

- Only one ratio of reactants. A wet lab often gives groups different ratios so the class sees the limiting reactant
  switch. Here sodium carbonate is always in excess, because the precipitation part's drop test is written for that
  case, and the chemistry table's worked-out mass refuses a mixture where the carbonate runs out
  (`workedOut.ts`).
- The precipitate's mass is the model's value (1.71 g). It does not follow the masses the student weighs. If a
  teacher changes the planned masses, the 1.71 g must be changed by hand, as in hard water.
- The percent yield is not marked. Marking it needs gap G1 below.
- No test of the filtrate with calcium chloride (to show carbonate is in excess); only the shipped drop test with
  carbonate.

## Gaps, and where they go

- **G1 (shared by five designs): a calculating part that reads any earlier results.** The one formula part in the
  library, Calculate (`hard-water-calculation-3d`), reads exactly two needs: a volume measured in mL and a mass
  worked out in g. Percent yield needs two calculations in g (the theoretical yield, a lab step, and the dry mass).
  The runtime's formula step already reads any recorded measurement or calculation
  (`src/runtime/reducer.ts`, the `template === "formula"` branch), so this is parts-library work in
  `scripts/practice3d/parts/` (3D-only), plus a way for a part to read a lab step's result. No runtime code.
  Optional for this experiment: it ships without it, with the percent yield as free text.

## New materials or rules

None. Every substance and the reaction are already in `src/studio3d/chemistry/`.

## Decisions for Emil

1. Build it with the percent yield as an unmarked free-text answer, or wait for G1 so that it is marked?
   Recommended: build now; mark it later.
2. Approve the safety text as written (taken from the saved hard-water experiment).

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played; the automatic player was not run (this package's
checks are compose-check only).
