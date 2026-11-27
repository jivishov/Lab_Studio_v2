import { describe, expect, it } from "vitest";
import type { LabCompositionSourceDefinition, LabDefinition } from "../../domain/types";
import { fillStepText, stepTextValue } from "../experiment/repairs";

/**
 * A setup value in a step's text (fidelity review of S00–S20, 2026-11-27): a molar concentration reads to three
 * significant figures, so Dilute's 0.100 M stock no longer reads "0.1 M"; every other value reads as it is.
 */
describe("A setup value in a step's text", () => {
  it("writes a molar concentration to three significant figures", () => {
    expect(stepTextValue(0.1, true)).toBe("0.100");
    expect(stepTextValue(0.4, true)).toBe("0.400");
    expect(stepTextValue(0.0992, true)).toBe("0.0992");
    expect(stepTextValue(0.000025, true)).toBe("0.0000250");
    expect(stepTextValue(0.00000231, true)).toBe("0.00000231");
    // Too small or too large to stay plain decimal: as it is.
    expect(stepTextValue(1e-7, true)).toBe("1e-7");
    expect(stepTextValue(1500, true)).toBe("1500");
  });

  it("writes anything else as it is", () => {
    expect(stepTextValue(10, false)).toBe("10");
    expect(stepTextValue(0.1, false)).toBe("0.1");
    expect(stepTextValue("water sample", true)).toBe("water sample");
  });

  it("fills a node's text, reading a value as molar only when \" M\" follows it as a word", () => {
    const lab = {
      process: {
        startNodeId: "pour",
        edges: [],
        nodes: [{ id: "pour", title: "Pour {{config.aliquotVolumeMl}} mL",
          description: "Pour about 20 mL of the {{config.stockConcentrationM}} M stock, then {{config.aliquotVolumeMl}} Mixes." }],
      },
      compositionManifest: { origins: [{ nodeId: "pour", instanceId: "dilute" }] },
    } as unknown as LabDefinition;
    const configured = {
      techniqueInstances: [{ instanceId: "dilute", bindings: { configuration: { stockConcentrationM: 0.1, aliquotVolumeMl: 10 } } }],
    } as unknown as LabCompositionSourceDefinition;
    const [node] = fillStepText(lab, configured).process.nodes;
    expect(node.title).toBe("Pour 10 mL");
    expect(node.description).toBe("Pour about 20 mL of the 0.100 M stock, then 10 Mixes.");
  });
});
