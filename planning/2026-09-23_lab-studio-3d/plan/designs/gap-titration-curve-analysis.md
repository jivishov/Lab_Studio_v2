# Titration Curve Analysis in 3D

Written 2026-12-15 for Emil's item 3 of that day ("bears low calibration and titration curve analysis ... Make it
independent from 2d."). **Not built.** Beer's Law Calibration now plays in 3D from its own 3D version
(`scripts/practice3d/beersLawCalibrationPractice.mjs`). Titration Curve Analysis does not: a faithful 3D version needs
a new atom and a change to a shared bench zone, which item 3 did not approve. Until Emil answers, the 3D route shows
the reason and offers the 2D version, and the Studio's library marks it "Not yet in 3D"
(`src/studio3d/standIns.ts`, `HELD_FROM_3D`). The 2D technique and the 2D player are unchanged.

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
