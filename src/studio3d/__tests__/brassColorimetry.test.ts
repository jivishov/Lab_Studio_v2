import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";

/**
 * Copper in Brass by Colorimetry (stage S19, the brass pack, 2026-11-26): the shipped brass-colorimetry lab's
 * spectrometric method built from catalogue parts. Safety and the wavelength's approval, 1.5 g of brass weighed, the
 * nitric acid worked out and approved, the brass dissolved in 6 mL of 15.8 M acid in the hood and rinsed into a 100 mL
 * volumetric flask, 10 mL of it poured into the unknown's tube, the 0.400 M standard poured and diluted to four more
 * standards, the spectrophotometer zeroed at 635 nm, the six tubes read, and the calibration line giving the brass's
 * percent copper (C3D_S19_BRASS_EVIDENCE.md).
 */
const SAVED = "S19_brass_colorimetry.experiment.json";

// Six significant figures: the regression's last digits differ with the order the sums are taken in.
const results = (state: { calculations: Array<{ id: string; value?: unknown; passed?: unknown }> }) =>
  state.calculations.map((entry) => [entry.id, Number((entry.value as number).toPrecision(6)), entry.passed]);

describe("Copper in Brass, from the brass pack's parts", () => {
  it("builds clean and plays to the end: the calibration gives 70% copper", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 129]);
    expect(verdict.findings).toEqual([]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // Emil's copperinbrass app and the 2D lab: 1.500 g of 70% brass, 1.050 g of copper in 100 mL, 0.1652 M, which
    // reads 0.366 at 635 nm against standards reading 0.055 to 0.887.
    expect(results(played.state)).toEqual([
      ["minimum-acid-volume", 3.98396, true],
      ["standard-0200--diluted-concentration", 0.2, true],
      ["standard-0100--diluted-concentration", 0.1, true],
      ["standard-0050--diluted-concentration", 0.05, true],
      ["standard-0025--diluted-concentration", 0.025, true],
      ["calibration-slope", 2.21823, true],
      ["calibration-intercept", -0.000625, true],
      ["calibration-r-squared", 0.999996, true],
      ["unknown-molarity", 0.165278, true],
      ["copper-mass", 1.05028, true],
      ["copper-percent", 70.0186, true],
    ]);
  });
});
