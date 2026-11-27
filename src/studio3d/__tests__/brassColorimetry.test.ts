import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";
import { roundedResults } from "./support/runState";

/**
 * Copper in Brass by Colorimetry (stage S19, the brass pack, 2026-11-26): the shipped brass-colorimetry lab's
 * spectrometric method built from catalogue parts. Safety and the wavelength's approval, 1.5 g of brass weighed, the
 * nitric acid worked out and approved, the teacher's diluted digest rinsed into a 100 mL volumetric flask, 10 mL of it
 * poured into the unknown's tube, the 0.400 M standard poured and diluted to four more standards, the
 * spectrophotometer zeroed at 635 nm, the six tubes read, and the calibration line giving the brass's percent copper
 * (C3D_S19_BRASS_EVIDENCE.md).
 *
 * Since H7 of the fidelity review of S00–S20 (2026-11-27): the teacher dissolves the brass in the hood, so no student
 * part handles the 15.8 M acid, and the standards are 8.0, 6.0, 4.0 and 2.0 mL of the 0.400 M standard made up to
 * 10.0 mL, volumes the 10 mL cylinder can measure, read at values worked out from the app's first calibration line.
 */
const SAVED = "S19_brass_colorimetry.experiment.json";

// Six significant figures: the regression's last digits differ with the order the sums are taken in.

describe("Copper in Brass, from the brass pack's parts", () => {
  it("builds clean and plays to the end: the calibration gives 70% copper", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 120]);
    expect(verdict.findings).toEqual([]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // Emil's copperinbrass app and the 2D lab: 1.500 g of 70% brass, 1.050 g of copper in 100 mL, 0.1652 M, which
    // reads 0.366 at 635 nm. The standards read 0.177 to 0.887, from the line through the app's first readings
    // (2.21823 per M, -0.000625).
    expect(roundedResults(played.state)).toEqual([
      ["minimum-acid-volume", 3.98396, true],
      ["standard-0320--diluted-concentration", 0.32, true],
      ["standard-0240--diluted-concentration", 0.24, true],
      ["standard-0160--diluted-concentration", 0.16, true],
      ["standard-0080--diluted-concentration", 0.08, true],
      ["calibration-slope", 2.21875, true],
      ["calibration-intercept", -0.0007, true],
      ["calibration-r-squared", 0.999999, true],
      ["unknown-molarity", 0.165273, true],
      ["copper-mass", 1.05025, true],
      ["copper-percent", 70.0164, true],
    ]);
  });
});
