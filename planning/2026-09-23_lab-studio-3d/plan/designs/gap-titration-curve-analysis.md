# Titration Curve Analysis in 3D

Written 2026-12-15 for Emil's item 3 of that day ("bears low calibration and titration curve analysis ... Make it
independent from 2d."). **Not built.** Beer's Law Calibration now plays in 3D from its own 3D version
(`scripts/practice3d/beersLawCalibrationPractice.mjs`). Titration Curve Analysis does not: a faithful 3D version needs
a new atom and a change to a shared bench zone, which item 3 did not approve. Until Emil answers, the 3D route shows
the reason and offers the 2D version, and the Studio's library marks it "Not yet in 3D"
(`src/studio3d/standIns.ts`, `HELD_FROM_3D`). The 2D technique and the 2D player are unchanged.

*Built 2026-12-25 (Emil: "go with your recommendation", option A): Titration Curve Analysis plays in 3D as the
experiment `titration-curve-analysis-3d`, and it is no longer held from 3D. See "Built 2026-12-25: option A" at the
end.*

## Why it does not play in 3D today

The 2D technique has 12 steps: screen the acid and base with pH paper; measure 25 mL of the unknown acid and pour it
into a 250 mL beaker; put the pH probe in; read and record the starting pH; clamp and fill the burette (45 mL of
0.1 M NaOH); read the burette; deliver the titrant; record the equivalence volume read off the curve; work out the
acid's molarity. Three of those steps cannot be played in 3D as written.

1. **Delivering the titrant.** The 2D delivery adds NaOH one drop (0.05 mL) at a time until the endpoint, then
   accepts it (`src/runtime/reducer.ts`, "The endpoint has not been reached."). The 3D bench never dispenses drops:
   decision C23 (2026-11-23) has the student type each addition on the step card, and record the pH after it, as the
   shipped 3D titrations do. The automatic player stops at this step.
2. **The titration beaker.** The 2D titrates in a 250 mL beaker, because the pH probe needs the depth and the wall
   clearance (its note cites TIT-04 and the equipment-role registry). On the 3D bench the burette's receiving spot,
   `ring-stand-burette-receiver` in `src/domain/interactionZones.ts`, takes only the 125 mL and 250 mL Erlenmeyer
   flasks. Accepting a beaker there is a change to a shared zone, which the 2D reads too.
3. **The pH paper screen.** No atom handles pH paper (`src/domain/atomRegistry.json`). In 2D the screen is a note with
   no handling. In 3D, a note beside a strip of pH paper that the student never touches would be a pretend action.

## What a 3D version would be

The 3D parts library already plays most of this. Record an Indicator-Free pH Curve (`formal-ph-curve-3d`, the formal
trial of the shipped `acid-base-titration-curves` experiment) fills and reads the burette, measures the sample into a
250 mL Erlenmeyer flask, immerses the pH probe, and records a pH for each typed addition. Calculate from Earlier
Results (`result-calculation-3d`, G1) can work out the molarity from the equivalence volume. A 3D version could be an
experiment of those two parts, with one step between them in which the student records the equivalence volume read
off the curve.

The numbers would come from the 2D technique's model, `curve-unknown-acid`: CH3COOH at 0.099 M, Ka 1.753 × 10⁻⁵ (the
NIST source the 2D file names), 25 mL of acid, 0.1 M NaOH, 25 °C, and the molarity marked within 0.005 M. The
equivalence volume is then 24.75 mL and the molarity 0.099 M. Whether the formal trial can take those values as
settings (its own weak-acid model is CH3COOH at 0.08 M with Ka 1.8 × 10⁻⁵) is to be checked when it is built.

## Questions for Emil

1. **The vessel.** Should the 3D version titrate in the 250 mL Erlenmeyer flask, as the 3D formal trial already does
   with the probe in it, or should the burette's receiving spot also take the 250 mL beaker (a shared-zone addition,
   seen by the 2D too)? *Recommendation:* the Erlenmeyer flask. It needs no shared change, and the 3D titrations
   already immerse the probe in it.
2. **The pH paper screen.** Leave it out of the 3D version, or build a pH paper atom (dip a strip, read its colour)?
   *Recommendation:* leave it out for now and say so on the setup page; the pH probe reads the acid's pH a few
   steps later. A pH paper atom is a wave 5 package of its own.
3. **The form.** A 3D experiment built from the two parts above, listed with the other experiments, or a practice
   version that stands in for the 2D technique, as Beer's Law Calibration's does? *Recommendation:* the experiment. It
   reuses parts that already play, and the curve the student builds is the point of the lab.

