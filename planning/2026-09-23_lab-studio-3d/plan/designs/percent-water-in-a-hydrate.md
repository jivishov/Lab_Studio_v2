# Design: Percent Water in a Hydrate

Candidate 2 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1
(`limiting-reactant-calcium-carbonate.md` and the others in this folder).

Draft document: `percent-water-in-a-hydrate.experiment.json`. **It composes with 0 problems, but it is not right as
it stands:** the heating part's steps call the solid "the mixture", and its calculation works out a carbonate
mixture's composition. The note says why and what would fix it.

Verdict: **wave 4, once G6 exists** (a heat-and-reweigh part for any solid; parts library, no runtime code). The
percent of water is then marked by G6's own formula; the waters per formula unit need G1. The blue colour, the lab's
main observation, needs a new look (G11, a decision for Emil).

## What students find out

How much of a hydrate's mass is water, and how many water molecules go with each formula unit of the salt. They heat
blue copper(II) sulfate pentahydrate until it turns white and stops losing mass:
CuSO4·5H2O(s) → CuSO4(s) + 5 H2O(g). From the mass lost they work out the percent of water (36.1 %) and the ratio of
moles of water to moles of CuSO4 (5), and write the formula CuSO4·5H2O.

## The bench, and the parts in order

11 items, the shipped heating experiment's bench (`scripts/practice3d/experiments/heat-carbonate-replicates.json`)
with one crucible instead of two: heat-safe pad, analytical balances A and B, crucible with lid, a vial of copper(II)
sulfate pentahydrate (2.5 g), ring stand, clay triangle, Bunsen burner, crucible tongs, and two 250 mL beakers
labelled "Unused hydrate — unheated" and "Anhydrous copper(II) sulfate". Every item has a 3D model. The second
balance is there because the heating part asks the student to choose one and keep to it.

| # | Part (preset) | What the student does | Bench items doing the jobs | Today |
|---|---|---|---|---|
| 1 | Heat and Reweigh (`thermal-decomposition-mass-loss-3d`) | weighs the empty crucible, taps in about 2.000 g of hydrate and weighs it, returns the rest, builds the stand, heats twice with the lid askew, cools on the pad and weighs to constant mass, tips the white solid into its beaker | every item above; the vial in the job "the container of mixture issued to the student" | composes, but its words and calculation are wrong (G6) |

Lab steps the document adds (no new part):

- before the part: put on goggles; predict what happens to the colour and the mass (free text);
- after the part: the colour after heating (a choice); the percent of water (a number, unmarked until G6); the
  waters per formula unit (a number, unmarked until G1); the formula and one source of error (free text).

The heating is set to "moderate", not the shipped "strong", because strong heating breaks anhydrous copper(II)
sulfate down further (see the safety text). The runtime keeps the temperature to itself; the student sees only the
flame and the glow, which a moderate heating does not show.

## Every number a student sees, and its source

- **2.000 g of hydrate (planned), 2.5 g in the vial, crucible and lid 25 g, warming 2 min, each heating 10 min:** the
  shipped heating experiment's settings, unchanged. They are teacher's settings, not chemistry.
