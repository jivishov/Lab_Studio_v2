# Design: Standardize Sodium Hydroxide with KHP

Candidate 5 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`).

Draft document: `standardize-naoh-with-khp.experiment.json`. **It composes with 0 problems, but only its first three
parts: the weighing, the dissolving and the burette.** The titration and the calculation cannot be composed today.
The draft holds a placeholder step where they go.

Verdict: **not buildable from today's parts.** It needs two pieces of parts-library work (G1, G3 below). Neither
should need runtime code, so it can stay in wave 4 as a build package that also adds parts. If G3 turns out to need
a runtime change, it moves to wave 5.

## Update (S24-parts-1, 2026-12-14)

The whole experiment now composes and plays. G3 is built as a new part, Standardize a Titrant against a Weighed
Solid (`weighed-standard-titration-3d`), and G1 as Calculate from Earlier Results (`result-calculation-3d`). The draft
is: prepare the burette; then three times, a trial of the new part followed by a Calculate from Earlier Results that
works out the base's molarity (mass ÷ 204.22 ÷ ((final − initial) ÷ 1000), within 0.0005 M); then a fourth Calculate
from Earlier Results that averages the three, within 0.0005 M. It composes with 0 problems, and the automatic player
finishes it in 634 steps, each trial at 0.1000 M; its only findings are the titration branches it did not take.

G3 came out differently from the shape this note proposed, for one reason: a trial the student rejects (overshot)
starts again from the trial's first step. A part that received a solution dissolved by an earlier part would then
have nothing to titrate, because the rejected sample is in the waste. So the new part weighs its own portion of KHP,
tips it into the titration flask, rinses the boat in, adds measured water and swirls it to dissolve, then titrates.
That is also how the wet lab does it ("weighed straight into the titration flask", above). A test that rejected the
first trial once confirmed the student weighs a fresh portion and the experiment still finishes. The KHP is dissolved
in the flask itself, swirled, because Dissolve a Solid's beaker has a seat for the stirring rod that the flask does
not; so the 250 mL beaker and the stirring rod leave the bench, and the phenolphthalein dropper and pH meter join it
(the titration trial reads the pH at the endpoint, as Titrate an Acid to an Indicator Endpoint does).

Two things to know:

- The runtime's titration model works out the endpoint from a molarity and the water the student measured, not from
  the weighed mass. The draft dissolves the KHP in 30 mL (0.5106 g in 30 mL is 0.083341 M, so 25.00 mL of 0.1000 M
  base), measured within 0.5 mL, so the endpoint can move by up to about 1.7% with the water. The student's answer is
  still marked from the student's own readings. 30 mL rather than 50 mL, so three trials' waste fits the 250 mL waste
  beaker. A model that takes its moles from the weighed mass would be a runtime addition; it is not needed to ship.
- The boat is rinsed into the flask in one squirt, not three: the runtime counts a rinse's squirts by step and does
  not reset the count when a trial is rejected, so a three-squirt rinse could not be repeated.

## What students find out

The exact molarity of a sodium hydroxide solution labelled "about 0.1 M", by titrating a weighed amount of a primary
standard, potassium hydrogen phthalate (KHP, KHC8H4O4), which reacts one to one with the base:
KHC8H4O4 + NaOH → KNaC8H4O4 + H2O.

## The bench, and the parts in order

15 items: analytical balance, weighing boat, KHP jar (dried), spatula, 250 mL beaker, distilled water bottle,
graduated cylinder, stirring rod, wash bottle, ring stand and burette clamp, 50 mL burette, 250 mL titration flask,
filling funnel, bottle of "Sodium hydroxide, about 0.1 M", titration waste beaker. Every item has a 3D model.

| # | Part (preset) | What the student does | Bench items | Today |
|---|---|---|---|---|
| 1 | Weigh a Solid (`weighing-3d`) | weighs about 0.5106 g of KHP | balance, boat, KHP jar, spatula | composes |
| 2 | Dissolve a Solid (`dissolving-3d`) | dissolves it in 50 mL of water | 250 mL beaker, boat, water bottle, cylinder, rod, wash bottle | composes |
| 3 | Prepare a Burette (`burette-preparation-3d`) | conditions the burette with the NaOH | ring stand, burette, flask, funnel, NaOH bottle, waste beaker | composes |
| 4 | Titrate the dissolved KHP to the phenolphthalein endpoint | (needs G3) | | missing |
| 5 | Calculate the NaOH's molarity: mass ÷ 204.22 ÷ (volume delivered ÷ 1000) | (needs G1) | | missing |
| 6 | Repeat 1, 2, 4, 5 twice more and average | the mean step works as in the vinegar design | | after G1 and G3 |

## Every number a student sees, and its source

- **KHP's molar mass, 204.22 g/mol:** worked out from the IUPAC 2007 atomic weights the chemistry tables use
  (`src/studio3d/chemistry/atomicMasses.json`): 8 × 12.0107 + 5 × 1.00794 + 39.0983 + 4 × 15.9994 = 204.2212.
  Hydrogen (1.00794) and potassium (39.0983) are IUPAC 2007 values not yet in that table; the build would add them.
- **0.5106 g of KHP (planned):** chosen so that 0.1000 M NaOH delivers 25.00 mL, half the burette:
  0.1000 × 25.00 ÷ 1000 × 204.2212 = 0.5106 g.
- **The NaOH's true molarity, 0.1000 M:** the saved Acid-Base Titration experiment's titrant (0.100 M). Not shown to
  the student; the label says "about 0.1 M". See decision 2.
- 50 mL of water to dissolve the KHP: a usual amount; it does not enter the answer.
- For the titration model (the pH the meter shows during the titration): the hydrogen phthalate ion's Ka, pKa 5.41
  (CRC Handbook of Chemistry and Physics, "Dissociation constants of organic acids in aqueous solution", phthalic acid
  pK2; cited from memory, not read in this session). Decision 3.

## The expected answer and its tolerance

0.5106 g ÷ 204.2212 g/mol = 2.5002 mmol; ÷ 25.00 mL = **0.1000 M NaOH**. Tolerance 0.0005 M on each trial and on the
mean, the titration parts' own tolerance.

## Safety text (the students' words, for Emil to approve)

1. Wear eye protection.
2. Sodium hydroxide solution at about 0.1 M can irritate the eyes and skin: rinse any splash with plenty of water and
   tell your teacher. (Corrected by the fidelity review of 2026-12-14, F12: at 0.4 % it is an irritant, CLEAPSS Hazcard
   91, not corrosive.)
3. KHP dust irritates the eyes: handle it with the spatula.
4. Keep the burette clamped upright, and fill it below eye level through the funnel.
5. Put the titration waste in the waste beaker; your teacher disposes of it.

I did not read a safety data sheet in this session; note 3 should be checked against the KHP the school buys.

## What is left out compared with the wet lab

- Drying the KHP in an oven before weighing: the jar is labelled "dried".
- Weighing by difference from a weighing bottle: the student taps the KHP onto a boat, as every weighing part does.
- In the wet lab the KHP is weighed straight into the titration flask. Here it would be dissolved in a beaker and the
  titration part would have to take it from there (G3).
- The true NaOH molarity is fixed in the titration model. It does not follow the KHP mass the student weighs, so a
  teacher who changes the planned mass must change the model too.

## Gaps, and where they go

- **G1: a calculating part that reads any earlier results** (described in
  `limiting-reactant-calcium-carbonate.md`). Here it must read a balance reading (a measurement in g) and the volume
  delivered. Parts library, 3D-only.
- **G3: titrate a solution that is already in a vessel, and hand on the burette readings.** The titration part
  (`indicator-titration-3d`) measures its acid from a bottle with a cylinder and pours it into its own flask, and its
  calculation always solves for the acid, using the base's known molarity (`acidBaseMolarity`). For KHP the unknown is
  the base. It needs a preset that skips the measuring, receives the vessel holding the dissolved KHP, hands on the
  initial and final burette readings as results, and leaves the calculation to G1. The dissolving part also accepts
  only a 250 mL beaker; the titration flask is an Erlenmeyer, so one of the two parts needs the other's vessel added.
  Parts library, 3D-only. If the titration atoms refuse a flask that was filled outside the part, that is runtime
  code and the design moves to wave 5.

## New materials or rules

- **Potassium hydrogen phthalate** as a substance in `src/studio3d/chemistry/substances.json`: formula KHC8H4O4,
  204.2212 g/mol, from the IUPAC 2007 atomic weights. Needs H and K added to `atomicMasses.json` from the same source.
- **The reaction KHC8H4O4 + NaOH → KNaC8H4O4 + H2O** in `reactions.json`, one to one. Source to name in the build:
  any general chemistry text's standardization procedure; I did not read one in this session.
- A titration model in the document, type acidBase, analyte the hydrogen phthalate ion (weak, pKa 5.41), titrant NaOH
  0.1000 M, analyte 2.5002 mmol in about 50 mL.

None of these is added to product files in this package.

## Decisions for Emil

1. Build the two parts-library pieces (G1, G3) inside the acids-and-bases build package, or move KHP to wave 5?
   Recommended: build them in wave 4; G1 is shared with four other designs.
2. The NaOH's true molarity: 0.1000 M (the shipped titrant), or a value that is not round, such as one a class's
   own standardization gives, so students cannot read the answer off the label? Recommended: 0.1000 M unless you
   give another.
3. Approve pKa 5.41 for the hydrogen phthalate ion from the CRC Handbook, to be checked against the edition at hand.
4. Approve the safety text.

## What was checked

`compose-check.mjs` on the draft: 0 problems, for the three parts it holds. Nothing was played. Whether the runtime
dissolves a solute id it does not know (`potassium-hydrogen-phthalate`) was not checked.
