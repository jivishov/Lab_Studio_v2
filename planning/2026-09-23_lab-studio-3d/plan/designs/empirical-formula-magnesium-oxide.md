# Design: Empirical Formula of Magnesium Oxide

Candidate 3 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1.

Draft document: `empirical-formula-magnesium-oxide.experiment.json`. **It composes with 0 problems, but it cannot be
played:** the runtime refuses a heating whose product weighs more than the sample, and magnesium gains mass when it
burns. The compose check does not see this, because the limit is in the runtime, not in the part.

Verdict: **moves to wave 5.** It needs runtime code (G7): a heating that gains mass, and a step that lifts the lid to
let air in. G6 and G1 would then cover the words and the arithmetic.

## What students find out

The empirical formula of the oxide magnesium forms when it burns in air: 2 Mg(s) + O2(g) → 2 MgO(s). They weigh a
coil of magnesium ribbon in a crucible, heat it with the lid lifted now and then until it has all turned to white
ash, and weigh again. The mass gained is oxygen. The mole ratio of magnesium to oxygen comes out 1 : 1, so the
formula is MgO.

## The bench, and the parts in order

11 items, the same heating bench as `percent-water-in-a-hydrate.md`: heat-safe pad, analytical balances A and B,
crucible with lid, a vial of cleaned magnesium ribbon (0.5 g), ring stand, clay triangle, Bunsen burner, crucible
tongs, and two 250 mL beakers labelled "Unused magnesium ribbon" and "Magnesium oxide product". Every item has a 3D
model. The ribbon is shown as a generic grey solid ("solid" look); no model draws a coil of ribbon.

| # | Part (preset) | What the student does | Bench items doing the jobs | Today |
|---|---|---|---|---|
| 1 | Heat and Reweigh (`thermal-decomposition-mass-loss-3d`) | weighs the empty crucible, adds about 0.25 g of ribbon and weighs it, builds the stand, heats strongly twice, cools and weighs | every item above | composes; the heating is refused at play (G7) |
| — | lifting the lid to let air in, during the heating | no part, no atom | | missing (G7) |

Lab steps the document adds: goggles (with a note that the teacher has sanded the ribbon); predict whether the mass
goes up, down or stays the same (a choice); a placeholder for the lid; the mass of oxygen (a number, unmarked); the
mole ratio (a number, unmarked until G1); the formula and one source of error (free text).

## Every number a student sees, and its source

- **0.2500 g of magnesium (planned), 0.5 g in the vial:** chosen to fit a crucible and burn in two heatings; the
  teacher's setting. The usual wet-lab amount is 0.2 to 0.3 g, from memory of school lab manuals.
- **Crucible and lid 25 g, warming 2 min, each heating 10 min:** the shipped heating experiment's settings.
- **Mass after heating, 0.4146 g (the model's value):** 0.2500 × 40.3044 ÷ 24.3050 = 0.41457 g, worked out from the
  molar masses below.
- **Magnesium 24.3050 g/mol:** IUPAC 2007, **cited from memory**; it is not in `atomicMasses.json`.
- **Oxygen 15.9994 g/mol:** `src/studio3d/chemistry/atomicMasses.json` (IUPAC 2007).
- **MgO 40.3044 g/mol:** the sum of the two.

## The expected answer and its tolerance

- Mass of magnesium 0.2500 g; mass of oxygen 0.4146 − 0.2500 = **0.1646 g**.
- Moles: magnesium 0.2500 ÷ 24.305 = 0.010286 mol; oxygen atoms 0.1646 ÷ 15.9994 = 0.010288 mol. **Ratio 1.000**, so
  the formula is **MgO**. Proposed tolerance 0.02 on the ratio, from the student's own readings (G1).
- A real class gets ratios below 1, mostly from magnesium nitride and from smoke escaping. The model gives the ideal
  result; see "What is left out".

## Safety text (the students' words, for Emil to approve)

1. Wear splash-proof goggles.
2. Do not look straight at burning magnesium: its white light can hurt your eyes. If the ribbon flares, close the lid
   with the tongs.
3. Lift the lid only a little, with the tongs, and only for a moment, so the white smoke stays in the crucible.
4. Move the hot crucible only with crucible tongs, cool it on the heat-safe pad, and never put it on the balance warm.
5. Put the cooled product in its labelled beaker as your teacher directs.

Note 4 is the shipped heating experiment's. Notes 2 and 3 are the usual wet-lab warnings, from memory; no data sheet
was read in this session.

## What is left out compared with the wet lab

- **Magnesium nitride.** In air, some magnesium forms Mg3N2. Wet labs add a few drops of water and heat again to turn
  it into the oxide (giving off ammonia). The model makes pure MgO, so the ideal ratio comes out.
- Sanding the ribbon: the teacher has done it.
- Smoke lost when the lid is lifted: none is lost in the model.
- The bright flare and the white ash: no viewer look for either.

## Gaps, and where they go

- **G7: a heating that gains mass, with the lid lifted to let air in.** Three things refuse it today, all read in
  `src/runtime/reducer.ts`: the `heat-crucible` operation refuses a `residueMassG` larger than the crucible's
  contents ("The residue's mass is not set up"); the carbonate calculation refuses a final mass not lower than the
  initial one; and no operation or atom lifts the lid for air during heating (the part only sets it askew). The
  first and third are runtime code shared with 2D, so this is **wave 5**. The product would also need its own label
  (the runtime's `productLabel`, see G6) and its own look.
- **G6 (this batch): heat and reweigh any solid**, for the words ("Add the magnesium", not "the mixture") and a plain
  mass-change formula. See `percent-water-in-a-hydrate.md`. G7 would extend it to a mass gained.
- **G1 (batch 1): a calculating part that reads any earlier results**, for the mole ratio.

## New materials or rules (described only; not added)

- **Magnesium** (Mg, 24.3050 g/mol) and **magnesium oxide** (MgO, 40.3044 g/mol) in `substances.json`, with Mg added
  to `atomicMasses.json` from IUPAC 2007, checked against the source first. Only needed if the build works the
  product's mass out from the planned mass.
- **A combustion rule** 2 Mg + O2 → 2 MgO in `reactions.json`, for the same purpose; like the hydrate's rule it would
  need code in `workedOut.ts`, which handles precipitates only.

## Decisions for Emil

1. Move this experiment to wave 5, with a design note for a heating that gains mass and a lid lifted for air (G7)?
   Recommended: yes. It is one of the most common stoichiometry labs, and G7 is a small runtime change once G6 exists.
2. Model the ideal result (pure MgO, ratio 1.00), or have the model leave some magnesium nitride so the ratio comes
   out low as in a real class? Recommended: the ideal result, with the nitride in the teacher's notes; a built-in
   error would need a source for its size.
3. Approve the safety text.
4. Approve magnesium 24.3050 (IUPAC 2007, cited from memory).

## What was checked

`compose-check.mjs` on the draft: 0 problems. The refusal at play was found by reading the runtime, not by playing.
