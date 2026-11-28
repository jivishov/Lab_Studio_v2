import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";
import { roundedResults } from "./support/runState";

/**
 * How Long Will That Marble Statue Last? (stage S19, the temperature-and-time pack, 2026-11-26): the shipped
 * marble-statue-kinetics lab's three acid runs built from catalogue parts. Safety, then for 2 M, 4 M and 6 M acid in
 * turn 0.29 g of marble weighed, 50 mL of acid measured into a flask at the gas syringe, the marble tipped in and the
 * stopper with its delivery tube seated, the gas volume read every 5 s from the shipped lab's rate model for that
 * acid, and the initial rate over 5 s worked out; then the three rates compared (C3D_S19_TEMPERATURE_EVIDENCE.md).
 * The marble, the plateau and the interval changed with the fidelity review of S00-S20 (M13, 2026-11-27).
 */
const SAVED = "S19_marble_statue.experiment.json";

describe("The marble statue, from the temperature-and-time pack's parts", () => {
  it("builds clean and plays to the end: the rate rises with the acid", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 54]);
    expect(verdict.findings).toEqual([]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The shipped lab's gas-syringe models with 0.29 g of marble: 70.9 mL at most (0.29 g of calcium carbonate at
    // 24.47 L/mol), V = 70.9(1 - e^(-0.055 f t)) with f 0.55, 1 and 1.45 for 2 M, 4 M and 6 M acid, so 9.95, 17.0 and
    // 23.3 mL after 5 s, read to the syringe's 1 mL marks (`readingStepMl`, M13): 10, 17 and 23 mL.
    expect(roundedResults(played.state)).toEqual([
      ["run-2m--initial-rate", 2, true],
      ["run-4m--initial-rate", 3.4, true],
      ["run-6m--initial-rate", 4.6, true],
    ]);
  });
});
