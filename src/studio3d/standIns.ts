/**
 * The 2D catalogue's techniques that the 3D routes never play from their 2D file (Emil's answers of 2026-12-15, item 3:
 * "If it's possible to fix without fixing the 2D content, go ahead. Make it independent from 2d."). The 2D files and
 * the 2D player stay as they are.
 *
 * `STANDS_IN_3D` names, for a 2D technique, the 3D practice version that plays in its place. `scripts/practice3d`
 * writes that version from this table (its list `STANDS_IN`) and lists it in `public/techniques-3d/index.json` with the
 * 2D technique as its `basedOn`. `#/3d/technique/<2D id>` opens the 3D version, and the Studio's library marks the 2D
 * version "Not yet in 3D" with `STOOD_IN_REASON`.
 *
 * `PLAYED_AS_EXPERIMENT_3D` names, for a 2D technique, the 3D experiment that plays in its place (`public/labs-3d`, built
 * from `scripts/practice3d/experiments/<id>.json`). `#/3d/technique/<2D id>` opens that experiment (`routes3d.ts`), the
 * 3D home and the simulation switcher list it with the other experiments, and the Studio's library marks the 2D version
 * "Not yet in 3D" with `EXPERIMENT_IN_PLACE_REASON`. Nothing on the 3D side reads the 2D file (Emil, 2026-12-25, for
 * Titration Curve Analysis: option A of `plan/designs/gap-titration-curve-analysis.md`).
 *
 * `HELD_FROM_3D` names a 2D technique that does not play in 3D yet, and why, in words for the teacher. The 3D route
 * shows the reason without loading the 2D file, and the Studio's library marks it "Not yet in 3D" with the reason.
 */
export const STANDS_IN_3D: Readonly<Record<string, string>> = {
  // Its 3D version fills the cuvettes from a beaker with a Beral pipette, seats them in the photometer and takes them
  // out again, and mixes the standard by stoppering and inverting its tube (scripts/practice3d/beersLawCalibrationPractice.mjs).
  "beers-law-calibration": "beers-law-calibration-practice",
};

export const PLAYED_AS_EXPERIMENT_3D: Readonly<Record<string, string>> = {
  // Its 3D experiment screens the acid and the base with pH paper, records the acid's pH curve with no indicator in the
  // Erlenmeyer flask, reads the equivalence volume off it and works out the molarity, with the 2D technique's numbers
  // (scripts/practice3d/experiments/titration-curve-analysis-3d.json). It was held from 3D until then (2026-12-15).
  "titration-curve-analysis": "titration-curve-analysis-3d",
};

export const HELD_FROM_3D: Readonly<Record<string, string>> = {};

/** The Studio's note on a 2D technique whose 3D version plays in its place. */
export const STOOD_IN_REASON = "This 2D version does not play in 3D: its 3D version, with its own steps, plays in its place. "
  + "Open it from the simulation switcher.";

/** The Studio's note on a 2D technique whose 3D experiment plays in its place. */
export const EXPERIMENT_IN_PLACE_REASON = "This 2D version does not play in 3D: a 3D experiment, with its own steps, plays in its place. "
  + "Open it from the 3D home page or the simulation switcher.";

/** The 2D techniques the 3D routes do not play from their 2D file, with the reason the Studio shows. */
export const notIn3DFrom2D = (id: string): string | undefined =>
  HELD_FROM_3D[id] ?? (STANDS_IN_3D[id] ? STOOD_IN_REASON : PLAYED_AS_EXPERIMENT_3D[id] ? EXPERIMENT_IN_PLACE_REASON : undefined);