- **Mass after heating, 1.2785 g (the model's value, shown only through the balance):** worked out from the molar
  masses below: 2.000 × 159.6086 ÷ 249.685 = 1.27848 g, to the balance's 0.0001 g.
- **Water, 18.0153 g/mol:** the runtime's own value (`src/runtime/calculations.ts`, `WATER_MOLAR_MASS_G_MOL`).
- **CuSO4, 159.6086 g/mol, and CuSO4·5H2O, 249.685 g/mol:** worked out from IUPAC 2007 atomic masses, the source of
  `src/studio3d/chemistry/atomicMasses.json`. Sulfur 32.065 and oxygen 15.9994 are in that file. **Copper 63.546 and
  hydrogen 1.00794 are not**, and are cited from memory as the IUPAC 2007 values (hydrogen agrees with the runtime's
  water, 18.0153, and hydrogen peroxide, 34.0147). The step text rounds CuSO4 to 159.61.
- **Percent water in the pure hydrate, 36.08 %:** 5 × 18.0153 ÷ 249.685 × 100 = 36.076 %, worked out from the above.

## The expected answer and its tolerance

- Mass of water: 2.0000 − 1.2785 = **0.7215 g**. Today the part marks the mass lost within 0.002 g (its own
  tolerance, `calculate-composition` in `thermal-decomposition-mass-loss-3d.json`), from the student's own weighings.
- **Percent water: 0.7215 ÷ 2.0000 × 100 = 36.08 %.** Proposed tolerance 0.1 %, on the student's own readings, once
  G6 works it out.
- Moles of water 0.7215 ÷ 18.0153 = 0.040049 mol; moles of CuSO4 1.2785 ÷ 159.6086 = 0.0080102 mol; **ratio 5.00**,
  so x = 5. Proposed tolerance 0.05 on the ratio (G1). The whole number is asked as free text with the formula.

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles.
2. Copper(II) sulfate is harmful if swallowed and irritates the eyes and skin: handle it with the spatula and wash
   your hands afterwards.
3. Heat gently, with the lid askew. Strong heating breaks the white solid down further and gives off choking fumes.
4. Move the hot crucible only with crucible tongs, cool it on the heat-safe pad, and never put it on the balance warm.
5. Copper compounds harm water life: put the white solid and any leftover hydrate in their labelled beakers, never
   down the sink.

Notes 1 and 4 follow the shipped heating experiment. Notes 2, 3 and 5 are from memory of the usual copper(II) sulfate
safety data sheet (harmful if swallowed, eye and skin irritant, very toxic to aquatic life) and of the decomposition
of anhydrous CuSO4 to black copper(II) oxide and sulfur oxides on strong heating. No data sheet was read in this
session; the build package checks them against the one the school uses.

## What is left out compared with the wet lab

- **The colour change.** The viewer has no blue-solid look: the hydrate would show as a generic granular solid, and
  the residue as the runtime's "heated-residue". The blue-to-white change is the lab's main observation (G11).
- Adding a drop of water back to the white solid to see it turn blue and warm up: no rehydration step.
- An unknown hydrate: the hydrate is named. A teacher could later issue "Hydrate X" from the same part.
- The second heating always reaches constant mass; a real student may need a third.

## Gaps, and where they go

- **G6: heat and reweigh any solid.** `thermal-decomposition-mass-loss-3d` takes no words and no materials (its
  catalogue entry's `words` and `materials` are empty), so its steps say "Add the mixture", "Warm the mixture
  gently". Its calculation is the carbonate template (`carbonateMassLossComposition`), which writes in the notebook
  "0.7215 g mass loss; …% NaHCO3 and …% Na2CO3": nonsense for a hydrate. The runtime already has what a general part
  needs: the heating takes a `productLabel` setting (`src/runtime/reducer.ts`, the `heat-crucible` operation; the
  part does not pass it, so the crucible is labelled "Sodium carbonate residue"), and the formula template reads any
  measurement. So a sibling part or second preset with a word for the solid, a word and a label for the product, and
  a formula on its own three weighings (mass lost, and percent lost) is parts-library work in
  `scripts/practice3d/parts/`, 3D only. The residue's hidden solute list still names sodium carbonate (hard-coded in
  the same operation); the 3D player shows no solute names, so students do not see it, but it is noted for the build.
  G6 also serves `heating-sodium-hydrogen-carbonate.md`.
- **G1 (batch 1): a calculating part that reads any earlier results**, here the mass lost and the mass left, to give
  the mole ratio (see `limiting-reactant-calcium-carbonate.md`).
- **G11: a blue crystalline solid look.** `src/equipment/visualStateRegistry.json` has white, beige, grey and coarse
  solid styles, and copper-blue only for solutions. A new solid style is data, not runtime code, but the registry is
  shared with the 2D labs, so it is a shipped-file change asked on its own (decision 3 of the growth plan's
  questions). The residue's look should also be checked to read white or grey-white.

## New materials or rules (described only; not added)

- **Copper(II) sulfate pentahydrate** as a solid material: CuSO4·5H2O, 249.685 g/mol, and **copper(II) sulfate**,
  CuSO4, 159.6086 g/mol, in `src/studio3d/chemistry/substances.json`, with copper 63.546 and hydrogen 1.00794 added
  to `atomicMasses.json` from IUPAC 2007 (checked against the source first). Only needed if the build wants the
  mass after heating worked out from the planned mass instead of typed into the setup.
- **A dehydration rule**, CuSO4·5H2O → CuSO4 + 5 H2O, in `reactions.json`, for the same purpose. The current
  reactions file holds precipitations only, and `workedOut.ts` works out precipitate masses only, so a rule would also
  need code there. Not needed to play: the model's mass is a setup value, as in the shipped heating experiment.

## Decisions for Emil

1. Build it once G6 exists, with the percent of water marked by G6 and the formula's ratio unmarked until G1?
   Recommended: yes.
2. Add a blue crystalline solid look to the shared visual-state registry (G11), or accept a neutral solid and tell
   the students the colour in the step text? Recommended: add the look; the colour change is what students remember
   from this lab.
3. Approve the safety text, after the build checks it against a copper(II) sulfate data sheet.
4. Approve copper 63.546 and hydrogen 1.00794 (IUPAC 2007, cited from memory) for the molar masses in the step text.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played. The runtime's heating and calculation were read in
`src/runtime/reducer.ts`, not run.

## Update (S24-parts-2, 2026-12-14)

G6 is built: **Heat a Solid to Constant Mass** (`heat-to-constant-mass-3d`), made from the same code as the carbonate
heating part, whose own file does not change. The experiment names the solid ("hydrate") and what the heating leaves
("Anhydrous copper(II) sulfate", the crucible's label once heated), so no step says "the mixture". The part works
nothing out and writes no carbonate composition in the notebook; it hands on its four weighings (empty, loaded, first
cooled, final).

The draft now uses it, and marks both answers with Calculate from Earlier Results (G1), each reading the empty, loaded
and final weighings:

- **Percent water**: (loaded − final) ÷ (loaded − empty) × 100, tolerance 0.1 %. The automatic player's answer is
  36.08 %.
- **Waters per formula unit**: ((loaded − final) ÷ 18.0153) ÷ ((final − empty) ÷ 159.61), tolerance 0.05. The player's
  answer is 5.00. The student enters the ratio to two decimal places; the whole number is written with the formula.
  159.61 still rests on copper 63.546 cited from memory (decision 4 above).

The two record steps that stood in for these answers are gone; the colour after heating stays a choice, and the
formula and a source of error stay free text, now in their own group after the ratio. The draft's topic and level use
the library's words ("Stoichiometry and gravimetry", "Introductory"), and it has model answers for its two free-text
steps, so the automatic player can play it.

`compose-check.mjs`: 0 problems. The automatic player (a scratch script that builds the draft as the shipped
experiments are built) finishes it in 41 steps with no finding.

Still open: the blue look (G11, `gap-blue-solid-look.md`). And the runtime's heating keeps the hydrate in the residue's
hidden list of what it holds and adds 1.2785 g of sodium carbonate beside it (`src/runtime/reducer.ts`, the
`heat-crucible` operation). Students do not see that list in 3D and the automatic player finds nothing wrong, but the
record is false; `gap-heated-residue-contents.md` describes the runtime addition that would fix it.

Update (answers of 2026-12-15): the runtime addition is built, with Emil's approval. The heating now leaves the
crucible's hidden list holding 1.2785 g of copper(II) sulfate alone (the experiment's words `residueId`
"copper-sulfate" and `residue` "Copper(II) sulfate").


Update (answers of 2026-12-15, G11): the blue look is built. The vial of hydrate draws with the shared registry's new
`blue-crystalline-solid` state, and the residue still draws near white (`heated-residue`), so the picture now shows the
blue-to-white change. The predict step's sentence saying every solid draws alike is gone, and so is the teacher note's
item about it. See `gap-blue-solid-look.md`.
