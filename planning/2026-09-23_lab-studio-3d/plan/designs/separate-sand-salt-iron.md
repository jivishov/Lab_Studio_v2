# Design: Separate Sand, Salt and Iron Filings

Candidate 21 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1.

Draft document: `separate-sand-salt-iron.experiment.json`. **It composes with 0 problems, but only its first two
parts: weighing the mixture and dissolving the salt.** The three separations that make it this experiment are a
placeholder step.

Verdict: **moves to wave 5.** The plan expected only a new material, but three steps need runtime code: pulling iron
out of a solid mixture with a magnet, filtering off a solid that is not a precipitate, and boiling water off a
solution (G10). G1 would then mark the percent composition.

## What students find out

How to separate a mixture by using one property for each part: iron is attracted to a magnet, salt dissolves in
water and sand does not, and water boils away while salt does not. They weigh 5 g of a mixture, take out the iron
with a magnet, dissolve the salt, filter off the sand, evaporate the filtrate to get the salt back, weigh each part,
and work out the mixture's percent composition.

## The bench, and the parts in order

9 items in the draft: analytical balance, weighing boat, jar of sand, salt and iron mixture (20 g), spatula, 250 mL
beaker, distilled water, 25 mL graduated cylinder, stirring rod, wash bottle. The full experiment would add a magnet,
filter funnel and paper, funnel stand, ring stand, a 250 mL flask, a hot plate stirrer, watch glasses and tongs, all of
which have 3D models (`src/studio3d/equipment3d/registry.json`). There is **no evaporating basin model**: the salt
water would be evaporated in a beaker, or a basin added under the standing yes for new 3D models.

| # | Part | What the student does | Today |
|---|---|---|---|
| 1 | Weigh a Solid (`weighing-3d`) | weighs about 5.00 g of the mixture | composes |
| 2 | Pull the iron out with a magnet in a paper wrap, weigh it | no part; the dry test's magnet only records attracted or not | missing (G10a) |
| 3 | Dissolve a Solid (`dissolving-3d`) | dissolves the salt in 20 mL of water, stirring; the sand stays | composes |
| 4 | Filter off the sand, dry and weigh it | the filtration parts take only a precipitate | missing (G10b) |
| 5 | Evaporate the filtrate to dryness, weigh the salt | the solvent recovery part evaporates without heat, after a drying agent | missing (G10c) |
| 6 | Percent composition | needs G1 | missing |

In the draft, part 3 comes straight after part 1, so the iron is still in the beaker. The dissolving part already
handles that correctly: the runtime dissolves only the solid the step names (`sodium-chloride`) and leaves the rest
undissolved, as a mixture (`dissolveSolidInTarget` in `src/runtime/reducer.ts`).

## Every number a student sees, and its source

- **5.00 g of mixture (planned), 20 g in the jar, 40 % sand, 40 % salt, 20 % iron by mass:** the teacher's choice.
  No chemistry source is needed; the jar's three solutes hold 8 g, 8 g and 4 g.
- **20 mL of water:** the dissolving part's default. It dissolves the 2.00 g of salt easily: sodium chloride's
  solubility is about 36 g per 100 g of water at 20 °C (CRC Handbook, **cited from memory**).
- Expected masses: iron 1.00 g, sand 2.00 g, salt 2.00 g, from the composition above.

## The expected answer and its tolerance

- **Iron 20.0 %, sand 40.0 %, salt 40.0 %**, each from the student's own recovered mass over their own weighed
  mixture.
- Proposed tolerance 0.5 percentage points on the student's arithmetic, once G1 marks it. The model recovers every
  gram; a real class loses some sand on the paper and salt that spits, so the three seldom add to 100 %.

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles.
2. Keep the magnet wrapped in its paper so the iron filings can be wiped off it.
3. Evaporate the salt water gently: if it spits, turn the heat down. Lift the hot dish only with tongs.
4. Put the sand and iron in the solid waste and the salt in its labelled beaker, as your teacher directs.

Written for this design from the usual wet-lab practice; the materials are low hazard. No data sheet was read.

## What is left out compared with the wet lab

- Rinsing the sand on the paper to carry all the salt through, and drying the sand in an oven: these would come with
  G10b.
- A mixture whose make-up the students do not know: the jar's composition is the teacher's and could be hidden in
  the label.
- Decanting instead of filtering.

## Gaps, and where they go

- **G10a: separate a solid from a solid mixture with a magnet.** The magnet's only step is the dry test's
  `test-magnetic-response`, which records 0 or 1 from a portion in a test tube (`src/runtime/reducer.ts`). Moving the
  iron's grams from the mixture into a weighing boat is new runtime code: wave 5.
- **G10b: filter off an undissolved solid.** The filtration parts settle and collect a precipitate; the runtime
  refuses a vessel with none ("There is no precipitate in the vessel to settle."). The sand left by the dissolving
  step is an undissolved solid, not a precipitate. Either the runtime treats it as one, or the filtration accepts
  any undissolved solid: runtime code, to be confirmed by the wave 5 note.
- **G10c: evaporate a water solution to dryness with heat.** `solvent-recovery-3d` dries an organic layer with a
  drying agent first, and the runtime's recovery supports only "external-unheated-evaporation" ("This recovery mode
  supports instructor-supervised unheated solvent removal only."). Boiling water off salt water with a hot plate or
  burner is runtime code: wave 5.
- **G1 (batch 1): a calculating part that reads any earlier results**, for the three percents.

## New materials or rules (described only; not added)

- **The mixture** as a solid with three solutes, sand, sodium chloride and iron, in grams: in the document only, as
  the draft does. Sodium chloride is already in `substances.json` (58.4428 g/mol); sand and iron need no molar mass
  for this lab.
- No reaction rule: nothing reacts.

## Decisions for Emil

1. Move this experiment to wave 5, with a design note for the three runtime additions (magnet separation, filtering
   an undissolved solid, evaporating with heat)? Recommended: yes. Each would serve other labs too (recrystallisation,
   recovering a salt after a reaction).
2. Evaporate in a 250 mL beaker, or add an evaporating basin model (your standing yes of 2026-11-24 for new 3D
   models covers it)? Recommended: add the basin when the wave 5 work starts; it is the right vessel.
3. Approve the mixture's make-up, 40 % sand, 40 % salt and 20 % iron, as the default. Recommended: yes; a teacher
   can change the jar.
4. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems, for the two parts it holds. Nothing was played. The refusals named
above were read in `src/runtime/reducer.ts`, not run.
