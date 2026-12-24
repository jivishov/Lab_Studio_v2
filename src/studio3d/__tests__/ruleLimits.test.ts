import { describe, expect, it } from "vitest";
import { checkExperiment } from "../check/checkExperiment";
import { declaredIn } from "../experiment/connections";
import { resolveDocumentParts, validateExperimentDocument } from "../experiment/compose";
import type { ExperimentDocument } from "../experiment/document";
import { builtOf, library, shippedDocument } from "./support/experimentLibrary";

/**
 * M7 of the fidelity review of S00-S20 (2026-11-27): the document check holds a part's values, and the setup fields
 * that set them, to the setting's limits in the parts library; a rule may name the vessel its sum fills, and the
 * experiment check plays the run and refuses a rule that adds less than the parts' steps put in that vessel.
 */

const messagesFor = async (document: ExperimentDocument): Promise<string[]> => {
  const { catalogue } = await library();
  const { resolvePart } = await import("../experiment/catalogue");
  const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(catalogue, part, choices));
  return validateExperimentDocument(document, (id) => techniques.get(id), refusals, declaredIn(catalogue)).map((entry) => entry.message);
};

describe("the setting limits", () => {
  it("refuses a value outside the setting's limits, and a setup field that lets the teacher go outside them", async () => {
    const document = await shippedDocument("hard-water-demo");
    expect(await messagesFor(document)).toEqual([]);
    // The drying part dries for 10 to 15 minutes; the precipitation part adds 3 to 140 mL of the reagent.
    const drying = document.parts.find((part) => part.part === "drying-3d")!;
    drying.values.firstDryingMinutes = 30;
    document.setup = document.setup.map((field) => (field.id === "reagentVolumeMl" ? { ...field, max: 200 } : field));
    const messages = await messagesFor(document);
    expect(messages).toContain(`The part "${drying.title}"'s "First drying stage" is 30 min, outside the part's limits (10 to 15 min).`);
    expect(messages.some((message) => message.startsWith("The setup field \"Sodium carbonate added\" lets the teacher set the part")
      && message.endsWith("outside the part's limits (3 to 140 mL). Keep the field's lowest and highest values inside them."))).toBe(true);
  });
});

describe("a rule about a vessel", () => {
  it("must name a bench item that holds mL, and may not let the sum pass what it holds", async () => {
    const document = await shippedDocument("hard-water-demo");
    const [first] = document.rules;
    document.rules = [{ ...first, atMost: 300 }, { ...first, vessel: "no-such-item" }];
    const messages = await messagesFor(document);
    expect(messages).toContain(`A rule ("${first.message}") lets the sum reach 300 mL, but the "Receiving flask" holds 250 mL.`);
    expect(messages).toContain(`A rule ("${first.message}") is about "no-such-item", which is not on the bench.`);
  });

  it("is refused when it adds less than the steps put in the vessel, and taken when it adds at least that", async () => {
    const { build } = await library();
    const document = await shippedDocument("hard-water-demo");
    // The shipped rule adds 57.25 mL: the fixed 20 mL sample (Emil's answers of 2026-12-24, item 1), what the run puts
    // in the flask besides it and the reagent (37.05 mL) and the 0.2 mL overshoot a level may have.
    expect(checkExperiment(builtOf(await build(document))).findings.filter((finding) => finding.kind === "rule-short")).toEqual([]);
    // The amount the rule had until 2026-11-27, written before the paper's wetting water reached the flask (32.25 mL),
    // with the fixed sample added.
    document.rules = document.rules.map((rule, index) => (index === 0 ? { ...rule, plus: 52.25 } : rule));
    const short = checkExperiment(builtOf(await build(document))).findings.filter((finding) => finding.kind === "rule-short");
    expect(short).toHaveLength(1);
    expect(short[0]).toMatchObject({ severity: "error" });
    expect(short[0].message).toContain("adds 52.25 mL to Sodium carbonate added, but the steps put 57.05 mL more than that into the Receiving flask");
    expect(short[0].message).toContain("Make the amount added at least 57.05.");
  });
});
