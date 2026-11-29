import { describe, expect, it } from "vitest";
import type { TechniqueConfigurationValue } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { checkPart } from "../check/checkPart";
import { resolvePart } from "../experiment/catalogue";
import { asComposable } from "../experiment/specialise";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";
import { results } from "./support/runState";

/**
 * Separating the Components of Quick Ache Relief (stage S19, the extraction and recovery pack, 2026-11-26): the
 * shipped quick-ache-relief-separation lab built from catalogue parts. Three property tests in the bicarbonate
 * solution, the plan and its approval, then 0.25 g of ground tablet weighed, taken up in 25 mL of ethyl acetate and washed with
 * sodium hydrogen carbonate in the separatory funnel; the water layer is acidified and its solid filtered by suction
 * and dried to constant mass, and the ethyl acetate layer is dried over magnesium sulfate and evaporated; the two
 * masses give the composition (C3D_S19_EXTRACTION_EVIDENCE.md).
 */
const SAVED = "S19_quick_ache_relief.experiment.json";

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
    // One known warning: the bench is past S18's provisional line for triangles drawn (four reagent bottles and two
    // wash bottles). (Wetting the paper drains into the side-arm flask since C2.)
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? "-"}`)).toEqual([
      "warning heavy-bench -",
    ]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // 0.25 g of tablet (1.5 g until the fidelity review of S00-S20, M13, 2026-11-27, about six times what the ethyl
    // acetate dissolves): 0.2 g of acetaminophen from the ethyl acetate layer and 0.0125 g of the acidic component from
    // the acidified water layer, 80% and 5% of the sample, as the 2D lab's composition gives.
    expect(results(played.state)).toEqual([
      ["dry-acidic--precipitate-mass", 0.0125, true],
      ["recover-organic--residue-mass", 0.2, true],
      ["acetaminophen-percent", 80, true],
      ["acidic-percent", 5, true],
    ]);
  });

  // Separate Two Layers with a solvent denser than water (the fidelity review of S00-S20, M13; the shared-code change
  // approved 2026-11-27): the organic layer is the lower one, so the student confirms "organic below aqueous" and the
  // whole 25 mL of it drains first. The densities are test values, the organic one above the aqueous one's.
  // The part is checked the way `judgeParts` checks it (src/studio3d/check/shipped.ts): the catalogue's part, made
  // composable, with the catalogue's defaults. The raw practice file has no default for its volumes, so `checkPart`
  // would stop before the first step and every case below would fail, the refusals for the wrong reason (test triage,
  // 2026-11-28, group 2).
  it("Separate Two Layers drains a solvent denser than water as the lower layer, and refuses the other order", async () => {
    const { catalogue } = await library();
    const entry = catalogue.parts.find((candidate) => candidate.techniqueId === "liquid-extraction-practice")!;
    const made = await resolvePart(catalogue, entry.id, {});
    const part = made.composition?.catalogDisposition === "composable" ? made : asComposable(made);
    const defaults = Object.fromEntries([...entry.settings, ...entry.needs].map((input) => [input.slot, input.defaultValue]));
    const ownNames = entry.needs.filter((need) => need.standIn).map((need) => need.slot);
    const check = (values: Record<string, TechniqueConfigurationValue>, layers: string) =>
      checkPart(part, { values, ownNames, answers: { "identify-layers": layers } });
    const values = {
      ...defaults,
      organicDensity: 1.3,
      aqueousDensity: 1.07,
      lowerLayerVolumeMl: 25,
      lowerLayerSoluteIds: "qar-acetaminophen",
      upperLayerSoluteIds: "qar-sucrose-binder, qar-unidentified-acidic-component",
    };
    const denser = await check(values, "organic-below-aqueous-confirmed");
    expect(denser.completes).toBe(true);
    // The other order is refused where the student says which layer is which, not before.
    const wrongOrder = await check(values, "aqueous-below-organic-confirmed");
    expect(wrongOrder.completes).toBe(false);
    expect(wrongOrder.findings.filter((finding) => finding.severity === "error").map((finding) => `${finding.kind} ${finding.nodeId}`))
      .toEqual(["stops part--identify-layers-node"]);
    // The lighter solvent, as shipped (the catalogue's defaults), takes "aqueous below organic" and refuses the other.
    expect((await check(defaults, "aqueous-below-organic-confirmed")).completes).toBe(true);
    const lighter = await check(defaults, "organic-below-aqueous-confirmed");
    expect(lighter.completes).toBe(false);
    expect(lighter.findings.filter((finding) => finding.severity === "error").map((finding) => `${finding.kind} ${finding.nodeId}`))
      .toEqual(["stops part--identify-layers-node"]);
  });
});