## Checked 2026-12-25: the formal trial does not take this model's numbers; not built

For the second half of Emil's item 2 of 2026-12-24 ("Go ahead with the titration curve analysis pH paper atom"). The
pH paper atom and its part are built (`gap-ph-paper-atom.md`). Questions 1 and 3 above are taken as recommended, under
Emil's standing instruction: the 250 mL Erlenmeyer flask, with no change to `ring-stand-burette-receiver`, and an
experiment built from parts. The experiment was to be the pH paper screen of the acid and of the base, then Record an
Indicator-Free pH Curve (`formal-ph-curve-3d`), then a step recording the equivalence volume, then Calculate from
Earlier Results for the molarity, with `curve-unknown-acid`'s numbers. **It is not built**, because the formal trial
cannot take those numbers without a shared-code change, which no answer approves.

**Why.** The formal trial checks its model against one of three pairings written into the shared runtime,
`formalPhVolumeContexts` in `src/runtime/titrationProcedure.ts`. Every formal operation refuses a model whose formula,
role, strength, molarity or Ka differs from its pairing's (relative tolerance 1 × 10⁻⁹). The only weak-acid pairing,
`weak-acid-strong-base`, is CH3COOH at 0.08 M with Ka 1.8 × 10⁻⁵ and 0.1 M NaOH. `curve-unknown-acid` is 0.099 M with
Ka 1.753 × 10⁻⁵, so the trial refuses it. The pairing is a setting (`contextId`), but only those three values exist.

**Checked by running it**, with the c3d check's own compose, build and automatic player on scratch copies of the
shipped titration curves document (nothing in the repository changed):
- the weak-acid pairing with its own model: completes in 182 steps;
- the same pairing with the model's molarity and Ka set to `curve-unknown-acid`'s: stops at "Read the initial burette
  level", refused: "The bound chemistry model does not match the selected formal context identity, orientation,
  strength, or configured value.";
- with a fourth pairing added to a scratch copy of the runtime (CH3COOH 0.099 M, Ka 1.753 × 10⁻⁵; NaOH 0.1 M):
  completes in 187 steps. Nothing else stops it: the 25 mL aliquot is within the trial's 10 to 25 mL, and 1.2 × 24.75
  = 29.7 mL is within its 50 mL.

**Question for Emil.**
- *A.* Add that fourth pairing to `formalPhVolumeContexts`: one entry, an addition. The three pairings already there
  and every shipped 2D and 3D lab stay unchanged, since none names the new one. The 3D version then has the 2D
  technique's numbers: equivalence 24.75 mL, molarity 0.099 M marked within 0.005 M.
- *B.* No shared code: titrate the formal trial's own weak-acid pairing, the shipped titration curves experiment's
  model (CH3COOH 0.08 M, Ka 1.8 × 10⁻⁵, 0.1 M NaOH). Equivalence 20.00 mL, molarity 0.080 M. The strips read the same
  (acid pH 2.92, read as 3; base 13), but the 3D numbers then differ from the 2D technique's.
- *Recommendation:* A. It is one entry, it keeps the lab's own unknown, and B would put a second set of numbers on the
  same lab.

**Found while checking, for whoever builds it (all 3D code, no further shared change):**
- An experiment's own record step with a typed number writes a notebook entry, not a measurement (`expandLabStep` in
  `src/studio3d/experiment/labSteps.ts`), so Calculate from Earlier Results cannot read it. The equivalence volume needs
  a small part of its own that records the typed volume as a measurement, as the pH paper part's reading step does.
  The 2D technique does not check the equivalence volume either; it marks the molarity on the student's own volume
  (`acidBaseMolarityFromEquivalenceVolume`), as Calculate from Earlier Results does.
- `formal-ph-curve-3d` declares no results, so the formula takes the 25 mL aliquot and 0.100 M NaOH as constants with
  their sources, unless the part declares its aliquot as a result.
- `load3DTechnique` in `src/studio3d/practice.ts` loads the 2D file for any id that is neither held nor stood in for,
  and `STANDS_IN_3D` maps a 2D technique only to a practice version in `public/techniques-3d`. Taking Titration Curve
  Analysis off `HELD_FROM_3D` therefore needs a new mapping, from the 2D id to the 3D experiment, in the same files, so
  that the 3D route, the home, the shelf and the Studio's library show the experiment and never read the 2D file.

