import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";

/**
 * Separating the Components of Quick Ache Relief (stage S19, the extraction and recovery pack, 2026-11-26): the
 * shipped quick-ache-relief-separation lab built from catalogue parts. Three property tests in the bicarbonate
 * solution, the plan and its approval, then 1.5 g of ground tablet weighed, taken up in ethyl acetate and washed with
 * sodium hydrogen carbonate in the separatory funnel; the water layer is acidified and its solid filtered by suction
 * and dried to constant mass, and the ethyl acetate layer is dried over magnesium sulfate and evaporated; the two
 * masses give the composition (C3D_S19_EXTRACTION_EVIDENCE.md).
 */
const SAVED = "S19_quick_ache_relief.experiment.json";

const results = (state: { calculations: Array<{ id: string; value?: unknown; passed?: unknown }> }) =>
  state.calculations.map((entry) => [entry.id, entry.value, entry.passed]);

describe("Quick Ache Relief, from the extraction pack's parts", () => {
  it("builds clean and plays to the end: both components' percentages pass", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 122]);
    // Two known warnings: wetting the paper loses its 5 mL of water, as in every suction filter, and the bench is past
    // S18's provisional line for triangles drawn (four reagent bottles and two wash bottles).
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? "-"}`)).toEqual([
      "warning vanishes filter-acidic--wet-paper-node",
      "warning heavy-bench -",
    ]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // 1.5 g of tablet: 1.2 g of acetaminophen from the ethyl acetate layer and 0.075 g of the acidic component from the
    // acidified water layer, 80% and 5% of the sample, as the 2D lab's composition gives.
    expect(results(played.state)).toEqual([
      ["dry-acidic--precipitate-mass", 0.075, true],
      ["recover-organic--residue-mass", 1.2, true],
      ["acetaminophen-percent", 80, true],
      ["acidic-percent", 5, true],
    ]);
  });
});
