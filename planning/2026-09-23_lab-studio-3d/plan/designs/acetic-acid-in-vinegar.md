# Design: Acetic Acid in Vinegar

Candidate 6 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-1, on the model of the sulfate
design (C3 in `DECISIONS_FOR_EMIL.md`).

Draft document: `acetic-acid-in-vinegar.experiment.json`. **It composes with 0 problems.**

Verdict: **can be built now**, from parts that exist, with one new titration model in the document. It needs Emil's
word on the vinegar's strength (decision 1).

## Update (S24-parts-1, 2026-12-14)

The grams of acetic acid per 100 mL are now marked. The draft adds a fifth part after the third trial, Calculate from
Earlier Results (`result-calculation-3d`, gap G1), which reads the three trials' molarities through connections and
works out mean × 60.05 ÷ 10, judged within 0.01 g per 100 mL of the figure the student's own trials give (0.0005 M on
the mean, times 6.005, is 0.003; 0.01 is a proposal for Emil). The mean molarity stays a lab step, as before, and the
label comparison becomes free text after the new part. The draft composes with 0 problems, and the automatic player
finishes it in 825 steps; its only findings are the titration branches it did not take, as in the shipped titrations.
60.05 g/mol is worked out from the IUPAC 2007 atomic weights; hydrogen is not yet in `atomicMasses.json`, so the
constant names the IUPAC table directly.

## What students find out

How much acetic acid a bottle of white vinegar holds, by titrating it with sodium hydroxide of known strength, and
whether that matches the label's "5% acidity".

## The bench, and the parts in order

The bench has 11 items: ring stand and burette clamp, 50 mL burette, 250 mL titration flask, filling funnel, bottle
of 0.100 M NaOH (500 mL), titration waste beaker, sample bottle of vinegar (120 mL), 10 mL graduated cylinder,
phenolphthalein dropper, pH meter, wash bottle. It is the saved Acid-Base Titration bench
(`evidence/S19_acid_base_titration.experiment.json`) with the 10 mL cylinder in place of the larger one. Every item
has a 3D model.

| # | Part (preset) | What the student does | Bench items doing the jobs |
|---|---|---|---|
| 1 | Prepare a Burette (`burette-preparation-3d`) | clamps and conditions the burette with NaOH | ring stand, burette, flask, funnel, NaOH bottle, waste beaker |
| 2-4 | Titrate an Acid to an Indicator Endpoint (`indicator-titration-3d`), three times | measures 5.0 mL of vinegar, adds phenolphthalein, titrates to the first lasting faint pink, reads the pH, works out the molarity | the same, plus the vinegar bottle, 10 mL cylinder, dropper, pH meter, wash bottle |

Lab steps the document adds: goggles first; after trial 3, **average the three molarities**, a calculation step with
the runtime's existing template `meanOfCalculations`, reading the three trials' results through connections, marked
within 0.0005 M; turn the mean into grams per 100 mL and compare with the label (free text); clean up.

Each trial binds the part's model slot to the document's own titration model, `vinegar-naoh`, as the saved
experiments do.

## Every number a student sees, and its source

- **The vinegar's acetic acid: 5.00 g per 100 mL, which is 0.8326 mol/L.** This is the "5% acidity" printed on
  ordinary white vinegar. It is not yet from a named source: see decision 1. The legal floor in the US is 4 g of
  acetic acid per 100 mL (FDA Compliance Policy Guide Sec. 525.825, "Vinegar, definitions"; cited from memory, not
  read in this session, so the build package checks it); 5.00 g sits above it.
- Acetic acid's molar mass, 60.05 g/mol: worked out from the IUPAC 2007 atomic weights that
  `src/studio3d/chemistry/atomicMasses.json` uses (C 12.0107, H 1.00794, O 15.9994): 2 × 12.0107 + 4 × 1.00794 +
  2 × 15.9994 = 60.052. Hydrogen is not yet in that table; the build would add it, with the same source.
- 0.100 M NaOH: the saved Acid-Base Titration experiment's titrant.
- Acetic acid's Ka, 1.753 × 10⁻⁵, which sets the pH the meter shows: the saved experiment's model, citing NIST
  (J. Res. NIST 100(5), the link in the model).
- 5.0 mL of vinegar per trial: chosen so the endpoint, 41.6 mL, fits the 50 mL burette. A real lab often dilutes the
  vinegar tenfold first; see "left out".
- Indicator, purge, increment, endpoint window and pink-persistence settings: the saved experiment's values.

## The expected answer and its tolerance

- Each trial: 0.8326 M × 5.00 mL ÷ 0.100 M = **41.63 mL of NaOH**, and **0.8326 M** worked out from it. The part
  marks each trial's molarity within 0.0005 M of what the student's own readings give.
- The mean: **0.8326 M**, within 0.0005 M.
- In grams per 100 mL: 0.8326 × 60.05 ÷ 10 = **5.00 g per 100 mL**. Free text, not marked.

## Safety text (the students' words, for Emil to approve)

1. Wear eye protection.
2. Sodium hydroxide solution at 0.100 M can irritate the eyes and skin: rinse any splash with plenty of water and tell
   your teacher. (Corrected by the fidelity review of 2026-12-14, F12: at 0.4 % it is an irritant, CLEAPSS Hazcard
   91, not corrosive.)
3. Keep the burette clamped upright, and fill it below eye level through the funnel.
4. Wipe up spills at once.
5. Put the titration waste in the waste beaker; your teacher disposes of it.

I did not read a safety data sheet in this session. Notes 2 and 3 follow the saved titration experiment's notes in
plainer words. Vinegar itself needs no note beyond eye protection.

## What is left out compared with the wet lab

- **No dilution.** Most wet labs pipette 10.00 mL of vinegar into a 100 mL volumetric flask first, then titrate
  25.00 mL. The titration part measures its acid with a graduated cylinder from a bottle; it cannot take it from a
  volumetric flask. So the student measures 5.0 mL of neat vinegar with the 10 mL cylinder, which is less precise.
- The grams per 100 mL figure is not marked (gap G1 in `limiting-reactant-calcium-carbonate.md`). *Marked since
  S24-parts-1; see the update above.*
- The vinegar's density is not used: the label's percent is taken as grams per 100 mL, as US labels mean it.
- The titration model's numbers are fixed: they do not follow the setup field if a teacher changes the 5.0 mL.

## New materials or rules

- A material "White vinegar", a solution of acetic acid, described in the document only. The chemistry tables
  (`src/studio3d/chemistry/`) need nothing: the titration runs on the document's titration model.
- Hydrogen in `atomicMasses.json` (IUPAC 2007, 1.00794) only if the build adds acetic acid to `substances.json`; the
  experiment does not need it to play.

## Decisions for Emil

1. **The vinegar's strength.** Use 5.00 g of acetic acid per 100 mL, the usual label figure, or give another.
   Recommended: 5.00 g per 100 mL, with the label's words as the source, since a class checks a real label.
2. Accept 5.0 mL of undiluted vinegar measured with a cylinder, instead of the wet lab's dilution? Recommended: yes for
   now; a dilution version needs the titration part to take its acid from a volumetric flask.
3. Approve the safety text as written.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played.