Until Emil answers, the 3D route still shows the reason and offers the 2D version (`HELD_FROM_3D`), and the pH paper
part, Screen a Solution with pH Paper, plays on its own in the parts library.

*Added 2026-12-25 (the verifiers' S3 and C2):* the base's screen is no longer a second copy of that part with its
setting changed. The part is made in two forms, and the setting is gone: Screen a Solution with pH Paper reads the
model's analyte, its beaker starting with the unknown acid, and Screen the Titrant with pH Paper
(`ph-paper-screen-titrant-3d`) reads its titrant, its beaker starting with 0.100 M sodium hydroxide. The experiment
screens the acid with the first and the base with the second (`gap-ph-paper-atom.md`, piece 9).

## Built 2026-12-25: option A

Emil, 2026-12-25, on the question above: "go with your recommendation", which is A. That is his yes to the one
addition to shared code, and nothing more. Titration Curve Analysis now plays in 3D as an experiment of its own,
`titration-curve-analysis-3d`, built from parts, with no 2D content, 2D UI or other shared code changed.

- **The pairing** (`cc6455c`): `formalPhVolumeContexts` in `src/runtime/titrationProcedure.ts` gains a fourth entry,
  `curve-unknown-acid-strong-base`: CH3COOH at 0.099 M with Ka 1.753 × 10⁻⁵, titrated with 0.1 M NaOH, the 2D model's
  numbers. It is a pure addition: the three entries already there are byte-identical, and no 2D technique or lab names
  the new one. A runtime test, `src/runtime/__tests__/formalCurveUnknownAcid.test.ts`, checks that it takes the 2D
  model and finishes the curve past 1.2 × 24.75 mL, refuses the three shipped models, leaves the three shipped
  pairings taking and refusing what they did, and is named by no 2D file.
- **The experiment** (`86263ca`), in the order this note proposed:
  1. Screen a Solution with pH Paper for the acid and Screen the Titrant with pH Paper for the base, each with its own
     fresh strip and a 25 mL portion in a 100 mL beaker. The strips read 3 (orange; the model's pH 2.88) and 13
     (purple).
  2. Prepare a Burette, then Record an Indicator-Free pH Curve, set to the new pairing, in the 250 mL Erlenmeyer flask
     (question 1). The part's three model slots are all bound to the document's one copy of `curve-unknown-acid`.
  3. Read the Equivalence Volume off a pH Curve (`equivalence-volume-3d`, `scripts/practice3d/parts/equivalenceVolume.mjs`),
     a new 3D part: the 2D technique's "Record equivalence volume" step as a measurement that a later part reads. As in
     the 2D technique it is the student's reading and is not marked.
  4. Calculate from Earlier Results for the acid's molarity: the equivalence volume × 0.100 M ÷ 25 mL, the two
     constants with their sources (the formal part declares no results), marked within 0.005 M, the 2D tolerance.
  The automatic player finishes it in 191 steps: the strips read 3 and 13, the curve finishes at 30.85 mL, the
  equivalence volume is the document's model answer, 24.75 mL, and the molarity 0.099 M passes.
- **Independence from 2D:** `src/studio3d/standIns.ts` maps the 2D id to the experiment (`PLAYED_AS_EXPERIMENT_3D`),
  and `HELD_FROM_3D` is empty. `#/3d/technique/titration-curve-analysis` opens the experiment (`routes3d.ts`),
  `load3DTechnique` refuses the 2D id without reading the 2D file, the 3D home and the simulation switcher list the
  experiment with the others, and the Studio's library marks the 2D version "Not yet in 3D" with a note pointing to the
  experiment. The build checks that the mapping names an experiment it ships.
- **Shipping:** a teacher note (no reading, volume or molarity in it), an acceptance entry, the step texts naming what
  is on the bench (F1; the formal part names its sample bottle by a new word whose default is its old label, so the
  titration curves experiment is unchanged), nothing on the "Before you start" page (F2 and F4: the acid, its portion
  and the titrant are fixed), and one new golden entry. No other fingerprint changed.
- **Found while building:** the formal part's steps name its cylinder and waste beaker by its own labels, so the
  experiment's bench uses those labels, as the titration curves experiment does. The burette is read to 0.05 mL, as
  in that part; the equivalence volume is typed to 0.01 mL, as the curve's volumes are written.
- **Not done:** the hover tag still reads "pH paper strip · empty" (the strip's colour is apparatus state); the pad
  and the step card show the colour, as before.
